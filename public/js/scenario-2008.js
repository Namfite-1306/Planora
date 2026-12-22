/* Planora · scenario-2008.js  (v0.7; v1.7: tên "Credit Storm", giấu ngày thật khi chơi, vai đầu là nhà đầu tư cá nhân, mở vai mới khi lãi từ 30%, đơn vị USD/Nghìn/Triệu/Tỷ USD, đường giá, hướng dẫn; v1.6: hạn mức theo tổng vị thế khi có đòn bẩy, bỏ trần tiền mặt cho nhà đầu tư cá nhân, phí theo phần vượt, kiểm tra bản lưu)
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
 * Đơn vị tiền: Triệu USD. Trạng thái: store.wall (lượt đang chơi), store.wallRes (kết quả từng vai).
 * v1.13: vai Nhà đầu tư cá nhân có mục tiêu "thắng thị trường" và không có hạn mức; mỗi phiên còn 2 lời đồn;
 *        độ khó Khủng hoảng: thị trường mỏng hơn (lệnh lệch giá ×1,5) và 2 phiên sốc thanh khoản; sơ đồ thị trường,
 *        thuật ngữ minh họa, thanh hạn mức, cảnh báo trong bảng đặt lệnh, bảng phân tích hành vi cuối màn.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const K = 4; // v1.5: bốn phiên trước khủng hoảng (2/7/2007 → 30/6/2008), phiên K là 12/9/2008
  const N = 12; // số phiên giao dịch

  /* ---------- Vai ---------- */
  const ROLES = [
    { id: 'hedge', av: 'QP', c: '#14675d', name: 'Quỹ phòng hộ', org: 'Quỹ phòng hộ Planora Capital', start: 2000, steps: [50, 200], lev: 2, mm: 0.3, short: true, broker: true,
      brief: 'Bạn quản lý 2 Tỷ USD của các nhà đầu tư giàu có. Được bán khống và vay để giữ vị thế gấp 2 lần vốn. Phải chọn bên môi giới giữ tài sản.',
      rules: ['Được bán khống', 'Đòn bẩy tối đa 2 lần vốn', 'Gọi ký quỹ khi vốn dưới 30% tổng vị thế', 'Chọn bên môi giới: Lehman hoặc Goldman'] },
    { id: 'pension', av: 'HT', c: '#1d6fa5', name: 'Quỹ hưu trí', org: 'Quỹ hưu trí giáo viên Planora', start: 5000, steps: [100, 500], lev: 1, mm: 0, short: false, redeem: true,
      init: { spx: 3000, jpm: 250, gs: 250, aig: 250 },
      brief: 'Bạn giữ 5 Tỷ USD tiền hưu của giáo viên, đã đầu tư sẵn phần lớn vào cổ phiếu. Không được bán khống, không được vay. Thị trường giảm thì nhiều thành viên rút tiền và quỹ phải trả.',
      rules: ['Không được bán khống, không được vay', 'Danh mục có sẵn: 3 tỷ S&P 500 và cổ phiếu ngân hàng', 'Thị trường giảm mạnh thì thành viên rút tiền', 'Thiếu tiền mặt thì buộc bán, giá xấu'] },
    { id: 'retail', av: 'CN', c: '#b8860b', name: 'Nhà đầu tư cá nhân', org: 'Tài khoản của một kỹ sư 45 tuổi ở Ohio', start: 0.2, steps: [0.005, 0.02], lev: 1.5, mm: 0.4, short: false, slow: true, beat: true,
      brief: 'Bạn có 200 Nghìn USD dành dụm cho tuổi hưu, giao dịch qua một công ty chứng khoán trực tuyến. Lệnh của bạn quá nhỏ để làm giá nhúc nhích, và bạn đọc tin chậm hơn dân Phố Wall.',
      rules: ['Mục tiêu: thắng thị trường', 'Không có hạn mức tỷ trọng', 'Không được bán khống', 'Vay ký quỹ tối đa 1,5 lần vốn, gọi ký quỹ khi vốn dưới 40%', 'Nhận phần lớn tin tức chậm một phiên'] },
    { id: 'ib', av: 'TD', c: '#6b4fa0', name: 'Bàn tự doanh ngân hàng đầu tư', org: 'Bàn tự doanh của Planora Securities', start: 1000, steps: [100, 400], lev: 4, mm: 0.15, short: true, cut: true,
      brief: 'Bạn giao dịch bằng 1 Tỷ USD vốn của ngân hàng, vay qua đêm để giữ vị thế gấp 4 lần. Khi các bên cho vay hoảng sợ, nguồn vay qua đêm có thể bị cắt.',
      rules: ['Được bán khống', 'Đòn bẩy tối đa 4 lần vốn', 'Khi các bên cho vay hoảng loạn: chỉ còn vay được 2 lần, phần vượt bị buộc bán', 'Gọi ký quỹ khi vốn dưới 15% tổng vị thế'] },
  ];
  // v1.7: vai đầu tiên là nhà đầu tư cá nhân (dễ nhất), rồi quỹ hưu trí, quỹ phòng hộ, bàn tự doanh
  const ORDER = ['retail', 'pension', 'hedge', 'ib'];
  ROLES.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const RO = Object.fromEntries(ROLES.map((r) => [r.id, r]));
  const NAME = 'Credit Storm', REAL_NAME = 'Phố Wall 2/7/2007 → 31/12/2009', TM = G.timemask('2/7/2007');
  const REVEAL = 'Khủng hoảng tài chính toàn cầu: nhà đất Mỹ vỡ bong bóng, Bear Stearns được bán, Lehman Brothers phá sản ngày 15/9/2008, AIG được cứu, S&P 500 mất hơn một nửa giá trị tới đáy 9/3/2009 rồi hồi phục.';

  /* ---------- Tài sản ---------- */
  // v1.13: grp/why cho sơ đồ thị trường ở màn giới thiệu; real là tên thật, chỉ hiện ở màn kết quả
  const ASSETS = [
    { id: 'spx', tk: 'CHỈ SỐ', name: 'Quỹ chỉ số thị trường', sub: 'Quỹ theo chỉ số 500 công ty lớn nhất', depth: 5000, fin: false, color: '#1d3a55', grp: 'mkt', why: 'Thước đo cả thị trường, cũng là chuẩn để so kết quả của bạn', real: 'SPY, quỹ theo chỉ số S&P 500' },
    { id: 'xlp', tk: 'TIÊU DÙNG', name: 'Hàng tiêu dùng thiết yếu', sub: 'Quỹ cổ phiếu thực phẩm, đồ gia dụng, bán lẻ thiết yếu', depth: 1500, fin: false, safe: true, color: '#5a8f6a', grp: 'def', why: 'Người ta vẫn mua kem đánh răng khi kinh tế xấu: nhóm phòng thủ', real: 'XLP, quỹ ngành hàng tiêu dùng thiết yếu Mỹ' },
    { id: 'jpm', tk: 'NH-A', name: 'Ngân hàng A', sub: 'Ngân hàng thương mại lớn', depth: 400, fin: true, color: '#14675d', grp: 'fin', why: 'Ngân hàng lớn, nhiều tiền gửi: chịu ảnh hưởng nhưng vững hơn', real: 'JPMorgan Chase' },
    { id: 'gs', tk: 'NHĐT-B', name: 'Ngân hàng đầu tư B', sub: 'Ngân hàng đầu tư hàng đầu', depth: 300, fin: true, color: '#6b4fa0', grp: 'fin', why: 'Sống nhờ giao dịch và vốn vay ngắn hạn: rất nhạy với khủng hoảng', real: 'Goldman Sachs' },
    { id: 'aig', tk: 'BH-C', name: 'Tập đoàn bảo hiểm C', sub: 'Tập đoàn bảo hiểm, bán nhiều CDS', depth: 100, fin: true, color: '#b8860b', grp: 'fin', why: 'Bán bảo hiểm cho trái phiếu nhà đất (CDS): đặt cược lớn vào thị trường nhà', real: 'AIG (American International Group)' },
    { id: 'leh', tk: 'NHĐT-D', name: 'Ngân hàng đầu tư D', sub: 'Ngân hàng đầu tư, nặng bất động sản', depth: 30, fin: true, from: K, color: '#7a2a1a', grp: 'fin', why: 'Ôm nhiều tài sản bất động sản bằng vốn vay; giao dịch từ phiên 5', real: 'Lehman Brothers' },
    { id: 'lqd', tk: 'TP-DN', name: 'Trái phiếu doanh nghiệp', sub: 'Quỹ trái phiếu hạng đầu tư', depth: 800, fin: false, safe: true, color: '#8a7a5a', grp: 'safe', why: 'Cho doanh nghiệp vay lấy lãi: an toàn hơn cổ phiếu, kém hơn trái phiếu nhà nước', real: 'LQD, quỹ trái phiếu doanh nghiệp hạng đầu tư' },
    { id: 'tlt', tk: 'TP-DH', name: 'Trái phiếu Kho bạc 20+ năm', sub: 'Quỹ trái phiếu chính phủ Mỹ dài hạn', depth: 1500, fin: false, safe: true, color: '#3a6a9a', grp: 'safe', why: 'Cho nhà nước Mỹ vay 20 năm: thường tăng giá khi lãi suất giảm', real: 'TLT, quỹ trái phiếu Kho bạc Mỹ trên 20 năm' },
    { id: 'shy', tk: 'TP-NH', name: 'Trái phiếu Kho bạc 1–3 năm', sub: 'Quỹ trái phiếu chính phủ Mỹ ngắn hạn, gần như tiền gửi', depth: 2000, fin: false, safe: true, color: '#6a8aa0', grp: 'safe', why: 'Gần như tiền gửi: giá đi rất ít', real: 'SHY, quỹ trái phiếu Kho bạc Mỹ 1–3 năm' },
    { id: 'gold', tk: 'VÀNG', name: 'Vàng', sub: 'USD một ounce', depth: 800, fin: false, color: '#c9a227', grp: 'safe', why: 'Kênh trú ẩn truyền thống khi niềm tin vào hệ thống lung lay', real: 'Vàng, hợp đồng tương lai COMEX' },
  ];
  const MAP = {
    ctx: ['Chỉ số thị trường vừa lập kỷ lục', 'Lãi suất Fed 5,25%, tiền vay dễ dàng', 'Vài tin xấu về nợ vay mua nhà rủi ro cao'],
    groups: [['mkt', 'Cả thị trường'], ['fin', 'Nhóm tài chính: tâm điểm câu chuyện'], ['def', 'Phòng thủ'], ['safe', 'Trú ẩn: trái phiếu và vàng']],
  };
  const A = Object.fromEntries(ASSETS.map((a) => [a.id, a]));

  // Mốc giá (v1.5): 2/7/07, 9/10/07, 14/3/08, 30/6/08 | 12/9/08, 15/9, 17/9, 29/9, 10/10, 13/10, 20/11, 9/3/09, 31/12/09
  const DATES = ['2/7/2007', '9/10/2007', '14/3/2008', '30/6/2008', '12/9/2008', '15/9/2008', '17/9/2008', '29/9/2008', '10/10/2008', '13/10/2008', '20/11/2008', '9/3/2009', '31/12/2009'];
  // Giá đóng cửa thật (Yahoo Finance, tools/build_v15.py). Bị js/data/real-v15.js ghi đè nếu có. AIG chia 20 do gộp cổ phiếu năm 2009.
  // Lehman: nguồn dữ liệu của game (Yahoo Finance) không còn chuỗi giá LEH trước 12/9/2008, nên Lehman chỉ mở giao dịch từ phiên 12/9/2008.
  const PX = {
    spx: [1519.43, 1565.15, 1288.14, 1280.0, 1251.7, 1192.7, 1156.39, 1106.42, 899.22, 1003.35, 752.44, 676.53, 1115.1],
    xlp: [27.27, 27.98, 26.96, 26.75, 29.15, 28.8, 27.77, 26.66, 23.6, 24.7, 21.94, 19.41, 26.47],
    jpm: [49.15, 47.57, 36.54, 34.31, 41.17, 37.0, 35.77, 41.0, 41.64, 41.99, 23.38, 15.9, 41.67],
    gs: [219.18, 239.2, 156.86, 174.9, 154.21, 135.5, 114.5, 120.7, 88.8, 111.0, 52.0, 73.95, 168.84],
    aig: [70.2, 70.11, 41.18, 26.46, 12.14, 4.76, 2.05, 2.5, 2.33, 2.57, 1.44, 0.35, 1.5],
    leh: [null, null, null, null, 3.65, 0.21, 0.13, 0.13, 0.05, 0.05, 0.05, 0.03, 0],
    lqd: [103.85, 105.01, 102.95, 101.4, 100.03, 99.29, 88.73, 81.8, 81.7, 86.2, 89.81, 90.54, 104.15],
    tlt: [85.29, 88.1, 95.0, 92.34, 94.94, 98.02, 98.49, 97.25, 95.95, 94.72, 104.43, 103.65, 89.89],
    shy: [79.91, 80.87, 84.32, 82.89, 83.16, 83.75, 84.0, 83.89, 83.96, 83.59, 84.77, 83.89, 82.96],
    gold: [656.5, 737.4, 998.2, 926.2, 760.3, 783.1, 846.6, 888.2, 855.4, 838.9, 748.6, 917.7, 1095.2],
  };
  const PANIC = [0.2, 0.3, 0.5, 0.6, 0.4, 1.2, 1.4, 1.3, 1.5, 0.6, 1.2, 1.3];
  const has = (a, t) => PX[a][t] != null; // tài sản có giá (được giao dịch) ở phiên t

  /* ---------- Dữ liệu thật (js/data/real-wall2008.js, sinh bởi tools/fetch_wall2008.py) ----------
   * Lớp lịch sử: giá đóng cửa thật tại 9 mốc thay cho số làm tròn. Lớp giả định: độ sâu thị trường tính từ
   * giá trị giao dịch thật 20 phiên (adv), mức hoảng loạn tính từ chỉ số VIX thật của phiên. */
  const RW = G.REAL && G.REAL.v15 && G.REAL.v15.w08;
  const RDATA = { on: false, adv: {}, vix: null, macro: null };
  if (RW && RW.px) {
    const good = (a) => Array.isArray(a) && a.length === N + 1 && a.every((v) => v === null || (typeof v === 'number' && v >= 0));
    for (const k of Object.keys(PX)) if (good(RW.px[k])) PX[k] = RW.px[k].slice();
    if (RW.adv) for (const k of Object.keys(RW.adv)) if (Array.isArray(RW.adv[k]) && RW.adv[k].every((v) => v > 0)) RDATA.adv[k] = RW.adv[k];
    if (RW.macro && good(RW.macro.VIXCLS)) RDATA.vix = RW.macro.VIXCLS;
    RDATA.macro = RW.macro || null;
    RDATA.on = good(RW.px.spx) && good(RW.px.gs);
    RDATA.sources = (G.REAL.v15.meta && G.REAL.v15.meta.sources) || [];
  }
  const ADV_K = 0.075; // Triệu USD làm giá lệch 1% ≈ 7,5% giá trị giao dịch trung bình một phiên (giả định, đã hiệu chỉnh thô)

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
    FED: { n: 'Fed', r: 'Cục Dự trữ Liên bang Mỹ', c: '#1d3a55' },
  };
  const AV = { HP: 'BT', BB: 'CT', DF: 'D', KL: 'G', LB: 'B', JD: 'A', WB: 'NĐ', EL: 'C', GB: 'TTM', OB: 'TTM' }; // ký hiệu theo vai trò, không lộ tên viết tắt
  const ini = (k) => AV[k] || (k.length <= 3 && k === k.toUpperCase() ? k : k.slice(0, 2));

  /* ---------- 12 phiên, tin tức có thật. Bốn phiên đầu là giai đoạn trước khủng hoảng ---------- */
  const SESS = [
    { title: 'Mùa hè của tiền rẻ', news: [
      ['TT', '22/6', 'Quỹ Blackstone niêm yết cổ phiếu trên sàn New York, một trong những thương vụ IPO lớn nhất năm.'],
      ['TT', '22/6', 'Bear Stearns cam kết tới 3,2 Tỷ USD để cứu một quỹ phòng hộ của chính mình đang lỗ vì trái phiếu thế chấp nhà ở rủi ro cao (subprime).'],
      ['FED', '28/6', 'Fed giữ lãi suất ở 5,25%, cho rằng lạm phát vẫn là mối lo chính.'],
      ['TT', '6/2007', 'S&P 500 vừa lập kỷ lục mới cuối tháng 5. Các thương vụ mua lại doanh nghiệp bằng vốn vay nối nhau ra đời.'],
    ], tip: '' },
    { title: 'Kỷ lục mới', news: [
      ['TT', '9/8', 'Ngân hàng BNP Paribas (Pháp) đóng băng ba quỹ đầu tư vì không định giá được tài sản thế chấp nhà ở Mỹ.'],
      ['TT', '14/9', 'Ngân hàng Northern Rock (Anh) phải xin hỗ trợ khẩn cấp từ Ngân hàng Trung ương Anh. Người gửi tiền xếp hàng rút tiền.'],
      ['FED', '18/9', 'Fed hạ lãi suất 0,5 điểm phần trăm, xuống 4,75%.'],
      ['TT', '9/10', 'S&P 500 đóng cửa ở mức kỷ lục 1.565,15 điểm.'],
    ], tip: '' },
    { title: 'Thứ Sáu của Bear Stearns', news: [
      ['KL', '11/1', 'Bank of America đồng ý mua Countrywide, công ty cho vay mua nhà lớn nhất nước Mỹ, với giá khoảng 4 Tỷ USD.'],
      ['FED', '22/1', 'Fed hạ khẩn cấp 0,75 điểm phần trăm giữa hai kỳ họp, rồi hạ thêm 0,5 điểm ngày 30/1. Lãi suất còn 3%.'],
      ['JD', '14/3', 'JPMorgan Chase, với sự hỗ trợ của Fed New York, cấp vốn khẩn cấp cho Bear Stearns. Cổ phiếu Bear Stearns mất gần một nửa trong ngày.'],
    ], tip: '' },
    { title: 'Giữa năm, dầu lên đỉnh', news: [
      ['JD', '16/3', 'JPMorgan đồng ý mua Bear Stearns với giá 2 USD một cổ phiếu, có Fed hỗ trợ. Giá sau đó được nâng lên 10 USD.'],
      ['FED', '30/4', 'Fed hạ lãi suất xuống 2%.'],
      ['DF', '9/6', 'Lehman Brothers báo lỗ khoảng 2,8 Tỷ USD trong quý 2, khoản lỗ quý đầu tiên kể từ khi niêm yết, và huy động thêm vốn.'],
      ['TT', '6/2008', 'Giá dầu vượt 140 USD một thùng cuối tháng 6, cao nhất lịch sử.'],
    ], tip: '' },
    { title: 'Thứ Sáu, trước một cuối tuần định mệnh', news: [
      ['HP', '7/9', 'Bộ Tài chính đặt Fannie Mae và Freddie Mac, hai công ty bảo lãnh nợ vay mua nhà lớn nhất nước Mỹ, dưới sự kiểm soát của nhà nước.'],
      ['DF', '10/9', 'Lehman báo trước khoản lỗ khoảng 3,9 Tỷ USD trong quý và đề xuất tách mảng bất động sản thương mại. Riêng ngày 9/9, cổ phiếu Lehman đã mất khoảng 45%.'],
      ['TT', '12/9', 'Tối thứ Sáu, lãnh đạo các ngân hàng lớn được triệu tập tới Fed New York để tìm cách xử lý Lehman trước giờ mở cửa thứ Hai.'],
      ['HP', '12/9', 'Theo báo chí Mỹ, Bộ trưởng Paulson không muốn dùng tiền nhà nước để bảo lãnh cho Lehman, khác với vụ Bear Stearns hồi tháng 3.'],
    ], tip: 'Mở đầu màn chơi. Thị trường chưa hoảng loạn hẳn nên lệnh của bạn chưa làm giá lệch nhiều.' },
    { title: 'Thứ Hai đen: Lehman phá sản', news: [
      ['DF', '15/9', 'Lehman Brothers nộp đơn phá sản theo Chương 11 với khoảng 639 Tỷ USD tài sản, vụ phá sản lớn nhất lịch sử nước Mỹ.'],
      ['KL', '14/9', 'Bank of America đồng ý mua Merrill Lynch với giá khoảng 50 Tỷ USD, ngay trong cuối tuần Lehman sụp.'],
      ['HP', '15/9', 'Bộ Tài chính và Fed không bơm tiền nhà nước để cứu Lehman.'],
      ['TT', '15/9', 'Tối 15/9, các hãng xếp hạng hạ bậc tín nhiệm AIG, buộc AIG phải ký quỹ thêm hàng chục Tỷ USD cho các hợp đồng CDS đã bán. Dow Jones mất 504 điểm.'],
    ], tip: 'Lehman đã phá sản: bạn chỉ có thể đóng vị thế Lehman, không mở thêm.' },
    { title: 'AIG được cứu, quỹ tiền tệ "vỡ giá"', news: [
      ['BB', '16/9', 'Fed cho AIG vay 85 Tỷ USD, đổi lại nhà nước nắm khoảng 79,9% cổ phần. Cổ đông AIG gần như bị xoá sạch phần sở hữu.'],
      ['TT', '16/9', 'Quỹ thị trường tiền tệ Reserve Primary Fund giảm giá trị xuống dưới 1 USD một chứng chỉ vì giữ giấy nợ của Lehman. Nhà đầu tư đổ xô rút tiền khỏi các quỹ tiền tệ.'],
      ['EL', '17/9', 'Edward Liddy, cựu CEO Allstate, được chọn thay Robert Willumstad điều hành AIG.'],
      ['TT', '17/9', 'Giá vàng tăng hơn 70 USD một ounce trong một ngày khi tiền chạy khỏi tài sản rủi ro.'],
    ], tip: 'Mức hoảng loạn rất cao: thị trường mỏng, một lệnh lớn làm giá lệch mạnh hơn bình thường.' },
    { title: 'Cấm bán khống và cú bỏ phiếu 777 điểm', ban: true, news: [
      ['SEC', '19/9', 'SEC tạm cấm bán khống gần 800 cổ phiếu tài chính, đến hết ngày 8/10.'],
      ['HP', '20/9', 'Paulson gửi Quốc hội đề xuất gói 700 Tỷ USD để mua tài sản xấu từ các ngân hàng.'],
      ['WB', '23/9', 'Berkshire Hathaway của Warren Buffett đầu tư 5 Tỷ USD vào cổ phiếu ưu đãi của Goldman Sachs, cổ tức 10% một năm.'],
      ['QH', '29/9', 'Hạ viện bác gói cứu trợ với 228 phiếu chống, 205 phiếu thuận. Dow Jones mất 777 điểm, S&P 500 mất 8,8% trong ngày.'],
    ], tip: 'Lệnh cấm của SEC: phiên này bạn không thể mở hay tăng vị thế bán khống cổ phiếu tài chính (LEH, AIG, GS, JPM). Vẫn được mua lại để đóng vị thế bán khống.' },
    { title: 'Tuần tệ nhất', news: [
      ['GB', '3/10', 'Quốc hội thông qua lần hai, Tổng thống George W. Bush ký luật lập chương trình TARP 700 Tỷ USD.'],
      ['BB', '8/10', 'Fed cùng ECB, Ngân hàng Anh và nhiều ngân hàng trung ương khác đồng loạt hạ lãi suất 0,5 điểm phần trăm.'],
      ['SEC', '8/10', 'Lệnh cấm bán khống cổ phiếu tài chính hết hạn.'],
      ['TT', '10/10', 'S&P 500 mất khoảng 18% trong tuần 6–10/10, một trong những tuần tệ nhất lịch sử.'],
    ], tip: 'Thị trường hoảng loạn nhất từ đầu màn chơi. Bán tháo lúc này vừa khớp giá xấu, vừa đẩy giá xuống thêm.' },
    { title: 'Phiên tăng mạnh nhất từ thập niên 1930', news: [
      ['TT', '12/10', 'Lãnh đạo các nước dùng đồng euro cam kết bảo lãnh nợ và bơm vốn cho ngân hàng.'],
      ['HP', '13/10', 'Paulson mời lãnh đạo 9 ngân hàng lớn, trong đó có Goldman Sachs và JPMorgan, đến Bộ Tài chính. Ngày 14/10, kế hoạch nhà nước mua cổ phần ngân hàng trị giá 250 Tỷ USD được công bố.'],
      ['TT', '13/10', 'S&P 500 tăng 11,6% trong một phiên.'],
    ], tip: 'Sau phiên tăng vọt, mức hoảng loạn tạm hạ: lệnh của bạn ít làm lệch giá hơn.' },
    { title: 'Đáy chưa phải là đáy', news: [
      ['WB', '16/10', 'Warren Buffett viết bài "Buy American. I Am." trên New York Times, cho biết ông đang mua cổ phiếu Mỹ cho tài khoản cá nhân.'],
      ['BB', '10/11', 'Gói hỗ trợ AIG được cơ cấu lại, nâng tổng số tiền nhà nước cam kết lên khoảng 150 Tỷ USD.'],
      ['QH', '18/11', 'Lãnh đạo ba hãng xe lớn ở Detroit điều trần trước Quốc hội để xin hỗ trợ.'],
      ['TT', '20/11', 'S&P 500 đóng cửa 752,44 điểm, thấp nhất kể từ năm 1997.'],
    ], tip: 'Phiên tiếp theo kéo dài gần 4 tháng, đến tháng 3/2009.' },
    { title: 'Đáy của cơn bão', news: [
      ['BB', '16/12/2008', 'Fed hạ lãi suất về 0–0,25%, mức thấp nhất lịch sử.'],
      ['OB', '17/2/2009', 'Tổng thống Barack Obama ký gói kích thích kinh tế 787 Tỷ USD.'],
      ['EL', '2/3/2009', 'AIG báo lỗ khoảng 61,7 Tỷ USD trong quý 4/2008, khoản lỗ một quý lớn nhất lịch sử doanh nghiệp Mỹ. Nhà nước bơm thêm hỗ trợ.'],
      ['TT', '9/3/2009', 'S&P 500 đóng cửa 676,53 điểm, mất khoảng 57% so với đỉnh tháng 10/2007.'],
    ], tip: 'Phiên cuối. Vị thế bạn còn giữ sẽ được tính theo giá ngày 31/12/2009.' },
  ];
  const AFTER = [
    '',
    'Mùa hè 2007, các quỹ dính trái phiếu nhà ở rủi ro cao bắt đầu đổ vỡ. Fed hạ lãi suất và thị trường lập kỷ lục mới.',
    'Từ kỷ lục tháng 10, thị trường trượt dần. Các ngân hàng lớn lần lượt ghi giảm tài sản, CEO Merrill Lynch và Citigroup từ chức.',
    'Bear Stearns được bán cho JPMorgan. Thị trường hồi lên trong mùa xuân, rồi giá dầu kéo tâm lý đi xuống.',
    'Mùa hè 2008: IndyMac sụp, Fannie Mae và Freddie Mac được nhà nước tiếp quản ngày 7/9. Lehman mất hơn ba phần tư giá trị so với tháng 6.',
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
    [['TR', 'Giá nhà Mỹ chưa bao giờ giảm trên toàn quốc. Trái phiếu thế chấp vẫn an toàn.', 0, 'Nhiễu. Giá nhà Mỹ đã bắt đầu giảm từ 2006 và còn giảm mạnh tới 2009.'],
     ['XH', 'Bên mình sắp hạ bậc hàng loạt trái phiếu thế chấp nhà ở rủi ro cao.', 1, 'Đúng. Ngày 10/7/2007, Moody\'s và S&P hạ bậc hoặc xem xét hạ bậc hàng trăm loại trái phiếu thế chấp.'],
     ['CFO', 'Tiền rẻ còn dài, các thương vụ mua lại bằng vốn vay sẽ còn nhiều.', 0, 'Nhiễu. Từ tháng 8/2007, ngân hàng gần như ngừng cấp vốn cho các thương vụ mua lại bằng vốn vay.']],
    [['NB', 'Các ngân hàng lớn sắp phải ghi giảm hàng Tỷ USD trái phiếu thế chấp.', 1, 'Đúng. CEO Merrill Lynch từ chức ngày 30/10, CEO Citigroup ngày 4/11/2007, sau các khoản ghi giảm lớn.'],
     ['TR', 'Kỷ lục mới rồi, Fed đã ra tay, thị trường còn lên nữa.', 0, 'Nhiễu. Ngày 9/10/2007 là đỉnh của S&P 500 trong hơn 5 năm sau đó.'],
     ['GT', 'Nghe nói bên Anh người ta xếp hàng rút tiền khỏi ngân hàng.', 1, 'Đúng. Vụ rút tiền ở Northern Rock tháng 9/2007 là vụ đầu tiên ở Anh trong hơn 100 năm.']],
    [['TR', 'Bear Stearns tụt mạnh thế là rẻ rồi, ai mua lại cũng phải trả cao hơn giá này.', 0, 'Nhiễu. JPMorgan mua Bear Stearns với giá 2 USD một cổ phiếu, sau nâng lên 10 USD, so với khoảng 30 USD ngày 14/3.'],
     ['CFO', 'Các đối tác đang rút tiền khỏi Bear Stearns, không ai muốn làm ăn với họ nữa.', 1, 'Đúng. Chỉ trong vài ngày, Bear Stearns cạn tiền mặt vì khách hàng và bên cho vay rút đi.'],
     ['XH', 'Sau Bear Stearns, thị trường sẽ nhìn sang Lehman.', 1, 'Đúng. Ngày 17/3/2008 có lúc cổ phiếu Lehman mất tới khoảng 48% trong phiên.']],
    [['NB', 'Fannie Mae và Freddie Mac đang cần tiền, Washington có thể phải ra tay.', 1, 'Đúng. Tháng 7 Quốc hội trao quyền hỗ trợ, ngày 7/9/2008 nhà nước tiếp quản hai công ty.'],
     ['TR', 'Dầu sẽ lên 200 USD, mua hàng hóa là thắng.', 0, 'Nhiễu. Dầu đạt đỉnh khoảng 147 USD ngày 11/7/2008, rồi rơi xuống dưới 40 USD vào tháng 12.'],
     ['GT', 'Nghe nói ngân hàng IndyMac ở California đang bị rút tiền ồ ạt.', 1, 'Đúng. Ngày 11/7/2008, IndyMac bị cơ quan bảo hiểm tiền gửi FDIC tiếp quản.']],
    [['XH', 'Bên mình đang xem lại xếp hạng của AIG. Nếu bị hạ bậc, AIG sẽ phải ký quỹ thêm rất nhiều cho các hợp đồng CDS.', 1, 'Đúng. Riêng ngày 15/9 cổ phiếu AIG mất khoảng 60%, tối hôm đó AIG bị hạ bậc tín nhiệm.'],
     ['TR', 'Cuối tuần thế nào cũng có người mua Lehman, như JPMorgan mua Bear Stearns hồi tháng 3. Mua Lehman giá 3,65 USD là món hời.', 0, 'Nhiễu. Không có bảo lãnh của nhà nước, không ai mua Lehman. Thứ Hai Lehman phá sản.'],
     ['GT', 'Hàng xóm tôi rút hết tiền khỏi quỹ tiền tệ rồi, nghe nói quỹ đó giữ giấy nợ Lehman.', 1, 'Đúng. Ngày 16/9, Reserve Primary Fund "vỡ giá" vì giữ giấy nợ Lehman.']],
    [['CFO', 'Sáng nay không ngân hàng nào dám cho nhau vay qua đêm, lãi suất liên ngân hàng tăng vọt.', 1, 'Đúng. Ngày 16/9, lãi suất LIBOR qua đêm bằng USD tăng hơn gấp đôi. Thị trường tiếp tục giảm.'],
     ['NB', 'Nguồn tin của tôi nói nhà nước sẽ không cứu AIG, AIG sẽ phá sản trong tuần này.', 0, 'Nhiễu. Ngày 16/9 Fed cho AIG vay 85 Tỷ USD. AIG không phá sản, dù cổ đông vẫn mất gần hết.'],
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

  // v1.13: mỗi phiên chỉ giữ 2 lời đồn liên quan trực tiếp tới tài sản trên bảng (một đúng, một nhiễu khi có thể)
  const KEEP = [[0, 1], [0, 1], [0, 2], [0, 1], [0, 1], [1, 2], [0, 2], [0, 1], [0, 1], [0, 1], [0, 2], [0, 1]];
  KEEP.forEach((k, t) => { DESK[t] = k.map((i) => DESK[t][i]); });
  const SR = () => G.siren;
  /* ---------- Mục tiêu và hạn mức (v1.5, js/mandate.js) ---------- */
  const MD = () => G.mandate;
  // v1.7: các vai quỹ cùng mục tiêu +30%, cũng là ngưỡng mở vai tiếp theo
  // v1.13: Nhà đầu tư cá nhân: mục tiêu thắng thị trường (lãi hơn hoặc lỗ ít hơn S&P 500), không có hạn mức; thắng thị trường thì mở vai tiếp theo
  const UNLOCK = 0.3;
  const TARGET = { hedge: UNLOCK, pension: UNLOCK, retail: null, ib: UNLOCK };
  const BENCH_RET = () => PX.spx[N] / PX.spx[0] - 1;
  const MSPEC = {};
  // v1.6: nhà đầu tư cá nhân không có trần tiền mặt (giữ tiền trong khủng hoảng không phải vi phạm); quỹ hưu trí tối đa 50%; vai có đòn bẩy tính tỷ trọng trên tổng vị thế
  const MS = (w) => { const R = R_(w); return MSPEC[R.id] || (MSPEC[R.id] = R.beat ? { beat: true, target: null, caps: {}, single: null, cash: null, names: Object.fromEntries(ASSETS.map((x) => [x.id, x.name])) } : { target: TARGET[R.id], caps: { gold: 0.2 }, single: 0.4, exempt: ['spx'], cash: R.redeem ? 0.5 : null, gross: R.lev > 1, names: Object.fromEntries(ASSETS.map((x) => [x.id, x.name])) }); };
  const goalLbl = (R) => (R.beat ? 'Mục tiêu: thắng thị trường (chỉ số 500 công ty)' : `Mục tiêu ${pct(TARGET[R.id], 0)} tới ${DATES[N]}`);
  const unlockLbl = (R) => (R.beat ? 'thắng thị trường' : `đạt lãi từ ${pct(UNLOCK, 0)}`);
  const mandOn = (t) => t >= 1;
  const posNow = (w, withOrd) => Object.fromEntries(ASSETS.map((x) => [x.id, val(w, x.id) + (withOrd ? w.ord[x.id] || 0 : 0)]));
  const NOISE_WHY = 'Nhiễu: không có nguồn, chỉ là tiếng ồn trên sàn.';
  const deskOf = (w, t) => (SR() ? SR().shuffle(w, t, DESK[t].concat(SR().noise(w, t, 'us').map(([k, tx]) => [k, tx, 0, NOISE_WHY]))) : DESK[t]);
  const sigOf = (w, t) => (SR() ? SR().signal(w, PX.spx, t) : null);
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
    const w = { v: 15, strikes: 0, mfees: 0, step: 'intro', role: R ? R.id : null, S, t: 0, broker: null, cash: S, q: {}, dev: {}, ord: {}, frozen: 0, paid: 0, hist: [{ t: 0, E: S, B: S }], log: [], flags: {}, mc: 0, last: null, err: [], bust: false, done: false, nOrd: 0 };
    if (R && R.init) for (const [a, v] of Object.entries(R.init)) { w.q[a] = v / PX[a][0]; w.cash -= v; }
    return w;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R_ = (w) => RO[w.role] || ROLES[0];
  const eps = (w) => w.S * 0.0002;
  const maxLev = (w) => { const R = R_(w); return R.cut && w.t >= K + 1 ? 2 : R.lev; };
  const P = (w, a, i) => { i = i == null ? w.t : i; return (PX[a][i] || 0) * (i >= N ? 1 : (w.dev[a] || 1)); };
  const val = (w, a, i) => (w.q[a] || 0) * P(w, a, i);
  const equity = (w, i) => w.cash + ASSETS.reduce((s, x) => s + val(w, x.id, i), 0);
  const gross = (w, i) => ASSETS.reduce((s, x) => s + Math.abs(val(w, x.id, i)), 0);
  const perf = (w, i) => equity(w, i) + w.paid; // vốn + tiền đã trả cho thành viên (quỹ hưu trí)
  const bench = (w, i) => w.S * PX.spx[i] / PX.spx[0];
  const rnd = (v) => Math.round(v * 1e6) / 1e6;

  /* ---------- Định dạng ---------- */
  const nf = (v, d = 0) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
  // v1.7: đơn vị thống nhất USD · Nghìn USD · Triệu USD · Tỷ USD (số tiền trong game tính bằng Triệu USD)
  const unitOf = (v) => { v = Math.abs(v); return v >= 1000 ? [v / 1000, 'Tỷ USD', 2] : v >= 1 ? [v, 'Triệu USD', v < 10 ? 1 : 0] : v >= 0.001 ? [v * 1000, 'Nghìn USD', v * 1000 < 10 ? 1 : 0] : [v * 1e6, 'USD', 0]; };
  const money = (v) => { const s = v < 0 ? '−' : '', [x, u, d] = unitOf(v); return `${s}${nf(x, d)} ${u}`; };
  const sm = (v) => { const s = v < 0 ? '−' : v > 0 ? '+' : '', [x, u, d] = unitOf(v); return `${s}${nf(x, d)} ${u}`; };
  const step = (v) => nf(unitOf(v)[0]);
  const stepUnit = (R) => unitOf(R.steps[0])[1];
  const pct = (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nf(Math.abs(v) * 100, d)}%`;
  const price = (a, p) => (a === 'spx' ? nf(p, 2) : a === 'gold' ? `${nf(p, 0)} USD` : `${nf(p, 2)} USD`);
  const cls = (v) => (v > 0.0005 ? 'up chv' : v < -0.0005 ? 'down chv' : '');

  /* ---------- Kiểm tra lệnh ---------- */
  function check(w) {
    const errs = [], R = R_(w), e = eps(w);
    let G2 = 0;
    const G1 = gross(w);
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0, cur = val(w, a), nxt = cur + d;
      if (d && !has(a, w.t)) errs.push(`${x.name} chưa mở giao dịch ở phiên này.`);
      if (d && a === 'leh' && w.t >= K + 1 && !(Math.abs(nxt) <= Math.abs(cur) + e && cur * nxt >= -e)) errs.push('Lehman đã phá sản: bạn chỉ có thể đóng vị thế Lehman, không mở thêm.');
      if (d < 0 && !R.short && nxt < -e) errs.push(`${R.name} không được bán khống: bạn chỉ bán được số ${x.name} đang có.`);
      else if (d < 0 && SESS[w.t] && SESS[w.t].ban && x.fin && nxt < Math.min(0, cur) - e) errs.push(`Lệnh cấm của SEC: không được mở hay tăng bán khống ${x.name} trong phiên này.`);
      G2 += Math.abs(nxt);
    }
    const E = equity(w), L = maxLev(w);
    if (G2 > L * E + e && G2 > G1 + e) errs.push(L === 1 ? `Sau lệnh, quỹ cần ${money(G2)} nhưng chỉ có ${money(Math.max(E, 0))}. ${R.name} không được vay để mua.` : `Tổng vị thế sau lệnh là ${money(G2)}, vượt hạn mức đòn bẩy ${nf(L, 1)} lần vốn (${money(L * Math.max(E, 0))}). Hãy giảm bớt lệnh.`);
    return [...new Set(errs)];
  }
  // v1.12: hạn mức mua/bán thêm cho một mã (để bảng chi tiết gợi ý "tối đa"), bỏ qua lệnh đang chờ của chính mã đó
  function tkLim(w, a) {
    const R = R_(w), e = eps(w), E = equity(w), L = maxLev(w), cur = val(w, a);
    const others = ASSETS.reduce((s, x) => (x.id === a ? s : s + Math.abs(val(w, x.id) + (w.ord[x.id] || 0))), 0);
    const room = Math.max(0, L * E - others);
    if (a === 'leh' && w.t >= K + 1) return { buy: cur < -e ? -cur : 0, sell: cur > e ? cur : 0 };
    return { buy: Math.max(0, room - cur), sell: R.short ? Math.max(0, room + cur) : Math.max(0, cur) };
  }
  const depthAt = (a, t) => (RDATA.adv[a] && RDATA.adv[a][t] ? Math.max(5, RDATA.adv[a][t] * ADV_K) : A[a].depth);
  const panicAt = (t) => (RDATA.vix ? 0.5 + RDATA.vix[t] / 40 : 1 + PANIC[t]);
  // v1.13: độ khó Khủng hoảng: thị trường mỏng hơn, lệnh làm lệch giá gấp 1,5 lần
  function impactOf(w, a, d) { return clamp((d / depthAt(a, w.t) / 100) * panicAt(w.t) * (w.diff === 'crisis' ? 1.5 : 1), -0.15, 0.15); }
  const shockOf = (w, t) => (SR() && SR().shockAt ? (SR().shockAt(w, t == null ? w.t : t, N) ? SR().SHOCK : 0) : 0);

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
    const R = R_(w), e = eps(w), t = w.t, imp = {}, orders = [], shk = shockOf(w, t);
    let sellFin = 0;
    for (const x of ASSETS) {
      const a = x.id, d = w.ord[a] || 0;
      if (!d) continue;
      const cur0 = val(w, a);
      const p = P(w, a), i0 = impactOf(w, a, d), fill = p * (1 + i0 / 2 + Math.sign(d) * shk);
      w.q[a] = (w.q[a] || 0) + d / fill;
      if (Math.abs(w.q[a] * p) < e) w.q[a] = 0;
      w.cash -= d + Math.abs(d) * 0.001;
      imp[a] = (imp[a] || 0) + i0;
      orders.push({ a, d, imp: i0, slip: Math.abs(d) * (Math.abs(i0) / 2 + shk) });
      if (x.fin && d < 0) sellFin += -d;
      w.nOrd++;
      if (x.fin && d > 0 && cur0 >= -e && (t === K + 1 || t === K + 2 || t === K + 4)) w.flags.knife = 1;
      if (a === 'leh' && d < 0 && t === K) w.flags.shortLeh = 1;
      if (a === 'aig' && d < 0 && t <= K + 1 && cur0 <= e) w.flags.shortAig = 1;
      if (t === K + 7 && d > 0 && a !== 'gold' && !A[a].safe) w.flags.bottomBuy = 1;
      if (t === K + 7 && d < 0 && a !== 'gold' && !A[a].safe && cur0 > e) w.flags.bottomSell = 1;
      if (t === K + 4 && d < 0 && a !== 'gold' && !A[a].safe && cur0 > e) w.flags.panicSell = 1;
      if (a === 'gold' && d > 0 && t <= K + 1) w.flags.gold = 1;
      if (a === 'gs' && d > 0 && t === K + 3) w.flags.followBuffett = 1;
    }
    if (sellFin > 100) {
      const s = -((sellFin - 100) / 1500 / 100) * panicAt(t);
      imp.spx = (imp.spx || 0) + s;
      orders.push({ a: 'spx', spill: true, imp: s, d: 0 });
    }
    let mbr = [], mfee = 0;
    if (MD() && mandOn(t)) {
      const Eq = equity(w);
      mbr = MD().breaches(MS(w), posNow(w), w.cash, Eq);
      if (mbr.length && Eq > 0) { mfee = MD().fee(mbr, Eq); w.cash -= mfee; w.strikes = (w.strikes || 0) + 1; w.mfees = (w.mfees || 0) + mfee; }
    }
    const E0 = equity(w), G0 = gross(w);
    if (G0 > 0.8 * R.lev * E0 && R.lev > 1) w.flags.lever = 1;
    const v0 = Object.fromEntries(ASSETS.map((x) => [x.id, val(w, x.id)]));
    // v1.13: ghi hành vi của phiên để dựng bảng phân tích khẩu vị rủi ro cuối màn
    if (G.profile) {
      const risky = (a) => !A[a].safe && a !== 'gold', Eb = Math.max(E0, 1e-9);
      (w.bx = w.bx || []).push(G.profile.rec({
        risk: ASSETS.reduce((s2, x) => s2 + (risky(x.id) ? Math.abs(v0[x.id]) : 0), 0) / Eb,
        top: Math.max(0, ...ASSETS.map((x) => Math.abs(v0[x.id]))) / Eb, lev: G0 / Eb,
        n: orders.filter((o) => !o.spill).length, mk: t ? PX.spx[t] / PX.spx[t - 1] - 1 : 0,
        buyR: orders.filter((o) => !o.spill && o.d > 0 && risky(o.a)).reduce((s2, o) => s2 + o.d, 0) / Eb,
        sellR: orders.filter((o) => !o.spill && o.d < 0 && risky(o.a)).reduce((s2, o) => s2 - o.d, 0) / Eb,
        short: ASSETS.some((x) => v0[x.id] < -e),
      }));
    }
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
    if (R.broker && w.broker === 'leh' && w.t === K + 1) {
      const fz = Math.max(0, equity(w)) * 0.4;
      w.frozen = fz; w.cash -= fz;
      ev.push({ k: 'frozen', v: fz });
    }
    // bàn tự doanh: bị cắt vốn vay qua đêm sau khi Lehman sụp
    if (R.cut && w.t === K + 1) {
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
    w.last = { t, orders, pnl, ev, E0, E1: E, mbr: mbr.map((x) => x.text), mfee, shock: shk };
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
    const st = starsOf(w);
    const r = { v15: 1, stars: st.n, diff: w.diff || 'normal', E: h.E, S: w.S, ret: h.E / w.S - 1, bench: BENCH_RET(), mc: w.mc, n: w.nOrd, v: v.t, paid: w.paid, plays: (prev ? prev.plays : 0) + 1, prof: G.profile && w.bx ? G.profile.type(w.bx) : null };
    if (!prev || !prev.v15 || r.stars > (prev.stars || 0) || (r.stars === (prev.stars || 0) && r.ret >= prev.ret)) res[w.role] = r; else prev.plays = r.plays;
  }
  function starsOf(w) {
    const E = w.done ? w.hist[w.hist.length - 1].E : perf(w);
    return MD() ? MD().stars(MS(w), E / w.S - 1, BENCH_RET(), w.strikes || 0, !w.bust, { mc: w.mc }) : { n: 0, list: [] };
  }

  /* ---------- Giao diện ---------- */
  const av = (k, h) => { const p = PEOPLE[k]; return `<span class="sav" style="background:${p.c}" aria-hidden="true">${h.esc(ini(k))}</span>`; };
  const dav = (k, h) => `<span class="sav" style="background:${DESKP[k].c}" aria-hidden="true">${h.esc(k.slice(0, 2))}</span>`;
  const rav = (R, h, big) => `<span class="sav${big ? ' big' : ''}" style="background:${R.c}" aria-hidden="true">${h.esc(R.av)}</span>`;
  const dot = (x) => `<i class="wdot" style="background:${x.color}" aria-hidden="true"></i>`;
  let flashK = null; // v1.0: chỉ nháy giá khi vừa sang phiên mới
  const glossBox = () => ''; // v0.9: bỏ thuật ngữ
  const glossBox0 = (h) => `<details class="more"><summary>Thuật ngữ trong màn này</summary><dl class="small">${Object.entries(GLOSS).map(([k, v]) => `<dt><b>${h.esc(k)}</b></dt><dd style="margin:0 0 6px">${h.esc(v)}</dd>`).join('')}</dl></details>`;
  const hud = (w, h) => `<div class="hud schud"><span class="ttl">Giả định · Phố Wall 2008${w.role && w.step !== 'intro' ? ` · ${h.esc(R_(w).name)}` : ''}${w.step === 'trade' || w.step === 'after' ? ` · Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : ''}</span><span class="row" style="gap:6px"><button class="btn small ghost" data-act="go" data-to="home" title="Tiến trình được lưu">← Thoát</button></span></div>`;
  // v1.7: mở vai tiếp theo khi kết quả tốt nhất của vai trước lãi từ 30% (tài khoản quản trị mở tất cả)
  const isAdmin = (store) => !!(store.settings && store.settings.admin === true);
  const bestRet = (store, id) => { const r = store.wallRes && store.wallRes[id]; return r && r.v15 && typeof r.ret === 'number' ? r.ret : null; };
  // v1.13: vai trước có mục tiêu "thắng thị trường" thì mở vai sau khi kết quả tốt nhất thắng S&P 500
  const passed = (store, R) => { const b = bestRet(store, R.id); return b != null && (R.beat ? b > BENCH_RET() : b >= UNLOCK); };
  const unlocked = (store, i) => i === 0 || isAdmin(store) || passed(store, ROLES[i - 1]);
  // v1.17.6: khi mới chỉ mở vai đầu tiên thì chọn sẵn vai đó, người mới không phải quay lại trang chọn vai.
  const fresh = (store) => blank(ROLES.some((_, i) => i > 0 && unlocked(store, i)) ? null : ROLES[0].id);

  function compare(store, h, cur) {
    const res = store.wallRes || {};
    const rows = ROLES.filter((R) => res[R.id]);
    if (!rows.length) return '';
    const b = PX.spx[N] / PX.spx[0] - 1;
    return `<h3>Bảng xếp hạng các vai</h3>
      <div class="wcmpw"><table class="calc small wcmp"><thead><tr><th>Vai</th><th>Vốn đầu</th><th>Kết quả tốt nhất</th><th>Lãi/lỗ</th><th>Mua và giữ S&amp;P 500</th><th>Gọi ký quỹ</th></tr></thead><tbody>
      ${rows.map((R) => { const r = res[R.id]; return `<tr${R.id === cur ? ' class="on"' : ''}><td>${rav(R, h)} <b>${h.esc(R.name)}</b><br><small>${h.esc(r.v)}</small></td><td>${money(r.S)}</td><td>${money(r.E)}${r.paid ? `<br><small>gồm ${money(r.paid)} đã trả thành viên</small>` : ''}</td><td class="${cls(r.ret)}"><b>${pct(r.ret)}</b></td><td class="${cls(r.ret - b).replace(' chv', '')}">${pct(b)}<br><small>${r.ret >= b ? 'bạn hơn' : 'bạn kém'} ${nf(Math.abs(r.ret - b) * 100, 1)} điểm %</small></td><td>${r.mc}</td></tr>`; }).join('')}
      </tbody></table></div>
`;
  }

  function vIntro(store, w, h) {
    const R = w.role ? RO[w.role] : null;
    const card = (X, i) => {
      const open = unlocked(store, i), r = store.wallRes && store.wallRes[X.id];
      return `<button class="sopt wrole${w.role === X.id ? ' on' : ''}" data-act="Zrole" data-r="${X.id}" ${open ? '' : 'disabled'} aria-pressed="${w.role === X.id}">
        <span class="row" style="gap:10px;align-items:center;flex-wrap:nowrap">${rav(X, h, true)}<span><b>${h.esc(X.name)}</b><small>${open ? h.esc(X.org) : `${h.esc(unlockLbl(ROLES[i - 1]).replace(/^./, (c) => c.toUpperCase()))} ở vai “${h.esc(ROLES[i - 1].name)}” để mở${bestRet(store, ROLES[i - 1].id) != null ? ` (tốt nhất: ${pct(bestRet(store, ROLES[i - 1].id))})` : ''}`}</small></span></span>
        ${open ? `<span class="wchips">${X.rules.map((s) => `<i>${h.esc(s)}</i>`).join('')}</span>` : ''}
        ${open ? `<small class="muted">${h.esc(goalLbl(X))}</small>` : ''}
        ${r ? `<small class="wbest">Tốt nhất: ${r.v15 ? (() => { const n = Math.max(0, Math.min(3, Math.round(Number(r.stars)) || 0)); return '★'.repeat(n) + '☆'.repeat(3 - n) + ' · '; })() : ''}${money(r.E)} (${pct(r.ret)}) · ${h.esc(r.v)}</small>` : ''}</button>`;
    };
    const b = (id, t1, t2) => `<button class="sopt${w.broker === id ? ' on' : ''}" data-act="Zbroker" data-b="${id}" aria-pressed="${w.broker === id}"><b>${t1}</b><small>${t2}</small></button>`;
    const ready = R && (!R.broker || w.broker);
    return `<div class="paper sc">
      <div data-pg="1"><span class="tag hist">Giả định</span>${isAdmin(store) ? ' <span class="tag sim">Quản trị: mở mọi vai</span>' : ''}
      <h2 id="h" tabindex="-1" style="margin-top:8px">${NAME}</h2>
      <p class="lead">Thứ Hai đầu tháng 7. S&amp;P 500 vừa lập kỷ lục, lãi suất 5,25%, tiền vay dễ dàng. Có vài tin không vui về trái phiếu nhà ở, nhưng phần lớn chuyên gia cho rằng không đáng lo. Mười hai phiên trong hai năm rưỡi, một quỹ, và bạn ra lệnh.</p>
      ${G.learn ? G.learn.map({ ctx: MAP.ctx, groups: MAP.groups, assets: ASSETS }, h) : ''}
      ${G.learn ? G.learn.chips(['ban-khong', 'ky-quy', 'don-bay', 'trai-phieu', 'thanh-khoan', 'vay-qua-dem', 'doi-tac'], h) : ''}</div>
      <div data-pg="2"><h3>Chọn vai</h3>
      <p class="small muted" style="margin:-4px 0 8px">Bắt đầu với Nhà đầu tư cá nhân: chỉ cần thắng thị trường để mở vai tiếp theo. Các vai quỹ cần lãi từ ${pct(UNLOCK, 0)} và giữ hạn mức. <button class="btn ghost small" data-act="Ztut" data-s="0">Xem hướng dẫn</button></p>
      <div class="sopts wroles">${ROLES.map(card).join('')}</div>
      ${R && R.broker ? `<h3>Ai giữ tiền của quỹ?</h3>
      <div class="sopts two">${b('leh', 'Lehman Brothers', 'Quan hệ lâu năm, chi nhánh London cho vay cổ phiếu để bán khống rất dễ.')}${b('gs', 'Goldman Sachs', 'Uy tín, nhưng thủ tục chặt và soát rủi ro kỹ.')}</div>` : ''}</div>
      <div data-pg="3">${compare(store, h)}
      ${glossBox(h)}
      ${SR() ? SR().diffPick(store, h) : ''}${G.pacePick ? G.pacePick(store, h) : ''}
      <p class="small muted">Tin tức và giá là thật. Quỹ của bạn và lời đồn trong bàn tin là hư cấu.</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button>${ready ? `<button class="btn primary" data-act="Zstart">Vào vai ${h.esc(R.name)} · ${h.esc(DATES[0])}</button>` : `<button class="btn primary only-d" data-act="Zstart" disabled>${R ? `Vào vai ${h.esc(R.name)} · ${h.esc(DATES[0])}` : 'Chọn một vai để bắt đầu'}</button><button class="btn primary only-m" data-act="ipg" data-d="-1">${R ? '← Chọn nơi giữ tiền của quỹ' : '← Chọn một vai để bắt đầu'}</button>`}</div></div></div>`;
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
      <div class="sg"><small>Vốn${R.redeem ? ' của quỹ' : ''}</small><b>${money(E)}</b><small class="${cls((E + w.paid) / base - 1)}">${pct((E + w.paid) / base - 1)} so với ban đầu${w.paid ? ', tính cả tiền đã trả' : ''}</small></div>
      <div class="sg"><small>Tiền mặt${w.cash < -eps(w) ? ' (đang vay)' : ''}</small><b>${money(w.cash)}</b>${w.frozen > 0 ? `<small>Kẹt ở Lehman: ${money(w.frozen)}</small>` : w.paid ? `<small>Đã trả thành viên: ${money(w.paid)}</small>` : '<small>&nbsp;</small>'}</div>
      <div class="sg"><small>Đòn bẩy${withOrd ? ' sau lệnh' : ''}</small><b>${nf(lev, 2)}×</b><small>tối đa ${nf(L, 1)}×${R.mm ? `, gọi ký quỹ khi vốn &lt; ${nf(R.mm * 100)}%` : ', không được vay'}</small></div>
      ${R.mm ? `<div class="sbar" style="grid-column:1/-1"><span>Vốn trên tổng vị thế</span><i><b style="width:${clamp(room * 100, 0, 100)}%;background:${bad ? 'var(--down)' : 'var(--act-l)'}"></b><span class="wline" style="left:${R.mm * 100}%" title="Mức gọi ký quỹ"></span></i><em>${Gr > 0 ? (room >= 1 ? '≥100%' : nf(room * 100, 0) + '%') : '—'}</em></div>` : ''}
    </div>`;
  }

  function mandBox(w, h) {
    if (!MD()) return '';
    const spec = MS(w), pos = posNow(w, true), cashA = w.cash - Object.values(w.ord).reduce((s2, v) => s2 + (v || 0), 0);
    const Eq = equity(w), br = MD().breaches(spec, pos, cashA, Eq), items = MD().meters(spec, pos, cashA, Eq);
    const live = { ret: (Eq + w.paid) / w.S - 1, bench: PX.spx[w.t] / PX.spx[0] - 1, breaches: mandOn(w.t) ? br : [], strikes: w.strikes || 0, E: Eq, money, items };
    if (!mandOn(w.t) && MD().hasCaps(spec)) return MD().panel(spec, live, h).replace('<small class="mok">Danh mục sau lệnh nằm trong hạn mức.</small>', `<small class="mok">Phiên làm quen: hạn mức áp dụng từ phiên 2${br.length ? '. Nếu là phiên 2, danh mục này sẽ vi phạm' : ''}.</small>`);
    return MD().panel(spec, live, h);
  }
  function macroStrip(w, h) {
    const M = RDATA.macro;
    if (!M) return '';
    const it = [['VIXCLS', 'VIX', 'chỉ số sợ hãi'], ['TEDRATE', 'TED', 'điểm %, rủi ro cho vay liên ngân hàng'], ['DFF', 'Lãi suất Fed', '%'], ['DGS10', 'Lợi suất 10 năm', '%'], ['DGS3MO', 'Lợi suất 3 tháng', '%, tín phiếu Kho bạc']].filter(([k]) => M[k] && M[k][w.t] != null);
    if (!it.length) return '';
    return `<div class="wmac">${it.map(([k, n, u]) => { const v = M[k][w.t], p = w.t ? M[k][w.t - 1] : null; return `<div title="${h.esc(u)} · nguồn FRED"><small>${h.esc(n)}</small><b>${nf(v, 2)}</b>${p != null ? `<small class="${k === 'VIXCLS' || k === 'TEDRATE' ? cls(p - v) : ''}">${v >= p ? '▲' : '▼'} ${nf(Math.abs(v - p), 2)}</small>` : ''}</div>`; }).join('')}<span class="small muted">Số thật từ FRED tại ${h.esc(DATES[w.t])}</span></div>`;
  }
  function newsList(items, h, late) {
    return `<ul class="wnews${late ? ' late' : ''}">${items.map(([k, d, tx]) => `<li>${av(k, h)}<div><b>${h.esc(PEOPLE[k].n)}</b> <small>${h.esc(PEOPLE[k].r)}</small><p>${h.esc(tx)}</p></div></li>`).join('')}</ul>`;
  }

  function vTrade(store, w, h) {
    const S = SESS[w.t], R = R_(w), e = eps(w);
    let news;
    if (R.slow) {
      const now = S.news.filter((n) => n[0] === 'TT'), hid = S.news.length - now.length;
      const late = w.t ? SESS[w.t - 1].news.filter((n) => n[0] !== 'TT') : [];
      news = `${newsList(now, h)}${hid ? `<p class="small muted">Bạn nhận tin chậm: ${hid} tin khác của phiên này sẽ đến tay bạn ở phiên sau.</p>` : ''}${late.length ? `<h3 class="small" style="margin:10px 0 0">Tin bạn mới đọc được (của phiên ${h.esc(DATES[w.t - 1])})</h3>${newsList(late, h, true)}` : ''}`;
    } else news = newsList(S.news, h);
    const fl = flashK !== w.role + ':' + w.t; flashK = w.role + ':' + w.t;
    const [s1, s2] = R.steps;
    const rowOf = (x) => {
      const a = x.id, p = P(w, a), prev = w.t && has(a, w.t - 1) ? P(w, a, w.t - 1) : null;
      const real = PX[a][w.t], dv = (w.dev[a] || 1) - 1;
      const v = val(w, a), d = w.ord[a] || 0;
      const lehDead = a === 'leh' && w.t >= K + 1;
      const banned = S.ban && x.fin && R.short;
      const est = d ? impactOf(w, a, d) : 0;
      const after = v + d;
      const ctl = (v2) => { const dis = (lehDead && (v2 > 0 ? v >= -e : v <= e)) || (v2 < 0 && !R.short && after + v2 < -e && after <= e); return `<button class="btn small ${v2 > 0 ? 'buy' : 'sell'} ${Math.abs(v2) === s2 ? 's2' : 's1'}" data-act="Zord" data-a="${a}" data-v="${v2}" ${dis ? 'disabled' : ''} aria-label="${v2 > 0 ? 'Mua thêm' : 'Bán bớt'} ${step(v2)} ${stepUnit(R)} ${h.esc(x.name)}"><span class="bl">${v2 > 0 ? '+' : '−'}${step(v2)}</span><span class="bm">${v2 > 0 ? 'Mua' : 'Bán'}</span></button>`; };
      const lim = tkLim(w, a);
      const tko = (sg) => { const dis = sg > 0 ? lim.buy < e && d <= 0 : lim.sell < e && d >= 0; return `<button class="btn small ${sg > 0 ? 'buy' : 'sell'} tko" data-act="tkOpen" data-a="${a}" data-s="${sg > 0 ? 'buy' : 'sell'}" ${dis ? 'disabled' : ''} aria-label="${sg > 0 ? 'Mua' : 'Bán'} ${h.esc(x.name)}: chọn số tiền"><span class="bm">${sg > 0 ? 'Mua' : 'Bán'}</span></button>`; };
      return `<div class="wo${d ? ' has' : ''}">
        <button type="button" class="wn" data-act="tkOpen" data-a="${a}" aria-label="Xem biểu đồ và đặt lệnh ${h.esc(x.name)}">${dot(x)}<span><b>${h.esc(x.name)}</b> <small class="muted">${h.esc(x.tk)}</small><small>${h.esc(x.sub)}${lehDead ? ' · đã phá sản' : ''}${banned ? ' · cấm bán khống' : ''}</small></span></button>
        <div class="wp"><b class="${fl && prev ? (p >= prev ? 'pf up' : 'pf dn') : ''}">${price(a, p)}</b>${G.miniSpark ? G.miniSpark(PX[a].slice(0, w.t + 1).map((v, i) => (has(a, i) ? (i === w.t ? p : v) : null)), x.name) : ''}${prev ? `<small class="${cls(p / prev - 1)}"><span class="chg">${pct(p / prev - 1)}</span><span class="xl"> so với phiên trước</span></small>` : '<small class="xl">&nbsp;</small>'}${Math.abs(dv) > 0.0005 ? `<small class="tag sim xl" title="Giá lịch sử: ${price(a, real)}">giả định ${pct(dv)} so với lịch sử</small>` : ''}</div>
        <div class="wv"><small>Vị thế<span class="xs">:</span></small><b class="${v < -e ? 'down' : ''}">${Math.abs(v) < e ? '—' : (v < 0 ? 'Bán khống ' : 'Mua ') + money(Math.abs(v))}</b></div>
        <div class="wctl">${tko(-1)}<span class="wamt${d > 0 ? ' up' : d < 0 ? ' down' : ''}" aria-live="polite">${d ? (d > 0 ? 'Mua ' : 'Bán ') + money(Math.abs(d)) : 'Không đặt lệnh'}${d ? `<small class="xl">${Math.abs(est) < 0.0005 ? 'quá nhỏ để làm lệch giá' : `giá lệch khoảng ${pct(est)} <em>(giả định)</em>`}</small>` : ''}</span>${tko(1)}${Math.abs(v) > e ? `<button class="btn small ghost xall" data-act="Zclose" data-a="${a}">Đóng</button>` : ''}</div>
      </div>`;
    };
    // v1.11: chia lệnh thành hai ô Cổ phiếu / Trái phiếu và vàng
    const SAFE = { lqd: 1, tlt: 1, shy: 1, gold: 1 };
    const live = ASSETS.filter((x) => has(x.id, w.t));
    const stk = live.filter((x) => !SAFE[x.id]).map(rowOf).join(''), bnd = live.filter((x) => SAFE[x.id]).map(rowOf).join('');
    const nOrd = Object.values(w.ord).filter(Boolean).length;
    const errs = w.err && w.err.length ? `<div class="note warn" role="alert">${w.err.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : '';
    const shk = shockOf(w);
    const shockNote = shk ? `<div class="note warn shock" role="alert"><b>⚡ Phiên sốc thanh khoản.</b> Người mua và người bán rút khỏi thị trường. Lệnh phiên này khớp lệch ${nf(shk * 100)}% so với bảng giá (mua đắt hơn, bán rẻ hơn). Đứng yên cũng là một lựa chọn.</div>` : '';
    const rule = R.redeem ? 'Thị trường giảm mạnh thì thành viên rút tiền ở cuối giai đoạn: hãy giữ đủ tiền mặt để khỏi bị buộc bán.' : R.cut && w.t <= K ? 'Bạn đang vay qua đêm để giữ vị thế. Nếu bên cho vay hoảng, hạn mức có thể bị cắt.' : '';
    // v1.11: băng chỉ số chạy (vĩ mô + giá từng mã) và bảng giá kiểu Phố Wall
    const bfmt = (v) => nf(v, 2);
    const brows = live.map((x) => G.boardRow ? G.boardRow(x, PX[x.id].map((v, i) => (i <= w.t && has(x.id, i) ? P(w, x.id, i) : null)), w.t, bfmt) : null).filter(Boolean);
    const M = RDATA.macro, mac = M ? [['VIXCLS', 'VIX (sợ hãi)'], ['TEDRATE', 'TED'], ['DFF', 'Lãi suất Fed'], ['DGS10', 'Lợi suất 10 năm'], ['DGS3MO', 'Lợi suất 3 tháng']].filter(([k]) => M[k] && M[k][w.t] != null).map(([k, n]) => { const v = M[k][w.t], q = w.t ? M[k][w.t - 1] : null; return { k: n, v: nf(v, 2), ch: q != null ? `${v >= q ? '▲' : '▼'} ${nf(Math.abs(v - q), 2)}` : '', cl: 'flat' }; }) : [];
    const itape = G.indexTape ? G.indexTape(mac, brows, h) : '';
    const board = G.priceBoard ? G.priceBoard({ sess: `Phiên ${w.t + 1}/${N}`, when: DATES[w.t], unit: 'USD', rows: brows, noTape: true }, h) : '';
    return `${itape}<div class="lay">
      <div class="lside">
        <section class="paper sc wcol lbox lrisk">
          <h3 class="lh">Rủi ro</h3>
          <div data-pane="news">${SR() ? SR().box(sigOf(w, w.t), h) : ''}</div>
          <div data-pane="port">${mandBox(w, h)}</div>
          <div data-pane="port">${risk(w, h, nOrd > 0)}</div>
          ${rule ? `<p class="small sin" style="margin:8px 0 0" data-pane="port">${h.esc(rule)}</p>` : ''}
        </section>
        <section class="paper sc wcol lbox lnews" data-pane="news">
          <h3 class="lh">Tin tức</h3>
          <div class="tick"><b>Phiên ${w.t + 1}/${N}</b><span>${h.esc(DATES[w.t])}</span></div>
          <h2 id="h" tabindex="-1" style="margin:6px 0">${h.esc(S.title)}</h2>
          ${shockNote}
          ${news}
          ${S.tip && (S.ban || w.t === K + 1) ? `<p class="small sin">${h.esc(S.tip)}</p>` : ''}
        </section>
        <section class="paper sc wcol lbox ldesk" data-pane="news">
          <h3 class="lh">Tin đồn <small>đúng sai lộ ra ở phiên sau</small></h3>
          <ul class="wnews desk">${deskOf(w, w.t).map(([k, tx]) => `<li>${dav(k, h)}<div><b>${h.esc(DESKP[k].n)}</b><p>“${h.esc(tx)}”</p></div></li>`).join('')}</ul>
        </section>
      </div>
      <div class="lmain">
        ${board}
        <p class="small muted lnote" data-pane="ord">${h.esc(R.org)} · bấm vào mã, Mua hoặc Bán để chọn số tiền${R.short ? ' (Bán khi chưa có cổ phiếu là bán khống)' : ''} · <button class="btn ghost small" data-act="Ztut" data-s="0">Hướng dẫn</button></p>
        ${shk ? `<div data-pane="ord">${shockNote}</div>` : ''}
        <div class="lord">
          <section class="paper sc wcol lbox" data-pane="ord"><h3 class="lh">Cổ phiếu</h3><div class="wb">${stk}</div></section>
          <section class="paper sc wcol lbox" data-pane="ord"><h3 class="lh">Trái phiếu và vàng <small>tài sản trú ẩn</small></h3><div class="wb">${bnd}</div></section>
        </div>
        ${errs}
        <div class="row end crow" style="margin-top:12px">${nOrd ? '<button class="btn ghost small" data-act="Zclear">Xoá các lệnh</button>' : ''}<button class="btn primary" data-act="Zcommit">${nOrd ? `Khớp ${nOrd} lệnh và` : 'Không giao dịch,'} sang ${w.t + 1 < N ? 'phiên ' + h.esc(DATES[w.t + 1]) : 'cuối màn'}</button></div>
      </div></div>${tkHtml(w, h)}`;
  }
  function tkHtml(w, h) {
    const st = G.ui && G.ui.state.tk; if (!st || !A[st.a] || !has(st.a, w.t) || !G.ticket) return '';
    const R = R_(w), x = A[st.a], a = x.id, e = eps(w), v = val(w, a), d = w.ord[a] || 0, lim = tkLim(w, a);
    const s = PX[a].slice(0, w.t + 1).map((q, i) => (has(a, i) ? P(w, a, i) : null)), ok = s.filter((q) => q != null);
    const prevI = w.t && has(a, w.t - 1) ? s[w.t - 1] : null, [u0] = unitOf(R.steps[0]);
    const est = d ? impactOf(w, a, d) : 0;
    // v1.13: dữ liệu để cảnh báo hạn mức ngay trong bảng đặt lệnh (lệnh mới thay lệnh đang chờ của mã này)
    const spec = MS(w), cap = MD() ? MD().capOf(spec, a) : null;
    const othG = ASSETS.reduce((s2, y) => (y.id === a ? s2 : s2 + Math.abs(val(w, y.id) + (w.ord[y.id] || 0))), 0);
    const othO = ASSETS.reduce((s2, y) => (y.id === a ? s2 : s2 + (w.ord[y.id] || 0)), 0);
    const mlim = MD() && MD().hasCaps(spec) ? { name: x.name, cap: cap == null ? null : cap, cur: v, oth: othG, E: equity(w), gross: !!spec.gross, cash: w.cash - othO, ccap: spec.cash, on: mandOn(w.t) } : null;
    const shk = shockOf(w);
    return G.ticket({ P: 'Z', lim: mlim, a, tk: x.tk, name: x.name, sub: x.sub, color: x.color, series: s, fmt: (q) => price(a, q), money, amtFmt: money,
      p: s[w.t], prev: prevI, p0: ok[0], hi: Math.max(...ok), lo: Math.min(...ok), d,
      held: Math.abs(v) < e ? '—' : (v < 0 ? 'Bán khống ' : '') + money(Math.abs(v)),
      maxBuy: lim.buy, maxSell: lim.sell, steps: R.steps, inK: u0 / R.steps[0], inU: unitOf(R.steps[0])[1], d0: DATES[0], d1: DATES[w.t],
      note: [shk ? `⚡ Phiên sốc: lệnh khớp lệch ${nf(shk * 100)}% so với giá trên bảng.` : '', R.short ? 'Bán nhiều hơn số đang giữ là bán khống.' : '', d && Math.abs(est) >= 0.0005 ? `Lệnh đang chờ làm giá lệch khoảng ${pct(est)} (giả định).` : '', 'Lệnh lớn làm giá lệch nhiều hơn khi thị trường hoảng loạn.'].filter(Boolean).join(' ') }, h);
  }

  function vAfter(store, w, h) {
    const L = w.last, e = eps(w);
    const E1 = equity(w), dE = E1 - L.E0;
    const pnl = L.pnl.length ? `<table class="calc small"><thead><tr><th>Tài sản</th><th>Giá ${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</th><th>Lãi/lỗ</th></tr></thead><tbody>${L.pnl.map((r) => `<tr><td>${dot(A[r.a])}${h.esc(A[r.a].name)}${r.v0 < 0 ? ' <small>(bán khống)</small>' : ''}</td><td>${price(r.a, r.p0)} → ${price(r.a, r.p1)}${Math.abs(r.dev - 1) > 0.0005 ? ` <small class="tag sim">giả định ${pct(r.dev - 1)}</small>` : ''}</td><td class="${cls(r.v1 - r.v0)}"><b>${sm(r.v1 - r.v0)}</b></td></tr>`).join('')}</tbody></table>` : '<p class="small">Bạn không giữ vị thế nào trong giai đoạn này, tiền mặt đứng yên.</p>';
    const ords = L.orders.filter((o) => !o.spill && Math.abs(o.imp) >= 0.0005);
    const tiny = L.orders.filter((o) => !o.spill).length && !ords.length;
    const spill = L.orders.find((o) => o.spill);
    const imp = ords.length ? `<div class="sreal"><b>Dấu chân của bạn trên thị trường <span class="tag sim">giả định</span></b><ul class="srip">${ords.map((o) => `<li><span class="sto">${o.d > 0 ? 'Mua' : 'Bán'} ${money(Math.abs(o.d))} ${h.esc(A[o.a].name)}</span>${o.imp > 0 ? '▲' : '▼'} ${nf(Math.abs(o.imp) * 100, 1)}% · trượt giá ${money(o.slip)}</li>`).join('')}${spill ? `<li><span class="sto">Bán tháo cổ phiếu tài chính</span>kéo S&amp;P 500 ▼ ${nf(Math.abs(spill.imp) * 100, 2)}%</li>` : ''}</ul></div>`
      : tiny ? '<p class="small muted">Lệnh của bạn quá nhỏ so với thị trường nên không làm giá nhúc nhích. Bạn chịu giá do các quỹ lớn tạo ra.</p>' : '';
    const ev = L.ev.map((x) => x.k === 'frozen'
      ? `<div class="note warn"><b>Tài khoản ở Lehman bị phong toả.</b> Khi Lehman phá sản, tài sản quỹ gửi ở chi nhánh London bị kẹt lại trong thủ tục phá sản. ${money(x.v)} (40% vốn) không dùng được nữa cho tới cuối màn. Phần trăm bị kẹt và thu hồi trong màn chơi là <span class="tag sim">giả định</span>.</div>`
      : x.k === 'mc' ? `<div class="note warn"><b>Gọi ký quỹ!</b> Vốn tụt dưới ${nf(R_(w).mm * 100)}% tổng vị thế. Bên cho vay buộc bán ${money(x.v)} vị thế ngay lập tức, phạt trượt giá ${money(x.pen)}.</div>`
        : x.k === 'redeem' ? `<div class="note warn"><b>Thành viên rút tiền.</b> Thị trường giảm, nhiều giáo viên lo cho tiền hưu và rút ${money(x.v)}.${x.forced ? ` Quỹ thiếu tiền mặt nên phải bán ${money(x.forced)} cổ phiếu ở giá thấp để trả.` : ' Quỹ trả bằng tiền mặt có sẵn, không phải bán cổ phiếu.'}</div>`
          : x.k === 'cut' ? `<div class="note warn"><b>Bị cắt vốn vay qua đêm.</b> Sau khi Lehman sụp, các bên cho vay chỉ chấp nhận đòn bẩy 2 lần. Bàn của bạn buộc phải bán ${money(x.v)} vị thế ngay, phạt trượt giá ${money(x.pen)}.</div>`
            : x.k === 'cutok' ? '<div class="note"><b>Hạn mức vay qua đêm bị cắt còn 2 lần vốn.</b> Bàn của bạn đang dùng ít đòn bẩy nên không bị buộc bán.</div>'
              : `<div class="note warn"><b>${R_(w).redeem ? 'Quỹ cạn vốn' : 'Phá sản'}.</b> Vốn đã về ${money(x.v)}. Bên cho vay thanh lý toàn bộ tài khoản.</div>`).join('');
    const desk = `<details class="more"><summary>Lời đồn phiên trước: ai nói đúng?</summary><ul class="wnews desk">${deskOf(w, L.t).map(([k, tx, ok, why]) => `<li>${dav(k, h)}<div><b>${h.esc(DESKP[k].n)}</b> <span class="tag ${ok ? 'ok' : 'rumor'}">${ok ? 'Đúng' : 'Nhiễu'}</span><p class="small muted" style="margin:2px 0">“${h.esc(tx)}”</p><p style="margin:2px 0">${h.esc(why)}</p></div></li>`).join('')}</ul></details>`;
    return `<div class="paper sc">
      <div class="tick"><b>Kết thúc giai đoạn</b><span>${h.esc(DATES[L.t])} → ${h.esc(DATES[w.t])}</span></div>
      <h2 id="h" tabindex="-1" style="margin:6px 0">Vốn: ${money(E1)} <small class="${cls(dE)}">(${sm(dE)})</small></h2>
      <p>${h.esc(AFTER[w.t])}</p>
      ${(() => { const j = SR() && SR().judge(sigOf(w, L.t)); return j ? `<p class="sjudge"><span class="tag ${j.cls}">${h.esc(j.tag)}</span> ${h.esc(j.text)}</p>` : ''; })()}
      ${L.shock ? `<p class="small sin">⚡ Phiên sốc thanh khoản: các lệnh của bạn khớp lệch ${nf(L.shock * 100)}% so với bảng giá.</p>` : ''}
      ${L.mbr && L.mbr.length ? `<div class="note warn"><b>Vi phạm hạn mức, mất ${money(L.mfee)} phí vi phạm.</b>${L.mbr.map((x) => `<p style="margin:2px 0">${h.esc(x)}</p>`).join('')}</div>` : ''}
      ${ev}
      ${G.fold ? G.fold('pnl', 'Lãi/lỗ chi tiết', pnl + imp) : pnl + imp}
      ${desk}
      <p class="small muted">Cùng lúc, nếu chỉ mua và giữ quỹ S&amp;P 500 từ ${h.esc(DATES[0])}, ${money(w.S)} sẽ còn ${money(bench(w, w.t))}.</p>
      <div class="row end nrow"><button class="btn primary" data-act="Znext">${w.bust || w.t >= N ? 'Xem kết quả' : `Vào phiên ${w.t + 1}/${N} · ${h.esc(DATES[w.t])}`}</button></div></div>`;
  }

  // v1.6: "Thắng cơn bão" theo mục tiêu của vai; thêm bậc "Có lãi" để lãi chưa tới mục tiêu không bị gọi là "Giữ được vốn"
  function verdict(w) {
    const E = w.hist[w.hist.length - 1].E, B = bench(w, N), S0 = w.S, ret = E / S0 - 1, tg = TARGET[R_(w).id] || 0, br = B / S0 - 1;
    if (w.bust) return { t: 'Mất trắng', x: 'Đòn bẩy và thị trường đi ngược chiều đã xoá sạch vốn. Đây là cách nhiều quỹ và nhà đầu tư thật đã biến mất năm 2008.' };
    if (R_(w).beat) {
      const pa = (x) => `${nf(Math.abs(x) * 100, 1)}%`;
      if (ret > 0.02) return { t: 'Thắng cơn bão', x: `Bạn kết thúc có lãi ${pct(ret)} trong khi thị trường mất ${pa(br)}. Mục tiêu thắng thị trường: đạt.` };
      if (ret >= -0.03) return { t: 'Giữ được vốn', x: `Thị trường mất ${pa(br)}, còn bạn gần như nguyên vốn (${pct(ret)}). Mục tiêu thắng thị trường: đạt.` };
      if (ret > br) return { t: 'Thắng thị trường', x: `Bạn lỗ ${pa(ret)}, ít hơn mức ${pa(br)} của người chỉ mua và giữ S&P 500. Mục tiêu thắng thị trường: đạt.` };
      return { t: 'Bị cơn bão cuốn đi', x: `Bạn lỗ ${pa(ret)}, nhiều hơn cả người chỉ mua và giữ S&P 500 (${pct(br)}). Mục tiêu thắng thị trường: chưa đạt.` };
    }
    if (ret >= tg && ret > 0.02) return { t: 'Thắng cơn bão', x: `Bạn kết thúc với ${pct(ret)} và đạt mục tiêu ${pct(tg, 0)}, trong khi phần lớn nhà đầu tư thua lỗ nặng.` };
    if (ret > 0.02) return { t: 'Có lãi giữa cơn bão', x: `Bạn kết thúc có lãi ${pct(ret)}, dù chưa tới mục tiêu ${pct(tg, 0)}. Mua và giữ S&P 500 thì lỗ ${pct(Math.abs(B / S0 - 1))}.` };
    if (ret >= -0.03) return { t: 'Giữ được vốn', x: 'Bạn đi qua cuộc khủng hoảng tệ nhất kể từ thập niên 1930 mà gần như không mất tiền.' };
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
    const X = (i) => 86 + (i * (W - 106)) / N, Y = (x) => 14 + ((mx - x) * (Hh - 44)) / (mx - mn || 1);
    // v1.7: bỏ mốc trục quá gần nhau (trước đây "2,1 tỷ" đè lên "2,0 tỷ")
    const ticks = [mn, S0, mx / 1.05].filter((x, i, arr) => arr.findIndex((y) => Math.abs(y - x) < (mx - mn) * 0.08) === i);
    const lab = (x) => money(x).replace(/,00 /, ' ');
    const chart = `<svg viewBox="0 0 ${W} ${Hh}" class="send" role="img" aria-label="Kết quả của bạn so với mua và giữ S&amp;P 500">
      ${ticks.map((x) => `<line x1="86" x2="${W - 20}" y1="${Y(x)}" y2="${Y(x)}" stroke="#cfc6b0"/><text x="80" y="${Y(x) + 4}" font-size="10" text-anchor="end" fill="#4f5d6a">${lab(x)}</text>`).join('')}
      ${DATES.map((d, i) => (i % 2 === 0 || i === N ? `<text x="${X(i)}" y="${Hh - 8}" font-size="9.5" text-anchor="middle" fill="#4f5d6a">${h.esc(d.replace(/\/(20)?(\d\d)$/, '/$2'))}</text>` : '')).join('')}
      <polyline fill="none" stroke="#a3321d" stroke-width="2.5" stroke-dasharray="6 5" points="${pts.map((p) => `${X(p.t)},${Y(p.B)}`).join(' ')}"/>
      <polyline fill="none" stroke="#14675d" stroke-width="4" points="${pts.map((p) => `${X(p.t)},${Y(p.E)}`).join(' ')}"/></svg>
      <div class="legend"><span><i style="background:#14675d"></i>${R.redeem ? 'Vốn quỹ cộng tiền đã trả thành viên' : 'Vốn của bạn'}</span><span><i style="background:#a3321d"></i>Nếu chỉ mua và giữ S&amp;P 500</span></div>`;
    const people = [
      ['HP', 'Để Lehman phá sản, rồi đề xuất và triển khai TARP, bơm vốn trực tiếp vào ngân hàng từ tháng 10/2008.'],
      ['BB', 'Cho AIG vay 85 Tỷ USD, hạ lãi suất về gần 0 và bắt đầu mua trái phiếu quy mô lớn.'],
      ['DF', 'Điều hành Lehman đến ngày phá sản. Cổ phiếu Lehman gần như về 0.'],
      ['JD', 'Mua Bear Stearns (3/2008) và Washington Mutual (9/2008); JPMorgan đi qua khủng hoảng mạnh hơn hầu hết đối thủ.'],
      ['WB', 'Đầu tư 5 Tỷ USD vào Goldman Sachs (23/9/2008) và 3 Tỷ USD vào General Electric (10/2008), công khai kêu gọi mua cổ phiếu Mỹ.'],
      ['EL', 'Nhận lương 1 USD một năm để điều hành AIG sau khi được nhà nước cứu.'],
    ];
    const i = ROLES.indexOf(R), nx = ROLES[i + 1], nxOpen = nx && unlocked(store, i + 1);
    const nextBtn = nxOpen ? `<button class="btn primary" data-act="Zrole2" data-r="${nx.id}">Mở vai tiếp theo: ${h.esc(nx.name)}</button>` : '';
    return `<div class="paper sc flip"><span class="tag hist">${h.esc(R.name)} · Kết quả</span>
      <h2 id="h" tabindex="-1" style="margin-top:8px">${h.esc(v.t)}</h2><p>${h.esc(v.x)}</p>
      ${MD() ? MD().starsHtml(starsOf(w), h) : ''}
      <div class="sgs"><div class="sg"><small>${R.redeem ? 'Vốn cuối + tiền đã trả' : 'Vốn cuối 31/12/2009'}</small><b>${money(E)}</b></div><div class="sg${E < S0 ? ' bad' : ''}"><small>So với ban đầu</small><b>${pct(E / S0 - 1)}</b></div><div class="sg"><small>Mua và giữ S&amp;P 500</small><b>${money(B)}</b></div><div class="sg"><small>Số lệnh · gọi ký quỹ</small><b>${w.nOrd} · ${w.mc}</b></div></div>
      ${w.back ? `<p class="small">Đã gồm ${money(w.back)} lấy lại được từ tài khoản bị kẹt ở Lehman (70% số bị kẹt, <span class="tag sim">giả định</span>).</p>` : ''}
      <div class="fig">${chart}</div>
      <div class="wbadges">${w.diff === 'crisis' ? '<span class="dcr">Độ khó Khủng hoảng</span>' : ''}${w.strikes ? `<span>Vi phạm hạn mức ${w.strikes} phiên · phí ${money(w.mfees || 0)}</span>` : ''}${lessons(w).map(([t1]) => `<span>${h.esc(t1)}</span>`).join('')}</div>
      ${compare(store, h, w.role)}
      ${nx ? (nxOpen ? `<div class="note">🔓 Đã mở vai <b>${h.esc(nx.name)}</b>${isAdmin(store) && !passed(store, R) ? ' (quyền quản trị)' : ''}</div>` : `<div class="note warn">🔒 Vai <b>${h.esc(nx.name)}</b> mở khi bạn ${h.esc(unlockLbl(R))} ở vai này. Lần này: ${pct(E / S0 - 1)}${R.beat ? `, thị trường ${pct(BENCH_RET())}` : ''}. Thử lại nhé.</div>`) : ''}
      ${G.profile && w.bx && w.bx.length ? G.profile.html(w.bx, h, { lev: R.lev > 1, short: R.short }) : ''}
      <div class="reveal"><small>Bạn vừa đi qua</small><b>${h.esc(REAL_NAME)}</b><span>${h.esc(REVEAL)}</span></div>
      ${G.learn ? G.learn.reveal(ASSETS.map((x) => { const i0 = PX[x.id].findIndex((q) => q != null); return { tk: x.tk, name: x.name, real: x.real, color: x.color, ret: i0 >= 0 && PX[x.id][i0] > 0 ? PX[x.id][N] / PX[x.id][i0] - 1 : null, from: i0 > 0 ? DATES[i0] : '' }; }), DATES[0], DATES[N], h) : ''}
      <p class="small muted">Ngoài đời: ${h.esc(ROLE_REAL[R.id])}</p>
      <div class="row end"><button class="btn ghost" data-act="go" data-to="home">Về trang chính</button><button class="btn" data-act="Zreset">Chọn vai khác</button><button class="btn${nxOpen ? '' : ' primary'}" data-act="Zrole2" data-r="${R.id}">Chơi lại vai này</button>${nextBtn}</div></div>`;
  }

  // v1.6: bản lưu hỏng thì bắt đầu lại thay vì làm kẹt game
  const num = (x) => typeof x === 'number' && isFinite(x);
  function valid(w) {
    if (!w || typeof w !== 'object' || w.v !== 15 || !num(w.S) || !['intro', 'trade', 'after', 'end'].includes(w.step)) return false;
    if (w.role != null && !RO[w.role]) return false;
    if (w.step !== 'intro' && !w.role) return false;
    if (!Number.isInteger(w.t) || w.t < 0 || w.t > N || (w.step === 'trade' && w.t >= N)) return false;
    if (!num(w.cash) || !Array.isArray(w.hist) || !w.hist.length || !w.hist.every((x) => x && num(x.E))) return false;
    for (const o of [w.q, w.dev, w.ord]) { if (!o || typeof o !== 'object') return false; for (const [k, v] of Object.entries(o)) if (!A[k] || !num(v)) return false; }
    if (w.step === 'after' && (!w.last || !Number.isInteger(w.last.t) || !Array.isArray(w.last.ev) || !Array.isArray(w.last.orders) || !Array.isArray(w.last.pnl))) return false;
    for (const k of ['nOrd', 'strikes', 'mfees', 'mc', 'frozen', 'paid']) if (w[k] != null && !num(w[k])) return false;
    if (!Array.isArray(w.log) || !w.flags || typeof w.flags !== 'object') return false;
    if (w.bx != null && !(Array.isArray(w.bx) && w.bx.every((x) => x && typeof x === 'object'))) return false;
    return true;
  }
  function view(store, h) {
    let w = store.wall;
    if (!valid(w)) w = store.wall = fresh(store); // lượt cũ (trước v1.5) có số phiên khác, hoặc bản lưu hỏng
    const out = { intro: vIntro, trade: vTrade, after: vAfter, end: vEnd }[w.step](store, w, h) + (tutOpen(store, w) ? vTut(store, h) : '');
    return w.step === 'end' ? out : TM.maskHtml(out);
  }

  /* ---------- v1.7: Hướng dẫn chơi cơ bản ---------- */
  const TUT0 = [
    ['Mục tiêu', 'Bạn cầm một quỹ qua 12 phiên. Mỗi phiên là một mốc thời gian; giữa hai phiên, thị trường tự chạy theo giá lịch sử thật. Đạt lãi từ 30% tới cuối màn để mở vai tiếp theo, và đừng phá hạn mức của quỹ.'],
    ['Đọc tình hình', 'Phần Tin tức có tin thật, chỉ báo rủi ro (có lúc đúng, lúc trễ, lúc sai), số liệu vĩ mô và lời đồn. Lời đồn có đúng có sai, đáp án được lật ở phiên sau.'],
    ['Đặt lệnh', 'Phần Đặt lệnh: mỗi tài sản có nút mua (+) và bán (−). Số trên nút tính theo đơn vị ghi ở đầu bảng lệnh (Nghìn USD hoặc Triệu USD); trên điện thoại, chọn cỡ lệnh ở đầu thẻ rồi bấm Mua hoặc Bán. Đường giá nhỏ cho thấy diễn biến từ đầu màn. Nút Đóng bán hết vị thế đang có.'],
    ['Rủi ro và hạn mức', 'Thanh "Hạn mức" trên cùng luôn cho biết bạn đang ở đâu: xanh là an toàn, vàng là sát hạn mức, đỏ là vượt. Bảng đặt lệnh cũng báo trước khi lệnh làm bạn vượt hạn mức. Nếu vai của bạn được vay, theo dõi thanh "Vốn trên tổng vị thế": tụt dưới vạch đỏ là bị gọi ký quỹ và buộc bán.'],
    ['Đóng phiên', 'Bấm nút Khớp lệnh (hoặc Không giao dịch) để chốt phiên. Đồng hồ đếm ngược; hết giờ, phiên tự đóng với những lệnh đã đặt. Sau mỗi phiên bạn xem lãi lỗ và ai đã nói đúng. Gặp từ khó có gạch chân (như ký quỹ, bán khống), bấm vào để xem giải thích bằng tranh.'],
  ];
  // v1.13: hướng dẫn theo vai: Nhà đầu tư cá nhân có mục tiêu thắng thị trường và không có hạn mức
  const TUT_RETAIL = [
    ['Mục tiêu', 'Bạn cầm tài khoản hưu trí 200 Nghìn USD qua 12 phiên. Giữa hai phiên, thị trường tự chạy theo giá lịch sử thật. Mục tiêu: thắng thị trường, tức là lãi nhiều hơn hoặc lỗ ít hơn người chỉ mua và giữ quỹ chỉ số. Làm được thì mở vai tiếp theo.'],
    TUT0[1], TUT0[2],
    ['Rủi ro', 'Vai này không có hạn mức tỷ trọng: bạn tự phân bổ. Bạn được vay ký quỹ tối đa 1,5 lần vốn; theo dõi thanh "Vốn trên tổng vị thế": tụt dưới vạch đỏ là bị gọi ký quỹ và buộc bán ở giá xấu.'],
    TUT0[4],
  ];
  let TUT = TUT0;
  const tutOpen = (store, w) => w.step !== 'end' && ((w.step === 'trade' && w.t === 0 && !(store.settings && store.settings.tutWall)) || typeof tutStep === 'number');
  let tutStep = null;
  function vTut(store, h) {
    TUT = store.wall && store.wall.role === 'retail' ? TUT_RETAIL : TUT0;
    const i = Math.max(0, Math.min(TUT.length - 1, tutStep == null ? 0 : tutStep)), [t, x] = TUT[i];
    return `<div class="tutback" role="dialog" aria-modal="true" aria-labelledby="tut-h"><div class="tut paper">
      <small class="muted">Hướng dẫn · ${i + 1}/${TUT.length}</small>
      <h3 id="tut-h">${h.esc(t)}</h3><p>${h.esc(x)}</p>
      <div class="tutdots" aria-hidden="true">${TUT.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row end"><button class="btn ghost small" data-act="Ztutx">Bỏ qua</button>${i > 0 ? `<button class="btn small" data-act="Ztut" data-s="${i - 1}">← Trước</button>` : ''}${i < TUT.length - 1 ? `<button class="btn primary small" data-act="Ztut" data-s="${i + 1}">Tiếp →</button>` : '<button class="btn primary small" data-act="Ztutx">Bắt đầu chơi</button>'}</div>
    </div></div>`;
  }

  const W = (store) => (valid(store.wall) ? store.wall : (store.wall = fresh(store)));
  const act = {
    Zrole: (store, d) => { const w = W(store); const i = ROLES.findIndex((r) => r.id === d.r); if (w.step !== 'intro' || i < 0 || !unlocked(store, i)) return; const b = w.broker; store.wall = blank(d.r); store.wall.broker = RO[d.r].broker ? b : null; },
    Zrole2: (store, d) => { const i = ROLES.findIndex((r) => r.id === d.r); if (i < 0 || !unlocked(store, i)) return; store.wall = blank(d.r); },
    Zbroker: (store, d) => { const w = W(store); if (w.step === 'intro') w.broker = d.b === 'leh' ? 'leh' : 'gs'; },
    Zstart: (store) => { const w = W(store); const R = RO[w.role]; if (!R || (R.broker && !w.broker)) return; w.step = 'trade'; w.seed = SR() ? SR().newSeed() : 1; w.diff = store.settings && store.settings.diff === 'crisis' ? 'crisis' : 'normal'; },
    Zord: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a] || !has(d.a, w.t)) return; const n = rnd((w.ord[d.a] || 0) + Number(d.v)); if (Math.abs(n) < eps(w) / 10) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Zclose: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a]) return; const n = -val(w, d.a); if (Math.abs(n) < eps(w)) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; },
    Zclear: (store) => { const w = W(store); w.ord = {}; w.err = []; },
    Zcommit: (store) => { const w = W(store); if (G.ui) G.ui.state.tk = null; if (w.step === 'trade') commit(w); },
    // v1.12: đặt lệnh từ bảng chi tiết: thay lệnh đang chờ của mã đó (v > 0 mua, v < 0 bán, 0 huỷ)
    Zset: (store, d) => { const w = W(store); if (w.step !== 'trade' || !A[d.a] || !has(d.a, w.t)) return; const n = rnd(Number(d.v) || 0); if (Math.abs(n) < eps(w) / 10) delete w.ord[d.a]; else w.ord[d.a] = n; w.err = []; if (G.ui) G.ui.state.tk = null; },
    Znext: (store) => { const w = W(store); if (w.step !== 'after') return; if (w.bust || w.t >= N) { finish(store, w); w.step = 'end'; } else w.step = 'trade'; },
    Zreset: (store) => { store.wall = fresh(store); },
    Ztut: (store, d) => { tutStep = Math.max(0, Math.min(TUT.length - 1, Number(d.s) || 0)); },
    Ztutx: (store) => { tutStep = null; store.settings.tutWall = true; },
  };


  function meta(store) {
    const w = W(store), t = Math.min(w.t, N), S = SESS[Math.min(w.t, N - 1)];
    const vix = RDATA.vix ? RDATA.vix[t] : null;
    const panic = w.step === 'intro' ? 0.2 : vix != null ? Math.max(0, Math.min(1, (vix - 15) / 60)) : Math.min(1, PANIC[Math.min(t, PANIC.length - 1)] || 0.3);
    const m = t ? PX.spx[t] / PX.spx[t - 1] - 1 : 0;
    return {
      label: `Giả định · ${NAME}${w.step === 'end' ? ' · ' + REAL_NAME : ''}` + (w.role && w.step !== 'intro' ? ' · ' + R_(w).name : ''), date: w.step === 'end' ? DATES[t] : TM.mask(DATES[t]),
      sess: w.step === 'trade' || w.step === 'after' ? `Phiên ${Math.min(w.t + (w.step === 'after' ? 0 : 1), N)}/${N}` : '',
      panic, diff: w.diff || 'normal', siren: w.step === 'trade' ? (sigOf(w, w.t) || {}).dir || null : undefined, live: w.step === 'trade' && !w.bust && !tutOpen(store, w), key: 'wall:' + (w.role || '') + ':' + w.step + ':' + w.t, commit: 'Zcommit', clear: 'Zclear',
      open: w.step === 'trade' ? { kicker: TM.mask(`Phiên ${w.t + 1}/${N} · ${DATES[w.t]}`), title: TM.mask(S.title), move: t ? `S&P 500 ${nf(PX.spx[t], 2)} ${m >= 0 ? '▲' : '▼'}${nf(Math.abs(m) * 100, 1)}%` : `S&P 500 ${nf(PX.spx[0], 2)}`, up: m >= 0, chg: m, shock: !!shockOf(w) } : null,
      equity: w.step === 'intro' ? '' : money(equity(w)),
      strip: w.step === 'trade' && MD() ? (() => { const spec = MS(w), oc = Object.values(w.ord).reduce((s2, v) => s2 + (v || 0), 0), Eq = equity(w); return MD().strip(spec, { ret: (Eq + w.paid) / w.S - 1, bench: PX.spx[w.t] / PX.spx[0] - 1, items: MD().meters(spec, posNow(w, true), w.cash - oc, Eq), off: !mandOn(w.t), after: oc !== 0 || Object.keys(w.ord).length > 0 }); })() : '',
      after: w.step === 'after' && w.last ? { rel: (equity(w) - w.last.E0) / Math.max(1e-9, Math.abs(w.last.E0)), ev: w.last.ev.map((x) => x.k) } : null,
      end: w.step === 'end' ? { win: !w.bust && starsOf(w).n >= 2 } : null,
    };
  }

  G.scenario = {
    id: 'wall2008', name: NAME, months: 30, title: NAME, sub: '4 vai · quỹ phòng hộ, quỹ hưu trí, nhà đầu tư cá nhân, ngân hàng đầu tư',
    learn: 'bán khống, đòn bẩy, gọi ký quỹ, vay qua đêm, rủi ro đối tác, độ sâu thị trường',
    view, act, meta, blank, repair: (store) => { store.wall = fresh(store); }, ROLES, RDATA, depthAt, panicAt, ASSETS, PX, DATES, SESS, DESK, check, equity, gross,
    status: (store) => { const w = store.wall && store.wall.v === 15 ? store.wall : null, n = Object.keys(store.wallRes || {}).length; const pre = n ? `Đã xong ${n}/${ROLES.length} vai · ` : ''; return !w || w.step === 'intro' ? (n ? pre.slice(0, -3) : 'Chưa chơi') : w.step === 'end' ? pre + 'vừa xong ' + R_(w).name : `${pre}${R_(w).name}, phiên ${Math.min(w.t + 1, N)}/${N}`; },
    started: (store) => !!(store.wall && store.wall.v === 15 && store.wall.step !== 'intro' && store.wall.step !== 'end'),
    spark: () => { const s = PX.spx, mn = Math.min(...s), mx = Math.max(...s); return `<svg class="spark" viewBox="0 0 220 54" preserveAspectRatio="none" aria-hidden="true"><polyline points="${s.map((v, i) => `${(i * 220 / (s.length - 1)).toFixed(1)},${(50 - ((v - mn) / (mx - mn)) * 46).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; },
    key: (store) => (store.wall ? store.wall.step + store.wall.t + (store.wall.role || '') : ''),
  };
})();
