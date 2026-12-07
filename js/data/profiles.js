/* Planora · data/profiles.js
 * Đặc điểm hồ sơ Nhà đầu tư cá nhân và CFO (mục 3 tài liệu thiết kế).
 * Đơn vị tiền: triệu ₫. Một lượt ≈ một tháng chi tiêu trong nguyên mẫu.
 * Giá trị là giả lập cho nguyên mẫu, chưa quy đổi CPI.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});

  G.INV = {
    fields: [
      { key: 'income', label: 'Nghề và nguồn thu' },
      { key: 'capital', label: 'Vốn ban đầu' },
      { key: 'debt', label: 'Nợ hiện có' },
      { key: 'family', label: 'Nghĩa vụ gia đình' },
      { key: 'goal', label: 'Mục tiêu' },
      { key: 'horizon', label: 'Thời hạn cần tiền' },
      { key: 'risk', label: 'Khẩu vị rủi ro' },
    ],
    income: {
      student: { label: 'Trợ cấp khi đi học', base: 4, living: 2.5, char: 'student', effect: 'Tiền trợ cấp nhỏ nhưng đều, ít bị tin tức ảnh hưởng.' },
      office: { label: 'Lương văn phòng cố định', base: 12, living: 7, char: 'office', effect: 'Lương cố định, vẫn nhận đủ khi ngành của bạn chưa bị ảnh hưởng.' },
      tour: { label: 'Thu nhập theo chuyến du lịch', base: 11, living: 6, exposure: 'travel', char: 'tour', effect: 'Thu nhập theo chuyến, ít khách đặt thì thu nhập giảm.' },
      factory: { label: 'Lương và tăng ca nhà máy xuất khẩu', base: 9, living: 5.5, exposure: 'textile', char: 'factory', effect: 'Có tăng ca khi nhiều đơn, đơn xuất khẩu giảm thì thu nhập giảm.' },
      household: { label: 'Thu nhập hộ kinh doanh', base: 10, living: 6, exposure: 'retail', char: 'household', effect: 'Sống bằng doanh thu cửa hàng, phụ thuộc sức mua và việc được mở cửa.' },
    },
    capital: {
      small: { label: 'Nhỏ', v: 15, effect: 'Bắt đầu với 15 triệu. Mỗi bước 5% ≈ 0,75 triệu.' },
      medium: { label: 'Vừa', v: 40, effect: 'Bắt đầu với 40 triệu. Mỗi bước 5% ≈ 2 triệu.' },
      large: { label: 'Lớn', v: 100, effect: 'Bắt đầu với 100 triệu. Mỗi bước 5% ≈ 5 triệu.' },
    },
    debt: {
      none: { label: 'Không có', v: 0, effect: 'Không có khoản trả định kỳ.' },
      tuition: { label: 'Học phí trả góp', v: 1.5, effect: 'Trả 1,5 triệu mỗi lượt. Có thể gặp khoản học phí kỳ mới.' },
      installment: { label: 'Khoản trả góp định kỳ', v: 2.5, effect: 'Trả 2,5 triệu mỗi lượt, trừ trước khi bạn mua bán.' },
    },
    family: {
      personal: { label: 'Chi phí cá nhân', v: 0, effect: 'Chỉ có chi phí sinh hoạt của bản thân.' },
      remit: { label: 'Gửi tiền về nhà', v: 2, effect: 'Thêm 2 triệu mỗi lượt gửi về gia đình.' },
      dependent: { label: 'Chăm người phụ thuộc', v: 3, effect: 'Thêm 3 triệu mỗi lượt. Có thể phát sinh khoản chăm sóc.' },
    },
    goal: {
      house: { label: 'Mua nhà', target: 250, effect: 'Mục tiêu 250 triệu, tính theo tổng tài sản.' },
      study: { label: 'Du học', target: 120, effect: 'Mục tiêu 120 triệu.' },
      business: { label: 'Mở kinh doanh', target: 80, effect: 'Mục tiêu 80 triệu.' },
      longterm: { label: 'Tích luỹ dài hạn', target: 0, effect: 'Không đặt con số cụ thể, chỉ cần tài sản tăng.' },
    },
    horizon: {
      in: { label: 'Trong chương', effect: 'Cần tiền cho mục tiêu vào đầu lượt 4. Game sẽ nhắc nếu tài sản khó bán kịp.' },
      after: { label: 'Sau chương', effect: 'Không có mốc cần tiền trong chương.' },
      long: { label: 'Dài hạn', effect: 'Có thể chờ giá hồi lại.' },
    },
    risk: {
      cautious: { label: 'Thận trọng', max: 40, effect: 'Nhắc khi tài sản rủi ro vượt 40% danh mục.' },
      balanced: { label: 'Cân bằng', max: 65, effect: 'Nhắc khi tài sản rủi ro vượt 65% danh mục.' },
      high: { label: 'Chấp nhận biến động cao', max: 90, effect: 'Nhắc khi tài sản rủi ro vượt 90% danh mục.' },
    },
    templates: [
      { id: 'inv_student', name: 'Sinh viên có khoản học phí trả góp', char: 'student',
        v: { income: 'student', capital: 'small', debt: 'tuition', family: 'personal', goal: 'study', horizon: 'after', risk: 'balanced' } },
      { id: 'inv_office', name: 'Nhân viên văn phòng tích luỹ mua nhà', char: 'office',
        v: { income: 'office', capital: 'medium', debt: 'none', family: 'personal', goal: 'house', horizon: 'in', risk: 'cautious' } },
      { id: 'inv_tour', name: 'Người làm du lịch có thu nhập theo chuyến', char: 'tour',
        v: { income: 'tour', capital: 'medium', debt: 'installment', family: 'remit', goal: 'business', horizon: 'long', risk: 'high' } },
    ],
  };

  G.CFO = {
    fields: [
      { key: 'industry', label: 'Ngành kinh doanh' },
      { key: 'market', label: 'Thị trường đầu ra' },
      { key: 'scale', label: 'Quy mô hoạt động' },
      { key: 'buffer', label: 'Đệm tiền mặt' },
      { key: 'debt', label: 'Nợ và lịch đáo hạn' },
      { key: 'collection', label: 'Chu kỳ thu tiền' },
      { key: 'priority', label: 'Ưu tiên điều hành' },
    ],
    industry: {
      textile: { label: 'Dệt may', baseCost: 40, markup: 1.4, fixed: 14, jobs: 120, inv: 'nguyên liệu vải', char: 'cfo_textile', effect: 'Phải mua nguyên liệu trước khi giao hàng. Có thể gặp lời mời làm thêm đơn khác.' },
      retail: { label: 'Bán lẻ', baseCost: 50, markup: 1.3, fixed: 12, jobs: 60, inv: 'hàng tồn kho', char: 'cfo_retail', effect: 'Nhập hàng theo lịch. Có thể giảm nhập hoặc xả tồn kho.' },
      steel: { label: 'Thép · sắp có', locked: true },
      seafood: { label: 'Thuỷ sản · sắp có', locked: true },
      realestate: { label: 'Bất động sản · sắp có', locked: true },
    },
    market: {
      domestic: { label: 'Chủ yếu nội địa', exp: 0, effect: 'Ít bị thuế xuất khẩu ảnh hưởng, phụ thuộc sức mua trong nước.' },
      diversified: { label: 'Xuất khẩu phân tán', exp: 0.5, effect: 'Khoảng một nửa doanh thu bị ảnh hưởng nếu một thị trường gặp biến động.' },
      single: { label: 'Phụ thuộc một thị trường xuất khẩu', exp: 1, effect: 'Gần như toàn bộ doanh thu bị ảnh hưởng nếu thị trường đó gặp biến động.' },
    },
    valid: { textile: ['diversified', 'single'], retail: ['domestic'] },
    invalidReason: {
      'textile:domestic': 'Bản thử nghiệm chưa có xưởng may bán trong nước. Bạn chọn xuất khẩu nhé.',
      'retail:diversified': 'Bản thử nghiệm chỉ có bán lẻ trong nước.',
      'retail:single': 'Bản thử nghiệm chỉ có bán lẻ trong nước.',
    },
    scale: {
      small: { label: 'Nhỏ', k: 0.5, cap: 100, effect: 'Công suất tối đa 100% kế hoạch. Chi phí và đơn hàng bằng một nửa quy mô vừa.' },
      medium: { label: 'Vừa', k: 1, cap: 125, effect: 'Công suất tối đa 125% kế hoạch.' },
      large: { label: 'Lớn', k: 2, cap: 125, effect: 'Gấp đôi quy mô vừa, công suất tối đa 125%.' },
    },
    buffer: {
      thin: { label: 'Mỏng', v: 90, effect: '90 triệu đầu chương (theo quy mô vừa).' },
      medium: { label: 'Vừa', v: 120, effect: '120 triệu đầu chương (theo quy mô vừa).' },
      thick: { label: 'Dày', v: 150, effect: '150 triệu đầu chương (theo quy mô vừa).' },
    },
    debt: {
      early: { label: 'Đáo hạn đầu chương', turn: 2, effect: 'Trả 30 triệu gốc ở đầu lượt 2.' },
      end: { label: 'Đáo hạn cuối chương', turn: 6, effect: 'Trả 30 triệu gốc ở đầu lượt 6.' },
      after: { label: 'Sau chương', turn: null, effect: 'Khoản nợ chưa phải trả trong chương này.' },
    },
    collection: {
      immediate: { label: 'Thu ngay', lag: 0, effect: 'Tiền bán về ngay trong lượt.' },
      delayed: { label: 'Trả chậm', lag: 2, effect: 'Khách trả sau khi nhận hàng, nên phải tự bỏ tiền mua nguyên liệu trước.' },
      deposit: { label: 'Có đặt cọc theo hợp đồng', lag: 2, dep: 0.3, effect: 'Nhận 30% khi xác nhận đơn, phần còn lại sau 2 lượt.' },
    },
    priority: {
      liquidity: { label: 'Giữ thanh khoản', effect: 'Chỉ số chính: két không xuống quá thấp và các khoản được trả đúng hạn.' },
      jobs: { label: 'Giữ việc làm', effect: 'Chỉ số chính: số người giữ được việc làm.' },
      growth: { label: 'Duy trì tăng trưởng', effect: 'Chỉ số chính: làm được bao nhiêu phần trăm đơn hàng kế hoạch.' },
    },
    templates: [
      { id: 'cfo_textile', name: 'CFO xưởng may phụ thuộc xuất khẩu, trả chậm, đệm mỏng', char: 'cfo_textile',
        v: { industry: 'textile', market: 'single', scale: 'medium', buffer: 'thin', debt: 'end', collection: 'delayed', priority: 'liquidity' } },
      { id: 'cfo_retail', name: 'CFO chuỗi bán lẻ nội địa, thu ngay, đệm vừa', char: 'cfo_retail',
        v: { industry: 'retail', market: 'domestic', scale: 'medium', buffer: 'medium', debt: 'end', collection: 'immediate', priority: 'jobs' } },
    ],
  };

  /* Chú giải thuật ngữ hiện tại chỗ */
  G.GLOSSARY = {
    'thanh khoản': 'Khả năng đổi tài sản thành tiền đúng lúc cần mà không mất nhiều giá trị.',
    'dự phòng': 'Phần tiền khả dụng bạn tự giữ lại cho chi tiêu bất ngờ. Đo bằng số tháng chi tiêu.',
    'tiền chờ': 'Tiền bán tài sản chưa về tài khoản. Trong game, tiền bán về đầu lượt kế tiếp.',
    'tỷ trọng': 'Phần trăm giá trị một tài sản trong tổng danh mục, gồm cả tiền.',
    'khoản phải thu': 'Tiền khách hàng còn nợ doanh nghiệp, sẽ về theo hạn thanh toán.',
    'đệm tiền mặt': 'Lượng tiền doanh nghiệp giữ để trả các chi phí bắt buộc khi doanh thu chậm về.',
    'công suất': 'Lượng hàng tối đa doanh nghiệp làm hoặc nhập được trong một lượt.',
    'rút trước hạn': 'Lấy tiền gửi có kỳ hạn trước ngày đáo hạn. Mất phần lãi đã tích luỹ.',
    'chuyển tải': 'Đưa hàng qua nước thứ ba để đổi xuất xứ, nhằm tránh mức thuế cao hơn.',
    'mức tiếp xúc': 'Phần doanh thu, thu nhập hoặc tài sản chịu tác động trực tiếp của một cú sốc.',
    'độ trễ': 'Số lượt từ lúc cú sốc xảy ra tới lúc mắt xích phía sau thấy tác động.',
  };
})();
