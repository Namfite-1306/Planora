/* Planora · scenario-2008.js  (v0.7)
 * Chế độ GIẢ ĐỊNH · Màn 01 · Phố Wall 2008 · Giao dịch trong cơn bão.
 * Một người chơi xuyên suốt, giao dịch là lõi. Đầu màn chọn vai; mọi vai dùng chung giá lịch sử nhưng có luật riêng:
 *   hedge   Quỹ phòng hộ: bán khống, đòn bẩy 2 lần, chọn bên môi giới (Lehman có thể làm kẹt tiền).
 *   pension Quỹ hưu trí: không bán khống, không vay; thành viên rút tiền khi thị trường giảm, có thể buộc phải bán.
 *   retail  Nhà đầu tư cá nhân: vốn nhỏ, không bán khống, ký quỹ 1,5 lần; nhận tin chậm một phiên.
 *   ib      Bàn tự doanh ngân hàng đầu tư: đòn bẩy 4 lần, sau khi Lehman sụp bị cắt vốn vay qua đêm còn 2 lần.
 * Chơi xong một vai thì mở vai tiếp theo; kết quả các vai được so sánh trong một bảng.
 * "Bàn tin": trước mỗi phiên có vài lời đồn từ những người trong cuộc (hư cấu, ẩn danh), có tin đúng có tin nhiễu, phiên sau lật đáp án.
 * Nhân vật có thật chỉ xuất hiện qua việc làm và tuyên bố đã được ghi nhận công khai.
 * Phần giả định (có nhãn): lệnh lớn làm giá lệch khỏi lịch sử, độ lệch phai dần và giá cuối trở về lịch sử.
 * Giá S&P 500 là giá đóng cửa thật; giá cổ phiếu, vàng làm tròn, gần đúng.
 * Đơn vị tiền: triệu USD. Trạng thái: store.wall (lượt đang chơi), store.wallRes (kết quả từng vai).
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const N = 8; // số phiên giao dịch

  /* ---------- Vai ---------- */
  const ROLES = [
    { id: 'hedge', av: 'QP', c: '#14675d', name: 'Quỹ phòng hộ', org: 'Quỹ phòng hộ Planora Capital', start: 2000, steps: [50, 200], lev: 2, mm: 0.3, short: true, broker: true,
      brief: 'Bạn quản lý 2 tỷ USD của các nhà đầu tư giàu có. Được bán khống và vay để giữ vị thế gấp 2 lần vốn. Phải chọn bên môi giới giữ tài sản.',
      rules: ['Được bán khống', 'Đòn bẩy tối đa 2 lần vốn', 'Gọi ký quỹ khi vốn dưới 30% tổng vị thế', 'Chọn bên môi giới: Lehman hoặc Goldman'] },
    { id: 'pension', av: 'HT', c: '#1d6fa5', name: 'Quỹ hưu trí', org: 'Quỹ hưu trí giáo viên Planora', start: 5000, steps: [100, 500], lev: 1, mm: 0, short: false, redeem: true,
      init: { spx: 3000, jpm: 250, gs: 250, aig: 250 },
      brief: 'Bạn giữ 5 tỷ USD tiền hưu của giáo viên, đã đầu tư sẵn phần lớn vào cổ phiếu. Không được bán khống, không được vay. Thị trường giảm thì nhiều thành viên rút tiền và quỹ phải trả.',
      rules: ['Không được bán khống, không được vay', 'Danh mục có sẵn: 3 tỷ S&P 500 và cổ phiếu ngân hàng', 'Thị trường giảm mạnh thì thành viên rút tiền', 'Thiếu tiền mặt thì buộc bán, giá xấu'] },
    { id: 'retail', av: 'CN', c: '#b8860b', name: 'Nhà đầu tư cá nhân', org: 'Tài khoản của một kỹ sư 45 tuổi ở Ohio', start: 0.2, steps: [0.005, 0.02], lev: 1.5, mm: 0.4, short: false, slow: true,
      brief: 'Bạn có 200 nghìn USD dành dụm cho tuổi hưu, giao dịch qua một công ty chứng khoán trực tuyến. Lệnh của bạn quá nhỏ để làm giá nhúc nhích, và bạn đọc tin chậm hơn dân Phố Wall.',
      rules: ['Không được bán khống', 'Vay ký quỹ tối đa 1,5 lần vốn', 'Gọi ký quỹ khi vốn dưới 40% tổng vị thế', 'Nhận phần lớn tin tức chậm một phiên'] },
    { id: 'ib', av: 'TD', c: '#6b4fa0', name: 'Bàn tự doanh ngân hàng đầu tư', org: 'Bàn tự doanh của Planora Securities', start: 1000, steps: [100, 400], lev: 4, mm: 0.15, short: true, cut: true,
      brief: 'Bạn giao dịch bằng 1 tỷ USD vốn của ngân hàng, vay qua đêm để giữ vị thế gấp 4 lần. Khi các bên cho vay hoảng sợ, nguồn vay qua đêm có thể bị cắt.',
      rules: ['Được bán khống', 'Đòn bẩy tối đa 4 lần vốn', 'Sau khi Lehman sụp: chỉ còn vay được 2 lần, phần vượt bị buộc bán', 'Gọi ký quỹ khi vốn dưới 15% tổng vị thế'] },
  ];
  const RO = Object.fromEntries(ROLES.map((r) => [r.id, r]));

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
  const PANIC = [0.4, 1.2, 1.4, 1.3, 1.5, 0.6, 1.2, 1.3];

  /* ---------- Dữ liệu thật (js/data/real-wall2008.js, sinh bởi tools/fetch_wall2008.py) ----------
   * Lớp lịch sử: giá đóng cửa thật tại 9 mốc thay cho số làm tròn. Lớp giả định: độ sâu thị trường tính từ
   * giá trị giao dịch thật 20 phiên (adv), mức hoảng loạn tính từ chỉ số VIX thật của phiên. */
  const RW = G.REAL && G.REAL.wall2008;
  const RDATA = { on: false, adv: {}, vix: null, macro: null };
  if (RW && RW.px) {
    const good = (a) => Array.isArray(a) && a.length === 9 && a.every((v) => typeof v === 'number' && v >= 0);
    for (const k of Object.keys(PX)) if (good(RW.px[k])) PX[k] = RW.px[k].slice();
    if (RW.adv) for (const k of Object.keys(RW.adv)) if (Array.isArray(RW.adv[k]) && RW.adv[k].every((v) => v > 0)) RDATA.adv[k] = RW.adv[k];
    if (RW.macro && good(RW.macro.VIXCLS)) RDATA.vix = RW.macro.VIXCLS;
    RDATA.macro = RW.macro || null;
    RDATA.on = good(RW.px.spx) && good(RW.px.gs);
    RDATA.sources = (RW.meta && RW.meta.sources) || [];
    RDATA.generated = RW.meta && RW.meta.generated;
  }
  const ADV_K = 0.075; // triệu USD làm giá lệch 1% ≈ 7,5% giá trị giao dịch trung bình một phiên (giả định, đã hiệu chỉnh thô)

  /* ---------- Nhân vật có thật ---------- */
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
    ], tip: 'Mở đầu màn chơi. Thị trường chưa hoảng loạn hẳn nên lệnh của bạn chưa làm giá lệch nhiều.' },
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

  /* ---------- Bàn tin: lời đồn từ người trong cuộc (hư cấu, ẩn danh) ---------- */
  const DESKP = {
    CFO: { n: 'Giám đốc tài chính một ngân hàng vừa', c: '#2f5d8a' },
    XH: { n: 'Chuyên viên một hãng xếp hạng tín nhiệm', c: '#6a4a2a' },
    NB: { n: 'Phóng viên tài chính', c: '#4f5d6a' },
    GT: { n: 'Người gửi tiết kiệm', c: '#1f7a3a' },
    TR: { n: 'Trader ở sàn bên cạnh', c: '#a3321d' },
  };
  const DESK = [
    [['XH', 'Bên mình đang xem lại xếp hạng của AIG. Nếu bị hạ bậc, AIG sẽ phải ký quỹ thêm rất nhiều cho các hợp đồng CDS.', 1, 'Đúng. Riêng ngày 15/9 cổ phiếu AIG mất khoảng 60%, tối hôm đó AIG bị hạ bậc tín nhiệm.'],
     ['TR', 'Cuối tuần thế nào cũng có người mua Lehman, như JPMorgan mua Bear Stearns hồi tháng 3. Mua Lehman giá 3,65 USD là món hời.', 0, 'Nhiễu. Không có bảo lãnh của nhà nước, không ai mua Lehman. Thứ Hai Lehman phá sản.'],
     ['GT', 'Hàng xóm tôi rút hết tiền khỏi quỹ tiền tệ rồi, nghe nói quỹ đó giữ giấy nợ Lehman.', 1, 'Đúng. Ngày 16/9, Reserve Primary Fund "vỡ giá" vì giữ giấy nợ Lehman.']],
    [['CFO', 'Sáng nay không ngân hàng nào dám cho nhau vay qua đêm, lãi suất liên ngân hàng tăng vọt.', 1, 'Đúng. Ngày 16/9, lãi suất LIBOR qua đêm bằng USD tăng hơn gấp đôi. Thị trường tiếp tục giảm.'],
     ['NB', 'Nguồn tin của tôi nói nhà nước sẽ không cứu AIG, AIG sẽ phá sản trong tuần này.', 0, 'Nhiễu. Ngày 16/9 Fed cho AIG vay 85 tỷ USD. AIG không phá sản, dù cổ đông vẫn mất gần hết.'],
     ['TR', 'Tiền đang chạy khỏi cổ phiếu. Vàng sẽ là chỗ trú ẩn.', 1, 'Đúng. Vàng tăng hơn 70 USD riêng ngày 17/9.']],
    [['NB', 'Washington đang soạn một gói cứu trợ rất lớn. Thị trường sẽ bật lên và không quay lại đáy nữa.', 0, 'Nhiễu. Thị trường có bật lên ngày 18–19/9, rồi rơi mạnh ngày 29/9 khi Hạ viện bác gói cứu trợ.'],
     ['XH', 'Goldman và Morgan Stanley đang thiếu vốn ngắn hạn, phải tìm cách được Fed che chở.', 1, 'Đúng. Ngày 21/9, hai ngân hàng chuyển thành công ty mẹ ngân hàng để được Fed hỗ trợ.'],
     ['GT', 'Người ta bảo nhà nước sắp cấm bán khống cổ phiếu ngân hàng.', 1, 'Đúng. Ngày 19/9, SEC tạm cấm bán khống gần 800 cổ phiếu tài chính.']],
    [['TR', 'Hạ viện bác thì tuần sau bỏ phiếu lại thôi. Gói được thông qua là thị trường hồi ngay.', 0, 'Nhiễu. Gói được ký ngày 3/10, nhưng tuần sau đó S&P 500 vẫn mất khoảng 18%.'],
     ['CFO', 'Khách hàng doanh nghiệp đang rút tiền khỏi các ngân hàng yếu. Wachovia đang phải tìm người mua.', 1, 'Đúng. Wachovia phải bán mình, Wells Fargo công bố thương vụ ngày 3/10.'],
     ['NB', 'Châu Âu cũng bắt đầu phải cứu ngân hàng: Fortis, Dexia đều đang cần tiền.', 1, 'Đúng. Fortis và Dexia được các chính phủ châu Âu cứu cuối tháng 9. Khủng hoảng lan ra toàn cầu.']],
    [['XH', 'Sau một tuần mất 18%, nhiều quỹ đang bị buộc bán chứ không phải muốn bán. Khi lệnh ép bán cạn, giá có thể bật rất mạnh.', 1, 'Đúng. Ngày 13/10 S&P 500 tăng 11,6%.'],
     ['GT', 'Tôi sẽ bán hết cổ phiếu trong tài khoản hưu trí, chịu không nổi nữa.', 0, 'Nhiễu. Bán lúc này là bán ngay trước phiên tăng mạnh nhất nhiều thập kỷ.'],
     ['NB', 'Cuối tuần này các nước G7 họp, sẽ có kế hoạch chung.', 1, 'Đúng. Ngày 10/10, bộ trưởng tài chính G7 công bố kế hoạch hành động chung.']],
    [['TR', 'Tăng 11% một phiên nghĩa là đáy rồi, mua hết vào thôi.', 0, 'Nhiễu. Đến 20/11, S&P 500 rơi xuống 752 điểm, thấp hơn nhiều so với 13/10.'],
     ['CFO', 'Nợ xấu thẻ tín dụng và vay mua ô tô đang tăng nhanh. Suy thoái mới chỉ bắt đầu.', 1, 'Đúng. Ngày 1/12/2008, NBER xác nhận nước Mỹ đã vào suy thoái từ tháng 12/2007.'],
     ['XH', 'Các hãng xe Detroit có thể cạn tiền trước cuối năm.', 1, 'Đúng. Ngày 18–19/11, lãnh đạo ba hãng xe điều trần xin hỗ trợ trước Quốc hội.']],
    [['NB', 'Citigroup đang lung lay, có thể là cái tên tiếp theo phải được cứu.', 1, 'Đúng. Ngày 23/11 nhà nước Mỹ công bố gói hỗ trợ Citigroup. Cổ phiếu ngân hàng còn giảm tiếp đến tháng 3/2009.'],
     ['GT', 'Ngân hàng bảo lãi tiết kiệm sắp về gần 0.', 1, 'Đúng. Ngày 16/12, Fed hạ lãi suất về 0–0,25%.'],
     ['TR', 'Vàng đã rơi từ 900 về 750 USD, hết thời trú ẩn rồi.', 0, 'Nhiễu. Đến tháng 3/2009 vàng lên lại khoảng 920 USD.']],
    [['XH', 'Fed sắp kiểm tra sức chịu đựng của 19 ngân hàng lớn. Nếu kết quả không quá tệ, cổ phiếu ngân hàng sẽ hồi.', 1, 'Đúng. Kết quả công bố ngày 7/5/2009, cổ phiếu ngân hàng hồi mạnh trong năm 2009.'],
     ['NB', 'Vài nhà kinh tế cảnh báo S&P 500 còn có thể về 500 điểm.', 0, 'Nhiễu. Ngày 9/3/2009 là đáy. S&P 500 tăng khoảng 65% đến cuối năm.'],
     ['CFO', 'Tháng này ngân hàng tôi lần đầu có lãi trở lại.', 1, 'Đúng. Ngày 10/3/2009, tin Citigroup có lãi trong hai tháng đầu năm giúp thị trường bật tăng.']],
  ];

  const GLOSS = {
    'bán khống': 'Vay cổ phiếu để bán trước, sau này mua lại trả. Giá giảm thì lãi, giá tăng thì lỗ, và về lý thuyết lỗ không có giới hạn.',
    'đòn bẩy': 'Dùng tiền vay để giữ vị thế lớn hơn số vốn mình có. Lãi thì lãi nhiều, lỗ thì mất vốn rất nhanh.',
    'gọi ký quỹ': 'Khi vốn tụt dưới một tỷ lệ của tổng vị thế, bên cho vay buộc bạn bán bớt ngay, ở giá xấu, để thu hồi tiền.',
    'vay qua đêm (repo)': 'Ngân hàng đầu tư vay tiền mỗi đêm, cầm cố chứng khoán. Khi bên cho vay sợ, họ đòi thêm tài sản đảm bảo hoặc ngừng cho vay, và ngân hàng phải bán tháo.',
    'rủi ro đối tác': 'Rủi ro bên giữ tiền hay làm ăn với bạn đổ vỡ. Năm 2008, nhiều quỹ để tài sản ở Lehman bị kẹt tiền nhiều năm.',
    'độ sâu thị trường': 'Thị trường hấp thụ được bao nhiêu tiền mà giá không chạy. Cổ phiếu đang sụp như Lehman, AIG rất "mỏng": một lệnh lớn đủ đẩy giá đi xa.',
  };

  /* ---------- Trạng thái ---------- */
  function blank(role) {
    const R = RO[role] || null, S = R ? R.start : 0;
    const w = { step: 'intro', role: R ? R.id : null, S, t: 0, broker: null, cash: S, q: {}, dev: {}, ord: {}, frozen: 0, paid: 0, hist: [{ t: 0, E: S, B: S }], log: [], flags: {}, mc: 0, last: null, err: [], bust: false, done: false, nOrd: 0 };
    if (R && R.init) for (const [a, v] of Object.entries(R.init)) { w.q[a] = v / PX[a][0]; w.cash -= v; }
    return w;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R_ = (w) => RO[w.role] || ROLES[0];
  const eps = (w) => w.S * 0.0002;
  const maxLev = (w) => { const R = R_(w); return R.cut && w.t >= 1 ? 2 : R.lev; };
  const P = (w, a, i) => { i = i == null ? w.t : i; return PX[a][i] * (i >= N ? 1 : (w.dev[a] || 1)); };
  const val = (w, a, i) => (w.q[a] || 0) * P(w, a, i);
  const equity = (w, i) => w.cash + ASSETS.reduce((s, x) => s + val(w, x.id, i), 0);
  const gross = (w, i) => ASSETS.reduce((s, x) => s + Math.abs(val(w, x.id, i)), 0);
  const perf = (w, i) => equity(w, i) + w.paid; // vốn + tiền đã trả cho thành viên (quỹ hưu trí)
  const bench = (w, i) => w.S * PX.spx[i] / PX.spx[0];
  const rnd = (v) => Math.round(v * 1e6) / 1e6;

  /* ---------- Định dạng ---------- */
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (v) => { const s = v < 0 ? '−' : ''; v = Math.abs(v); return v >= 1000 ? `${s}${nf(v / 1000, 2)} tỷ USD` : v >= 1 ? `${s}${nf(v)} triệu USD` : `${s}${nf(v * 1000, 1)} nghìn USD`; };
  const sm = (v) => { const s = v < 0 ? '−' : v > 0 ? '+' : ''; v = Math.abs(v); return v >= 1000 ? `${s}${nf(v / 1000, 2)} tỷ` : v >= 1 ? `${s}${nf(v)} tr` : `${s}${nf(v * 1000, 1)} nghìn`; };
  const step = (v) => (Math.abs(v) >= 1 ? `${nf(Math.abs(v))} tr` : `${nf(Math.abs(v) * 1000)} nghìn`);
  const pct = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v) * 100, d)}%`;
  const price = (a, p) => (a === 'spx' ? nf(p, 2) : a === 'gold' ? `${nf(p, 0)} USD` : `${nf(p, 2)} USD`);
  const cls = (v) => (v > 0.0005 ? 'up' : v < -0.0005 ? 'down' : '');

  /* ---------- Kiểm tra lệnh ---------- */
  function check(w) {
    const errs = [], R = R_(w), e = eps(w);
    let G2 = 0;
    const G1 = gross(w);
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0, cur = val(w, a), nxt = cur + d;
      if (d && a === 'leh' && w.t >= 1 && !(Math.abs(nxt) <= Math.abs(cur) + e && cur * nxt >= -e)) errs.push('Lehman đã phá sản: bạn chỉ có thể đóng vị thế Lehman, không mở thêm.');
      if (d < 0 && !R.short && nxt < -e) errs.push(`${R.name} không được bán khống: bạn chỉ bán được số ${x.name} đang có.`);
      else if (d < 0 && SESS[w.t] && SESS[w.t].ban && x.fin && nxt < Math.min(0, cur) - e) errs.push(`Lệnh cấm của SEC: không được mở hay tăng bán khống ${x.name} trong phiên này.`);
      G2 += Math.abs(nxt);
    }
    const E = equity(w), L = maxLev(w);
    if (G2 > L * E + e && G2 > G1 + e) errs.push(L === 1 ? `Sau lệnh, quỹ cần ${money(G2)} nhưng chỉ có ${money(Math.max(E, 0))}. ${R.name} không được vay để mua.` : `Tổng vị thế sau lệnh là ${money(G2)}, vượt hạn mức đòn bẩy ${nf(L, 1)} lần vốn (${money(L * Math.max(E, 0))}). Hãy giảm bớt lệnh.`);
    return [...new Set(errs)];
  }
  const depthAt = (a, t) => (RDATA.adv[a] && RDATA.adv[a][t] ? Math.max(5, RDATA.adv[a][t] * ADV_K) : A[a].depth);
  const panicAt = (t) => (RDATA.vix ? 0.5 + RDATA.vix[t] / 40 : 1 + PANIC[t]);
  function impactOf(w, a, d) { return clamp((d / depthAt(a, w.t) / 100) * panicAt(w.t), -0.15, 0.15); }

  function sellPro(w, need, slip) { // bán theo tỷ lệ các vị thế mua để có tiền mặt
    const longs = ASSETS.map((x) => [x.id, val(w, x.id)]).filter(([, v]) => v > 0);
    const tot = longs.reduce((s, [, v]) => s + v, 0);
    if (tot <= 0) return 0;
    const sell = Math.min(tot, need / (1 - slip));
    for (const [a, v] of longs) { const s = sell * (v / tot); w.q[a] -= s / P(w, a); w.cash += s * (1 - slip); }
    return sell;
  }

  /* ---------- Khớp lệnh, chuyển phiên ---------- */
  function commit(w) {
    const errs = check(w);
    w.err = errs;
    if (errs.length) return;
    const R = R_(w), e = eps(w), t = w.t, imp = {}, orders = [];
    let sellFin = 0;
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0;
      if (!d) continue;
      const cur0 = val(w, a);
      const p = P(w, a), i0 = impactOf(w, a, d), fill = p * (1 + i0 / 2);
      w.q[a] = (w.q[a] || 0) + d / fill;
      if (Math.abs(w.q[a] * p) < e) w.q[a] = 0;
      w.cash -= d + Math.abs(d) * 0.001;
      imp[a] = (imp[a] || 0) + i0;
      orders.push({ a, d, imp: i0, slip: Math.abs(d) * Math.abs(i0) / 2 });
      if (x.fin && d < 0) sellFin += -d;
      w.nOrd++;
      if (x.fin && d > 0 && cur0 >= -e && (t === 1 || t === 2 || t === 4)) w.flags.knife = 1;
      if (a === 'leh' && d < 0 && t === 0) w.flags.shortLeh = 1;
      if (a === 'aig' && d < 0 && t <= 1 && cur0 <= e) w.flags.shortAig = 1;
      if (t === 7 && d > 0 && a !== 'gold') w.flags.bottomBuy = 1;
      if (t === 7 && d < 0 && a !== 'gold' && cur0 > e) w.flags.bottomSell = 1;
      if (t === 4 && d < 0 && a !== 'gold' && cur0 > e) w.flags.panicSell = 1;
      if (a === 'gold' && d > 0 && t <= 1) w.flags.gold = 1;
      if (a === 'gs' && d > 0 && t === 3) w.flags.followBuffett = 1;
    }
    if (sellFin > 100) {
      const s = -((sellFin - 100) / 1500 / 100) * panicAt(t);
      imp.spx = (imp.spx || 0) + s;
      orders.push({ a: 'spx', spill: true, imp: s, d: 0 });
    }
    const E0 = equity(w), G0 = gross(w);
    if (G0 > 0.8 * R.lev * E0 && R.lev > 1) w.flags.lever = 1;
    const v0 = Object.fromEntries(ASSETS.map((x) => [x.id, val(w, x.id)]));
    const dev0 = { ...w.dev };
    w.t = t + 1;
    for (const x of ASSETS) w.dev[x.id] = w.t >= N ? 1 : clamp(1 + ((w.dev[x.id] || 1) - 1) * 0.5 + (imp[x.id] || 0), 0.7, 1.3);
    const pnl = ASSETS.map((x) => ({ a: x.id, v0: v0[x.id], v1: val(w, x.id), p0: PX[x.id][t] * (dev0[x.id] || 1), p1: P(w, x.id), dev: w.dev[x.id] })).filter((r) => Math.abs(r.v0) > e || Math.abs(r.v1) > e);
    const ev = [];
    // quỹ hưu trí: thành viên rút tiền khi thị trường giảm mạnh
    if (R.redeem && w.t < N) {
      const drop = PX.spx[w.t] / PX.spx[t] - 1;
      if (drop < -0.03) {
        const out = Math.min(0.08, -drop * 0.6) * Math.max(0, equity(w));
        w.cash -= out; w.paid += out;
        let forced = 0;
        if (w.cash < 0) { forced = sellPro(w, -w.cash, 0.01); w.flags.forced = 1; }
        ev.push({ k: 'redeem', v: out, forced });
      }
    }
    // quỹ phòng hộ: môi giới Lehman làm kẹt tiền
    if (R.broker && w.broker === 'leh' && w.t === 1) {
      const fz = Math.max(0, equity(w)) * 0.4;
      w.frozen = fz; w.cash -= fz;
      ev.push({ k: 'frozen', v: fz });
    }
    // bàn tự doanh: bị cắt vốn vay qua đêm sau khi Lehman sụp
    if (R.cut && w.t === 1) {
      const E = equity(w), Gr = gross(w);
      if (E > 0 && Gr > 2 * E) {
        const f = (2 * E) / Gr; let pen = 0;
        for (const x of ASSETS) { const v = val(w, x.id), cv = v * (1 - f); w.cash += cv - Math.abs(cv) * 0.03; pen += Math.abs(cv) * 0.03; w.q[x.id] = (w.q[x.id] || 0) * f; }
        w.flags.cut = 1;
        ev.push({ k: 'cut', v: Gr * (1 - f), pen });
      } else ev.push({ k: 'cutok' });
    }
    let E = equity(w);
    const Gr = gross(w);
    if (E <= 0) { w.bust = true; ev.push({ k: 'bust', v: E }); }
    else if (R.mm && Gr > 0 && E < R.mm * Gr) {
      const f2 = E / (R.mm + 0.15) / Gr; // bán về mức an toàn hơn ngưỡng gọi ký quỹ
      let pen = 0;
      for (const x of ASSETS) { const v = val(w, x.id), cv = v * (1 - f2); w.cash += cv - Math.abs(cv) * 0.03; pen += Math.abs(cv) * 0.03; w.q[x.id] = (w.q[x.id] || 0) * f2; }
      w.mc++;
      ev.push({ k: 'mc', v: Gr * (1 - f2), pen });
      E = equity(w);
      if (E <= 0) { w.bust = true; ev.push({ k: 'bust', v: E }); }
    }
    w.hist.push({ t: w.t, E: E + w.paid, B: bench(w, w.t) });
    w.last = { t, orders, pnl, ev, E0, E1: E };
    w.log.push({ t, orders: orders.map((o) => ({ a: o.a, d: o.d, imp: o.imp, spill: !!o.spill })) });
    w.ord = {}; w.err = [];
    w.step = 'after';
  }

  function finish(store, w) {
    if (w.done) return;
    w.done = true;
    if (w.frozen > 0) { w.back = w.frozen * 0.7; w.cash += w.back; }
    const h = w.hist[w.hist.length - 1];
    h.E = w.bust ? Math.min(0, equity(w)) : perf(w);
    const v = verdict(w);
    const res = store.wallRes || (store.wallRes = {});
    const prev = res[w.role];
    const r = { E: h.E, S: w.S, ret: h.E / w.S - 1, bench: PX.spx[N] / PX.spx[0] - 1, mc: w.mc, n: w.nOrd, v: v.t, paid: w.paid, plays: (prev ? prev.plays : 0) + 1 };
    if (!prev || r.ret >= prev.ret) res[w.role] = r; else prev.plays = r.plays;
  }

  /* ---------- Giao diện ---------- */
  const av = (k, h) => { const p = PEOPLE[k]; return `<span class="sav" style="background:${p.c}" aria-hidden="true">${h.esc(ini(k))}</span>`; };
  const dav = (k, h) => `<span class="sav" style="background:${DESKP[k].c}" aria-hidden="true">${h.esc(k.slice(0, 2))}</span>`;
  const rav = (R, h, big) => `<span class="sav${big ? ' big' : ''}" style="background:${R.c}" aria-hidden="true">${h.esc(R.av)}</span>`;
  const dot = (x) => `<i class="wdot" style="background:${x.color}" aria-hidden="true"></i>`;
  const glossBox = (h) => `<details class="more"><summary>Thuật ngữ trong màn này</summary><dl class="small">${Object.entries(GLOSS).map(([k, v]) => `<dt><b>${h.esc(k)}</b></dt><dd style="margin:0 0 6px">${h.esc(v)}</dd>`).join('')}</dl></details>`;
  const hud = (w, h) => `<div class="hud schud"><span class="ttl">Giả định · Phố Wall 2008${w.role && w.step !== 'intro' ? ` · ${h.esc(R_(w).name)}` : ''}${w.step === 'trade' || w.step === 'after' ? ` · Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : ''}</span><span class="row" style="gap:6px"><button class="btn small ghost" data-act="go" data-to="lobby" title="Tiến trình được lưu">← Về sảnh</button></span></div>`;
  const unlocked = (store, i) => i === 0 || !!(store.wallRes && store.wallRes[ROLES[i - 1].id]);

  function compare(store, h, cur) {
    const res = store.wallRes || {};
    const rows = ROLES.filter((R) => res[R.id]);
    if (!rows.length) return '';
    const b = PX.spx[N] / PX.spx[0] - 1;
    return `<h3>So sánh các vai trong cùng cơn bão</h3>
      <div class="wcmpw"><table class="calc small wcmp"><thead><tr><th>Vai</th><th>Vốn đầu</th><th>Kết quả tốt nhất</th><th>Lãi/lỗ</th><th>Mua và giữ S&amp;P 500</th><th>Gọi ký quỹ</th></tr></thead><tbody>
      ${rows.map((R) => { const r = res[R.id]; return `<tr${R.id === cur ? ' class="on"' : ''}><td>${rav(R, h)} <b>${h.esc(R.name)}</b><br><small>${h.esc(r.v)}</small></td><td>${money(r.S)}</td><td>${money(r.E)}${r.paid ? `<br><small>gồm ${money(r.paid)} đã trả thành viên</small>` : ''}</td><td class="${cls(r.ret)}"><b>${pct(r.ret)}</b></td><td class="${cls(r.ret - b)}">${pct(b)}<br><small>${r.ret >= b ? 'bạn hơn' : 'bạn kém'} ${nf(Math.abs(r.ret - b) * 100, 1)} điểm %</small></td><td>${r.mc}</td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="small muted">Thời gian từ 12/9/2008 đến 31/12/2009, cùng một chuỗi giá lịch sử. Mỗi vai lưu lần chơi tốt nhất.</p>`;
  }

  function vIntro(store, w, h) {
    const R = w.role ? RO[w.role] : null;
    const card = (X, i) => {
      const open = unlocked(store, i), r = store.wallRes && store.wallRes[X.id];
      return `<button class="sopt wrole${w.role === X.id ? ' on' : ''}" data-act="Zrole" data-r="${X.id}" ${open ? '' : 'disabled'} aria-pressed="${w.role === X.id}">
        <span class="row" style="gap:10px;align-items:center;flex-wrap:nowrap">${rav(X, h, true)}<span><b>${h.esc(X.name)}</b><small>${open ? h.esc(X.org) : `Chơi xong vai “${h.esc(ROLES[i - 1].name)}” để mở`}</small></span></span>
        ${open ? `<small style="margin-top:6px">${h.esc(X.brief)}</small><ul class="small">${X.rules.map((s) => `<li>${h.esc(s)}</li>`).join('')}</ul>` : ''}
        ${r ? `<small class="wbest">Tốt nhất: ${money(r.E)} (${pct(r.ret)}) · ${h.esc(r.v)}</small>` : ''}</button>`;
    };
    const b = (id, t1, t2) => `<button class="sopt${w.broker === id ? ' on' : ''}" data-act="Zbroker" data-b="${id}" aria-pressed="${w.broker === id}"><b>${t1}</b><small>${t2}</small></button>`;
    const ready = R && (!R.broker || w.broker);
    return `<div class="paper sc">
      <span class="tag hist">Giả định · Màn 01</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">Phố Wall 2008 · Giao dịch trong cơn bão</h2>
      <p>Hôm nay là thứ Sáu, 12/9/2008. Trong 8 phiên tới, kéo dài đến tháng 3/2009, bạn mua và bán cổ phiếu Lehman, AIG, Goldman Sachs, JPMorgan, quỹ chỉ số S&amp;P 500 và vàng. Giá và tin tức giống nhau cho mọi vai, nhưng mỗi vai có luật chơi riêng.</p>
      <div class="cards">
        <div class="cc"><b>Tin tức là thật</b><p class="small">Paulson, Bernanke, Fuld, Buffett, Dimon… chỉ làm và nói những gì họ đã làm và nói ngoài đời. ${RDATA.on ? 'Giá là giá đóng cửa thật (Yahoo Finance; Lehman sau phá sản nhập tay từ báo chí). Chỉ số VIX, TED, lãi suất lấy từ FRED.' : 'Giá S&amp;P 500 là giá đóng cửa thật, các giá khác làm tròn, gần đúng.'}</p></div>
        <div class="cc"><b>Bàn tin</b><p class="small">Trước mỗi phiên có vài lời đồn từ người trong cuộc. Có tin đúng, có tin nhiễu. Phiên sau bạn sẽ biết ai nói đúng.</p></div>
        <div class="cc"><b>Lệnh của bạn là giả định</b><p class="small">Lệnh càng lớn, cổ phiếu càng mỏng, thị trường càng hoảng thì giá càng lệch khỏi lịch sử. Mọi độ lệch đều gắn nhãn <span class="tag sim">giả định</span>.</p></div>
      </div>
      <h3>Chọn vai</h3>
      <div class="sopts wroles">${ROLES.map(card).join('')}</div>
      ${R && R.broker ? `<h3>Chọn bên môi giới giữ tài sản của quỹ</h3>
      <p class="small">Bên môi giới (prime broker) giữ tiền, cổ phiếu và cho quỹ vay để giao dịch. Hai bên chào phí như nhau.</p>
      <div class="sopts two">${b('leh', 'Lehman Brothers', 'Quan hệ lâu năm, chi nhánh London cho vay cổ phiếu để bán khống rất dễ.')}${b('gs', 'Goldman Sachs', 'Uy tín, nhưng thủ tục chặt và soát rủi ro kỹ.')}</div>` : ''}
      ${compare(store, h)}
      ${glossBox(h)}
      <p class="small muted">Các quỹ, tài khoản và người trong bàn tin đều hư cấu. Đây là trò chơi học tập, không phải lời khuyên đầu tư.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn primary" data-act="Zstart" ${ready ? '' : 'disabled'}>${R ? `Vào vai ${h.esc(R.name)} · 12/9/2008` : 'Chọn một vai để bắt đầu'}</button></div></div>`;
  }

  function risk(w, h, withOrd) {
    const R = R_(w);
    const E = equity(w);
    let Gr = gross(w);
    if (withOrd) Gr = ASSETS.reduce((s, x) => s + Math.abs(val(w, x.id) + (w.ord[x.id] || 0)), 0);
    const lev = E > 0 ? Gr / E : 0, room = E > 0 ? E / (Gr || 1) : 0, L = maxLev(w);
    const bad = R.mm && Gr > 0 && E < (R.mm + 0.1) * Gr;
    const base = w.S;
    return `<div class="wrisk${bad ? ' bad' : ''}">
      <div class="sg"><small>Vốn${R.redeem ? ' của quỹ' : ''}</small><b>${money(E)}</b><small>${pct((E + w.paid) / base - 1)} so với ban đầu${w.paid ? ', tính cả tiền đã trả' : ''}</small></div>
      <div class="sg"><small>Tiền mặt${w.cash < -eps(w) ? ' (đang vay)' : ''}</small><b>${money(w.cash)}</b>${w.frozen > 0 ? `<small>Kẹt ở Lehman: ${money(w.frozen)}</small>` : w.paid ? `<small>Đã trả thành viên: ${money(w.paid)}</small>` : '<small>&nbsp;</small>'}</div>
      <div class="sg"><small>Đòn bẩy${withOrd ? ' sau lệnh' : ''}</small><b>${nf(lev, 2)}×</b><small>tối đa ${nf(L, 1)}×${R.mm ? `, gọi ký quỹ khi vốn &lt; ${nf(R.mm * 100)}%` : ', không được vay'}</small></div>
      ${R.mm ? `<div class="sbar" style="grid-column:1/-1"><span>Vốn trên tổng vị thế</span><i><b style="width:${clamp(room * 100, 0, 100)}%;background:${bad ? 'var(--down)' : 'var(--act-l)'}"></b><span class="wline" style="left:${R.mm * 100}%" title="Mức gọi ký quỹ"></span></i><em>${Gr > 0 ? (room >= 1 ? '≥100%' : nf(room * 100, 0) + '%') : '—'}</em></div>` : ''}
    </div>`;
  }

  function macroStrip(w, h) {
    const M = RDATA.macro;
    if (!M) return '';
    const it = [['VIXCLS', 'VIX', 'chỉ số sợ hãi'], ['TEDRATE', 'TED', 'điểm %, rủi ro cho vay liên ngân hàng'], ['DFF', 'Lãi suất Fed', '%'], ['DGS10', 'Lợi suất 10 năm', '%']].filter(([k]) => M[k] && M[k][w.t] != null);
    if (!it.length) return '';
    return `<div class="wmac">${it.map(([k, n, u]) => { const v = M[k][w.t], p = w.t ? M[k][w.t - 1] : null; return `<div title="${h.esc(u)} · nguồn FRED"><small>${h.esc(n)}</small><b>${nf(v, 2)}</b>${p != null ? `<small class="${k === 'VIXCLS' || k === 'TEDRATE' ? cls(p - v) : ''}">${v >= p ? '▲' : '▼'} ${nf(Math.abs(v - p), 2)}</small>` : ''}</div>`; }).join('')}<span class="small muted">Số thật từ FRED tại ${h.esc(DATES[w.t])}</span></div>`;
  }
  function newsList(items, h, late) {
    return `<ul class="wnews${late ? ' late' : ''}">${items.map(([k, d, tx]) => `<li>${av(k, h)}<div><b>${h.esc(PEOPLE[k].n)}</b> <small>${h.esc(PEOPLE[k].r)} · ${h.esc(d)}</small><p>${h.esc(tx)}</p></div></li>`).join('')}</ul>`;
  }

  function vTrade(store, w, h) {
    const S = SESS[w.t], R = R_(w), e = eps(w);
    let news;
    if (R.slow) {
      const now = S.news.filter((n) => n[0] === 'TT'), hid = S.news.length - now.length;
      const late = w.t ? SESS[w.t - 1].news.filter((n) => n[0] !== 'TT') : [];
      news = `${newsList(now, h)}${hid ? `<p class="small muted">Bạn nhận tin chậm: ${hid} tin khác của phiên này sẽ đến tay bạn ở phiên sau.</p>` : ''}${late.length ? `<h3 class="small" style="margin:10px 0 0">Tin bạn mới đọc được (của phiên ${h.esc(DATES[w.t - 1])})</h3>${newsList(late, h, true)}` : ''}`;
    } else news = newsList(S.news, h);
    const desk = `<h3 style="margin:12px 0 4px">Bàn tin <small class="muted">· lời đồn, có tin đúng có tin nhiễu</small></h3><ul class="wnews desk">${DESK[w.t].map(([k, tx]) => `<li>${dav(k, h)}<div><b>${h.esc(DESKP[k].n)}</b><p>“${h.esc(tx)}”</p></div></li>`).join('')}</ul>`;
    const [s1, s2] = R.steps;
    const rows = ASSETS.map((x) => {
      const a = x.id, p = P(w, a), prev = w.t ? P(w, a, w.t - 1) : null;
      const real = PX[a][w.t], dv = (w.dev[a] || 1) - 1;
      const v = val(w, a), d = w.ord[a] || 0;
      const lehDead = a === 'leh' && w.t >= 1;
      const banned = S.ban && x.fin && R.short;
      const est = d ? impactOf(w, a, d) : 0;
      const after = v + d;
      const ctl = (v2) => { const dis = (lehDead && (v2 > 0 ? v >= -e : v <= e)) || (v2 < 0 && !R.short && after + v2 < -e && after <= e); return `<button class="btn small" data-act="Zord" data-a="${a}" data-v="${v2}" ${dis ? 'disabled' : ''}>${v2 > 0 ? '+' : '−'}${step(v2)}</button>`; };
      return `<div class="wo${d ? ' has' : ''}">
        <div class="wn">${dot(x)}<div><b>${h.esc(x.name)}</b> <small class="muted">${h.esc(x.tk)}</small><small>${h.esc(x.sub)}${lehDead ? ' · đã phá sản' : ''}${banned ? ' · cấm bán khống' : ''}</small></div></div>
        <div class="wp"><b>${price(a, p)}</b>${prev ? `<small class="${cls(p / prev - 1)}">${pct(p / prev - 1)} so với phiên trước</small>` : '<small>&nbsp;</small>'}${Math.abs(dv) > 0.0005 ? `<small class="tag sim" title="Giá lịch sử: ${price(a, real)}">giả định ${pct(dv)} so với lịch sử</small>` : ''}</div>
        <div class="wv"><small>Vị thế</small><b class="${v < -e ? 'down' : ''}">${Math.abs(v) < e ? '—' : (v < 0 ? 'Bán khống ' : 'Mua ') + money(Math.abs(v))}</b></div>
        <div class="wctl">${ctl(-s2)}${ctl(-s1)}<span class="wamt${d > 0 ? ' up' : d < 0 ? ' down' : ''}" aria-live="polite">${d ? (d > 0 ? 'Mua ' : 'Bán ') + money(Math.abs(d)) : 'Không đặt lệnh'}${d ? `<small>${Math.abs(est) < 0.0005 ? 'quá nhỏ để làm lệch giá' : `giá lệch khoảng ${pct(est)} <em>(giả định)</em>`}</small>` : ''}</span>${ctl(s1)}${ctl(s2)}${Math.abs(v) > e ? `<button class="btn small ghost" data-act="Zclose" data-a="${a}">Đóng</button>` : ''}</div>
      </div>`;
    }).join('');
    const nOrd = Object.values(w.ord).filter(Boolean).length;
    const errs = w.err && w.err.length ? `<div class="note warn" role="alert">${w.err.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : '';
    const rule = R.redeem ? 'Thị trường giảm mạnh thì thành viên rút tiền ở cuối giai đoạn: hãy giữ đủ tiền mặt để khỏi bị buộc bán.' : R.cut && w.t === 0 ? 'Bạn đang vay qua đêm để giữ vị thế. Nếu bên cho vay hoảng, hạn mức có thể bị cắt.' : '';
    return `<div class="wall">
      <section class="paper sc wcol">
        <div class="tick"><b>Phiên ${w.t + 1}/${N}</b><span>${h.esc(DATES[w.t])}</span></div>
        <h2 id="h" tabindex="-1" style="margin:6px 0">${h.esc(S.title)}</h2>
        ${macroStrip(w, h)}
        ${news}
        ${desk}
        <p class="small sin">${h.esc(S.tip)}</p>
        ${glossBox(h)}
      </section>
      <section class="paper sc wcol">
        <h3 style="margin-top:0">Bảng giá và lệnh của bạn</h3>
        <p class="small muted" style="margin:0 0 6px">${h.esc(R.org)}. Bấm + để mua, − để bán${R.short ? ' (bán khi không có cổ phiếu là bán khống)' : ''}. Lệnh khớp ở giá đóng cửa ${h.esc(DATES[w.t])}.</p>
        ${rule ? `<p class="small sin" style="margin:0 0 8px">${h.esc(rule)}</p>` : ''}
        <div class="wb">${rows}</div>
        ${risk(w, h, nOrd > 0)}
        ${errs}
        <div class="row end" style="margin-top:10px">${nOrd ? '<button class="btn ghost small" data-act="Zclear">Xoá các lệnh</button>' : ''}<button class="btn primary" data-act="Zcommit">${nOrd ? `Khớp ${nOrd} lệnh và` : 'Không giao dịch,'} sang ${w.t + 1 < N ? 'phiên ' + h.esc(DATES[w.t + 1]) : 'cuối năm 2009'}</button></div>
      </section></div>`;
  }

  function vAfter(store, w, h) {
    const L = w.last, e = eps(w);
    const E1 = equity(w), dE = E1 - L.E0;
    const pnl = L.pnl.length ? `<table class="calc small"><thead><tr><th>Tài sản</th><th>Giá ${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</th><th>Lãi/lỗ</th></tr></thead><tbody>${L.pnl.map((r) => `<tr><td>${dot(A[r.a])}${h.esc(A[r.a].name)}${r.v0 < 0 ? ' <small>(bán khống)</small>' : ''}</td><td>${price(r.a, r.p0)} → ${price(r.a, r.p1)}${Math.abs(r.dev - 1) > 0.0005 ? ` <small class="tag sim">giả định ${pct(r.dev - 1)}</small>` : ''}</td><td class="${cls(r.v1 - r.v0)}"><b>${sm(r.v1 - r.v0)}</b></td></tr>`).join('')}</tbody></table>` : '<p class="small">Bạn không giữ vị thế nào trong giai đoạn này, tiền mặt đứng yên.</p>';
    const ords = L.orders.filter((o) => !o.spill && Math.abs(o.imp) >= 0.0005);
    const tiny = L.orders.filter((o) => !o.spill).length && !ords.length;
    const spill = L.orders.find((o) => o.spill);
    const imp = ords.length ? `<div class="sreal"><b>Lệnh của bạn đã làm gì với thị trường <span class="tag sim">giả định</span></b><ul class="srip">${ords.map((o) => `<li><span class="sto">${o.d > 0 ? 'Mua' : 'Bán'} ${money(Math.abs(o.d))} ${h.esc(A[o.a].name)}</span>đẩy giá ${o.imp > 0 ? 'lên' : 'xuống'} khoảng ${nf(Math.abs(o.imp) * 100, 1)}%. Bạn khớp ở giá kém hơn, mất khoảng ${money(o.slip)} vì chính lệnh của mình.</li>`).join('')}${spill ? `<li><span class="sto">Bán tháo cổ phiếu tài chính</span>kéo cả S&amp;P 500 xuống thêm khoảng ${nf(Math.abs(spill.imp) * 100, 2)}%: nhà đầu tư khác thấy bạn bán và bán theo.</li>` : ''}</ul><p class="small" style="margin:4px 0 0">${w.t < N ? 'Độ lệch này phai dần một nửa mỗi phiên. ' + (RDATA.on ? 'Mức lệch tính từ giá trị giao dịch thật của mã đó và chỉ số VIX thật của phiên: cổ phiếu càng ít người giao dịch, VIX càng cao thì càng lệch.' : 'Lehman, AIG mỏng nên dễ lệch nhất, S&amp;P 500 sâu nên gần như không nhúc nhích.') : 'Đến cuối năm 2009, giá đã trở về đúng lịch sử.'}</p></div>`
      : tiny ? '<p class="small muted">Lệnh của bạn quá nhỏ so với thị trường nên không làm giá nhúc nhích. Bạn chịu giá do các quỹ lớn tạo ra.</p>' : '';
    const ev = L.ev.map((x) => x.k === 'frozen'
      ? `<div class="note warn"><b>Tài khoản ở Lehman bị phong toả.</b> Khi Lehman phá sản, tài sản quỹ gửi ở chi nhánh London bị kẹt lại trong thủ tục phá sản. ${money(x.v)} (40% vốn) không dùng được nữa cho tới cuối màn. Ngoài đời, nhiều quỹ gặp đúng cảnh này và mất nhiều năm mới lấy lại được tiền. Phần trăm bị kẹt và thu hồi trong màn chơi là <span class="tag sim">giả định</span>.</div>`
      : x.k === 'mc' ? `<div class="note warn"><b>Gọi ký quỹ!</b> Vốn tụt dưới ${nf(R_(w).mm * 100)}% tổng vị thế. Bên cho vay buộc bán ${money(x.v)} vị thế ngay lập tức, phạt trượt giá ${money(x.pen)}.</div>`
        : x.k === 'redeem' ? `<div class="note warn"><b>Thành viên rút tiền.</b> Thị trường giảm, nhiều giáo viên lo cho tiền hưu và rút ${money(x.v)}.${x.forced ? ` Quỹ thiếu tiền mặt nên phải bán ${money(x.forced)} cổ phiếu ở giá thấp để trả.` : ' Quỹ trả bằng tiền mặt có sẵn, không phải bán cổ phiếu.'}</div>`
          : x.k === 'cut' ? `<div class="note warn"><b>Bị cắt vốn vay qua đêm.</b> Sau khi Lehman sụp, các bên cho vay chỉ chấp nhận đòn bẩy 2 lần. Bàn của bạn buộc phải bán ${money(x.v)} vị thế ngay, phạt trượt giá ${money(x.pen)}.</div>`
            : x.k === 'cutok' ? '<div class="note"><b>Hạn mức vay qua đêm bị cắt còn 2 lần vốn.</b> Bàn của bạn đang dùng ít đòn bẩy nên không bị buộc bán.</div>'
              : `<div class="note warn"><b>${R_(w).redeem ? 'Quỹ cạn vốn' : 'Phá sản'}.</b> Vốn đã về ${money(x.v)}. Bên cho vay thanh lý toàn bộ tài khoản.</div>`).join('');
    const desk = `<details class="more" open><summary>Bàn tin phiên trước: ai nói đúng?</summary><ul class="wnews desk">${DESK[L.t].map(([k, tx, ok, why]) => `<li>${dav(k, h)}<div><b>${h.esc(DESKP[k].n)}</b> <span class="tag ${ok ? 'ok' : 'rumor'}">${ok ? 'Đúng' : 'Nhiễu'}</span><p class="small muted" style="margin:2px 0">“${h.esc(tx)}”</p><p style="margin:2px 0">${h.esc(why)}</p></div></li>`).join('')}</ul></details>`;
    return `<div class="paper sc">
      <div class="tick"><b>Kết thúc giai đoạn</b><span>${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</span></div>
      <h2 id="h" tabindex="-1" style="margin:6px 0">Vốn: ${money(E1)} <small class="${cls(dE)}">(${sm(dE)})</small></h2>
      <p>${h.esc(AFTER[w.t])}</p>
      ${ev}
      ${pnl}
      ${imp}
      ${desk}
      <p class="small muted">Cùng lúc, nếu chỉ mua và giữ quỹ S&amp;P 500 từ 12/9/2008, ${money(w.S)} sẽ còn ${money(bench(w, w.t))}.</p>
      <div class="row end"><button class="btn primary" data-act="Znext">${w.bust || w.t >= N ? 'Xem kết quả' : `Vào phiên ${w.t + 1}/${N} · ${h.esc(DATES[w.t])}`}</button></div></div>`;
  }

  function verdict(w) {
    const E = w.hist[w.hist.length - 1].E, B = bench(w, N), S0 = w.S;
    if (w.bust) return { t: 'Mất trắng', x: 'Đòn bẩy và thị trường đi ngược chiều đã xoá sạch vốn. Đây là cách nhiều quỹ và nhà đầu tư thật đã biến mất năm 2008.' };
    if (E >= S0 * 1.15) return { t: 'Thắng cơn bão', x: 'Bạn kết thúc với nhiều tiền hơn lúc bắt đầu, trong khi phần lớn nhà đầu tư thua lỗ nặng.' };
    if (E >= S0 * 0.97) return { t: 'Giữ được vốn', x: 'Bạn đi qua cuộc khủng hoảng tệ nhất kể từ thập niên 1930 mà gần như không mất tiền.' };
    if (E >= B) return { t: 'Thua thị trường ít hơn', x: 'Bạn vẫn lỗ, nhưng lỗ ít hơn người chỉ mua và giữ S&P 500.' };
    return { t: 'Bị cơn bão cuốn đi', x: 'Bạn lỗ nhiều hơn cả người chỉ mua và giữ S&P 500. Giao dịch trong hoảng loạn thường tốn kém hơn ta tưởng.' };
  }

  function lessons(w) {
    const f = w.flags, R = R_(w), out = [];
    if (R.redeem) out.push(['Rút vốn đúng lúc thấp nhất', `Thành viên đã rút ${money(w.paid)} khi thị trường giảm.${f.forced ? ' Có lúc quỹ thiếu tiền mặt và phải bán cổ phiếu ở giá thấp để trả, đúng kiểu "bán vì buộc phải bán".' : ' Quỹ giữ đủ tiền mặt nên không phải bán cổ phiếu ở giá thấp.'} Quỹ hưu trí không thể bán khống hay đứng ngoài thị trường: việc của bạn là sống sót và không phải bán ở đáy.`]);
    if (R.slow) out.push(['Tin đến chậm', 'Khi bạn đọc được tin Fed cứu AIG hay SEC cấm bán khống, giá đã phản ánh xong. Nhà đầu tư cá nhân hiếm khi thắng được ai về tốc độ, nên lợi thế thật của bạn là thời gian và không bị ai buộc phải bán.']);
    if (R.cut) out.push([f.cut ? 'Bị cắt vốn vay qua đêm' : 'Sống sót qua đợt cắt vốn vay', f.cut ? 'Sau khi Lehman sụp, nguồn vay qua đêm của bàn bạn bị siết, bạn buộc phải bán ở giá xấu. Bear Stearns và Lehman sụp chính vì nguồn vay ngắn hạn này biến mất chỉ trong vài ngày.' : 'Bạn không dùng quá 2 lần đòn bẩy khi Lehman sụp nên không bị buộc bán. Bear Stearns và Lehman thì không may như vậy.']);
    if (f.shortLeh) out.push(['Bán khống Lehman trước phá sản', 'Bạn đặt cược Lehman sẽ sụp và đã đúng. Ngoài đời, nhà quản lý quỹ David Einhorn (Greenlight Capital) công khai nói mình bán khống Lehman từ tháng 5/2008.']);
    if (f.knife) out.push(['Bắt dao rơi', 'Bạn mua cổ phiếu tài chính khi chúng đang sụp. Giá "rẻ" so với hôm qua chưa chắc đã rẻ: AIG mất thêm khoảng 90% sau khi được cứu, vì nhà nước cứu công ty chứ không cứu cổ đông.']);
    if (f.followBuffett) out.push(['Mua cùng Buffett', 'Bạn mua Goldman sau khi Buffett bỏ tiền vào. Nhưng Buffett mua cổ phiếu ưu đãi có cổ tức 10% và quyền mua giá rẻ, điều nhà đầu tư thường không có. Cổ phiếu Goldman vẫn giảm hơn một nửa trước khi hồi.']);
    if (w.mc) out.push(['Bị gọi ký quỹ', `Bạn bị gọi ký quỹ ${w.mc} lần. Khi bị buộc bán, bạn không chọn được giá. Đòn bẩy biến một đợt giảm giá tạm thời thành khoản lỗ vĩnh viễn.`]);
    if (R.broker && w.broker === 'leh') out.push(['Rủi ro đối tác', 'Chọn Lehman làm bên môi giới khiến một phần vốn bị kẹt dù bạn không hề mua cổ phiếu Lehman. Rủi ro không chỉ nằm ở thứ bạn mua, mà còn ở người giữ tiền cho bạn.']);
    if (f.panicSell) out.push(['Bán trong tuần tệ nhất', 'Bạn bán ra ngay sau tuần 6–10/10. Ba ngày sau, S&P 500 tăng 11,6% trong một phiên. Những ngày tăng mạnh nhất thường nằm sát những ngày giảm mạnh nhất.']);
    if (f.bottomSell) out.push(['Bán ở đáy', 'Bạn bán ra ngày 9/3/2009, đúng ngày thị trường chạm đáy. Sau đó S&P 500 tăng khoảng 65% đến cuối năm.']);
    if (f.bottomBuy) out.push(['Dám mua khi người khác sợ', 'Bạn mua vào ngày 9/3/2009, khi tin xấu dồn dập nhất. Không ai biết đó là đáy, nhưng định giá khi ấy đã rẻ hơn rất nhiều so với một năm trước.']);
    if (f.gold) out.push(['Phòng thủ bằng vàng', 'Bạn mua vàng sớm. Vàng không tránh được mọi cú rơi (còn khoảng 750 USD tháng 11/2008) nhưng kết thúc năm 2009 ở mức cao kỷ lục lúc đó.']);
    if (f.lever) out.push(['Dùng đòn bẩy cao', 'Có phiên bạn dùng gần hết hạn mức vay. Lehman dùng đòn bẩy khoảng 30 lần: chỉ cần tài sản mất hơn 3% là vốn bị xoá sạch.']);
    if (!w.nOrd) out.push(['Không làm gì', R.init ? 'Bạn giữ nguyên danh mục có sẵn suốt cơn bão. Với một quỹ hưu trí, đứng yên đôi khi là quyết định khó và đúng.' : 'Bạn giữ nguyên tiền mặt suốt cơn bão. Giữ tiền mặt cũng là một quyết định, và năm 2008 đó là quyết định tốt hơn phần lớn nhà đầu tư.']);
    if (out.length < 2) out.push(['Giao dịch thận trọng', 'Bạn giao dịch vừa phải, tránh được những cái bẫy lớn nhất của năm 2008: đòn bẩy cao, bán tháo và rủi ro đối tác.']);
    return out;
  }

  const ROLE_REAL = {
    hedge: 'Năm 2008, chỉ số trung bình của các quỹ phòng hộ (HFRI) mất khoảng 19%, ít hơn S&P 500, nhưng hàng trăm quỹ đóng cửa. Nhiều quỹ để tài sản ở Lehman London bị kẹt tiền nhiều năm.',
    pension: 'Các quỹ hưu trí công lớn ở Mỹ mất khoảng một phần tư giá trị trong năm tài chính 2008–2009. Họ không thể bán khống hay đứng ngoài thị trường, lại vẫn phải trả lương hưu đều đặn.',
    retail: 'Hàng triệu người Mỹ thấy tài khoản hưu trí của mình mất một phần lớn giá trị. Ai bán ra gần đáy và đứng ngoài thị trường đã lỡ đợt hồi phục kéo dài từ tháng 3/2009.',
    ib: 'Bear Stearns (3/2008) và Lehman (9/2008) sụp vì nguồn vay qua đêm biến mất. Goldman Sachs và Morgan Stanley phải chuyển thành công ty mẹ ngân hàng để được Fed hỗ trợ.',
  };

  function vEnd(store, w, h) {
    const R = R_(w), v = verdict(w), E = w.hist[w.hist.length - 1].E, B = bench(w, N), S0 = w.S;
    const pts = w.hist, W = 540, Hh = 190;
    const all = pts.flatMap((p) => [p.E, p.B]).concat([S0]);
    const mx = Math.max(...all) * 1.05, mn = Math.min(0, ...all);
    const X = (i) => 46 + (i * (W - 66)) / N, Y = (x) => 14 + ((mx - x) * (Hh - 44)) / (mx - mn || 1);
    const ticks = [mn, S0, mx / 1.05].filter((x, i, arr) => arr.indexOf(x) === i);
    const lab = (x) => (S0 >= 100 ? `${nf(x / 1000, 1)} tỷ` : `${nf(x * 1000)}k`);
    const chart = `<svg viewBox="0 0 ${W} ${Hh}" class="send" role="img" aria-label="Kết quả của bạn so với mua và giữ S&amp;P 500">
      ${ticks.map((x) => `<line x1="46" x2="${W - 20}" y1="${Y(x)}" y2="${Y(x)}" stroke="#cfc6b0"/><text x="40" y="${Y(x) + 4}" font-size="10" text-anchor="end" fill="#4f5d6a">${lab(x)}</text>`).join('')}
      ${DATES.map((d, i) => (i % 2 === 0 || i === N ? `<text x="${X(i)}" y="${Hh - 8}" font-size="9.5" text-anchor="middle" fill="#4f5d6a">${h.esc(d.replace(/\/(20)?(\d\d)$/, '/$2'))}</text>` : '')).join('')}
      <polyline fill="none" stroke="#a3321d" stroke-width="2.5" stroke-dasharray="6 5" points="${pts.map((p) => `${X(p.t)},${Y(p.B)}`).join(' ')}"/>
      <polyline fill="none" stroke="#14675d" stroke-width="4" points="${pts.map((p) => `${X(p.t)},${Y(p.E)}`).join(' ')}"/></svg>
      <div class="legend"><span><i style="background:#14675d"></i>${R.redeem ? 'Vốn quỹ cộng tiền đã trả thành viên' : 'Vốn của bạn'}</span><span><i style="background:#a3321d"></i>Nếu chỉ mua và giữ S&amp;P 500</span></div>`;
    const people = [
      ['HP', 'Để Lehman phá sản, rồi đề xuất và triển khai TARP, bơm vốn trực tiếp vào ngân hàng từ tháng 10/2008.'],
      ['BB', 'Cho AIG vay 85 tỷ USD, hạ lãi suất về gần 0 và bắt đầu mua trái phiếu quy mô lớn.'],
      ['DF', 'Điều hành Lehman đến ngày phá sản. Cổ phiếu Lehman gần như về 0.'],
      ['JD', 'Mua Bear Stearns (3/2008) và Washington Mutual (9/2008); JPMorgan đi qua khủng hoảng mạnh hơn hầu hết đối thủ.'],
      ['WB', 'Đầu tư 5 tỷ USD vào Goldman Sachs (23/9/2008) và 3 tỷ USD vào General Electric (10/2008), công khai kêu gọi mua cổ phiếu Mỹ.'],
      ['EL', 'Nhận lương 1 USD một năm để điều hành AIG sau khi được nhà nước cứu.'],
    ];
    const i = ROLES.indexOf(R), nx = ROLES[i + 1];
    const nextBtn = nx ? `<button class="btn primary" data-act="Zrole2" data-r="${nx.id}">Mở vai tiếp theo: ${h.esc(nx.name)}</button>` : '';
    return `<div class="paper sc flip"><span class="tag hist">${h.esc(R.name)} · Kết quả</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(v.t)}</h2><p>${h.esc(v.x)}</p>
      <div class="sgs"><div class="sg"><small>${R.redeem ? 'Vốn cuối + tiền đã trả' : 'Vốn cuối 31/12/2009'}</small><b>${money(E)}</b></div><div class="sg${E < S0 ? ' bad' : ''}"><small>So với ban đầu</small><b>${pct(E / S0 - 1)}</b></div><div class="sg"><small>Mua và giữ S&amp;P 500</small><b>${money(B)}</b></div><div class="sg"><small>Số lệnh · gọi ký quỹ</small><b>${w.nOrd} · ${w.mc}</b></div></div>
      ${w.back ? `<p class="small">Đã gồm ${money(w.back)} lấy lại được từ tài khoản bị kẹt ở Lehman (70% số bị kẹt, <span class="tag sim">giả định</span>).</p>` : ''}
      <div class="fig">${chart}</div>
      <h3>Bạn đã giao dịch thế nào</h3>
      <div class="sccast">${lessons(w).map(([t1, t2]) => `<div class="scc"><div><b>${h.esc(t1)}</b><p class="small" style="margin:2px 0 0">${h.esc(t2)}</p></div></div>`).join('')}</div>
      ${compare(store, h, w.role)}
      ${nx && !unlocked(store, i + 1) ? '' : nx ? `<div class="note"><b>Đã mở vai ${h.esc(nx.name)}.</b> ${h.esc(nx.brief)}</div>` : '<div class="note"><b>Bạn đã chơi đủ 4 vai.</b> Cùng một cơn bão, nhưng luật chơi khác nhau cho ra kết cục rất khác nhau.</div>'}
      <div class="sreal"><b>Ngoài đời thật</b><p>${h.esc(ROLE_REAL[R.id])}</p><p>S&amp;P 500 mất khoảng 57% từ đỉnh 10/2007 đến đáy 9/3/2009, rồi tăng khoảng 65% đến cuối năm 2009. Trong màn chơi, giá lệch theo lệnh của bạn, nhưng ngoài đời các sự kiện dưới đây đã xảy ra đúng như vậy.</p>
        ${newsList(people.map(([k, tx]) => [k, '', tx]), h).replace(/ · <\/small>/g, '</small>')}</div>
      <div class="note"><b>Điều rút ra.</b> Trong khủng hoảng, thứ giết chết một quỹ hiếm khi là việc đoán sai hướng thị trường, mà là đòn bẩy, bị buộc bán ở giá xấu và tiền nằm ở nơi không an toàn. Và khi ai cũng bán cùng lúc, chính lệnh bán của bạn làm giá rơi thêm.</div>
      <p class="small muted">Các quỹ, tài khoản và người trong bàn tin đều hư cấu. Độ lệch giá do lệnh của bạn, tỷ lệ tiền bị kẹt ở Lehman và mức rút vốn là giả định. ${RDATA.on ? `Giá là giá đóng cửa thật tại từng mốc. Nguồn: ${RDATA.sources.map((x) => h.esc(x.name)).join('; ')}. Mức lệch giá tính từ giá trị giao dịch thật và chỉ số VIX thật của phiên, nhưng công thức là giả định.` : 'Giá S&amp;P 500 là giá đóng cửa thật; giá cổ phiếu, vàng làm tròn, gần đúng.'}</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="lobby">Về sảnh</button><button class="btn" data-act="Zreset">Chọn vai khác</button><button class="btn${nx ? '' : ' primary'}" data-act="Zrole2" data-r="${R.id}">Chơi lại vai này</button>${nextBtn}</div></div>`;
  }

  function view(store, h) {
    let w = store.wall;
    if (!w || w.S == null) w = store.wall = blank(); // lượt cũ của bản v0.6 không có vai
    return hud(w, h) + { intro: vIntro, trade: vTrade, after: vAfter, end: vEnd }[w.step](store, w, h);
  }

  const W = (store) => (store.wall && store.wall.S != null ? store.wall : (store.wall = blank()));
  const act = {
    Zrole: (store, d) => { const w = W(store); const i = ROLES.findIndex((r) => r.id === d.r); if (w.step !== 'intro' || i < 0 || !unlocked(store, i)) return; const b = w.broker; store.wall = blank(d.r); store.wall.broker = RO[d.r].broker ? b : null; },
    Zrole2: (store, d) => { const i = ROLES.findIndex((r) => r.id === d.r); if (i < 0 || !unlocked(store, i)) return; store.wall = blank(d.r); },
    Zbroker: (store, d) => { const w = W(store); if (w.step === 'intro') w.broker = d.b === 'leh' ? 'leh' : 'gs'; },
    Zstart: (store) => { const w = W(store); const R = RO[w.role]; if (!R || (R.broker && !w.broker)) return; w.step = 'trade'; },
    Zord: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; const n = rnd((w.ord[d.a] || 0) + Number(d.v)); if (Math.abs(n) < eps(w) / 10) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Zclose: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; const n = -val(w, d.a); if (Math.abs(n) < eps(w)) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Zclear: (store) => { const w = W(store); w.ord = {}; w.err = []; },
    Zcommit: (store) => { const w = W(store); if (w.step === 'trade') commit(w); },
    Znext: (store) => { const w = W(store); if (w.step !== 'after') return; if (w.bust || w.t >= N) { finish(store, w); w.step = 'end'; } else w.step = 'trade'; },
    Zreset: (store) => { store.wall = blank(); },
  };

  G.scenario = {
    id: 'wall2008', title: 'Phố Wall 2008 · Giao dịch trong cơn bão', sub: '4 vai · quỹ phòng hộ, quỹ hưu trí, nhà đầu tư cá nhân, ngân hàng đầu tư',
    learn: 'bán khống, đòn bẩy, gọi ký quỹ, vay qua đêm, rủi ro đối tác, độ sâu thị trường',
    view, act, blank, ROLES, RDATA, depthAt, panicAt, ASSETS, PX, DATES, SESS, DESK, check, equity, gross,
    status: (store) => { const w = store.wall, n = Object.keys(store.wallRes || {}).length; const pre = n ? `Đã xong ${n}/${ROLES.length} vai · ` : ''; return !w || w.step === 'intro' ? (n ? pre.slice(0, -3) : 'Chưa chơi') : w.step === 'end' ? pre + 'vừa xong ' + R_(w).name : `${pre}${R_(w).name}, phiên ${Math.min(w.t + 1, N)}/${N}`; },
    started: (store) => !!(store.wall && store.wall.step !== 'intro'),
    key: (store) => (store.wall ? store.wall.step + store.wall.t + (store.wall.role || '') : ''),
  };
})();
