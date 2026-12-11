/* Planora · anon.js · Giấu tên riêng trong lúc chơi (v1.8)
 * Tin tức vẫn giữ nội dung và diễn biến, nhưng tên người, tên công ty, tên sự kiện quá đặc trưng và mốc điểm số
 * được đổi thành cách gọi chung, để người chơi không đoán ra thời kỳ. Màn kết quả không đi qua bộ lọc này,
 * nên tên thật hiện ra ở đó như một phần của phần "Bạn vừa đi qua".
 * G.anon(level, html) → html đã đổi. Mỗi luật là [mẫu, thay thế]; mẫu là chuỗi (khớp nguyên văn) hoặc RegExp.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const both = (s, r) => [[s, r], [s.replace(/&/g, '&amp;'), r]];
  const COMMON = [
    // bỏ mốc điểm số của chỉ số (mốc điểm cho biết thời kỳ)
    [/\s(?:ở mức kỷ lục|ở mức|ở|quanh) \d{1,3}(?:\.\d{3})*(?:,\d+)? điểm/g, (m) => (/kỷ lục/.test(m) ? ' ở mức kỷ lục' : '')],
    [/(đóng cửa) \d{1,3}(?:\.\d{3})*(?:,\d+)? điểm/g, '$1 thấp'],
    [/vượt \d{1,3}(?:\.\d{3})+ điểm/g, 'vượt mốc tâm lý mới'],
    [/mất (\d+) điểm/g, 'mất hàng trăm điểm'],
  ];
  const T = {
    wall: [
      ...both('Moody\'s và S&P', 'các hãng xếp hạng'), ...both('Moody&#39;s và S&P', 'các hãng xếp hạng'),
      ...both('S&P 500', 'Chỉ số thị trường'),
      ['(LEH, AIG, GS, JPM)', '(NHĐT-D, BH-C, NHĐT-B, NH-A)'],
      ['CEO Lehman Brothers', 'CEO Ngân hàng đầu tư D'], ['CEO JPMorgan Chase', 'CEO Ngân hàng A'], ['CEO Goldman Sachs', 'CEO Ngân hàng đầu tư B'],
      ['CEO Bank of America', 'CEO Ngân hàng G'], ['CEO Merrill Lynch', 'CEO Ngân hàng đầu tư E'], ['CEO Citigroup', 'CEO Ngân hàng H'],
      [/CEO AIG từ [^<"]*/g, 'CEO mới của Tập đoàn bảo hiểm C'], ['CEO Allstate', 'CEO một hãng bảo hiểm khác'], ['CEO AIG', 'CEO Tập đoàn bảo hiểm C'],
      ['Chủ tịch Berkshire Hathaway', 'Nhà đầu tư huyền thoại'],
      ['Bộ trưởng Paulson', 'Bộ trưởng Tài chính'], ['Henry Paulson', 'Bộ trưởng Tài chính'], [/\bPaulson\b/g, 'Bộ trưởng Tài chính'],
      ['Ben Bernanke', 'Chủ tịch Fed'], ['Richard Fuld', 'Lãnh đạo Ngân hàng D'], ['Ken Lewis', 'Lãnh đạo Ngân hàng G'],
      ['Lloyd Blankfein', 'Lãnh đạo Ngân hàng B'], ['Jamie Dimon', 'Lãnh đạo Ngân hàng A'],
      ['Berkshire Hathaway của Warren Buffett', 'Tập đoàn của một nhà đầu tư huyền thoại'], ['Berkshire Hathaway', 'tập đoàn của nhà đầu tư huyền thoại'],
      ['Warren Buffett', 'Nhà đầu tư huyền thoại'], [/\bBuffett\b/g, 'nhà đầu tư huyền thoại'],
      ['Edward Liddy, cựu CEO một hãng bảo hiểm khác, được chọn thay Robert Willumstad điều hành', 'Một CEO mới được chọn để điều hành'],
      ['Edward Liddy', 'CEO mới'], ['Robert Willumstad', 'CEO cũ'],
      ['Tổng thống George W. Bush', 'Tổng thống'], ['George W. Bush', 'Tổng thống Mỹ'],
      ['Tổng thống Barack Obama', 'Tân Tổng thống'], ['Barack Obama', 'Tân Tổng thống Mỹ'], [/Tổng thống Mỹ từ [^<"]*/g, 'Tổng thống Mỹ nhiệm kỳ mới'],
      ['David Einhorn', 'Một nhà quản lý quỹ'], ['Greenlight Capital', 'một quỹ phòng hộ'], ['General Electric', 'một tập đoàn công nghiệp lớn'],
      ['"Buy American. I Am." trên New York Times', 'trên một tờ báo lớn'], ['&quot;Buy American. I Am.&quot; trên New York Times', 'trên một tờ báo lớn'],
      ['New York Times', 'một tờ báo lớn'], ['Fed New York', 'Fed'], [' ở Detroit', ''],
      ['Quỹ Blackstone', 'Một quỹ đầu tư tư nhân lớn'], ['Blackstone', 'một quỹ đầu tư tư nhân lớn'],
      ['Ngân hàng BNP Paribas (Pháp)', 'Một ngân hàng lớn ở châu Âu'], ['BNP Paribas', 'một ngân hàng châu Âu'],
      ['Ngân hàng Northern Rock (Anh)', 'Một ngân hàng cho vay mua nhà ở Anh'], ['Northern Rock', 'một ngân hàng ở Anh'],
      ['Fannie Mae và Freddie Mac', 'hai công ty bảo lãnh nợ vay mua nhà'], ['Countrywide', 'một công ty cho vay mua nhà'],
      ['Quỹ thị trường tiền tệ Reserve Primary Fund', 'Một quỹ thị trường tiền tệ lâu đời'], ['Reserve Primary Fund', 'một quỹ thị trường tiền tệ lâu đời'],
      ['ngân hàng IndyMac ở California', 'một ngân hàng cho vay mua nhà'], ['IndyMac', 'một ngân hàng cho vay mua nhà'],
      ['Washington Mutual', 'một ngân hàng tiết kiệm lớn'], ['Wachovia', 'Một ngân hàng lớn khác'], ['Wells Fargo', 'một ngân hàng đối thủ'],
      ['Fortis, Dexia', 'nhiều ngân hàng'], ['Fortis và Dexia', 'Nhiều ngân hàng châu Âu'], ['Barclays', 'một ngân hàng Anh'],
      ['Morgan Stanley', 'Ngân hàng đầu tư F'], ['Merrill Lynch', 'Ngân hàng đầu tư E'], ['Bank of America', 'Ngân hàng G'], ['Citigroup', 'Ngân hàng H'],
      ['JPMorgan Chase', 'Ngân hàng A'], ['JPMorgan', 'Ngân hàng A'], ['Goldman Sachs', 'Ngân hàng đầu tư B'], [/\bGoldman\b/g, 'Ngân hàng B'],
      ['Lehman Brothers', 'Ngân hàng đầu tư D'], ['Lehman London', 'chi nhánh London của Ngân hàng D'], [/\bLehman\b/g, 'Ngân hàng D'],
      ['Bear Stearns', 'Ngân hàng đầu tư X'], [/\bAIG\b/g, 'Tập đoàn C'],
      ['chương trình TARP', 'chương trình cứu trợ'], [/\bTARP\b/g, 'cứu trợ'], ['Dow Jones', 'Chỉ số công nghiệp'],
      ['theo Chương 11', ''], [' FDIC', ''], [/\bFDIC\b/g, 'cơ quan bảo hiểm tiền gửi'], [/\bNBER\b/g, 'giới kinh tế học'], ['LIBOR', 'liên ngân hàng'],
      ['Số thật từ FRED', 'Số liệu thật'], [/\bFRED\b/g, 'nguồn dữ liệu chính thức'], [/\bHFRI\b/g, 'chỉ số các quỹ phòng hộ'],
    ],
    trip: [
      ['Ủy ban Y tế Vũ Hán (Trung Quốc)', 'Giới chức y tế một thành phố ở Trung Quốc'], ['Bệnh lạ bên Vũ Hán', 'Bệnh lạ bên Trung Quốc'], ['Vũ Hán', 'TP ở Trung Quốc'],
      ['virus corona mới', 'một loại virus lạ'], ['virus corona', 'virus lạ'], [/\b(?:Covid|COVID)-19\b/g, 'dịch bệnh'], [/\b(?:Covid|COVID)\b/g, 'dịch bệnh'],
      ['Chỉ thị 16:', 'Chỉ thị mới:'], ['Cách ly toàn xã Sơn Lôi (Vĩnh Phúc)', 'Cách ly toàn bộ một xã ở miền Bắc'],
      ['Hà Nội ghi nhận ca nhiễm thứ 17, chấm dứt chuỗi 22 ngày không có ca mới', 'Thủ đô ghi nhận ca nhiễm mới, chấm dứt nhiều tuần không có ca nào'],
      ['Cả 16 ca nhiễm', 'Tất cả các ca nhiễm'], ['Đợt dịch tháng 7 ở Đà Nẵng', 'Đợt dịch thứ hai'],
      ['Giá dầu WTI hợp đồng tháng 5 rơi xuống âm 37 USD một thùng, lần đầu trong lịch sử', 'Giá dầu thô hợp đồng tương lai rơi xuống dưới 0 USD một thùng, lần đầu trong lịch sử'],
      [/vượt 1\.700 USD một ounce, cao nhất từ [^.<]*/g, 'lên đỉnh nhiều năm'],
      ['“Người Việt Nam đi du lịch Việt Nam”', 'du lịch nội địa'], ['Hiệp định thương mại tự do Việt Nam – EU (EVFTA)', 'một hiệp định thương mại tự do lớn với châu Âu'], [/\bEVFTA\b/g, 'hiệp định với châu Âu'],
      ['Vietnam Airlines', 'hãng bay quốc gia'], ['Vietjet', 'hãng bay giá rẻ'], ['Vietcombank', 'ngân hàng quốc doanh'],
      ['GDP sáu tháng đầu năm thứ 1 tăng 6,76%', 'GDP sáu tháng đầu năm tăng gần 7%'], ['GDP năm thứ 1 tăng 7,02%', 'GDP cả năm tăng khoảng 7%'],
      ['tỷ lệ thất nghiệp của Mỹ tháng 4 vọt lên 14,7%', 'tỷ lệ thất nghiệp của Mỹ vọt lên mức cao nhất nhiều thập kỷ'], ['Tỷ lệ thất nghiệp của Mỹ tháng 4 vọt lên 14,7%', 'Tỷ lệ thất nghiệp của Mỹ vọt lên mức cao nhất nhiều thập kỷ'],
    ],
    tar: [
      ['Bão Yagi', 'Một cơn bão rất mạnh'], ['Ông Donald Trump thắng cử', 'Ứng viên đảng Cộng hòa thắng cử'], ['Donald Trump', 'Tổng thống Mỹ'],
      ['Ông Trump thắng', 'Ứng viên Cộng hòa thắng'], ['Ông Trump', 'Tổng thống Mỹ'], ['ông Trump', 'Tổng thống Mỹ'],
      ['Ngày Giải phóng', 'Ngày công bố thuế'], ['tại Geneva', 'sau vòng đàm phán ở châu Âu'],
      ['FTSE Russell', 'Hãng xếp hạng thị trường'], [/\bFTSE\b/g, 'hãng xếp hạng'],
      ['FPT có hợp đồng AI lớn', 'Tập đoàn công nghệ đầu ngành có hợp đồng lớn'], ['Tập đoàn FPT', 'Tập đoàn công nghệ đầu ngành'],
      ...both('S&P 500', 'Chứng khoán Mỹ'),
      ['Giá vàng thế giới vượt 3.000 USD một ounce lần đầu tiên', 'Giá vàng thế giới lập đỉnh kỷ lục mới'],
      ['đạt kỷ lục khoảng 405 tỷ USD', 'đạt kỷ lục mới'], ['tối thiểu 10% với mọi nước, riêng Việt Nam 46%', 'tối thiểu 10% với mọi nước, riêng Việt Nam thuộc nhóm cao nhất'],
      ['Fed giữ lãi suất 5,25–5,5%, chưa vội hạ', 'Fed giữ lãi suất cao, chưa vội hạ'], ['lần hạ đầu tiên sau bốn năm', 'lần hạ đầu tiên sau nhiều năm'],
    ],
  };
  G.anon = function (lv, html) {
    const rules = (T[lv] || []).concat(COMMON);
    let s = String(html);
    for (const [a, b] of rules) s = typeof a === 'string' ? s.split(a).join(b) : s.replace(a, b);
    return s;
  };
})();
