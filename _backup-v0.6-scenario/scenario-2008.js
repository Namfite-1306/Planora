/* Planora · scenario-2008.js  (v0.6)
 * Chế độ GIẢ ĐỊNH · Màn 01 · Phố Wall 2008 · Giao dịch trong cơn bão.
 * Một người chơi xuyên suốt: bạn điều hành một quỹ đầu tư hư cấu (Quỹ Planora Capital, 2 tỷ USD) qua 8 phiên
 * từ 12/9/2008 đến 9/3/2009. Lối chơi cốt lõi là thị trường và giao dịch: mua, bán, bán khống, đòn bẩy, gọi ký quỹ.
 * Nhân vật có thật (Paulson, Bernanke, Fuld, Buffett…) chỉ xuất hiện qua các việc làm và tuyên bố đã được ghi nhận công khai.
 * Phần "giả định": lệnh lớn của bạn làm giá lệch khỏi lịch sử (càng hoảng loạn, thị trường càng mỏng thì càng lệch),
 * độ lệch phai dần qua các phiên và giá cuối cùng trở về lịch sử. Mọi độ lệch đều được gắn nhãn "giả định".
 * Giá S&P 500 là giá đóng cửa thật. Giá cổ phiếu, vàng làm tròn, gần đúng.
 * Đơn vị tiền: triệu USD. Trạng thái lưu ở store.wall. Thao tác có tiền tố "Z" (ui.js chuyển sang G.scenario.act).
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const START = 2000;
  const N = 8; // số phiên giao dịch

  /* ---------- Tài sản ---------- */
  const ASSETS = [
    { id: 'spx', tk: 'SPX', name: 'S&P 500', sub: 'Quỹ chỉ số 500 công ty lớn', depth: 5000, fin: false, color: '#1d3a55' },
    { id: 'leh', tk: 'LEH', name: 'Lehman Brothers', sub: 'Ngân hàng đầu tư', depth: 30, fin: true, color: '#7a2a1a' },
    { id: 'aig', tk: 'AIG', name: 'AIG', sub: 'Tập đoàn bảo hiểm, bán nhiều CDS', depth: 100, fin: true, color: '#b8860b' },
    { id: 'gs', tk: 'GS', name: 'Goldman Sachs', sub: 'Ngân hàng đầu tư', depth: 300, fin: true, color: '#6b4fa0' },
    { id: 'jpm', tk: 'JPM', name: 'JPMorgan Chase', sub: 'Ngân hàng thương mại lớn', depth: 400, fin: true, color: '#14675d' },
    { id: 'gold', tk: 'VÀNG', name: 'Vàng', sub: 'USD một ounce', depth: 800, fin: false, color: '#c9a227' },
  ];
  const A = Object.fromEntries(ASSETS.map((a) => [a.id, a]));

  // Mốc giá: 12/9/08, 15/9, 17/9, 29/9, 10/10, 13/10, 20/11, 9/3/09, 31/12/09
  const DATES = ['12/9/2008', '15/9/2008', '17/9/2008', '29/9/2008', '10/10/2008', '13/10/2008', '20/11/2008', '9/3/2009', '31/12/2009'];
  const PX = {
    spx: [1251.70, 1192.69, 1156.39, 1106.42, 899.22, 1003.35, 752.44, 676.53, 1115.10], // giá đóng cửa thật
    leh: [3.65, 0.21, 0.13, 0.13, 0.05, 0.05, 0.05, 0.03, 0],
    aig: [12.14, 4.76, 2.05, 3.3, 2.2, 2.65, 1.65, 0.42, 1.5],
    gs: [159, 135.5, 108.5, 113, 88, 113, 52, 67, 168.8],
    jpm: [40.6, 36.6, 34, 37, 32.6, 43, 20.7, 16, 41.7],
    gold: [765, 787, 850, 905, 860, 840, 750, 920, 1096],
  };
  // mức hoảng loạn của từng phiên: thị trường càng hoảng, lệnh lớn càng làm giá lệch mạnh
  const PANIC = [0.4, 1.2, 1.4, 1.3, 1.5, 0.6, 1.2, 1.3];

  /* ---------- Nhân vật có thật (chỉ dùng vai trò và việc làm được ghi nhận công khai) ---------- */
  const PEOPLE = {
    HP: { n: 'Henry Paulson', r: 'Bộ trưởng Tài chính Mỹ', c: '#a3321d' },
    BB: { n: 'Ben Bernanke', r: 'Chủ tịch Cục Dự trữ Liên bang (Fed)', c: '#1d3a55' },
    DF: { n: 'Richard Fuld', r: 'CEO Lehman Brothers', c: '#7a2a1a' },
    KL: { n: 'Ken Lewis', r: 'CEO Bank of America', c: '#2f5d8a' },
    LB: { n: 'Lloyd Blankfein', r: 'CEO Goldman Sachs', c: '#6b4fa0' },
    JD: { n: 'Jamie Dimon', r: 'CEO JPMorgan Chase', c: '#14675d' },
    WB: { n: 'Warren Buffett', r: 'Chủ tịch Berkshire Hathaway', c: '#8a6d1d' },
    EL: { n: 'Edward Liddy', r: 'CEO AIG từ 18/9/2008', c: '#b8860b' },
    GB: { n: 'George W. Bush', r: 'Tổng thống Mỹ', c: '#5a4a3a' },
    OB: { n: 'Barack Obama', r: 'Tổng thống Mỹ từ 20/1/2009', c: '#3a5a7a' },
    SEC: { n: 'SEC', r: 'Ủy ban Chứng khoán Mỹ', c: '#4f5d6a' },
    QH: { n: 'Quốc hội Mỹ', r: 'Hạ viện và Thượng viện', c: '#6a4a2a' },
    TT: { n: 'Thị trường', r: 'Tin tổng hợp', c: '#172a3a' },
  };
  const ini = (k) => (k.length <= 3 && k === k.toUpperCase() ? k : k.slice(0, 2));

  /* ---------- 8 phiên, tin tức có thật ---------- */
  const SESS = [
    { title: 'Thứ Sáu, trước một cuối tuần định mệnh', news: [
      ['HP', '7/9', 'Bộ Tài chính đặt Fannie Mae và Freddie Mac, hai công ty bảo lãnh nợ vay mua nhà lớn nhất nước Mỹ, dưới sự kiểm soát của nhà nước.'],
      ['DF', '10/9', 'Lehman báo trước khoản lỗ khoảng 3,9 tỷ USD trong quý và đề xuất tách mảng bất động sản thương mại. Riêng ngày 9/9, cổ phiếu Lehman đã mất khoảng 45%.'],
      ['TT', '12/9', 'Tối thứ Sáu, lãnh đạo các ngân hàng lớn được triệu tập tới Fed New York để tìm cách xử lý Lehman trước giờ mở cửa thứ Hai.'],
      ['HP', '12/9', 'Theo báo chí Mỹ, Bộ trưởng Paulson không muốn dùng tiền nhà nước để bảo lãnh cho Lehman, khác với vụ Bear Stearns hồi tháng 3.'],
    ], tip: 'Bạn có thể mua, bán hoặc bán khống. Thị trường chưa hoảng loạn hẳn nên lệnh của bạn chưa làm giá lệch nhiều.' },
    { title: 'Thứ Hai đen: Lehman phá sản', news: [
      ['DF', '15/9', 'Lehman Brothers nộp đơn phá sản theo Chương 11 với khoảng 639 tỷ USD tài sản, vụ phá sản lớn nhất lịch sử nước Mỹ.'],
      ['KL', '14/9', 'Bank of America đồng ý mua Merrill Lynch với giá khoảng 50 tỷ USD, ngay trong cuối tuần Lehman sụp.'],
      ['HP', '15/9', 'Bộ Tài chính và Fed không bơm tiền nhà nước để cứu Lehman.'],
      ['TT', '15/9', 'Tối 15/9, các hãng xếp hạng hạ bậc tín nhiệm AIG, buộc AIG phải ký quỹ thêm hàng chục tỷ USD cho các hợp đồng CDS đã bán. Dow Jones mất 504 điểm.'],
    ], tip: 'Lehman đã phá sản: bạn chỉ có thể đóng vị thế Lehman, không mở thêm.' },
    { title: 'AIG được cứu, quỹ tiền tệ "vỡ giá"', news: [
      ['BB', '16/9', 'Fed cho AIG vay 85 tỷ USD, đổi lại nhà nước nắm khoảng 79,9% cổ phần. Cổ đông AIG gần như bị xoá sạch phần sở hữu.'],
      ['TT', '16/9', 'Quỹ thị trường tiền tệ Reserve Primary Fund giảm giá trị xuống dưới 1 USD một chứng chỉ vì giữ giấy nợ của Lehman. Nhà đầu tư đổ xô rút tiền khỏi các quỹ tiền tệ.'],
      ['EL', '17/9', 'Edward Liddy, cựu CEO Allstate, được chọn thay Robert Willumstad điều hành AIG.'],
      ['TT', '17/9', 'Giá vàng tăng hơn 70 USD một ounce trong một ngày khi tiền chạy khỏi tài sản rủi ro.'],
    ], tip: 'Mức hoảng loạn rất cao: thị trường mỏng, một lệnh lớn làm giá lệch mạnh hơn bình thường.' },
    { title: 'Cấm bán khống và cú bỏ phiếu 777 điểm', ban: true, news: [
      ['SEC', '19/9', 'SEC tạm cấm bán khống gần 800 cổ phiếu tài chính, đến hết ngày 8/10.'],
      ['HP', '20/9', 'Paulson gửi Quốc hội đề xuất gói 700 tỷ USD để mua tài sản xấu từ các ngân hàng.'],
      ['LB', '21/9', 'Goldman Sachs và Morgan Stanley chuyển thành công ty mẹ ngân hàng để được Fed giám sát và hỗ trợ thanh khoản.'],
      ['WB', '23/9', 'Berkshire Hathaway của Warren Buffett đầu tư 5 tỷ USD vào cổ phiếu ưu đãi của Goldman Sachs, cổ tức 10% một năm.'],
      ['JD', '25/9', 'JPMorgan Chase mua mảng ngân hàng của Washington Mutual từ cơ quan bảo hiểm tiền gửi FDIC với giá 1,9 tỷ USD.'],
      ['QH', '29/9', 'Hạ viện bác gói cứu trợ với 228 phiếu chống, 205 phiếu thuận. Dow Jones mất 777 điểm, S&P 500 mất 8,8% trong ngày.'],
    ], tip: 'Lệnh cấm của SEC: phiên này bạn không thể mở hay tăng vị thế bán khống cổ phiếu tài chính (LEH, AIG, GS, JPM). Vẫn được mua lại để đóng vị thế bán khống.' },
    { title: 'Tuần tệ nhất', news: [
      ['GB', '3/10', 'Quốc hội thông qua lần hai, Tổng thống George W. Bush ký luật lập chương trình TARP 700 tỷ USD.'],
      ['BB', '8/10', 'Fed cùng ECB, Ngân hàng Anh và nhiều ngân hàng trung ương khác đồng loạt hạ lãi suất 0,5 điểm phần trăm.'],
      ['SEC', '8/10', 'Lệnh cấm bán khống cổ phiếu tài chính hết hạn.'],
      ['TT', '10/10', 'S&P 500 mất khoảng 18% trong tuần 6–10/10, một trong những tuần tệ nhất lịch sử.'],
    ], tip: 'Thị trường hoảng loạn nhất từ đầu màn chơi. Bán tháo lúc này vừa khớp giá xấu, vừa đẩy giá xuống thêm.' },
    { title: 'Phiên tăng mạnh nhất từ thập niên 1930', news: [
      ['TT', '12/10', 'Lãnh đạo các nước dùng đồng euro cam kết bảo lãnh nợ và bơm vốn cho ngân hàng.'],
      ['HP', '13/10', 'Paulson mời lãnh đạo 9 ngân hàng lớn, trong đó có Goldman Sachs và JPMorgan, đến Bộ Tài chính. Ngày 14/10, kế hoạch nhà nước mua cổ phần ngân hàng trị giá 250 tỷ USD được công bố.'],
      ['TT', '13/10', 'S&P 500 tăng 11,6% trong một phiên.'],
    ], tip: 'Sau phiên tăng vọt, mức hoảng loạn tạm hạ: lệnh của bạn ít làm lệch giá hơn.' },
    { title: 'Đáy chưa phải là đáy', news: [
      ['WB', '16/10', 'Warren Buffett viết bài "Buy American. I Am." trên New York Times, cho biết ông đang mua cổ phiếu Mỹ cho tài khoản cá nhân.'],
      ['BB', '10/11', 'Gói hỗ trợ AIG được cơ cấu lại, nâng tổng số tiền nhà nước cam kết lên khoảng 150 tỷ USD.'],
      ['QH', '18/11', 'Lãnh đạo ba hãng xe lớn ở Detroit điều trần trước Quốc hội để xin hỗ trợ.'],
      ['TT', '20/11', 'S&P 500 đóng cửa 752,44 điểm, thấp nhất kể từ năm 1997.'],
    ], tip: 'Phiên tiếp theo kéo dài gần 4 tháng, đến tháng 3/2009.' },
    { title: 'Đáy của cơn bão', news: [
      ['BB', '16/12/2008', 'Fed hạ lãi suất về 0–0,25%, mức thấp nhất lịch sử.'],
      ['OB', '17/2/2009', 'Tổng thống Barack Obama ký gói kích thích kinh tế 787 tỷ USD.'],
      ['EL', '2/3/2009', 'AIG báo lỗ khoảng 61,7 tỷ USD trong quý 4/2008, khoản lỗ một quý lớn nhất lịch sử doanh nghiệp Mỹ. Nhà nước bơm thêm hỗ trợ.'],
      ['TT', '9/3/2009', 'S&P 500 đóng cửa 676,53 điểm, mất khoảng 57% so với đỉnh tháng 10/2007.'],
    ], tip: 'Phiên cuối. Vị thế bạn còn giữ sẽ được tính theo giá ngày 31/12/2009.' },
  ];
  // một dòng kể lại chuyện đã xảy ra giữa hai phiên (theo phiên mới)
  const AFTER = [
    '',
    'Cuối tuần 13–14/9, cả Barclays lẫn Bank of America đều không mua Lehman. Không có bảo lãnh của nhà nước, Lehman nộp đơn phá sản sáng thứ Hai.',
    'Chỉ một ngày sau khi để Lehman đổ, Fed cứu AIG. Lý do được đưa ra: AIG nối với quá nhiều ngân hàng qua các hợp đồng CDS, AIG đổ thì cả hệ thống đổ theo.',
    'Ba tuần dồn dập: cấm bán khống, Goldman và Morgan Stanley đổi mô hình, Buffett bỏ tiền vào Goldman, rồi Hạ viện bác gói cứu trợ.',
    'Gói TARP đã thành luật, các ngân hàng trung ương cùng hạ lãi suất, nhưng thị trường vẫn rơi suốt một tuần.',
    'Châu Âu và Mỹ chuyển sang bơm thẳng vốn vào ngân hàng. Thị trường bật lên mạnh nhất trong nhiều thập kỷ.',
    'Cú bật không kéo dài. Suy thoái lan sang kinh tế thật: công ty ô tô, việc làm, bất động sản.',
    'Bốn tháng nữa trôi qua. Lãi suất về 0, gói kích thích được ký, nhưng thị trường chạm đáy vào ngày 9/3/2009.',
    'Từ đáy 9/3/2009, S&P 500 tăng khoảng 65% đến cuối năm 2009. Ai bán tháo ở đáy đã lỡ cú hồi này.',
  ];

  const GLOSS = {
    'bán khống': 'Vay cổ phiếu để bán trước, sau này mua lại trả. Giá giảm thì lãi, giá tăng thì lỗ, và về lý thuyết lỗ không có giới hạn.',
    'đòn bẩy': 'Dùng tiền vay để giữ vị thế lớn hơn số vốn mình có. Ở đây bạn được giữ tổng vị thế tối đa gấp 2 lần vốn.',
    'gọi ký quỹ': 'Khi vốn của bạn tụt dưới 30% tổng vị thế, bên môi giới buộc bạn bán bớt ngay, ở giá xấu, để thu hồi tiền cho vay.',
    'rủi ro đối tác': 'Rủi ro bên giữ tiền hay làm ăn với bạn đổ vỡ. Năm 2008, nhiều quỹ để tài sản ở Lehman bị kẹt tiền nhiều năm.',
    'độ sâu thị trường': 'Thị trường hấp thụ được bao nhiêu tiền mà giá không chạy. Cổ phiếu đang sụp như Lehman, AIG rất "mỏng": một lệnh lớn đủ đẩy giá đi xa.',
  };

  /* ---------- Trạng thái ---------- */
  function blank() {
    return { step: 'intro', t: 0, broker: null, cash: START, q: {}, dev: {}, ord: {}, frozen: 0, hist: [{ t: 0, E: START, B: START }], log: [], flags: {}, mc: 0, last: null, err: [], bust: false, done: false, nOrd: 0, levSum: 0 };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const P = (w, a, i) => { i = i == null ? w.t : i; return PX[a][i] * (i >= N ? 1 : (w.dev[a] || 1)); };
  const val = (w, a, i) => (w.q[a] || 0) * P(w, a, i);
  const equity = (w, i) => w.cash + ASSETS.reduce((s, x) => s + val(w, x.id, i), 0);
  const gross = (w, i) => ASSETS.reduce((s, x) => s + Math.abs(val(w, x.id, i)), 0);
  const bench = (i) => START * PX.spx[i] / PX.spx[0];
  const r1 = (v) => Math.round(v);

  /* ---------- Định dạng ---------- */
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (v) => { const s = v < 0 ? '−' : ''; v = Math.abs(v); return v >= 1000 ? `${s}${nf(v / 1000, 2)} tỷ USD` : `${s}${nf(v)} triệu USD`; };
  const sm = (v) => { const s = v < 0 ? '−' : v > 0 ? '+' : ''; v = Math.abs(v); return v >= 1000 ? `${s}${nf(v / 1000, 2)} tỷ` : `${s}${nf(v)} tr`; };
  const pct = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v) * 100, d)}%`;
  const price = (a, p) => (a === 'spx' ? nf(p, 2) : a === 'gold' ? `${nf(p, 0)} USD` : `${nf(p, 2)} USD`);
  const cls = (v) => (v > 0.0005 ? 'up' : v < -0.0005 ? 'down' : '');

  /* ---------- Kiểm tra lệnh ---------- */
  function check(w) {
    const errs = [];
    let G2 = 0;
    const G1 = gross(w);
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0, cur = val(w, a), nxt = cur + d;
      if (d && a === 'leh' && w.t >= 1 && !(Math.abs(nxt) <= Math.abs(cur) + 0.5 && cur * nxt >= -0.5)) errs.push('Lehman đã phá sản: bạn chỉ có thể đóng vị thế Lehman, không mở thêm.');
      if (d < 0 && SESS[w.t] && SESS[w.t].ban && x.fin && nxt < Math.min(0, cur) - 0.5) errs.push(`Lệnh cấm của SEC: không được mở hay tăng bán khống ${x.name} trong phiên này.`);
      G2 += Math.abs(nxt);
    }
    const E = equity(w);
    if (G2 > 2 * E + 0.5 && G2 > G1 + 0.5) errs.push(`Tổng vị thế sau lệnh là ${money(G2)}, vượt hạn mức đòn bẩy 2 lần vốn (${money(2 * Math.max(E, 0))}). Hãy giảm bớt lệnh.`);
    return errs;
  }
  function impactOf(w, a, d) { return clamp((d / A[a].depth / 100) * (1 + PANIC[w.t]), -0.15, 0.15); }

  /* ---------- Khớp lệnh, chuyển phiên ---------- */
  function commit(w) {
    const errs = check(w);
    w.err = errs;
    if (errs.length) return;
    const t = w.t, imp = {}, orders = [];
    let sellFin = 0;
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0;
      if (!d) continue;
      const cur0 = val(w, a);
      const p = P(w, a), i0 = impactOf(w, a, d), fill = p * (1 + i0 / 2);
      w.q[a] = (w.q[a] || 0) + d / fill;
      if (Math.abs(w.q[a] * p) < 0.5) w.q[a] = 0;
      w.cash -= d + Math.abs(d) * 0.001;
      imp[a] = (imp[a] || 0) + i0;
      orders.push({ a, d, imp: i0, slip: Math.abs(d) * Math.abs(i0) / 2 });
      if (x.fin && d < 0) sellFin += -d;
      w.nOrd++;
      // hành vi
      if (x.fin && d > 0 && cur0 >= -0.5 && (t === 1 || t === 2 || t === 4)) w.flags.knife = 1;
      if (a === 'leh' && d < 0 && t === 0) w.flags.shortLeh = 1;
      if (a === 'aig' && d < 0 && t <= 1) w.flags.shortAig = 1;
      if (t === 7 && d > 0 && a !== 'gold') w.flags.bottomBuy = 1;
      if (t === 7 && d < 0 && a !== 'gold' && val(w, a) >= -0.5) w.flags.bottomSell = 1;
      if (t === 4 && d < 0 && a !== 'gold' && (w.q[a] || 0) >= 0) w.flags.panicSell = 1;
      if (a === 'gold' && d > 0 && t <= 1) w.flags.gold = 1;
      if ((a === 'gs' && d > 0 && t === 3)) w.flags.followBuffett = 1;
    }
    if (sellFin > 100) {
      const s = -((sellFin - 100) / 1500 / 100) * (1 + PANIC[t]);
      imp.spx = (imp.spx || 0) + s;
      orders.push({ a: 'spx', spill: true, imp: s, d: 0 });
    }
    const E0 = equity(w), G0 = gross(w);
    w.levSum += E0 > 0 ? G0 / E0 : 2;
    if (G0 > 1.6 * E0) w.flags.lever = 1;
    const v0 = Object.fromEntries(ASSETS.map((x) => [x.id, val(w, x.id)]));
    const dev0 = { ...w.dev };
    // chuyển sang phiên mới: độ lệch phai một nửa, cộng thêm tác động lệnh vừa khớp
    w.t = t + 1;
    for (const x of ASSETS) w.dev[x.id] = w.t >= N ? 1 : clamp(1 + ((w.dev[x.id] || 1) - 1) * 0.5 + (imp[x.id] || 0), 0.7, 1.3);
    const pnl = ASSETS.map((x) => ({ a: x.id, v0: v0[x.id], v1: val(w, x.id), p0: PX[x.id][t] * (dev0[x.id] || 1), p1: P(w, x.id), real: PX[x.id][w.t], dev: w.dev[x.id] })).filter((r) => Math.abs(r.v0) > 0.5 || Math.abs(r.v1) > 0.5);
    const ev = [];
    // rủi ro đối tác: môi giới Lehman
    if (w.broker === 'leh' && w.t === 1) {
      const fz = Math.max(0, equity(w)) * 0.4;
      w.frozen = fz; w.cash -= fz;
      ev.push({ k: 'frozen', v: fz });
    }
    let E = equity(w);
    const Gr = gross(w);
    if (E <= 0) { w.bust = true; ev.push({ k: 'bust', v: E }); }
    else if (Gr > 0 && E < 0.3 * Gr) {
      const f = (1.2 * E) / Gr;
      let pen = 0;
      for (const x of ASSETS) {
        const v = val(w, x.id), cv = v * (1 - f);
        w.cash += cv - Math.abs(cv) * 0.03; pen += Math.abs(cv) * 0.03;
        w.q[x.id] = (w.q[x.id] || 0) * f;
      }
      w.mc++;
      ev.push({ k: 'mc', v: Gr * (1 - f), pen });
      E = equity(w);
    }
    w.hist.push({ t: w.t, E: E + (w.frozen && w.t >= N ? 0 : 0), B: bench(w.t) });
    w.last = { t, orders, pnl, ev, E0, E1: E };
    w.log.push({ t, orders: orders.map((o) => ({ a: o.a, d: o.d, imp: o.imp, spill: !!o.spill })) });
    w.ord = {}; w.err = [];
    w.step = 'after';
  }

  function finish(w) {
    if (w.done) return;
    w.done = true;
    if (w.frozen > 0) { w.back = w.frozen * 0.7; w.cash += w.back; }
    const h = w.hist[w.hist.length - 1];
    h.E = w.bust ? Math.min(0, equity(w)) : equity(w);
  }

  /* ---------- Giao diện ---------- */
  const av = (k, h) => { const p = PEOPLE[k]; return `<span class="sav" style="background:${p.c}" aria-hidden="true">${h.esc(ini(k))}</span>`; };
  const dot = (x) => `<i class="wdot" style="background:${x.color}" aria-hidden="true"></i>`;
  const glossBox = (h) => `<details class="more"><summary>Thuật ngữ trong màn này</summary><dl class="small">${Object.entries(GLOSS).map(([k, v]) => `<dt><b>${h.esc(k)}</b></dt><dd style="margin:0 0 6px">${h.esc(v)}</dd>`).join('')}</dl></details>`;
  const hud = (w, h) => `<div class="hud schud"><span class="ttl">Giả định · Phố Wall 2008${w.step === 'trade' || w.step === 'after' ? ` · Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : ''}</span><span class="row" style="gap:6px"><button class="btn small ghost" data-act="go" data-to="lobby" title="Tiến trình được lưu">← Về sảnh</button></span></div>`;

  function vIntro(w, h) {
    const b = (id, t1, t2) => `<button class="sopt${w.broker === id ? ' on' : ''}" data-act="Zbroker" data-b="${id}" aria-pressed="${w.broker === id}"><b>${t1}</b><small>${t2}</small></button>`;
    return `<div class="paper sc">
      <span class="tag hist">Giả định · Màn 01</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">Phố Wall 2008 · Giao dịch trong cơn bão</h2>
      <p>Bạn là nhà quản lý <b>Quỹ Planora Capital</b>, một quỹ đầu tư hư cấu ở New York với <b>2 tỷ USD</b> tiền của khách hàng. Hôm nay là thứ Sáu, 12/9/2008. Trong 8 phiên tới, kéo dài đến tháng 3/2009, bạn sẽ mua, bán, bán khống cổ phiếu Lehman, AIG, Goldman Sachs, JPMorgan, quỹ chỉ số S&amp;P 500 và vàng.</p>
      <div class="cards">
        <div class="cc"><b>Tin tức là thật</b><p class="small">Paulson, Bernanke, Fuld, Buffett, Dimon… chỉ làm và nói những gì họ đã làm và nói ngoài đời. Giá S&amp;P 500 là giá đóng cửa thật, các giá khác làm tròn, gần đúng.</p></div>
        <div class="cc"><b>Lệnh của bạn là giả định</b><p class="small">Quỹ của bạn đủ lớn để làm giá lệch. Lệnh càng lớn, cổ phiếu càng mỏng, thị trường càng hoảng thì giá càng lệch khỏi lịch sử. Mọi độ lệch đều gắn nhãn <span class="tag sim">giả định</span>.</p></div>
        <div class="cc"><b>Luật chơi</b><p class="small">Tổng vị thế tối đa gấp 2 lần vốn. Vốn tụt dưới 30% tổng vị thế thì bị gọi ký quỹ và buộc bán. Vốn về 0 là quỹ phá sản. Mỗi lệnh mất phí 0,1%.</p></div>
      </div>
      <h3>Trước khi bắt đầu: chọn bên môi giới giữ tài sản của quỹ</h3>
      <p class="small">Bên môi giới (prime broker) giữ tiền, cổ phiếu và cho quỹ vay để giao dịch. Hai bên chào phí như nhau.</p>
      <div class="sopts two">${b('leh', 'Lehman Brothers', 'Quan hệ lâu năm, chi nhánh London cho vay cổ phiếu để bán khống rất dễ.')}${b('gs', 'Goldman Sachs', 'Uy tín, nhưng thủ tục chặt và soát rủi ro kỹ.')}</div>
      ${glossBox(h)}
      <p class="small muted">Quỹ và người quản lý quỹ là hư cấu. Đây là trò chơi học tập, không phải lời khuyên đầu tư.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn primary" data-act="Zstart" ${w.broker ? '' : 'disabled'}>Mở cửa phiên 12/9/2008</button></div></div>`;
  }

  function risk(w, h, withOrd) {
    let E = equity(w), Gr = gross(w);
    if (withOrd) Gr = ASSETS.reduce((s, x) => s + Math.abs(val(w, x.id) + (w.ord[x.id] || 0)), 0);
    const lev = E > 0 ? Gr / E : 0, room = E > 0 ? E / (Gr || 1) : 0;
    const bad = Gr > 0 && E < 0.4 * Gr;
    return `<div class="wrisk${bad ? ' bad' : ''}">
      <div class="sg"><small>Vốn của quỹ</small><b>${money(E)}</b><small>${pct(E / START - 1)} so với ban đầu</small></div>
      <div class="sg"><small>Tiền mặt${w.cash < 0 ? ' (đang vay)' : ''}</small><b>${money(w.cash)}</b>${w.frozen > 0 ? `<small>Kẹt ở Lehman: ${money(w.frozen)}</small>` : '<small>&nbsp;</small>'}</div>
      <div class="sg"><small>Đòn bẩy${withOrd ? ' sau lệnh' : ''}</small><b>${nf(lev, 2)}×</b><small>tối đa 2×, gọi ký quỹ khi vốn &lt; 30%</small></div>
      <div class="sbar" style="grid-column:1/-1"><span>Vốn trên tổng vị thế</span><i><b style="width:${clamp(room * 100, 0, 100)}%;background:${room < 0.4 ? 'var(--down)' : 'var(--act-l)'}"></b><span class="wline" style="left:30%" title="Mức gọi ký quỹ"></span></i><em>${Gr > 0 ? (room >= 1 ? '≥100%' : nf(room * 100, 0) + '%') : '—'}</em></div>
    </div>`;
  }

  function vTrade(w, h) {
    const S = SESS[w.t];
    const news = `<ul class="wnews">${S.news.map(([k, d, tx]) => `<li>${av(k, h)}<div><b>${h.esc(PEOPLE[k].n)}</b> <small>${h.esc(PEOPLE[k].r)} · ${h.esc(d)}</small><p>${h.esc(tx)}</p></div></li>`).join('')}</ul>`;
    const rows = ASSETS.map((x) => {
      const a = x.id, p = P(w, a), prev = w.t ? P(w, a, w.t - 1) : null;
      const real = PX[a][w.t], dv = (w.dev[a] || 1) - 1;
      const v = val(w, a), d = w.ord[a] || 0;
      const lehDead = a === 'leh' && w.t >= 1;
      const banned = S.ban && x.fin;
      const est = d ? impactOf(w, a, d) : 0;
      const ctl = (v2, lab) => `<button class="btn small" data-act="Zord" data-a="${a}" data-v="${v2}" ${lehDead && (v2 > 0 ? v >= -0.5 : v <= 0.5) ? 'disabled' : ''}>${lab}</button>`;
      return `<div class="wo${d ? ' has' : ''}">
        <div class="wn">${dot(x)}<div><b>${h.esc(x.name)}</b> <small class="muted">${h.esc(x.tk)}</small><small>${h.esc(x.sub)}${lehDead ? ' · đã phá sản' : ''}${banned ? ' · cấm bán khống' : ''}</small></div></div>
        <div class="wp"><b>${price(a, p)}</b>${prev ? `<small class="${cls(p / prev - 1)}">${pct(p / prev - 1)} so với phiên trước</small>` : '<small>&nbsp;</small>'}${Math.abs(dv) > 0.0005 ? `<small class="tag sim" title="Giá lịch sử: ${price(a, real)}">giả định ${pct(dv)} so với lịch sử</small>` : ''}</div>
        <div class="wv"><small>Vị thế</small><b class="${v < -0.5 ? 'down' : ''}">${Math.abs(v) < 0.5 ? '—' : (v < 0 ? 'Bán khống ' : 'Mua ') + money(Math.abs(v))}</b></div>
        <div class="wctl">${ctl(-200, '−200')}${ctl(-50, '−50')}<span class="wamt${d > 0 ? ' up' : d < 0 ? ' down' : ''}" aria-live="polite">${d ? (d > 0 ? 'Mua ' : 'Bán ') + nf(Math.abs(d)) + ' tr' : 'Không đặt lệnh'}${d ? `<small>giá lệch khoảng ${pct(est)} <em>(giả định)</em></small>` : ''}</span>${ctl(50, '+50')}${ctl(200, '+200')}${Math.abs(v) > 0.5 ? `<button class="btn small ghost" data-act="Zclose" data-a="${a}">Đóng</button>` : ''}</div>
      </div>`;
    }).join('');
    const nOrd = Object.values(w.ord).filter(Boolean).length;
    const errs = w.err && w.err.length ? `<div class="note warn" role="alert">${w.err.map((e) => `<p style="margin:2px 0">${h.esc(e)}</p>`).join('')}</div>` : '';
    return `<div class="wall">
      <section class="paper sc wcol">
        <div class="tick"><b>Phiên ${w.t + 1}/${N}</b><span>${h.esc(DATES[w.t])}</span></div>
        <h2 id="h" tabindex="-1" style="margin:6px 0">${h.esc(S.title)}</h2>
        ${news}
        <p class="small sin">${h.esc(S.tip)}</p>
        ${glossBox(h)}
      </section>
      <section class="paper sc wcol">
        <h3 style="margin-top:0">Bảng giá và lệnh của bạn</h3>
        <p class="small muted" style="margin:0 0 6px">Đơn vị lệnh: triệu USD. Bấm + để mua, − để bán (bán khi không có cổ phiếu là bán khống). Lệnh khớp ở giá đóng cửa ${h.esc(DATES[w.t])}.</p>
        <div class="wb">${rows}</div>
        ${risk(w, h, nOrd > 0)}
        ${errs}
        <div class="row end" style="margin-top:10px">${nOrd ? '<button class="btn ghost small" data-act="Zclear">Xoá các lệnh</button>' : ''}<button class="btn primary" data-act="Zcommit">${nOrd ? `Khớp ${nOrd} lệnh và` : 'Không giao dịch,'} sang ${w.t + 1 < N ? 'phiên ' + h.esc(DATES[w.t + 1]) : 'cuối năm 2009'}</button></div>
      </section></div>`;
  }

  function vAfter(w, h) {
    const L = w.last;
    const E1 = equity(w), dE = L ? E1 - L.E0 : 0;
    const pnl = L.pnl.length ? `<table class="calc small"><thead><tr><th>Tài sản</th><th>Giá ${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</th><th>Lãi/lỗ</th></tr></thead><tbody>${L.pnl.map((r) => `<tr><td>${dot(A[r.a])}${h.esc(A[r.a].name)}${r.v0 < 0 ? ' <small>(bán khống)</small>' : ''}</td><td>${price(r.a, r.p0)} → ${price(r.a, r.p1)}${Math.abs(r.dev - 1) > 0.0005 ? ` <small class="tag sim">giả định ${pct(r.dev - 1)}</small>` : ''}</td><td class="${cls(r.v1 - r.v0)}"><b>${sm(r.v1 - r.v0)}</b></td></tr>`).join('')}</tbody></table>` : '<p class="small">Bạn không giữ vị thế nào trong giai đoạn này, tiền mặt đứng yên.</p>';
    const ords = L.orders.filter((o) => !o.spill);
    const spill = L.orders.find((o) => o.spill);
    const imp = ords.length ? `<div class="sreal"><b>Lệnh của bạn đã làm gì với thị trường <span class="tag sim">giả định</span></b><ul class="srip">${ords.map((o) => `<li><span class="sto">${o.d > 0 ? 'Mua' : 'Bán'} ${nf(Math.abs(o.d))} tr ${h.esc(A[o.a].name)}</span>đẩy giá ${o.imp > 0 ? 'lên' : 'xuống'} khoảng ${nf(Math.abs(o.imp) * 100, 1)}%. Bạn khớp ở giá kém hơn, mất khoảng ${nf(o.slip, 1)} tr vì chính lệnh của mình.</li>`).join('')}${spill ? `<li><span class="sto">Bán tháo cổ phiếu tài chính</span>kéo cả S&amp;P 500 xuống thêm khoảng ${nf(Math.abs(spill.imp) * 100, 2)}%: nhà đầu tư khác thấy bạn bán và bán theo.</li>` : ''}</ul><p class="small" style="margin:4px 0 0">${w.t < N ? 'Độ lệch này phai dần một nửa mỗi phiên. Lehman, AIG mỏng nên dễ lệch nhất, S&amp;P 500 sâu nên gần như không nhúc nhích.' : 'Đến cuối năm 2009, giá đã trở về đúng lịch sử.'}</p></div>` : '';
    const ev = L.ev.map((e) => e.k === 'frozen'
      ? `<div class="note warn"><b>Tài khoản ở Lehman bị phong toả.</b> Khi Lehman phá sản, tài sản quỹ gửi ở chi nhánh London bị kẹt lại trong thủ tục phá sản. ${money(e.v)} (40% vốn) không dùng được nữa cho tới cuối màn. Ngoài đời, nhiều quỹ gặp đúng cảnh này và mất nhiều năm mới lấy lại được tiền. Phần trăm bị kẹt và thu hồi trong màn chơi là <span class="tag sim">giả định</span>.</div>`
      : e.k === 'mc' ? `<div class="note warn"><b>Gọi ký quỹ!</b> Vốn tụt dưới 30% tổng vị thế. Bên môi giới buộc bán ${money(e.v)} vị thế ngay lập tức, phạt trượt giá ${money(e.pen)}.</div>`
        : `<div class="note warn"><b>Quỹ phá sản.</b> Vốn của quỹ đã về ${money(e.v)}. Bên môi giới thanh lý toàn bộ tài khoản.</div>`).join('');
    return `<div class="paper sc">
      <div class="tick"><b>Kết thúc giai đoạn</b><span>${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</span></div>
      <h2 id="h" tabindex="-1" style="margin:6px 0">Vốn quỹ: ${money(E1)} <small class="${cls(dE)}">(${sm(dE)})</small></h2>
      <p>${h.esc(AFTER[w.t])}</p>
      ${ev}
      ${pnl}
      ${imp}
      <p class="small muted">Cùng lúc, nếu chỉ mua và giữ quỹ S&amp;P 500 từ 12/9/2008, 2 tỷ USD sẽ còn ${money(bench(w.t))}.</p>
      <div class="row end"><button class="btn primary" data-act="Znext">${w.bust || w.t >= N ? 'Xem kết quả' : `Vào phiên ${w.t + 1}/${N} · ${h.esc(DATES[w.t])}`}</button></div></div>`;
  }

  function verdict(w) {
    const E = w.hist[w.hist.length - 1].E, B = bench(N);
    if (w.bust) return { t: 'Quỹ phá sản', x: 'Đòn bẩy và thị trường đi ngược chiều đã xoá sạch vốn của quỹ. Đây là cách nhiều quỹ phòng hộ thật đã biến mất năm 2008.' };
    if (E >= START * 1.15) return { t: 'Thắng cơn bão', x: 'Quỹ của bạn kết thúc với nhiều tiền hơn lúc bắt đầu, trong khi phần lớn nhà đầu tư thua lỗ nặng.' };
    if (E >= START * 0.97) return { t: 'Giữ được vốn', x: 'Bạn đi qua cuộc khủng hoảng tệ nhất kể từ thập niên 1930 mà gần như không mất tiền. Khách hàng của quỹ sẽ nhớ điều này.' };
    if (E >= B) return { t: 'Thua thị trường ít hơn', x: 'Quỹ vẫn lỗ, nhưng lỗ ít hơn người chỉ mua và giữ S&P 500.' };
    return { t: 'Bị cơn bão cuốn đi', x: 'Quỹ lỗ nhiều hơn cả người chỉ mua và giữ S&P 500. Giao dịch nhiều trong hoảng loạn thường tốn kém hơn ta tưởng.' };
  }

  function lessons(w) {
    const f = w.flags, out = [];
    if (f.shortLeh) out.push(['Bán khống Lehman trước phá sản', 'Bạn đặt cược Lehman sẽ sụp và đã đúng. Ngoài đời, nhà quản lý quỹ David Einhorn (Greenlight Capital) công khai nói mình bán khống Lehman từ tháng 5/2008, khi nhiều người còn chê ông.']);
    if (f.knife) out.push(['Bắt dao rơi', 'Bạn mua cổ phiếu tài chính khi chúng đang sụp. Giá "rẻ" so với hôm qua chưa chắc đã rẻ: AIG mất thêm khoảng 90% sau khi được cứu, vì nhà nước cứu công ty chứ không cứu cổ đông.']);
    if (f.followBuffett) out.push(['Mua cùng Buffett', 'Bạn mua Goldman sau khi Buffett bỏ tiền vào. Nhưng Buffett mua cổ phiếu ưu đãi có cổ tức 10% và quyền mua giá rẻ, điều nhà đầu tư thường không có. Cổ phiếu Goldman vẫn giảm hơn một nửa trước khi hồi.']);
    if (w.mc) out.push(['Bị gọi ký quỹ', `Bạn bị gọi ký quỹ ${w.mc} lần. Khi bị buộc bán, bạn không chọn được giá. Đòn bẩy biến một đợt giảm giá tạm thời thành khoản lỗ vĩnh viễn.`]);
    if (w.broker === 'leh') out.push(['Rủi ro đối tác', 'Chọn Lehman làm bên môi giới khiến một phần vốn bị kẹt dù bạn không hề mua cổ phiếu Lehman. Rủi ro không chỉ nằm ở thứ bạn mua, mà còn ở người giữ tiền cho bạn.']);
    if (f.panicSell) out.push(['Bán trong tuần tệ nhất', 'Bạn bán ra ngay sau tuần 6–10/10. Ba ngày sau, S&P 500 tăng 11,6% trong một phiên. Những ngày tăng mạnh nhất thường nằm sát những ngày giảm mạnh nhất.']);
    if (f.bottomSell) out.push(['Bán ở đáy', 'Bạn bán ra ngày 9/3/2009, đúng ngày thị trường chạm đáy. Sau đó S&P 500 tăng khoảng 65% đến cuối năm.']);
    if (f.bottomBuy) out.push(['Dám mua khi người khác sợ', 'Bạn mua vào ngày 9/3/2009, khi tin xấu dồn dập nhất. Không ai biết đó là đáy, nhưng định giá khi ấy đã rẻ hơn rất nhiều so với một năm trước.']);
    if (f.gold) out.push(['Phòng thủ bằng vàng', 'Bạn mua vàng sớm. Vàng không tránh được mọi cú rơi (giảm còn khoảng 750 USD tháng 11/2008) nhưng kết thúc năm 2009 ở mức cao kỷ lục lúc đó.']);
    if (f.lever) out.push(['Dùng đòn bẩy cao', 'Có phiên bạn dùng gần hết hạn mức 2 lần vốn. Lehman dùng đòn bẩy khoảng 30 lần: chỉ cần tài sản mất hơn 3% là vốn bị xoá sạch.']);
    if (!w.nOrd) out.push(['Không làm gì', 'Bạn giữ nguyên 2 tỷ USD tiền mặt suốt cơn bão. Giữ tiền mặt cũng là một quyết định, và năm 2008 đó là quyết định tốt hơn phần lớn các quỹ.']);
    if (!out.length) out.push(['Giao dịch thận trọng', 'Bạn giao dịch vừa phải, tránh được những cái bẫy lớn nhất của năm 2008: đòn bẩy cao, bán tháo và rủi ro đối tác.']);
    return out;
  }

  function vEnd(w, h) {
    const v = verdict(w), E = w.hist[w.hist.length - 1].E, B = bench(N);
    const pts = w.hist, W = 540, Hh = 190;
    const all = pts.flatMap((p) => [p.E, p.B]).concat([START]);
    const mx = Math.max(...all) * 1.05, mn = Math.min(0, ...all);
    const X = (i) => 46 + (i * (W - 66)) / N, Y = (x) => 14 + ((mx - x) * (Hh - 44)) / (mx - mn || 1);
    const ticks = [mn, START, mx / 1.05].filter((x, i, arr) => arr.indexOf(x) === i);
    const chart = `<svg viewBox="0 0 ${W} ${Hh}" class="send" role="img" aria-label="Vốn quỹ của bạn so với mua và giữ S&amp;P 500">
      ${ticks.map((x) => `<line x1="46" x2="${W - 20}" y1="${Y(x)}" y2="${Y(x)}" stroke="#cfc6b0"/><text x="40" y="${Y(x) + 4}" font-size="10" text-anchor="end" fill="#4f5d6a">${nf(x / 1000, 1)} tỷ</text>`).join('')}
      ${DATES.map((d, i) => (i % 2 === 0 || i === N ? `<text x="${X(i)}" y="${Hh - 8}" font-size="9.5" text-anchor="middle" fill="#4f5d6a">${h.esc(d.replace(/\/(20)?(\d\d)$/, '/$2'))}</text>` : '')).join('')}
      <polyline fill="none" stroke="#a3321d" stroke-width="2.5" stroke-dasharray="6 5" points="${pts.map((p) => `${X(p.t)},${Y(p.B)}`).join(' ')}"/>
      <polyline fill="none" stroke="#14675d" stroke-width="4" points="${pts.map((p) => `${X(p.t)},${Y(p.E)}`).join(' ')}"/></svg>
      <div class="legend"><span><i style="background:#14675d"></i>Vốn quỹ của bạn</span><span><i style="background:#a3321d"></i>Nếu chỉ mua và giữ S&amp;P 500</span></div>`;
    const people = [
      ['HP', 'Để Lehman phá sản, rồi đề xuất và triển khai TARP, bơm vốn trực tiếp vào ngân hàng từ tháng 10/2008.'],
      ['BB', 'Cho AIG vay 85 tỷ USD, hạ lãi suất về gần 0 và bắt đầu mua trái phiếu quy mô lớn.'],
      ['DF', 'Điều hành Lehman đến ngày phá sản. Cổ phiếu Lehman gần như về 0.'],
      ['JD', 'Mua Bear Stearns (3/2008) và Washington Mutual (9/2008); JPMorgan đi qua khủng hoảng mạnh hơn hầu hết đối thủ.'],
      ['WB', 'Đầu tư 5 tỷ USD vào Goldman Sachs (23/9/2008) và 3 tỷ USD vào General Electric (10/2008), công khai kêu gọi mua cổ phiếu Mỹ.'],
      ['EL', 'Nhận lương 1 USD một năm để điều hành AIG sau khi được nhà nước cứu.'],
    ];
    return `<div class="paper sc flip"><span class="tag hist">Kết quả của bạn</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(v.t)}</h2><p>${h.esc(v.x)}</p>
      <div class="sgs"><div class="sg"><small>Vốn cuối 31/12/2009</small><b>${money(E)}</b></div><div class="sg${E < START ? ' bad' : ''}"><small>So với ban đầu</small><b>${pct(E / START - 1)}</b></div><div class="sg"><small>Mua và giữ S&amp;P 500</small><b>${money(B)}</b></div><div class="sg"><small>Số lệnh · gọi ký quỹ</small><b>${w.nOrd} · ${w.mc}</b></div></div>
      ${w.back ? `<p class="small">Đã gồm ${money(w.back)} lấy lại được từ tài khoản bị kẹt ở Lehman (70% số bị kẹt, <span class="tag sim">giả định</span>).</p>` : ''}
      <div class="fig">${chart}</div>
      <h3>Bạn đã giao dịch thế nào</h3>
      <div class="sccast">${lessons(w).map(([t1, t2]) => `<div class="scc"><div><b>${h.esc(t1)}</b><p class="small" style="margin:2px 0 0">${h.esc(t2)}</p></div></div>`).join('')}</div>
      <div class="sreal"><b>Ngoài đời thật</b><p>S&amp;P 500 mất khoảng 57% từ đỉnh 10/2007 đến đáy 9/3/2009, rồi tăng khoảng 65% đến cuối năm 2009. Trong màn chơi, giá thị trường lệch theo lệnh của bạn, nhưng ngoài đời các sự kiện dưới đây đã xảy ra đúng như vậy.</p>
        <ul class="wnews">${people.map(([k, tx]) => `<li>${av(k, h)}<div><b>${h.esc(PEOPLE[k].n)}</b> <small>${h.esc(PEOPLE[k].r)}</small><p>${h.esc(tx)}</p></div></li>`).join('')}</ul></div>
      <div class="note"><b>Điều rút ra.</b> Trong khủng hoảng, thứ giết chết một quỹ hiếm khi là việc đoán sai hướng thị trường, mà là đòn bẩy, bị buộc bán ở giá xấu và tiền nằm ở nơi không an toàn. Và khi ai cũng bán cùng lúc, chính lệnh bán của bạn làm giá rơi thêm.</div>
      <p class="small muted">Quỹ Planora Capital là hư cấu. Độ lệch giá do lệnh của bạn và tỷ lệ tiền bị kẹt ở Lehman là giả định. Giá S&amp;P 500 là giá đóng cửa thật; giá cổ phiếu, vàng làm tròn, gần đúng.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn primary" data-act="Zreset">Chơi lại với chiến lược khác</button></div></div>`;
  }

  function view(store, h) {
    const w = store.wall || (store.wall = blank());
    return hud(w, h) + { intro: vIntro, trade: vTrade, after: vAfter, end: vEnd }[w.step](w, h);
  }

  const W = (store) => store.wall || (store.wall = blank());
  const act = {
    Zbroker: (store, d) => { const w = W(store); if (w.step === 'intro') w.broker = d.b === 'leh' ? 'leh' : 'gs'; },
    Zstart: (store) => { const w = W(store); if (!w.broker) return; w.step = 'trade'; },
    Zord: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; const n = r1((w.ord[d.a] || 0) + Number(d.v)); w.ord[d.a] = n; if (!n) delete w.ord[d.a]; w.err = []; },
    Zclose: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; const n = -val(w, d.a); if (Math.abs(n) < 0.5) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Zclear: (store) => { const w = W(store); w.ord = {}; w.err = []; },
    Zcommit: (store) => { const w = W(store); if (w.step === 'trade') commit(w); },
    Znext: (store) => { const w = W(store); if (w.step !== 'after') return; if (w.bust || w.t >= N) { finish(w); w.step = 'end'; } else w.step = 'trade'; },
    Zreset: (store) => { store.wall = blank(); },
  };

  G.scenario = {
    id: 'wall2008', title: 'Phố Wall 2008 · Giao dịch trong cơn bão', sub: 'Một quỹ 2 tỷ USD · Lehman, AIG, Goldman, JPMorgan',
    learn: 'bán khống, đòn bẩy, gọi ký quỹ, rủi ro đối tác, độ sâu thị trường',
    view, act, blank, ASSETS, PX, DATES, SESS, check, equity, gross,
    status: (store) => { const w = store.wall; return !w || w.step === 'intro' ? 'Chưa chơi' : w.step === 'end' ? 'Đã xong' : `Đang ở phiên ${Math.min(w.t + 1, N)}/${N} · ${DATES[w.t]}`; },
    started: (store) => !!(store.wall && store.wall.step !== 'intro'),
    key: (store) => (store.wall ? store.wall.step + store.wall.t : ''),
  };
})();
