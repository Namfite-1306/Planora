/* Planora · trip-vn2024.js · Hành trình thời gian: Việt Nam 28/6/2024 → 30/9/2025 (v1.5)
 * Một giai đoạn bình thường, không khủng hoảng, cho tới khi thuế quan của Mỹ ập tới (2/4/2025).
 * Giá: js/data/real-v15.js (tar). Chỉ số tham chiếu là chứng chỉ quỹ FUEVFVND (ETF Diamond),
 * vì E1VFVN30 không có dữ liệu Yahoo trước 2025. Rổ ngân hàng bỏ VCB vì chuỗi giá chưa điều chỉnh cổ phiếu thưởng.
 * Trạng thái: store.tar / store.tarRes. Thao tác tiền tố V.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const D = G.REAL && G.REAL.v15 && G.REAL.v15.tar;
  if (!D || !G.makeTrip) return;

  const ASSETS = [
    { id: 'etf', tk: 'ETF-KN', name: 'Quỹ ETF Diamond', sub: 'Rổ cổ phiếu lớn, gần hết room ngoại', color: '#4a7bd1', grp: 'mkt', why: 'Đại diện nhóm cổ phiếu lớn, cũng là chuẩn để so kết quả', real: 'FUEVFVND, chứng chỉ quỹ ETF VFM VNDiamond' },
    { id: 'export', tk: 'XK', name: 'Xuất khẩu', sub: 'Thủy sản, gỗ, dệt may', color: '#d1643f', grp: 'cyc', why: 'Sống nhờ đơn hàng từ Mỹ, châu Âu', real: 'VHC (Vĩnh Hoàn), ANV (Nam Việt), PTB (Phú Tài), TCM (Thành Công), MSH (May Sông Hồng)' },
    { id: 'kcn', tk: 'KCN', name: 'Khu công nghiệp, cảng', sub: 'Ba doanh nghiệp khu công nghiệp và cảng biển', color: '#9a6fd1', grp: 'cyc', why: 'Đón dòng vốn FDI dịch chuyển khỏi Trung Quốc', real: 'KBC (Kinh Bắc), SZC (Sonadezi Châu Đức), GMD (Gemadept)' },
    { id: 'bank', tk: 'NH', name: 'Ngân hàng', sub: 'Hai ngân hàng tư nhân lớn', color: '#5a8f6a', grp: 'fin', why: 'Theo tăng trưởng tín dụng và nợ xấu', real: 'TCB (Techcombank), MBB (MB Bank)' },
    { id: 'steel', tk: 'THÉP', name: 'Thép', sub: 'Hai nhà sản xuất thép lớn', color: '#8a96a3', grp: 'cyc', why: 'Theo xây dựng, đầu tư công và giá thép thế giới', real: 'HPG (Hòa Phát), HSG (Hoa Sen)' },
    { id: 'tech', tk: 'CN', name: 'Công nghệ', sub: 'Tập đoàn công nghệ đầu ngành', color: '#3fb6a8', grp: 'grow', why: 'Doanh thu xuất khẩu phần mềm và chuyển đổi số', real: 'FPT' },
    { id: 'retail', tk: 'BL', name: 'Bán lẻ', sub: 'Hai chuỗi bán lẻ lớn', color: '#c7a13a', grp: 'grow', why: 'Theo sức mua của người dân', real: 'MWG (Thế Giới Di Động), PNJ' },
    { id: 'gold', tk: 'VÀNG', name: 'Vàng', sub: 'Giá thế giới quy đổi VND', color: '#e0b84a', grp: 'safe', why: 'Kênh trú ẩn khi bất ổn', real: 'Giá vàng thế giới quy đổi VND' },
  ];
  const SRC = {
    TT: ['Thị trường', '#3a4652'], FED: ['Fed', '#35506b'], MY: ['Mỹ', '#35506b'], TK: ['Thống kê', '#4f6b3a'], CP: ['Chính phủ', '#9e2f2f'],
    TQ: ['Trung Quốc', '#8a3a2e'], FT: ['Hãng xếp hạng', '#3a5a8a'], TN: ['Thời tiết', '#2e6b6b'],
  };
  const SESS = [
    { title: 'Một mùa hè bình thường', news: [
      ['TT', '28/6', 'VN-Index đóng cửa quý 2 quanh 1.245 điểm, đi ngang nhiều tháng.'],
      ['TK', '6/2024', 'Xuất khẩu sáu tháng đầu năm tăng khoảng 14% so với cùng kỳ. Mỹ vẫn là thị trường mua hàng Việt Nam nhiều nhất.'],
      ['FED', '12/6', 'Fed giữ lãi suất 5,25–5,5%, chưa vội hạ.'],
    ] },
    { title: 'Fed bắt đầu hạ lãi suất', news: [
      ['TN', '7/9', 'Bão Yagi đổ bộ miền Bắc, gây thiệt hại nặng cho nhiều tỉnh.'],
      ['FED', '18/9', 'Fed hạ lãi suất 0,5 điểm, lần hạ đầu tiên sau bốn năm.'],
      ['TT', '9/2024', 'Thị trường chờ kỳ đánh giá phân loại của FTSE Russell vào đầu tháng 10.'],
    ] },
    { title: 'Bầu cử Mỹ', news: [
      ['FT', '8/10', 'FTSE Russell giữ Việt Nam trong danh sách theo dõi nâng hạng, chưa nâng.'],
      ['MY', '6/11', 'Ông Donald Trump thắng cử tổng thống Mỹ. Trong chiến dịch, ông hứa áp thuế cao lên hàng nhập khẩu.'],
      ['MY', '6/11', 'Chứng khoán Mỹ tăng mạnh, đồng USD lên giá.'],
    ] },
    { title: 'Một năm khép lại', news: [
      ['FED', '18/12', 'Fed hạ lãi suất lần thứ ba trong năm, nhưng phát tín hiệu sẽ hạ chậm lại.'],
      ['TT', '31/12', 'VN-Index đóng cửa năm 2024 quanh 1.267 điểm, tăng khoảng 12% cả năm.'],
      ['TK', '12/2024', 'Xuất khẩu cả năm đạt kỷ lục khoảng 405 tỷ USD. Mỹ là thị trường lớn nhất.'],
    ] },
    { title: 'Mùa thuế quan', news: [
      ['MY', '4/3', 'Mỹ áp thuế 25% lên hàng Canada và Mexico, nâng thuế bổ sung với hàng Trung Quốc lên 20%.'],
      ['MY', '12/3', 'Thuế 25% với thép và nhôm nhập khẩu có hiệu lực.'],
      ['TT', '3/2025', 'Giá vàng thế giới vượt 3.000 USD một ounce lần đầu tiên.'],
      ['MY', '31/3', 'Nhà Trắng sẽ công bố thuế “đối ứng” với các đối tác thương mại vào ngày 2/4.'],
    ] },
    { title: 'Ngày Giải phóng', news: [
      ['MY', '2/4', 'Mỹ công bố thuế đối ứng: tối thiểu 10% với mọi nước, riêng Việt Nam 46%.'],
      ['TT', '3/4', 'VN-Index mất gần 7% trong một phiên, nhiều cổ phiếu giảm sàn.'],
      ['CP', '4/4', 'Lãnh đạo Việt Nam điện đàm với ông Trump, đề nghị đưa thuế với hàng Mỹ về 0%.'],
      ['TQ', '4/4', 'Trung Quốc trả đũa bằng thuế 34%. Chứng khoán Mỹ mất hơn 10% sau hai phiên.'],
    ] },
    { title: 'Hoãn 90 ngày', news: [
      ['MY', '9/4', 'Mỹ hoãn 90 ngày phần thuế đối ứng vượt 10% với hầu hết các nước. S&P 500 tăng hơn 9% trong một phiên.'],
      ['MY', '12/5', 'Mỹ và Trung Quốc đạt thỏa thuận tại Geneva, cùng giảm mạnh thuế trong 90 ngày.'],
      ['CP', '5/2025', 'Việt Nam và Mỹ bước vào các vòng đàm phán thương mại.'],
    ] },
    { title: 'Con số 20%', news: [
      ['MY', '2/7', 'Ông Trump công bố thỏa thuận với Việt Nam: thuế 20%, hàng trung chuyển qua Việt Nam chịu 40%.'],
      ['MY', '31/7', 'Mỹ ký sắc lệnh thuế mới với các đối tác, hiệu lực từ 7/8.'],
      ['TT', '7/2025', 'VN-Index vượt 1.500 điểm, thanh khoản HOSE lập kỷ lục.'],
    ] },
  ];
  const DESKP = { CH: ['Nhóm chat', '#5a6b7a'], DD: ['Diễn đàn', '#7a5a3a'], MG: ['Môi giới', '#3a6b5a'], DN: ['Đồng nghiệp', '#6a4a7a'] };
  const vs = (a, na, c, p) => ({ ok: c(a) > c('etf'), why: `${na} ${p(c(a))} so với quỹ ETF ${p(c('etf'))}.` });
  const DESK = [
    [['MG', 'Xuất khẩu đang phục hồi mạnh, cổ phiếu xuất khẩu sẽ chạy hơn thị trường.', (c, p) => vs('export', 'Xuất khẩu', c, p)],
     ['DN', 'Tín dụng cuối năm tăng tốc, ngân hàng sẽ dẫn dắt.', (c, p) => vs('bank', 'Ngân hàng', c, p)]],
    [['MG', 'Tái thiết sau bão cần nhiều sắt thép, thép sẽ tăng.', (c, p) => ({ ok: c('steel') > 0, why: `Thép tới 6/11: ${p(c('steel'))}.` })],
     ['CH', 'Tháng 10 FTSE chắc chắn nâng hạng Việt Nam, khối ngoại sẽ đổ tiền vào.', () => ({ ok: false, why: 'Ngày 8/10/2024, FTSE Russell chỉ giữ Việt Nam trong danh sách theo dõi.' })]],
    [['DD', 'Ông Trump thắng thì hàng xuất khẩu Việt Nam sẽ gặp khó.', (c, p) => ({ ok: c('export') < c('etf'), why: `Xuất khẩu ${p(c('export'))} so với quỹ ETF ${p(c('etf'))} tới cuối năm.` })],
     ['MG', 'Bầu cử xong, thị trường sẽ đi ngang, không có gì đáng lo.', (c, p) => ({ ok: Math.abs(c('etf')) < 0.02, why: `Quỹ ETF tới 31/12: ${p(c('etf'))}.` })]],
    [['MG', 'FPT có hợp đồng AI lớn, công nghệ sẽ còn thắng thị trường.', (c, p) => vs('tech', 'Công nghệ', c, p)],
     ['CH', 'Vàng lên đỉnh rồi, quý tới sẽ giảm.', (c, p) => ({ ok: c('gold') < 0, why: `Vàng tới 1/4/2025: ${p(c('gold'))}.` })]],
    [['CH', 'Việt Nam mua nhiều hàng Mỹ, chắc chắn được miễn thuế đối ứng.', () => ({ ok: false, why: 'Ngày 2/4/2025, Mỹ công bố mức thuế đối ứng 46% với Việt Nam, thuộc nhóm cao nhất.' })],
     ['DN', 'Khu công nghiệp sống nhờ FDI, có thuế là bị bán đầu tiên.', (c, p) => ({ ok: c('kcn') < c('etf'), why: `Khu công nghiệp ${p(c('kcn'))} so với quỹ ETF ${p(c('etf'))}.` })]],
    [['DD', 'Thuế 46% là hết đường, thị trường còn mất thêm 15%.', (c, p) => ({ ok: c('etf') < -0.15, why: `Quỹ ETF tới 30/5: ${p(c('etf'))}.` })],
     ['MG', 'Hoảng loạn quá đà rồi, thị trường sẽ hồi hơn 10%.', (c, p) => ({ ok: c('etf') > 0.1, why: `Quỹ ETF tới 30/5: ${p(c('etf'))}.` })]],
    [['CH', 'Hoãn 90 ngày chỉ là kéo dài cơn đau, hết hạn là sập.', (c, p) => ({ ok: c('etf') < 0, why: `Quỹ ETF tới 31/7: ${p(c('etf'))}.` })],
     ['DN', 'Dòng tiền quay lại thì ngân hàng đi trước.', (c, p) => vs('bank', 'Ngân hàng', c, p)]],
    [['MG', 'Có thỏa thuận rồi, thị trường còn tăng thêm hơn 5%.', (c, p) => ({ ok: c('etf') > 0.05, why: `Quỹ ETF tới 30/9: ${p(c('etf'))}.` })],
     ['DD', 'Thuế 20% vẫn thấp hơn nhiều nước, xuất khẩu sẽ bật mạnh nhất.', (c, p) => vs('export', 'Xuất khẩu', c, p)]],
  ];

  G.tar = G.makeTrip({
    id: 'vn2024', P: 'V', key: 'tar', resKey: 'tarRes', label: 'Hành trình thời gian · Trời quang mây tạnh', name: 'Trời quang mây tạnh', realName: 'Việt Nam 28/6/2024 → 30/9/2025', months: 15,
    reveal: 'Fed bắt đầu hạ lãi suất, bầu cử Mỹ, rồi thuế đối ứng 46% với Việt Nam ngày 2/4/2025, hoãn 90 ngày và chốt ở mức 20%.',
    assets: ASSETS, px: D.px, dates: D.dates, bench: 'etf', benchName: 'Quỹ ETF Diamond', src: SRC, sess: SESS, desk: DESK, deskp: DESKP, noise: 'vn24', real: true,
    map: { ctx: ['Lạm phát đã hạ nhiệt', 'Fed sắp hạ lãi suất', 'Xuất khẩu đang hồi phục, Mỹ là khách hàng lớn nhất'], groups: [['mkt', 'Cả thị trường'], ['fin', 'Ngân hàng'], ['cyc', 'Xuất khẩu và chu kỳ'], ['grow', 'Tăng trưởng trong nước'], ['safe', 'Trú ẩn']] },
    mandate: { target: 0.2, caps: { gold: 0.2, etf: 0.6 }, single: 0.4, cash: 0.5 },
    intro: {
      title: 'Trời quang mây tạnh',
      lead: 'Giữa năm. Lạm phát đã hạ nhiệt, Fed sắp hạ lãi suất, xuất khẩu đang hồi phục. Bạn quản lý một quỹ 1 tỷ đồng trong 15 tháng.',
      chips: ['8 phiên, khoảng cách từ vài ngày đến 3 tháng', 'Vốn 1 tỷ đồng', 'Không vay, không bán khống'],
    },
    verdicts: [
      ['Nhà quản lý quỹ ba sao', 'Đạt mục tiêu, thắng thị trường và giữ đúng điều lệ quỹ qua cú sốc thuế quan.'],
      ['Đạt mục tiêu', 'Quỹ cán đích, dù chưa trọn ba sao.'],
      ['Thắng thị trường', 'Chưa tới mục tiêu, nhưng bạn hơn người nằm im với quỹ ETF.'],
      ['Giữ được vốn', 'Cú sốc thuế quan đi qua và tài khoản gần như nguyên vẹn.'],
      ['Bị sóng cuốn', 'Một giai đoạn tưởng bình thường hóa ra không bình thường. Thử lại?'],
    ],
    endNote: 'Ngoài đời: thuế quan được hứa trong chiến dịch 2024 và áp thật từ năm 2025. Ngày 7/10/2025, FTSE Russell nâng hạng Việt Nam lên thị trường mới nổi thứ cấp, hiệu lực từ tháng 9/2026.',
  });
})();
