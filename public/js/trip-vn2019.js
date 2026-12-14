/* Planora · trip-vn2019.js · Hành trình thời gian: Việt Nam 28/6/2019 → 31/12/2020 (v1.5)
 * Chín phiên, khoảng cách không đều: hai phiên quý yên ả, sáu phiên tháng giữa đại dịch, một phiên sáu tháng cuối 2020.
 * Giá: js/data/real-v15.js (vn20). Chỉ số tham chiếu là chứng chỉ quỹ ETF VN30 (E1VFVN30), giá đóng cửa thật.
 * Rổ ngành: bình quân đều, 100 = đóng cửa 28/6/2019. Trạng thái: store.trip / store.tripRes. Thao tác tiền tố T.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const D = G.REAL && G.REAL.v15 && G.REAL.v15.vn20;
  if (!D || !G.makeTrip) return;

  const ASSETS = [
    { id: 'etf', tk: 'ETF-30', name: 'Quỹ ETF VN30', sub: '30 cổ phiếu lớn nhất sàn', color: '#4a7bd1', grp: 'mkt', why: 'Đại diện cả thị trường, cũng là chuẩn để so kết quả', real: 'E1VFVN30, chứng chỉ quỹ ETF VFMVN30' },
    { id: 'bank', tk: 'NH', name: 'Ngân hàng', sub: 'Một ngân hàng quốc doanh lớn', color: '#5a8f6a', grp: 'fin', why: 'Ngân hàng hưởng lợi khi lãi suất giảm, tín dụng tăng', real: 'VCB, Vietcombank' },
    { id: 'travel', tk: 'HK', name: 'Hàng không', sub: 'Hai hãng bay nội địa', color: '#d1643f', grp: 'cyc', why: 'Sống nhờ khách đi lại: nhạy với giá dầu và mọi cú sốc đi lại', real: 'HVN (Vietnam Airlines), VJC (Vietjet)' },
    { id: 'steel', tk: 'THÉP', name: 'Thép', sub: 'Ba nhà sản xuất thép lớn', color: '#8a96a3', grp: 'cyc', why: 'Theo chu kỳ xây dựng và giá thép thế giới', real: 'HPG (Hòa Phát), HSG (Hoa Sen), NKG (Nam Kim)' },
    { id: 'tech', tk: 'CN', name: 'Công nghệ', sub: 'Hai tập đoàn công nghệ', color: '#3fb6a8', grp: 'grow', why: 'Doanh thu xuất khẩu phần mềm, ít phụ thuộc chu kỳ trong nước', real: 'FPT, CMG (CMC)' },
    { id: 'health', tk: 'DƯỢC', name: 'Dược', sub: 'Ba công ty dược', color: '#7fc36a', grp: 'def', why: 'Phòng thủ: người ta vẫn cần thuốc khi kinh tế xấu', real: 'DHG (Dược Hậu Giang), IMP (Imexpharm), DMC (Domesco)' },
    { id: 'retail', tk: 'BL', name: 'Bán lẻ', sub: 'Ba chuỗi bán lẻ lớn', color: '#c7a13a', grp: 'grow', why: 'Theo sức mua của người dân', real: 'MWG (Thế Giới Di Động), PNJ, FRT (FPT Retail)' },
    { id: 'gold', tk: 'VÀNG', name: 'Vàng', sub: 'Giá thế giới quy đổi VND', color: '#e0b84a', grp: 'safe', why: 'Kênh trú ẩn khi bất ổn', real: 'Giá vàng thế giới quy đổi VND' },
  ];
  const SRC = {
    VH: ['Y tế Trung Quốc', '#7a3b2e'], BYT: ['Bộ Y tế', '#2e6b5e'], WHO: ['WHO', '#2f5f9e'], CP: ['Chính phủ', '#9e2f2f'], NHNN: ['NHNN', '#6b4fa0'],
    FED: ['Fed', '#35506b'], TT: ['Thị trường', '#3a4652'], DL: ['Du lịch', '#a0662f'], MY: ['Mỹ', '#35506b'], TK: ['Tổng cục Thống kê', '#4f6b3a'], QH: ['Quốc hội', '#8a3a3a'],
  };
  const SESS = [
    { title: 'Giữa năm, kinh tế chạy đều', news: [
      ['TK', '28/6', 'GDP sáu tháng đầu năm 2019 tăng 6,76%, thuộc nhóm cao nhất khu vực.'],
      ['MY', '10/5', 'Mỹ nâng thuế từ 10% lên 25% với 200 tỷ USD hàng Trung Quốc. Dòng đơn hàng bắt đầu dịch chuyển sang Đông Nam Á.'],
      ['FED', '19/6', 'Fed giữ lãi suất nhưng phát tín hiệu có thể hạ trong thời gian tới.'],
    ] },
    { title: 'Tiền rẻ quay lại', news: [
      ['FED', '31/7', 'Fed hạ lãi suất lần đầu tiên sau hơn một thập kỷ, rồi hạ thêm lần nữa vào tháng sau.'],
      ['MY', '1/9', 'Mỹ áp thêm thuế 15% lên một phần hàng Trung Quốc. Chiến tranh thương mại chưa có hồi kết.'],
      ['NHNN', '16/9', 'NHNN giảm lãi suất điều hành 0,25 điểm, lãi suất tái cấp vốn còn 6%.'],
    ] },
    { title: 'Cuối năm yên ả', news: [
      ['TK', '27/12', 'GDP năm 2019 tăng 7,02%.'],
      ['VH', '31/12', 'Ủy ban Y tế Vũ Hán (Trung Quốc) thông báo 27 ca viêm phổi chưa rõ nguyên nhân.'],
      ['TT', '31/12', 'VN-Index khép lại năm 2019 ở 960,99 điểm. Bảng điện bình lặng, thanh khoản thấp trước kỳ nghỉ.'],
    ] },
    { title: 'Tết và tin xấu', news: [
      ['BYT', '23/1', 'Việt Nam ghi nhận hai ca nhiễm virus corona mới đầu tiên, tại TP.HCM.'],
      ['TT', '30/1', 'Phiên đầu tiên sau Tết: sắc đỏ phủ bảng điện, nhóm hàng không bị bán mạnh.'],
      ['WHO', '30/1', 'WHO tuyên bố dịch là tình trạng khẩn cấp y tế công cộng gây quan ngại quốc tế.'],
    ] },
    { title: 'Biên giới đóng lại', news: [
      ['CP', '1/2', 'Thủ tướng công bố dịch. Các hãng bay Việt Nam dừng mọi chuyến bay đến và đi Trung Quốc đại lục.'],
      ['BYT', '13/2', 'Cách ly toàn xã Sơn Lôi (Vĩnh Phúc) trong 20 ngày.'],
      ['BYT', '26/2', 'Cả 16 ca nhiễm tại Việt Nam đều đã khỏi bệnh.'],
      ['MY', '28/2', 'Chứng khoán Mỹ có tuần giảm mạnh nhất trong hơn một thập kỷ.'],
    ] },
    { title: 'Tháng Ba đen', news: [
      ['BYT', '6/3', 'Hà Nội ghi nhận ca nhiễm thứ 17, chấm dứt chuỗi 22 ngày không có ca mới.'],
      ['TT', '9/3', 'VN-Index mất hơn 6% trong một phiên, cú rơi mạnh nhất trong nhiều năm.'],
      ['WHO', '11/3', 'WHO tuyên bố Covid-19 là đại dịch toàn cầu.'],
      ['FED', '15/3', 'Fed hạ lãi suất về 0–0,25% và mua tài sản quy mô lớn.'],
      ['NHNN', '17/3', 'NHNN giảm lãi suất điều hành, lãi suất tái cấp vốn từ 6% xuống 5%.'],
      ['CP', '31/3', 'Chỉ thị 16: cách ly toàn xã hội trên cả nước trong 15 ngày, từ 1/4.'],
    ] },
    { title: 'Cả nước đứng yên', news: [
      ['TT', '20/4', 'Giá dầu WTI hợp đồng tháng 5 rơi xuống âm 37 USD một thùng, lần đầu trong lịch sử.'],
      ['TT', '4/2020', 'Giá vàng thế giới vượt 1.700 USD một ounce, cao nhất từ năm 2012.'],
      ['CP', '23/4', 'Phần lớn các tỉnh thành nới giãn cách, cửa hàng dần mở cửa trở lại.'],
    ] },
    { title: 'Mở cửa trở lại', news: [
      ['MY', '8/5', 'Tỷ lệ thất nghiệp của Mỹ tháng 4 vọt lên 14,7%.'],
      ['NHNN', '12/5', 'NHNN giảm lãi suất lần hai, tái cấp vốn còn 4,5%.'],
      ['DL', '5/2020', 'Ngành du lịch phát động kích cầu “Người Việt Nam đi du lịch Việt Nam”, đường bay nội địa tăng chuyến.'],
    ] },
    { title: 'Nửa năm còn lại', news: [
      ['QH', '8/6', 'Quốc hội phê chuẩn Hiệp định thương mại tự do Việt Nam – EU (EVFTA).'],
      ['BYT', '30/6', 'Việt Nam đi qua hơn 70 ngày liên tiếp không có ca lây nhiễm trong cộng đồng.'],
      ['FED', '10/6', 'Fed dự báo giữ lãi suất gần 0% tới hết năm 2022.'],
    ] },
  ];
  const DESKP = { CH: ['Nhóm chat', '#5a6b7a'], DD: ['Diễn đàn', '#7a5a3a'], MG: ['Môi giới', '#3a6b5a'], DN: ['Đồng nghiệp', '#6a4a7a'] };
  const vs = (a, na, c, p) => ({ ok: c(a) > c('etf'), why: `${na} ${p(c(a))} so với quỹ ETF VN30 ${p(c('etf'))}.` });
  const DESK = [
    [['MG', 'Thép đang hưởng lợi đơn hàng dịch chuyển khỏi Trung Quốc, sẽ chạy hơn thị trường.', (c, p) => vs('steel', 'Thép', c, p)],
     ['CH', 'Quý này thị trường sẽ tăng hơn 10%.', (c, p) => ({ ok: c('etf') > 0.1, why: `Quỹ ETF VN30 tới 30/9: ${p(c('etf'))}.` })]],
    [['MG', 'Lãi suất giảm thì ngân hàng là nhóm hưởng lợi đầu tiên.', (c, p) => vs('bank', 'Ngân hàng', c, p)],
     ['DN', 'Du lịch đang bùng nổ, hàng không sẽ còn giảm là vô lý.', (c, p) => ({ ok: c('travel') >= 0, why: `Hàng không tới 31/12: ${p(c('travel'))}.` })]],
    [['CH', 'Bệnh lạ bên Vũ Hán thôi, chẳng ảnh hưởng gì tới chứng khoán đâu.', (c, p) => ({ ok: c('travel') > -0.05 && c('etf') > -0.01, why: `Hàng không ${p(c('travel'))}, quỹ ETF VN30 ${p(c('etf'))} trong tháng 1.` })],
     ['MG', 'Thép đầu năm sẽ hút tiền nhờ đầu tư công.', (c, p) => vs('steel', 'Thép', c, p)]],
    [['DD', 'Khẩu trang cháy hàng, cổ phiếu dược sẽ tăng gấp đôi!', (c, p) => ({ ok: c('health') > 0.5, why: `Rổ dược tháng 2: ${p(c('health'))}.` })],
     ['DN', 'Đóng đường bay Trung Quốc thì hàng không còn giảm nữa.', (c, p) => ({ ok: c('travel') < 0, why: `Hàng không tháng 2: ${p(c('travel'))}.` })]],
    [['CH', 'Đáy rồi, giờ là lúc múc!', (c, p) => ({ ok: c('etf') > 0, why: `Quỹ ETF VN30 tháng 3: ${p(c('etf'))}.` })],
     ['MG', 'Có biến thì vàng là chỗ trú ẩn.', (c, p) => vs('gold', 'Vàng', c, p)]],
    [['CH', 'Ngân hàng sắp phong tỏa tiền gửi, rút hết về đi!', () => ({ ok: false, why: 'Không có lệnh phong tỏa nào. Ngân hàng vẫn hoạt động suốt thời gian giãn cách.' })],
     ['MG', 'Lãi suất giảm rồi, cổ phiếu sẽ bật mạnh từ đáy.', (c, p) => ({ ok: c('etf') > 0.05, why: `Quỹ ETF VN30 tháng 4: ${p(c('etf'))}.` })]],
    [['DD', 'Rổ dược sẽ còn tăng gấp đôi nữa.', (c, p) => ({ ok: c('health') > 0.5, why: `Rổ dược tháng 5: ${p(c('health'))}.` })],
     ['DN', 'Mở lại du lịch nội địa, hàng không sẽ dẫn đầu đà hồi.', (c, p) => vs('travel', 'Hàng không', c, p)]],
    [['CH', 'Hồi xong rồi, tháng 6 còn tăng mạnh nữa.', (c, p) => ({ ok: c('etf') > 0.03, why: `Quỹ ETF VN30 tháng 6: ${p(c('etf'))}.` })],
     ['MG', 'Thép đang được gom âm thầm.', (c, p) => ({ ok: c('steel') > 0, why: `Thép tháng 6: ${p(c('steel'))}.` })]],
    [['MG', 'Đầu tư công và giá thép thế giới tăng, thép sẽ dẫn dắt nửa cuối năm.', (c, p) => vs('steel', 'Thép', c, p)],
     ['DD', 'Dịch sẽ quay lại, thị trường về lại đáy tháng 3.', (c, p) => ({ ok: c('etf') < -0.15, why: `Quỹ ETF VN30 tới 31/12/2020: ${p(c('etf'))}. Đợt dịch tháng 7 ở Đà Nẵng chỉ làm thị trường chững lại ngắn.` })]],
  ];

  G.trip = G.makeTrip({
    id: 'vn2019', P: 'T', key: 'trip', resKey: 'tripRes', label: 'Hành trình thời gian · Nhịp bảy phần trăm', name: 'Nhịp bảy phần trăm', realName: 'Việt Nam 28/6/2019 → 31/12/2020', months: 18,
    reveal: 'Chiến tranh thương mại Mỹ – Trung, Fed hạ lãi suất, rồi đại dịch COVID-19: VN-Index rơi về đáy tháng 3/2020 trước khi hồi phục mạnh tới cuối năm.',
    assets: ASSETS, px: D.px, dates: D.dates, bench: 'etf', benchName: 'Quỹ ETF VN30', src: SRC, sess: SESS, desk: DESK, deskp: DESKP, noise: 'vn', real: true,
    map: { ctx: ['GDP tăng gần 7% một năm', 'Mỹ và Trung Quốc áp thuế lẫn nhau', 'Fed sắp hạ lãi suất'], groups: [['mkt', 'Cả thị trường'], ['fin', 'Ngân hàng'], ['cyc', 'Theo chu kỳ: nhạy với tin xấu'], ['grow', 'Tăng trưởng'], ['def', 'Phòng thủ'], ['safe', 'Trú ẩn']] },
    mandate: { target: 0.3, caps: { gold: 0.2, etf: 0.6 }, single: 0.4, cash: 0.5 },
    intro: {
      title: 'Nhịp bảy phần trăm',
      lead: 'Giữa năm. Kinh tế Việt Nam tăng trưởng gần 7%, Mỹ và Trung Quốc đang áp thuế lẫn nhau, Fed sắp hạ lãi suất. Bạn quản lý một quỹ 1 tỷ đồng trong 18 tháng.',
      chips: ['9 phiên, khoảng cách từ 1 đến 6 tháng', 'Vốn 1 tỷ đồng', 'Không vay, không bán khống'],
    },
    verdicts: [
      ['Nhà quản lý quỹ ba sao', 'Đạt mục tiêu, thắng thị trường và giữ đúng điều lệ quỹ.'],
      ['Đạt mục tiêu', 'Quỹ cán đích, dù chưa trọn ba sao.'],
      ['Thắng thị trường', 'Chưa tới mục tiêu, nhưng bạn hơn người nằm im với quỹ ETF VN30.'],
      ['Giữ được vốn', '18 tháng bão tố và tài khoản gần như nguyên vẹn.'],
      ['Bị sóng cuốn', 'Thị trường đã thắng ván này. Thử lại với nhịp khác?'],
    ],
    endNote: 'Ngoài đời: VN-Index đóng cửa năm 2020 ở 1.103,87 điểm, cao hơn cả trước đại dịch. Thép là nhóm tăng mạnh nhất nửa cuối năm.',
  });
})();
