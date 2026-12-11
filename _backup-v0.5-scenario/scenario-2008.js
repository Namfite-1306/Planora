/* Planora · scenario-2008.js
 * Chế độ GIẢ ĐỊNH · Màn 01 · Khủng hoảng tài chính 2008.
 * Khác các chương Du hành (bám hoàn toàn lịch sử): ở đây người chơi lần lượt nhập vai 5 nhân vật hư cấu
 * (ngân hàng, công ty chứng khoán, bảo hiểm, chính phủ, nhà đầu tư cá nhân). Quyết định của từng người
 * thay đổi tiền, vốn của người khác và cả thị trường; diễn biến có thể khác hẳn lịch sử.
 * Đơn vị: tỷ USD cho tổ chức, nghìn USD cho nhà đầu tư cá nhân. Số liệu là mô hình giản lược để học, không phải dữ liệu thật.
 * Trạng thái lưu ở store.sc. Thao tác có tiền tố "Z" (ui.js chuyển sang G.scenario.act).
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});

  /* ---------- Nhân vật ---------- */
  const ROLES = [
    { id: 'bank', av: 'NH', color: '#14675d', name: 'Chị Mai', job: 'Giám đốc rủi ro · Ngân hàng Hải Âu', org: 'Hải Âu',
      brief: 'Ngân hàng nhận tiền gửi của người dân, cho vay mua nhà và cho công ty chứng khoán vay qua đêm. Đang giữ nhiều gói MBS.' },
    { id: 'broker', av: 'CK', color: '#6b4fa0', name: 'Anh Khoa', job: 'Giám đốc đầu tư · Chứng khoán Đỉnh Cao', org: 'Đỉnh Cao',
      brief: 'Công ty chứng khoán vay ngắn hạn để mua MBS, cứ 1 đồng vốn thì đi vay thêm khoảng 30 đồng. Sống nhờ khoản vay qua đêm của Hải Âu.' },
    { id: 'ins', av: 'BH', color: '#b8860b', name: 'Bà Hằng', job: 'Tổng giám đốc · Bảo hiểm Trường An', org: 'Trường An',
      brief: 'Công ty bảo hiểm đã bán "bảo hiểm vỡ nợ" (CDS) cho các gói MBS của Hải Âu và Đỉnh Cao. MBS mất giá thì Trường An phải ký quỹ, MBS vỡ nợ thì phải đền.' },
    { id: 'gov', av: 'CP', color: '#a3321d', name: 'Ông Bảo', job: 'Bộ trưởng Tài chính', org: 'Chính phủ',
      brief: 'Có tiền thuế để cứu, nhưng mỗi lần cứu là dùng tiền của người dân và khiến các công ty sau này dám liều hơn.' },
    { id: 'inv', av: 'NĐ', color: '#1d6fa5', name: 'Linh', job: 'Y tá · nhà đầu tư cá nhân', org: 'Linh',
      brief: 'Gửi tiết kiệm ở Hải Âu, có quỹ hưu trí đầu tư cổ phiếu và đang trả góp căn nhà vay của Hải Âu.' },
  ];
  const RI = Object.fromEntries(ROLES.map((r, i) => [r.id, i]));
  const ORG = { bank: 'bank', broker: 'broker', ins: 'ins' };

  const GLOSS = {
    MBS: 'Chứng khoán bảo đảm bằng nợ vay mua nhà: hàng nghìn khoản vay mua nhà được gom lại thành một gói để bán cho nhà đầu tư. Người vay không trả được thì gói mất giá.',
    CDS: 'Hợp đồng bảo hiểm rủi ro vỡ nợ: người mua trả phí đều đặn, nếu tài sản được bảo hiểm vỡ nợ thì bên bán phải đền.',
    'đòn bẩy': 'Dùng tiền đi vay để đầu tư nhiều hơn số vốn mình có. Lãi thì lãi nhiều, lỗ thì mất vốn rất nhanh.',
    'thanh khoản': 'Khả năng có tiền mặt ngay khi cần. Một công ty có thể có nhiều tài sản nhưng vẫn chết vì không đủ tiền mặt trả nợ đến hạn.',
    'rủi ro đạo đức': 'Khi biết chắc sẽ được cứu, người ta dễ liều hơn vì phần thiệt do người khác gánh.',
    'bảo hiểm tiền gửi': 'Nhà nước cam kết trả lại tiền gửi cho người dân (đến một mức) nếu ngân hàng đổ, để người dân không đổ xô rút tiền.',
  };

  /* ---------- Trạng thái ---------- */
  function init() {
    return {
      mkt: 100, fear: 45, credit: 60, house: 100, trust: 60, spent: 0, mktAdj: 0, guarantee: 0,
      bank: { cap: 30, cash: 40, alive: 1, lent: 1 },
      broker: { cap: 20, cash: 15, alive: 1, merged: 0, bankHolding: 0 },
      ins: { cap: 40, cash: 30, alive: 1 },
      inv: { cash: 20, stock: 30, job: 1, debt: 0, house: 1 },
      fails: [],
    };
  }
  function blank() { return { step: 'intro', r: 0, k: 0, S: init(), picks: {}, log: [], hist: [], cur: null }; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const f1 = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN');

  // ghi nhận một ảnh hưởng: from → to (id vai hoặc 'mkt')
  function mk(sc) {
    const S = sc.S;
    const L = (from, to, text) => sc.log.push({ r: sc.r, k: sc.k, from, to, text });
    const ch = {
      fear: (d) => { S.fear = clamp(S.fear + d, 0, 100); },
      credit: (d) => { S.credit = clamp(S.credit + d, 0, 100); },
      trust: (d) => { S.trust = clamp(S.trust + d, 0, 100); },
      mkt: (d) => { S.mktAdj += d; },
    };
    return { S, L, ch };
  }

  /* ---------- Ba giai đoạn ---------- */
  const ROUNDS = [
    { when: 'Tháng 9/2008', title: 'Cơn bão đến',
      mood: 'Giá nhà đã giảm hơn một năm. Người vay mua nhà bỏ trả nợ hàng loạt, các gói MBS mất giá từng ngày. Sáng thứ Hai, cả thị trường chỉ hỏi một câu: ai sẽ là người tiếp theo?',
      shock: (sc) => { const { S, L, ch } = mk(sc);
        S.house -= 10; S.bank.cap -= 8; S.broker.cap -= 8; S.ins.cash -= 10; ch.fear(10);
        L('mkt', 'bank', 'Giá nhà giảm 10%, gói MBS mất giá: vốn Hải Âu −8'); L('mkt', 'broker', 'Gói MBS mất giá: vốn Đỉnh Cao −8'); L('mkt', 'ins', 'Phải ký quỹ thêm cho hợp đồng CDS: tiền mặt Trường An −10'); },
      base: -6,
      real: 'Ngày 15/9/2008, ngân hàng đầu tư Lehman Brothers nộp đơn phá sản sau khi không ai chịu mua lại. Cùng ngày, Merrill Lynch đồng ý bán mình cho Bank of America. Ngày 16/9, chính phủ Mỹ cho tập đoàn bảo hiểm AIG vay 85 tỷ USD vì AIG đã bán quá nhiều CDS.' },
    { when: 'Tháng 10–11/2008', title: 'Tín dụng đóng băng',
      mood: 'Các ngân hàng không còn tin nhau, không ai dám cho ai vay qua đêm. Doanh nghiệp thiếu tiền trả lương, các bệnh viện, nhà máy bắt đầu cắt giờ làm.',
      shock: (sc) => { const { S, L, ch } = mk(sc);
        S.house -= 8; S.bank.cap -= 6; if (S.broker.alive) S.broker.cap -= 5; S.ins.cash -= 8; ch.credit(-10);
        S.inv.cash -= 3; S.inv.job = 0.7;
        L('mkt', 'bank', 'Giá nhà giảm thêm 8%: vốn Hải Âu −6'); if (S.broker.alive) L('mkt', 'broker', 'MBS tiếp tục mất giá: vốn Đỉnh Cao −5');
        L('mkt', 'ins', 'Ký quỹ CDS thêm: tiền mặt Trường An −8'); L('mkt', 'inv', 'Bệnh viện cắt 30% giờ làm: Linh hụt 3 nghìn USD'); },
      base: -8,
      real: 'Ngày 3/10/2008, Mỹ thông qua gói giải cứu TARP 700 tỷ USD, phần lớn dùng để góp vốn vào ngân hàng. Ngày 16/12/2008, Cục Dự trữ Liên bang hạ lãi suất về 0–0,25%. Trước đó, ngày 25/9, ngân hàng Washington Mutual sụp đổ, vụ đổ ngân hàng lớn nhất lịch sử Mỹ.' },
    { when: 'Tháng 2–3/2009', title: 'Đáy hay vực sâu?',
      mood: 'Thất nghiệp tăng nhanh. Chứng khoán đã mất hơn một nửa giá trị so với đỉnh. Người dân giận dữ vì tiền thuế đi cứu những người gây ra khủng hoảng.',
      shock: (sc) => { const { S, L } = mk(sc);
        S.house -= 4; S.bank.cap -= 3; if (S.broker.alive) S.broker.cap -= 2; S.ins.cash -= 3;
        L('mkt', 'bank', 'Nợ xấu cho vay mua nhà tiếp tục tăng: vốn Hải Âu −3'); },
      base: -4,
      real: 'Ngày 17/2/2009, Mỹ thông qua gói kích thích kinh tế 787 tỷ USD. Tháng 3/2009, AIG trả khoảng 165 triệu USD tiền thưởng cho nhân viên dù đang được nhà nước cứu, gây phẫn nộ. Ngày 9/3/2009, chỉ số S&P 500 chạm đáy, giảm khoảng 57% so với đỉnh tháng 10/2007. Ngày 7/5/2009, kết quả kiểm tra sức chịu đựng các ngân hàng lớn được công bố.' },
  ];

  /* ---------- Quyết định: DEC[vòng][vai] ---------- */
  const DEC = [
    { // ===== Vòng 1 · Tháng 9/2008 =====
      bank: {
        sit: (S) => `Đỉnh Cao xin gia hạn khoản vay qua đêm 20 tỷ USD. Tài sản họ đem thế chấp chính là các gói MBS đang mất giá. Hải Âu còn ${f1(S.bank.cash)} tỷ tiền mặt và ${f1(S.bank.cap)} tỷ vốn.`,
        learn: 'thanh khoản',
        opts: [
          { id: 'roll', label: 'Gia hạn như cũ', note: 'Giữ quan hệ, nhưng Hải Âu gánh rủi ro nếu Đỉnh Cao đổ.',
            apply: (x) => { x.S.bank.lent = 1; x.L('bank', 'broker', 'Hải Âu gia hạn đủ 20 tỷ: Đỉnh Cao còn sống qua tuần này'); } },
          { id: 'haircut', label: 'Gia hạn nhưng đòi thêm tài sản đảm bảo', note: 'Chỉ cho vay 70% giá trị MBS.',
            apply: (x) => { x.S.bank.lent = 0.5; x.S.broker.cash -= 6; x.ch.credit(-5); x.L('bank', 'broker', 'Hải Âu chỉ cho vay 70%: tiền mặt Đỉnh Cao −6'); } },
          { id: 'refuse', label: 'Từ chối, giữ tiền mặt cho ngân hàng', note: 'An toàn cho Hải Âu, nhưng Đỉnh Cao phải trả ngay 20 tỷ.',
            apply: (x) => { x.S.bank.lent = 0; x.S.bank.cash += 20; x.S.broker.cash -= 20; x.ch.credit(-15); x.ch.fear(5);
              x.L('bank', 'broker', 'Hải Âu đòi lại 20 tỷ: tiền mặt Đỉnh Cao −20'); x.L('bank', 'mkt', 'Tin Hải Âu cắt vốn lan ra: tín dụng −15, sợ hãi +5'); } },
        ] },
      broker: {
        sit: (S) => `Tiền mặt Đỉnh Cao còn ${f1(S.broker.cash)} tỷ, vốn còn ${f1(S.broker.cap)} tỷ. Khách hàng đang rút tiền khỏi các quỹ của công ty.${S.broker.cash < 0 ? ' Nếu không có tiền trước thứ Sáu, công ty sẽ phải nộp đơn phá sản.' : ''}`,
        learn: 'đòn bẩy',
        opts: [
          { id: 'fire', label: 'Bán tháo một nửa số MBS lấy tiền mặt', note: 'Có tiền ngay, nhưng bán rẻ kéo giá MBS của mọi người xuống.',
            apply: (x) => { x.S.broker.cash += 18; x.S.broker.cap -= 6; x.S.bank.cap -= 4; x.ch.mkt(-4); x.ch.fear(5);
              x.L('broker', 'bank', 'Đỉnh Cao bán tháo MBS: giá gói MBS Hải Âu đang giữ giảm, vốn Hải Âu −4'); x.L('broker', 'mkt', 'Bán tháo làm thị trường hoảng: chỉ số −4'); } },
          { id: 'merge', label: 'Tìm ngân hàng lớn mua lại công ty', note: 'Cổ đông mất phần lớn tiền, nhưng công ty có thể sống. Chỉ được khi thị trường chưa quá hoảng loạn.',
            apply: (x) => { if (x.S.fear < 70) { x.S.broker.merged = 1; x.S.broker.cash += 25; x.S.broker.cap += 10; x.ch.fear(-5); x.ch.mkt(-2);
                x.L('broker', 'mkt', 'Đỉnh Cao bán mình với giá rẻ: cổ đông mất nhiều nhưng thị trường bớt sợ'); x.L('broker', 'inv', 'Cổ phiếu Đỉnh Cao trong quỹ hưu trí của Linh gần như mất trắng');
                x.S.inv.stock -= 2; }
              else { x.L('broker', 'mkt', 'Không ai dám mua Đỉnh Cao lúc thị trường hoảng loạn như vậy'); } } },
          { id: 'wait', label: 'Giữ nguyên, chờ chính phủ ra tay', note: 'Đặt cược rằng công ty "quá lớn để sụp đổ".',
            apply: (x) => { x.S.broker.wait = 1; x.L('broker', 'gov', 'Đỉnh Cao gọi điện xin chính phủ cứu'); } },
        ] },
      ins: {
        sit: (S) => `Hải Âu và Đỉnh Cao đòi Trường An ký quỹ thêm 25 tỷ cho các hợp đồng CDS. Trường An còn ${f1(S.ins.cash)} tỷ tiền mặt.`,
        learn: 'CDS',
        opts: [
          { id: 'pay', label: 'Ký quỹ đủ 25 tỷ', note: 'Giữ chữ tín. Có thể cạn tiền mặt.',
            apply: (x) => { x.S.ins.cash -= 25; x.S.bank.cap += 4; x.S.broker.cap += 3; x.ch.fear(-3);
              x.L('ins', 'bank', 'Trường An ký quỹ đủ: gói MBS của Hải Âu vẫn được bảo hiểm, vốn +4'); x.L('ins', 'broker', 'Đỉnh Cao nhận ký quỹ: vốn +3'); } },
          { id: 'delay', label: 'Xin hoãn, ký quỹ một phần', note: 'Giữ tiền mặt, nhưng các bên bắt đầu nghi ngờ Trường An.',
            apply: (x) => { x.S.ins.cash -= 8; x.S.bank.cap -= 3; x.ch.fear(8); x.ch.credit(-5);
              x.L('ins', 'bank', 'Trường An chậm ký quỹ: Hải Âu phải tự trích lập, vốn −3'); x.L('ins', 'mkt', 'Tin đồn Trường An mất khả năng chi trả: sợ hãi +8'); } },
          { id: 'raise', label: 'Phát hành cổ phiếu giá rẻ để gọi thêm vốn', note: 'Có thêm tiền, nhưng cổ đông cũ bị pha loãng.',
            apply: (x) => { x.S.ins.cash += 10; x.S.ins.cap += 8; x.S.ins.cash -= 12; x.ch.mkt(-3); x.S.inv.stock -= 1;
              x.L('ins', 'mkt', 'Trường An bán cổ phiếu giá rẻ: chỉ số −3'); x.L('ins', 'inv', 'Cổ phiếu Trường An trong quỹ của Linh bị pha loãng'); } },
        ] },
      gov: {
        sit: (S) => `Báo cáo trên bàn: Đỉnh Cao còn ${f1(S.broker.cash)} tỷ tiền mặt${S.broker.merged ? ' (đã được mua lại)' : ''}, Trường An còn ${f1(S.ins.cash)} tỷ. Nếu một trong hai đổ, các bên nợ của họ cũng gặp nạn.`,
        learn: 'rủi ro đạo đức',
        opts: [
          { id: 'none', label: 'Không cứu ai, để thị trường tự xử lý', note: 'Giữ kỷ luật và ngân sách. Có thể gây đổ dây chuyền.',
            apply: (x) => { x.ch.trust(3); x.L('gov', 'mkt', 'Chính phủ tuyên bố không dùng tiền thuế cứu ai'); } },
          { id: 'ins', label: 'Cho Trường An vay 85 tỷ, để Đỉnh Cao tự lo', note: 'Bảo hiểm nối với quá nhiều bên, không thể để đổ.',
            apply: (x) => { x.S.ins.cash += 60; x.S.ins.cap += 15; x.S.spent += 85; x.ch.fear(-5); x.ch.trust(-4);
              x.L('gov', 'ins', 'Nhà nước cho Trường An vay 85 tỷ: tiền mặt +60, vốn +15'); x.L('gov', 'inv', 'Tiền thuế của Linh được dùng để cứu một công ty bảo hiểm'); } },
          { id: 'both', label: 'Cứu cả Đỉnh Cao và Trường An', note: 'Dập lửa nhanh nhất, nhưng tốn kém và ai cũng sẽ chờ được cứu.',
            apply: (x) => { x.S.ins.cash += 60; x.S.ins.cap += 15; x.S.broker.cash += 35; x.S.broker.cap += 8; x.S.spent += 150; x.ch.fear(-12); x.ch.trust(-10); x.S.hazard = (x.S.hazard || 0) + 1;
              x.L('gov', 'ins', 'Nhà nước cứu Trường An: tiền mặt +60'); x.L('gov', 'broker', 'Nhà nước cứu Đỉnh Cao: tiền mặt +35'); x.L('gov', 'inv', 'Người dân phản đối: "tiền thuế cứu Phố Wall", lòng tin −10'); } },
        ] },
      inv: {
        sit: (S) => `Linh có ${f1(S.inv.stock)} nghìn USD trong quỹ hưu trí (cổ phiếu) và ${f1(S.inv.cash)} nghìn USD gửi tiết kiệm ở Hải Âu. Tin tức về Đỉnh Cao và Trường An tràn ngập mạng xã hội.`,
        learn: 'bảo hiểm tiền gửi',
        opts: [
          { id: 'sell', label: 'Bán hết quỹ hưu trí', note: 'Thoát khỏi thị trường. Nếu ai cũng làm vậy, giá còn giảm nữa.',
            apply: (x) => { x.S.inv.cash += x.S.inv.stock * 0.97; x.S.inv.stock = 0; x.ch.mkt(-3); x.ch.fear(3);
              x.L('inv', 'mkt', 'Hàng triệu người như Linh bán quỹ: chỉ số −3'); } },
          { id: 'hold', label: 'Giữ nguyên, không làm gì', note: 'Chịu đựng giá giảm, chờ thị trường bình tĩnh lại.',
            apply: (x) => { x.L('inv', 'inv', 'Linh giữ nguyên danh mục'); } },
          { id: 'run', label: 'Rút hết tiền gửi khỏi Hải Âu', note: 'Sợ ngân hàng đổ. Nếu nhiều người cùng rút, ngân hàng sẽ cạn tiền thật.',
            apply: (x) => { const run = x.S.fear >= 55 && !x.S.guarantee ? 25 : 10; x.S.bank.cash -= run; x.ch.credit(-5);
              x.L('inv', 'bank', `Người gửi tiền đổ xô rút như Linh: tiền mặt Hải Âu −${run}`); } },
        ] },
    },
    { // ===== Vòng 2 · Tháng 10–11/2008 =====
      bank: {
        sit: (S) => `Doanh nghiệp xếp hàng xin vay vốn lưu động để trả lương. Hải Âu còn ${f1(S.bank.cash)} tỷ tiền mặt, ${f1(S.bank.cap)} tỷ vốn.`,
        learn: 'thanh khoản',
        opts: [
          { id: 'lend', label: 'Tiếp tục cho doanh nghiệp vay', note: 'Giữ việc làm cho nền kinh tế, nhưng Hải Âu mỏng tiền hơn.',
            apply: (x) => { x.S.bank.cash -= 15; x.S.bank.cap -= 2; x.ch.credit(12); x.S.inv.job = Math.min(1, x.S.inv.job + 0.1);
              x.L('bank', 'mkt', 'Hải Âu vẫn cho vay: tín dụng +12'); x.L('bank', 'inv', 'Bệnh viện của Linh vay được tiền, bớt cắt giờ làm'); } },
          { id: 'tight', label: 'Siết cho vay, ôm tiền mặt', note: 'Hải Âu an toàn hơn, doanh nghiệp thiếu vốn sẽ sa thải.',
            apply: (x) => { x.S.bank.cash += 10; x.ch.credit(-15); x.ch.mkt(-5); x.S.inv.job = Math.max(0.4, x.S.inv.job - 0.2);
              x.L('bank', 'mkt', 'Hải Âu siết tín dụng: doanh nghiệp thiếu vốn, chỉ số −5'); x.L('bank', 'inv', 'Bệnh viện cắt thêm giờ làm của Linh'); } },
          { id: 'askgov', label: 'Xin nhà nước góp vốn vào Hải Âu', note: 'Chỉ thành công nếu chính phủ có gói giải cứu ngân hàng ở bước sau.',
            apply: (x) => { x.S.bank.ask = 1; x.L('bank', 'gov', 'Hải Âu xin nhà nước góp vốn'); } },
        ] },
      broker: {
        sit: (S) => S.broker.merged ? `Đỉnh Cao giờ là một bộ phận của ngân hàng đã mua lại. Anh Khoa vẫn điều hành mảng đầu tư với ${f1(S.broker.cash)} tỷ tiền mặt.` : `Đỉnh Cao còn ${f1(S.broker.cash)} tỷ tiền mặt, ${f1(S.broker.cap)} tỷ vốn. Không ngân hàng nào muốn cho vay qua đêm nữa.`,
        learn: 'đòn bẩy',
        opts: [
          { id: 'delever', label: 'Giảm đòn bẩy, bán dần tài sản', note: 'Chậm mà chắc, chịu lỗ nhỏ từng phần.',
            apply: (x) => { x.S.broker.cash += 10; x.S.broker.cap -= 3; x.ch.mkt(-2); x.L('broker', 'mkt', 'Đỉnh Cao bán dần tài sản: chỉ số −2'); } },
          { id: 'bankco', label: 'Xin chuyển thành ngân hàng để được vay từ ngân hàng trung ương', note: 'Được vay vốn rẻ từ nhà nước, đổi lại chịu giám sát chặt.',
            apply: (x) => { x.S.broker.cash += 20; x.S.broker.bankHolding = 1; x.ch.fear(-3); x.S.spent += 10;
              x.L('broker', 'gov', 'Đỉnh Cao xin làm ngân hàng: nhà nước cho vay 20 tỷ'); x.L('broker', 'mkt', 'Thị trường bớt lo Đỉnh Cao đổ: sợ hãi −3'); } },
          { id: 'short', label: 'Đặt cược thị trường còn giảm (bán khống)', note: 'Kiếm lời từ khủng hoảng. Có thể bị phạt nếu nhà nước cấm bán khống.',
            apply: (x) => { x.S.broker.short = 1; x.ch.mkt(-4); x.ch.fear(4); x.ch.trust(-3);
              x.L('broker', 'mkt', 'Đỉnh Cao bán khống: áp lực bán tăng, chỉ số −4'); } },
        ] },
      ins: {
        sit: (S) => `Người dân hủy hợp đồng bảo hiểm nhân thọ hàng loạt để lấy tiền mặt. Trường An còn ${f1(S.ins.cash)} tỷ tiền mặt.`,
        learn: 'thanh khoản',
        opts: [
          { id: 'payout', label: 'Chi trả đầy đủ cho người hủy hợp đồng', note: 'Giữ lòng tin, mất tiền mặt.',
            apply: (x) => { x.S.ins.cash -= 15; x.ch.trust(5); x.L('ins', 'mkt', 'Trường An chi trả đầy đủ: lòng tin +5'); } },
          { id: 'fee', label: 'Áp phí hủy hợp đồng thật cao', note: 'Giữ được tiền, người dân thấy bị đối xử bất công.',
            apply: (x) => { x.S.ins.cash -= 5; x.ch.trust(-8); x.S.inv.cash -= 2; x.L('ins', 'inv', 'Linh hủy hợp đồng nhân thọ, mất 2 nghìn USD phí hủy'); } },
          { id: 'sellstock', label: 'Bán bớt danh mục cổ phiếu của công ty', note: 'Có tiền ngay, nhưng đẩy giá cổ phiếu xuống.',
            apply: (x) => { x.S.ins.cash += 15; x.S.ins.cap -= 3; x.ch.mkt(-5); x.L('ins', 'mkt', 'Trường An bán cổ phiếu: chỉ số −5'); } },
        ] },
      gov: {
        sit: (S) => `Tín dụng chỉ còn ${Math.round(S.credit)}/100, chỉ số sợ hãi ${Math.round(S.fear)}/100. ${S.bank.ask ? 'Hải Âu đang xin nhà nước góp vốn. ' : ''}Quốc hội đang bàn một gói giải cứu lớn.`,
        learn: 'bảo hiểm tiền gửi',
        opts: [
          { id: 'tarp', label: 'Gói 700 tỷ góp vốn vào các ngân hàng', note: 'Bơm vốn trực tiếp, dân sẽ hỏi vì sao cứu ngân hàng mà không cứu người mất nhà.',
            apply: (x) => { x.S.bank.cap += x.S.bank.ask ? 20 : 12; x.S.bank.cash += 10; x.ch.credit(15); x.ch.fear(-10); x.ch.trust(-8); x.S.spent += 700;
              x.L('gov', 'bank', `Nhà nước góp vốn vào Hải Âu: vốn +${x.S.bank.ask ? 20 : 12}`); x.L('gov', 'mkt', 'Gói 700 tỷ: tín dụng +15, sợ hãi −10'); x.L('gov', 'inv', 'Linh thấy tiền thuế cứu ngân hàng còn mình vẫn bị cắt giờ làm'); } },
          { id: 'rates', label: 'Hạ lãi suất về gần 0% và bảo lãnh toàn bộ tiền gửi', note: 'Rẻ hơn, chặn được rút tiền ồ ạt, nhưng không vá được lỗ vốn của ngân hàng.',
            apply: (x) => { x.S.guarantee = 1; x.S.bank.cash += 15; x.ch.credit(10); x.ch.fear(-8); x.S.spent += 50;
              x.L('gov', 'bank', 'Bảo lãnh tiền gửi: người dân thôi rút tiền, tiền mặt Hải Âu +15'); x.L('gov', 'inv', 'Tiền gửi của Linh được nhà nước bảo lãnh'); x.L('gov', 'mkt', 'Lãi suất gần 0%: tín dụng +10'); } },
          { id: 'austerity', label: 'Giữ ngân sách, không chi thêm', note: 'Tránh nợ công, nhưng thị trường sẽ hiểu là không ai đỡ.',
            apply: (x) => { x.ch.fear(10); x.ch.credit(-5); x.ch.mkt(-6); x.ch.trust(2); x.L('gov', 'mkt', 'Chính phủ đứng ngoài: sợ hãi +10, chỉ số −6'); } },
        ] },
      inv: {
        sit: (S) => `Thu nhập của Linh còn ${Math.round(S.inv.job * 100)}% so với trước. Tiết kiệm còn ${f1(S.inv.cash)} nghìn, quỹ hưu trí ${f1(S.inv.stock)} nghìn USD. Khoản trả góp nhà vẫn đến hạn mỗi tháng.`,
        learn: 'thanh khoản',
        opts: [
          { id: 'sellfund', label: 'Bán quỹ hưu trí để trả góp nhà', note: 'Giữ được nhà, nhưng bán đúng lúc giá thấp và chịu phạt rút sớm 10%.',
            apply: (x) => { x.S.inv.cash += x.S.inv.stock * 0.9; x.S.inv.stock = 0; x.ch.mkt(-2); x.L('inv', 'mkt', 'Nhiều người bán quỹ hưu trí: chỉ số −2'); } },
          { id: 'skip', label: 'Tạm ngừng trả góp vài tháng', note: 'Giữ tiền mặt, nhưng có thể bị ngân hàng siết nhà.',
            apply: (x) => { x.S.inv.debt += 6; x.S.bank.cap -= 2; x.S.house -= 2;
              x.L('inv', 'bank', 'Người vay như Linh ngừng trả góp: nợ xấu Hải Âu tăng, vốn −2'); } },
          { id: 'cut', label: 'Cắt mọi chi tiêu, dùng tiết kiệm để trả góp', note: 'Không bán gì, nhưng tiết kiệm mỏng dần.',
            apply: (x) => { x.S.inv.cash -= 6; x.ch.mkt(-1); x.L('inv', 'mkt', 'Người dân thắt lưng buộc bụng: cửa hàng ế, chỉ số −1'); } },
        ] },
    },
    { // ===== Vòng 3 · Tháng 2–3/2009 =====
      bank: {
        sit: (S) => `Hải Âu còn ${f1(S.bank.cap)} tỷ vốn. Hàng nghìn người vay mua nhà xin giãn nợ. Hội đồng quản trị lại muốn trả thưởng cuối năm để giữ người giỏi.`,
        learn: 'rủi ro đạo đức',
        opts: [
          { id: 'modify', label: 'Giãn nợ cho người vay mua nhà', note: 'Chịu lỗ trước, nhưng bớt cảnh bị siết nhà và giá nhà bớt rơi.',
            apply: (x) => { x.S.bank.cap -= 4; x.S.house += 4; x.S.inv.debt = Math.max(0, x.S.inv.debt - 4); x.ch.trust(5);
              x.L('bank', 'inv', 'Hải Âu giãn nợ: Linh không bị siết nhà'); x.L('bank', 'mkt', 'Giá nhà bớt rơi: lòng tin +5'); } },
          { id: 'foreclose', label: 'Siết nhà để thu hồi nợ', note: 'Giữ vốn trên sổ sách, nhưng nhà bị bán tháo kéo giá nhà xuống.',
            apply: (x) => { x.S.bank.cap += 2; x.S.house -= 5; x.ch.trust(-5); if (x.S.inv.debt > 0) { x.S.inv.house = 0; x.L('bank', 'inv', 'Linh bị Hải Âu siết nhà vì đã ngừng trả góp'); }
              x.L('bank', 'mkt', 'Nhà bị siết bán tháo: giá nhà −5'); } },
          { id: 'bonus', label: 'Vẫn trả thưởng lớn cho lãnh đạo', note: 'Giữ chân người giỏi. Báo chí sẽ hỏi tiền thưởng từ đâu ra.',
            apply: (x) => { x.S.bank.cash -= 3; x.ch.trust(-15); x.L('bank', 'mkt', 'Tin Hải Âu trả thưởng lớn sau khi nhận tiền nhà nước: lòng tin −15'); } },
        ] },
      broker: {
        sit: (S) => `Cổ phiếu đã mất hơn nửa giá trị. Đỉnh Cao còn ${f1(S.broker.cash)} tỷ tiền mặt.`,
        learn: 'đòn bẩy',
        opts: [
          { id: 'buy', label: 'Mua vào cổ phiếu đang rẻ', note: 'Nếu đây là đáy, lãi lớn. Nếu chưa, lỗ thêm.',
            apply: (x) => { x.S.broker.cash -= 8; x.S.broker.bought = 1; x.ch.mkt(4); x.ch.fear(-3); x.L('broker', 'mkt', 'Đỉnh Cao mua vào: thị trường có lực đỡ, chỉ số +4'); } },
          { id: 'cash', label: 'Tiếp tục giữ tiền mặt', note: 'An toàn, bỏ lỡ cơ hội nếu thị trường hồi.',
            apply: (x) => { x.L('broker', 'broker', 'Đỉnh Cao đứng ngoài'); } },
          { id: 'layoff', label: 'Sa thải 30% nhân viên', note: 'Cắt chi phí, thêm người thất nghiệp.',
            apply: (x) => { x.S.broker.cash += 4; x.ch.fear(2); x.ch.mkt(-1); x.L('broker', 'mkt', 'Đỉnh Cao sa thải hàng loạt: thêm người mất việc'); } },
        ] },
      ins: {
        sit: (S) => `Trường An ${S.spent >= 85 ? 'đang nợ nhà nước tiền giải cứu' : 'tự đứng được đến giờ'}. Nhân viên giỏi bị đối thủ lôi kéo, ban lãnh đạo đề xuất một khoản thưởng giữ chân.`,
        learn: 'rủi ro đạo đức',
        opts: [
          { id: 'bonus', label: 'Trả thưởng giữ chân nhân viên', note: 'Giữ người, nhưng nếu đang dùng tiền nhà nước thì dư luận sẽ nổ tung.',
            apply: (x) => { x.S.ins.cash -= 2; x.ch.trust(x.S.spent >= 85 ? -12 : -4); x.L('ins', 'mkt', x.S.spent >= 85 ? 'Trường An trả thưởng bằng tiền đang được nhà nước cứu: lòng tin −12' : 'Trường An trả thưởng: lòng tin −4'); } },
          { id: 'sellunit', label: 'Bán mảng kinh doanh tốt để trả nợ', note: 'Thu nhỏ công ty, trả lại tiền thuế.',
            apply: (x) => { x.S.ins.cap -= 5; x.S.ins.cash += 10; if (x.S.spent >= 85) { x.S.spent -= 30; x.L('ins', 'gov', 'Trường An trả lại 30 tỷ cho nhà nước'); } x.ch.trust(4); } },
          { id: 'restructure', label: 'Ngừng bán CDS, tái cấu trúc', note: 'Bớt rủi ro về sau, bớt lợi nhuận.',
            apply: (x) => { x.S.ins.cap += 4; x.ch.fear(-2); x.L('ins', 'bank', 'Trường An ngừng bán CDS: Hải Âu phải tự gánh rủi ro MBS về sau'); } },
        ] },
      gov: {
        sit: (S) => `Nhà nước đã chi ${Math.round(S.spent)} tỷ. Lòng tin của người dân ${Math.round(S.trust)}/100, chỉ số thị trường ${Math.round(S.mkt)}.`,
        learn: 'rủi ro đạo đức',
        opts: [
          { id: 'stress', label: 'Kiểm tra sức chịu đựng các ngân hàng và công bố công khai', note: 'Rẻ. Nói thật về lỗ hổng để thị trường bớt đoán mò.',
            apply: (x) => { x.ch.fear(-10); x.ch.trust(5); if (x.S.bank.cap < 10) { x.S.bank.cap += 6; x.S.spent += 30; x.L('gov', 'bank', 'Hải Âu thiếu vốn, bị yêu cầu tăng vốn với hỗ trợ của nhà nước'); }
              x.L('gov', 'mkt', 'Kết quả kiểm tra công khai: sợ hãi −10'); } },
          { id: 'stimulus', label: 'Gói kích thích kinh tế 787 tỷ', note: 'Làm đường, giữ việc làm, giảm thuế. Nợ công tăng mạnh.',
            apply: (x) => { x.ch.mkt(6); x.ch.credit(5); x.S.spent += 787; x.S.inv.job = Math.min(1, x.S.inv.job + 0.2); x.ch.fear(-5);
              x.L('gov', 'inv', 'Gói kích thích: bệnh viện tuyển lại, thu nhập Linh tăng'); x.L('gov', 'mkt', 'Gói kích thích 787 tỷ: chỉ số +6'); } },
          { id: 'cap', label: 'Áp trần lương thưởng và đánh thuế các công ty được cứu', note: 'Dân hả giận. Ngân hàng than khó giữ người.',
            apply: (x) => { x.ch.trust(10); x.ch.mkt(-3); x.L('gov', 'bank', 'Hải Âu bị áp trần lương thưởng'); x.L('gov', 'ins', 'Trường An bị áp trần lương thưởng'); } },
        ] },
      inv: {
        sit: (S) => `Chỉ số thị trường còn ${Math.round(S.mkt)} (đầu năm là 100). Linh có ${f1(S.inv.cash)} nghìn USD tiền mặt và ${f1(S.inv.stock)} nghìn trong quỹ.`,
        learn: 'thanh khoản',
        opts: [
          { id: 'buy', label: 'Mua thêm quỹ cổ phiếu lúc giá thấp', note: 'Dùng một nửa tiền mặt. Có thể là đáy, cũng có thể chưa.',
            apply: (x) => { const amt = Math.max(0, x.S.inv.cash * 0.5); x.S.inv.cash -= amt; x.S.inv.stock += amt; x.ch.mkt(1); x.L('inv', 'mkt', 'Linh và nhiều người mua vào lúc giá thấp'); } },
          { id: 'hold', label: 'Giữ tiền mặt cho chắc', note: 'Ngủ ngon, nhưng tiền mặt không lớn lên.',
            apply: (x) => { x.L('inv', 'inv', 'Linh giữ tiền mặt'); } },
          { id: 'house', label: 'Dùng tiền mặt trả bớt nợ nhà', note: 'Giảm gánh nợ, nhưng hết đệm tiền nếu mất việc.',
            apply: (x) => { const amt = Math.min(x.S.inv.cash * 0.6, 10); x.S.inv.cash -= amt; x.S.inv.debt = Math.max(0, x.S.inv.debt - amt); x.S.bank.cash += amt / 10;
              x.L('inv', 'bank', 'Linh trả bớt nợ nhà cho Hải Âu'); } },
        ] },
    },
  ];

  /* ---------- Tính toán ---------- */
  function startRound(sc) {
    sc.k = -1; sc.S.mktAdj = 0; sc.S.mkt0 = sc.S.mkt; sc.S.stock0 = sc.S.inv.stock;
    ROUNDS[sc.r].shock(sc);
  }
  function choose(sc, optId) {
    const role = ROLES[sc.k], d = DEC[sc.r][role.id], o = d.opts.find((x) => x.id === optId);
    if (!o) return false;
    const x = mk(sc);
    o.apply(x);
    sc.picks[sc.r + ':' + role.id] = optId;
    return true;
  }
  function fail(sc, id, why) {
    const S = sc.S, x = mk(sc);
    S[id].alive = 0; S.fails.push({ id, r: sc.r, why });
    x.ch.fear(20); x.ch.credit(-15); x.ch.mkt(-8);
    if (id === 'broker') { S.bank.cap -= S.bank.lent ? 10 * S.bank.lent : 2; S.inv.stock *= 0.95;
      x.L('broker', 'bank', `Đỉnh Cao phá sản, không trả được nợ: vốn Hải Âu −${S.bank.lent ? 10 * S.bank.lent : 2}`); x.L('broker', 'mkt', 'Đỉnh Cao phá sản: sợ hãi +20, tín dụng −15, chỉ số −8'); }
    if (id === 'ins') { S.bank.cap -= 10; if (S.broker.alive) S.broker.cap -= 8; S.inv.cash -= 2;
      x.L('ins', 'bank', 'Trường An sụp đổ, hợp đồng CDS thành giấy lộn: vốn Hải Âu −10'); if (S.broker.alive) x.L('ins', 'broker', 'Mất bảo hiểm CDS: vốn Đỉnh Cao −8'); x.L('ins', 'inv', 'Hợp đồng nhân thọ của Linh bị treo: mất 2 nghìn USD'); }
    if (id === 'bank') { const lost = S.guarantee ? 0 : S.inv.cash * 0.4; S.inv.cash -= lost; x.ch.credit(-10);
      x.L('bank', 'inv', S.guarantee ? 'Hải Âu đổ, nhưng tiền gửi của Linh được nhà nước bảo lãnh' : `Hải Âu đổ: Linh mất ${f1(lost)} nghìn USD tiền gửi vượt mức bảo hiểm`); x.L('bank', 'mkt', 'Ngân hàng đổ: tín dụng đóng băng'); }
  }
  function endRound(sc) {
    const S = sc.S, R = ROUNDS[sc.r];
    // ai cạn tiền mặt hoặc hết vốn thì sụp đổ (chính phủ đã quyết xong ở bước 4)
    ['ins', 'broker', 'bank'].forEach((id) => {
      const a = S[id]; if (!a.alive) return;
      if (a.cash < 0) fail(sc, id, 'cạn tiền mặt');
      else if (a.cap <= 0) fail(sc, id, 'hết vốn');
    });
    const d = R.base + (50 - S.fear) * 0.25 + (S.credit - 50) * 0.15 + S.mktAdj;
    const before = S.mkt;
    S.mkt = Math.max(15, S.mkt * (1 + d / 100));
    S.inv.stock *= S.mkt / before;
    S.inv.cash += 4 * S.inv.job - 4; // thu nhập trừ chi tiêu cơ bản
    sc.hist.push({ r: sc.r, mkt: S.mkt, fear: S.fear, credit: S.credit, trust: S.trust, spent: S.spent, fails: S.fails.length, d });
  }
  function ending(sc) {
    const S = sc.S, nf = S.fails.length;
    const rec = 12 + (60 - S.fear) * 0.4 + (S.credit - 50) * 0.3 + (S.trust - 50) * 0.2 - nf * 6;
    const mkt1 = Math.max(20, S.mkt * (1 + rec / 100));
    const invNow = S.inv.cash + S.inv.stock, inv1 = S.inv.cash + S.inv.stock * (mkt1 / S.mkt) - (S.inv.house ? 0 : 0);
    let title, text;
    if (nf >= 2) { title = 'Sụp đổ dây chuyền'; text = 'Hai tổ chức trở lên đã đổ. Mỗi cú ngã kéo theo người khác vì họ nợ nhau. Đây là kịch bản các chính phủ năm 2008 sợ nhất.'; }
    else if (nf === 1 && S.fear > 65) { title = 'Một cú ngã kéo cả thị trường'; text = 'Chỉ một tổ chức đổ nhưng nỗi sợ lan khắp nơi: không ai còn dám cho ai vay.'; }
    else if (S.spent >= 700 && S.trust < 45) { title = 'Hệ thống được cứu, lòng tin thì không'; text = 'Không ai đổ, nhưng người dân thấy tiền thuế của mình đi cứu những người gây ra khủng hoảng. Lần sau, các công ty có thể còn liều hơn.'; }
    else if (S.mkt >= 65) { title = 'Hạ cánh cứng nhưng an toàn'; text = 'Thị trường mất nhiều nhưng hệ thống đứng vững và lòng tin còn giữ được.'; }
    else { title = 'Suy thoái kéo dài'; text = 'Không có cú sụp đổ lớn, nhưng tín dụng và lòng tin quá yếu để kinh tế bật lên nhanh.'; }
    const fate = {
      bank: !S.bank.alive ? 'Hải Âu đã đổ. Chị Mai mất việc cùng hàng nghìn nhân viên.' : S.bank.cap < 10 ? 'Hải Âu còn sống nhưng mỏng vốn, phải bán bớt chi nhánh.' : 'Hải Âu đứng vững, chị Mai được giao lập phòng kiểm soát rủi ro mới.',
      broker: !S.broker.alive ? 'Đỉnh Cao phá sản. Anh Khoa ôm thùng đồ rời toà nhà trước ống kính phóng viên.' : S.broker.merged ? 'Đỉnh Cao không còn tên riêng, trở thành một bộ phận của ngân hàng lớn.' : 'Đỉnh Cao sống sót và chịu giám sát chặt như một ngân hàng.',
      ins: !S.ins.alive ? 'Trường An sụp đổ, hàng triệu hợp đồng bảo hiểm bị treo.' : S.spent >= 85 ? 'Trường An sống nhờ tiền nhà nước và mất nhiều năm để trả nợ.' : 'Trường An tự đứng được, nhưng thu nhỏ lại rất nhiều.',
      gov: `Nhà nước chi ${Math.round(S.spent)} tỷ USD. Lòng tin của người dân ${Math.round(S.trust)}/100.`,
      inv: `${S.inv.house ? 'Linh giữ được nhà.' : 'Linh mất nhà.'} Tài sản tài chính hiện ${f1(invNow)} nghìn USD (đầu năm 50), một năm sau ước khoảng ${f1(inv1)} nghìn.`,
    };
    return { title, text, fate, mkt1, invNow, inv1 };
  }

  /* ---------- Giao diện ---------- */
  const NODE = { bank: [150, 48], broker: [262, 120], ins: [222, 250], gov: [78, 250], inv: [38, 120], mkt: [150, 150] };
  function net(sc, h, onlyR) {
    const S = sc.S, edges = {};
    sc.log.filter((e) => e.r === onlyR && e.from !== e.to).forEach((e) => { const k = e.from + '>' + e.to; edges[k] = (edges[k] || 0) + 1; });
    const line = (k, i) => { const [a, b] = k.split('>'), A = NODE[a], B = NODE[b]; if (!A || !B) return '';
      const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1, ox = (dx / len) * 26, oy = (dy / len) * 26;
      const col = a === 'mkt' ? '#a3321d' : (ROLES[RI[a]] || {}).color || '#172a3a';
      return `<line x1="${A[0] + ox}" y1="${A[1] + oy}" x2="${B[0] - ox}" y2="${B[1] - oy}" stroke="${col}" stroke-width="${2 + Math.min(3, edges[k])}" marker-end="url(#ar)" class="nl" style="--d:${(i * 0.18).toFixed(2)}s"/>`; };
    const node = (id) => { const [x, y] = NODE[id];
      if (id === 'mkt') return `<g><circle cx="${x}" cy="${y}" r="30" fill="#fff" stroke="#172a3a" stroke-width="3"/><text x="${x}" y="${y - 4}" text-anchor="middle" font-size="10" fill="#4f5d6a">Thị trường</text><text x="${x}" y="${y + 12}" text-anchor="middle" font-size="15" font-weight="700" fill="${S.mkt < 70 ? '#a3321d' : '#172a3a'}">${Math.round(S.mkt)}</text></g>`;
      const R0 = ROLES[RI[id]], dead = S[id] && S[id].alive === 0;
      return `<g class="${dead ? 'dead' : ''}"><circle cx="${x}" cy="${y}" r="24" fill="${dead ? '#8b8b8b' : R0.color}" stroke="#172a3a" stroke-width="3"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${R0.av}</text>
        <text x="${x}" y="${id === 'bank' ? y - 30 : y + 40}" text-anchor="middle" font-size="11" fill="#172a3a">${h.esc(R0.org)}${dead ? ' · đã đổ' : ''}</text></g>`; };
    return `<svg class="snet" viewBox="0 0 300 300" role="img" aria-label="Sơ đồ ảnh hưởng giữa các nhân vật">
      <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#172a3a"/></marker></defs>
      ${Object.keys(edges).map(line).join('')}${['mkt', ...ROLES.map((r) => r.id)].map(node).join('')}</svg>`;
  }
  function gauges(S, h) {
    const g = (label, v, bad, unit) => `<div class="sg ${bad ? 'bad' : ''}"><small>${label}</small><b>${v}${unit || ''}</b></div>`;
    return `<div class="sgs">${g('Chỉ số thị trường', Math.round(S.mkt), S.mkt < 70)}${g('Sợ hãi', Math.round(S.fear), S.fear >= 65, '/100')}${g('Tín dụng', Math.round(S.credit), S.credit < 40, '/100')}${g('Lòng tin', Math.round(S.trust), S.trust < 45, '/100')}${g('Nhà nước đã chi', Math.round(S.spent), false, ' tỷ')}</div>`;
  }
  function roleBars(S, id, h) {
    if (id === 'gov') return `<p class="small muted">Ngân sách đã chi: <b>${Math.round(S.spent)} tỷ USD</b> · Lòng tin người dân: <b>${Math.round(S.trust)}/100</b></p>`;
    if (id === 'inv') return `<p class="small muted">Tiền gửi <b>${f1(S.inv.cash)}</b> · Quỹ hưu trí <b>${f1(S.inv.stock)}</b> nghìn USD · Thu nhập <b>${Math.round(S.inv.job * 100)}%</b> · ${S.inv.house ? 'Còn nhà' : 'Đã mất nhà'}</p>`;
    const a = S[id], bar = (lbl, v, max) => `<div class="sbar"><span>${lbl}</span><i><b style="width:${clamp((v / max) * 100, 0, 100)}%;${v <= 5 ? 'background:#a3321d' : ''}"></b></i><em class="${v < 0 ? 'neg' : ''}">${f1(v)} tỷ</em></div>`;
    return `${bar('Vốn (sức chịu lỗ)', a.cap, 50)}${bar('Tiền mặt', a.cash, 70)}`;
  }
  function av(R0, big) { return `<span class="sav ${big ? 'big' : ''}" style="background:${R0.color}">${R0.av}</span>`; }

  function vIntro(sc, h) {
    return `<div class="paper sc">
      <span class="tag hist">Giả định · Màn 01</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">2008 · Nếu bạn ở trong cơn bão</h2>
      <p>Các chương Du hành bám đúng lịch sử. Còn ở chế độ <b>Giả định</b>, bạn lần lượt ngồi vào ghế của 5 người trong cuộc khủng hoảng tài chính thế giới 2008. Mỗi quyết định của bạn đẩy tiền, nỗi sợ và lòng tin sang người khác, và lịch sử có thể rẽ sang hướng khác.</p>
      <div class="sccast">${ROLES.map((R0) => `<div class="scc">${av(R0, true)}<div><b>${h.esc(R0.name)}</b><small>${h.esc(R0.job)}</small><p class="small">${h.esc(R0.brief)}</p></div></div>`).join('')}</div>
      <h3>Họ nối với nhau thế nào?</h3>
      <ul class="small"><li>Hải Âu cho Đỉnh Cao <b>vay qua đêm</b>. Hải Âu đòi lại tiền thì Đỉnh Cao có thể chết ngay.</li>
        <li>Cả Hải Âu và Đỉnh Cao mua <b>bảo hiểm CDS</b> của Trường An cho gói MBS. Trường An đổ thì hai bên kia mất lá chắn.</li>
        <li>Linh gửi tiền và vay mua nhà ở Hải Âu, quỹ hưu trí của Linh giữ cổ phiếu cả ba công ty.</li>
        <li>Chính phủ quyết định cứu ai bằng tiền thuế, trong đó có tiền của Linh.</li></ul>
      <p class="small muted">Nhân vật và công ty là hư cấu, lấy cảm hứng từ các sự kiện có thật ở Phố Wall. Con số là mô hình giản lược để học, không phải dữ liệu thật. Cuối mỗi giai đoạn bạn sẽ được đối chiếu với điều đã xảy ra ngoài đời.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn primary" data-act="Zstart">Bắt đầu · Tháng 9/2008</button></div></div>`;
  }
  function vRound(sc, h) {
    const R = ROUNDS[sc.r], shockLog = sc.log.filter((e) => e.r === sc.r && e.k === -1);
    return `<div class="tick" aria-hidden="true"><b>${h.esc(R.when.toUpperCase())}</b><div class="tick-run"><span>${h.esc(R.title)} • ${h.esc(R.mood)}</span></div></div>
      <div class="paper sc"><span class="stamp">Giai đoạn ${sc.r + 1}/3 · ${h.esc(R.when)}</span>
      <h2 id="h" tabindex="-1" style="margin-top:10px">${h.esc(R.title)}</h2><p>${h.esc(R.mood)}</p>
      <h3>Cú sốc đầu giai đoạn</h3><ul class="srip">${shockLog.map((e) => `<li>${h.esc(e.text)}</li>`).join('')}</ul>
      ${gauges(sc.S, h)}
      <p class="small muted">Bạn sẽ lần lượt quyết định cho cả 5 người, theo thứ tự cú sốc lan đi: ngân hàng → công ty chứng khoán → bảo hiểm → chính phủ → người dân.</p>
      <div class="row end"><button class="btn primary" data-act="Zgo" data-to="role">Ngồi vào ghế ${h.esc(ROLES[0].name)} →</button></div></div>`;
  }
  function vRole(sc, h) {
    const R0 = ROLES[sc.k], d = DEC[sc.r][R0.id], S = sc.S;
    const toMe = sc.log.filter((e) => e.r === sc.r && e.to === R0.id && e.from !== R0.id && e.k >= 0);
    const dead = S[R0.id] && S[R0.id].alive === 0;
    const steps = `<nav class="stepper sc5" aria-label="5 nhân vật">${ROLES.map((x, i) => `<span class="${i < sc.k ? 'done' : ''}" ${i === sc.k ? 'aria-current="step"' : ''}>${av(x)}<em>${h.esc(x.org)}</em></span>`).join('<i aria-hidden="true"></i>')}</nav>`;
    const body = dead
      ? `<p><b>${h.esc(R0.org)} đã sụp đổ</b> ở giai đoạn trước. ${h.esc(R0.name)} không còn quyết định nào để đưa ra. Hậu quả vẫn lan sang những người còn lại.</p><div class="row end"><button class="btn primary" data-act="Zskip">Sang người tiếp theo →</button></div>`
      : `<p class="ssit">${h.esc(d.sit(S))}</p>
        ${roleBars(S, R0.id, h)}
        ${d.learn ? `<details class="more"><summary>Khái niệm: ${h.esc(d.learn)}</summary><p class="small">${h.esc(GLOSS[d.learn])}</p></details>` : ''}
        <h3 style="margin-top:12px">${h.esc(R0.name)} sẽ làm gì?</h3>
        <div class="sopts">${d.opts.map((o) => `<button class="sopt" data-act="Zpick" data-id="${o.id}"><b>${h.esc(o.label)}</b><small>${h.esc(o.note)}</small></button>`).join('')}</div>`;
    return `<div class="sc-wrap">${steps}
      <div class="paper sc"><div class="srole">${av(R0, true)}<div><span class="small muted">${h.esc(ROUNDS[sc.r].when)} · Bạn đang là</span><h2 id="h" tabindex="-1" style="margin:0">${h.esc(R0.name)}</h2><span class="small">${h.esc(R0.job)}</span></div></div>
      ${toMe.length ? `<div class="sin"><b>Vừa ảnh hưởng tới bạn</b><ul>${toMe.map((e) => `<li>${av(ROLES[RI[e.from]] || { color: '#a3321d', av: 'TT' })} ${h.esc(e.text)}</li>`).join('')}</ul></div>` : ''}
      ${body}</div></div>`;
  }
  function vAfter(sc, h) {
    const R0 = ROLES[sc.k], d = DEC[sc.r][R0.id], pick = sc.picks[sc.r + ':' + R0.id], o = d.opts.find((x) => x.id === pick);
    const mine = sc.log.filter((e) => e.r === sc.r && e.k === sc.k && e.from === R0.id);
    const next = ROLES[sc.k + 1];
    return `<div class="paper sc flip"><div class="srole">${av(R0, true)}<div><span class="small muted">${h.esc(R0.name)} đã chọn</span><h2 id="h" tabindex="-1" style="margin:0">${h.esc(o ? o.label : '')}</h2></div></div>
      <h3>Hệ quả lan ra</h3><ul class="srip">${mine.map((e) => `<li><span class="sto">→ ${h.esc(e.to === 'mkt' ? 'Thị trường' : e.to === R0.id ? 'Chính mình' : (ROLES[RI[e.to]] || {}).org || e.to)}</span> ${h.esc(e.text)}</li>`).join('') || '<li>Chưa có ảnh hưởng rõ ràng tới người khác.</li>'}</ul>
      ${gauges(sc.S, h)}
      <div class="row end">${next ? `<button class="btn primary" data-act="Znext">Ngồi vào ghế ${h.esc(next.name)} →</button>` : '<button class="btn primary" data-act="Znext">Xem kết quả giai đoạn →</button>'}</div></div>`;
  }
  function vResult(sc, h) {
    const R = ROUNDS[sc.r], H = sc.hist[sc.hist.length - 1], newFails = sc.S.fails.filter((f) => f.r === sc.r);
    return `<div class="paper sc"><span class="stamp">Kết thúc giai đoạn ${sc.r + 1}/3 · ${h.esc(R.when)}</span>
      <h2 id="h" tabindex="-1" style="margin-top:10px">Thị trường ${H.d >= 0 ? 'tăng' : 'giảm'} ${f1(Math.abs(H.d))}%${newFails.length ? ` · ${newFails.map((f) => (ROLES[RI[f.id]] || {}).org).join(', ')} sụp đổ` : ''}</h2>
      <div class="snetwrap">${net(sc, h, sc.r)}<div><p class="small">Mỗi mũi tên là một ảnh hưởng trong giai đoạn này. Mũi tên càng dày, càng nhiều lần một người tác động lên người kia.</p>
        ${newFails.length ? `<div class="issue">${newFails.map((f) => `${h.esc((ROLES[RI[f.id]] || {}).org)} sụp đổ vì ${h.esc(f.why)}.`).join(' ')} Nỗi sợ lan ra khắp hệ thống.</div>` : '<div class="note">Không tổ chức nào sụp đổ trong giai đoạn này.</div>'}
        ${gauges(sc.S, h)}</div></div>
      <div class="sreal"><b>Ngoài đời thật</b><p>${h.esc(R.real)}</p>
        <p class="small muted">Bạn đã chọn: ${ROLES.map((x) => { const p = sc.picks[sc.r + ':' + x.id]; const o = p && DEC[sc.r][x.id].opts.find((y) => y.id === p); return `${x.org}: ${o ? o.label.charAt(0).toLowerCase() + o.label.slice(1) : '(đã đổ)'}`; }).map(h.esc).join(' · ')}.</p></div>
      <div class="row end"><button class="btn" data-act="Zretry">Chơi lại giai đoạn này</button><button class="btn primary" data-act="Znext">${sc.r < 2 ? `Sang ${h.esc(ROUNDS[sc.r + 1].when)} →` : 'Xem kết cục →'}</button></div></div>`;
  }
  function vEnd(sc, h) {
    const e = ending(sc), S = sc.S;
    const pts = [100, ...sc.hist.map((x) => x.mkt), e.mkt1], labels = ['Đầu', ...ROUNDS.map((r) => r.when.replace('Tháng ', 'T')), '1 năm sau'];
    const W = 520, Hh = 170, X = (i) => 40 + (i * (W - 60)) / (pts.length - 1), Y = (v) => 15 + ((120 - v) * (Hh - 45)) / 110;
    const real = [100, 91, 70, 53, 89]; // S&P 500 so với 29/8/2008 (1.283 điểm), làm tròn: 30/9/2008, 28/11/2008, 9/3/2009, 9/3/2010
    const chart = `<svg viewBox="0 0 ${W} ${Hh}" class="send" role="img" aria-label="Chỉ số thị trường trong kịch bản của bạn so với lịch sử">
      ${[100, 60, 20].map((v) => `<line x1="40" x2="${W - 20}" y1="${Y(v)}" y2="${Y(v)}" stroke="#cfc6b0"/><text x="34" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="#4f5d6a">${v}</text>`).join('')}
      ${labels.map((l, i) => `<text x="${X(i)}" y="${Hh - 8}" font-size="10" text-anchor="middle" fill="#4f5d6a">${h.esc(l)}</text>`).join('')}
      <polyline fill="none" stroke="#a3321d" stroke-width="2.5" stroke-dasharray="6 5" points="${real.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>
      <polyline fill="none" stroke="#14675d" stroke-width="4" points="${pts.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/></svg>
      <div class="legend"><span><i style="background:#14675d"></i>Thị trường trong kịch bản của bạn</span><span><i style="background:#a3321d"></i>S&amp;P 500 ngoài đời (đầu tháng 9/2008 = 100, làm tròn)</span></div>`;
    return `<div class="paper sc flip"><span class="tag hist">Kết cục của bạn</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(e.title)}</h2><p>${h.esc(e.text)}</p>
      ${gauges(S, h)}
      <div class="fig">${chart}</div>
      <h3>Số phận 5 người</h3><div class="sccast">${ROLES.map((R0) => `<div class="scc">${av(R0, true)}<div><b>${h.esc(R0.name)}</b><p class="small" style="margin:2px 0 0">${h.esc(e.fate[R0.id])}</p></div></div>`).join('')}</div>
      <div class="sreal"><b>Ngoài đời thật</b><p>Năm 2008, Lehman Brothers được để cho phá sản, còn AIG thì được cứu. Sau đó Mỹ chi gói TARP 700 tỷ USD và gói kích thích 787 tỷ USD, hạ lãi suất về gần 0%. Chỉ số S&amp;P 500 mất khoảng 57% từ đỉnh, chạm đáy ngày 9/3/2009 rồi hồi khoảng 70% trong một năm sau đó. Cuộc khủng hoảng lan ra toàn cầu, kể cả Việt Nam: VN-Index mất khoảng 66% trong năm 2008.</p></div>
      <div class="note"><b>Điều rút ra.</b> Trong khủng hoảng, mỗi tổ chức làm điều hợp lý cho riêng mình (đòi lại tiền, bán tháo, rút tiền gửi) lại có thể cùng nhau đẩy cả hệ thống xuống vực. Còn cứu thì dập được lửa, nhưng phải trả bằng tiền thuế, lòng tin và rủi ro đạo đức.</div>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn primary" data-act="Zreset">Chơi lại từ đầu với lựa chọn khác</button></div></div>`;
  }

  function view(store, h) {
    const sc = store.sc || (store.sc = blank());
    const top = `<div class="hud schud"><span class="ttl">Giả định · 2008${sc.step !== 'intro' && sc.step !== 'end' ? ` · Giai đoạn ${sc.r + 1}/3` : ''}</span><span class="row" style="gap:6px"><button class="btn small ghost" data-act="go" data-to="lobby" title="Tiến trình được lưu">← Về sảnh</button>${sc.step !== 'intro' ? '<button class="btn small ghost" data-act="Zcast">Nhân vật</button>' : ''}</span></div>`;
    const cast = store.scCast ? `<div class="sheet-back"><div class="sheet paper" role="dialog" aria-label="5 nhân vật"><h2>5 nhân vật</h2><div class="sccast">${ROLES.map((R0) => `<div class="scc">${av(R0, true)}<div><b>${h.esc(R0.name)}</b><small>${h.esc(R0.job)}</small><p class="small">${h.esc(R0.brief)}</p></div></div>`).join('')}</div><div class="row end"><button class="btn primary" id="sheetClose" data-act="Zcast">Đóng</button></div></div></div>` : '';
    return top + { intro: vIntro, round: vRound, role: vRole, after: vAfter, result: vResult, end: vEnd }[sc.step](sc, h) + cast;
  }
  const act = {
    Zstart: (store) => { const sc = (store.sc = blank()); sc.step = 'round'; startRound(sc); },
    Zgo: (store, d) => { store.sc.step = d.to; store.sc.k = 0; },
    Zpick: (store, d) => { const sc = store.sc; if (sc.step !== 'role') return; if (choose(sc, d.id)) sc.step = 'after'; },
    Zskip: (store) => { const sc = store.sc; sc.picks[sc.r + ':' + ROLES[sc.k].id] = null; act.Znext(store); },
    Znext: (store) => {
      const sc = store.sc;
      if (sc.step === 'after' || sc.step === 'role') { if (sc.k < 4) { sc.k++; sc.step = 'role'; } else { endRound(sc); sc.step = 'result'; } return; }
      if (sc.step === 'result') { if (sc.r < 2) { sc.snap = JSON.stringify({ S: sc.S, log: sc.log, picks: sc.picks, hist: sc.hist }); sc.r++; startRound(sc); sc.step = 'round'; } else sc.step = 'end'; }
    },
    Zretry: (store) => {
      const sc = store.sc;
      if (sc.r === 0) { act.Zstart(store); return; }
      const d = JSON.parse(sc.snap); Object.assign(sc, d); startRound(sc); sc.step = 'round';
    },
    Zreset: (store) => { store.sc = blank(); },
    Zcast: (store) => { store.scCast = !store.scCast; },
  };
  G.scenario = { id: 'sc2008', title: '2008 · Nếu bạn ở trong cơn bão', sub: '5 nhân vật · quyết định của bạn thay đổi khủng hoảng', view, act, blank, ROLES, DEC, ROUNDS, ending, status: (store) => !store.sc ? 'Chưa chơi' : store.sc.step === 'end' ? 'Đã xong' : `Đang ở ${ROUNDS[store.sc.r].when}` };
})();
