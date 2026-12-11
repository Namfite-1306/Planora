/* Planora · data/ch07-pandemic.js
 * Gói chương 07 · Đại dịch (2020). Sáu lượt.
 * Chuỗi giá mặc định là CHUỖI MÔ PHỎNG theo xu hướng (chỉ số 100 = mở lượt 1).
 * Nếu có js/data/real-vn2020.js (sinh bởi tools/fetch_vn2020.py), giá được thay bằng chỉ số thật
 * của các rổ cổ phiếu đại diện, VN-Index và vàng quy đổi VND, tính từ đóng cửa 31/12/2019 = 100.
 * Trong màn đang chơi: không có tên doanh nghiệp, mã, ngày hay năm.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  G.CH = G.CH || {};

  G.CH.pandemic = {
    id: 'pandemic', code: 'Du hành 07', number: 7,
    realName: 'Đại dịch', realSub: 'Việt Nam, 2020', icon: 'health', turns: 6,
    teaser: 'Đi lại chậm dần, thu nhập đổi nhịp và các ngành phục hồi lệch nhau.',
    noraOpen: 'Các cuộc hẹn vẫn kín lịch, nhưng một hãng bay vừa cho phép đổi vé miễn phí. Trước khi quyết định, hãy xem tiền nào có thể dùng ngay nếu kế hoạch thay đổi.',
    baskets: [
      { id: 'travel', name: 'Hàng không–du lịch', icon: 'travel', code: 'Du lịch A' },
      { id: 'steel', name: 'Thép', icon: 'steel', code: 'Thép B' },
      { id: 'tech', name: 'Công nghệ', icon: 'tech', code: 'Công nghệ C' },
      { id: 'health', name: 'Y tế', icon: 'health', code: 'Y tế D' },
      { id: 'retail', name: 'Bán lẻ', icon: 'retail', code: 'Bán lẻ E' },
    ],
    // index 0 = giá mở lượt 1; index t = giá đóng lượt t
    prices: {
      travel: [100, 97, 86, 60, 52, 57, 61],
      steel: [100, 99, 95, 72, 77, 90, 101],
      tech: [100, 101, 97, 75, 83, 95, 104],
      health: [100, 104, 111, 97, 108, 115, 112],
      retail: [100, 99, 93, 73, 78, 90, 97],
      gold: [100, 103, 106, 108, 112, 114, 117],
      vnindex: [100, 98, 92, 70, 76, 87, 91],
    },
    savingsRate: 0.5, // % mỗi lượt
    incomeMod: {
      student: [1, 1, 1, 1, 1, 1], office: [1, 1, 1, 1, 1, 1],
      tour: [1, 0.85, 0.3, 0, 0.3, 0.55],
      factory: [1, 1, 0.85, 0.75, 0.9, 1],
      household: [1, 0.92, 0.65, 0.45, 0.8, 0.9],
    },
    cfoDemand: {
      textile: [1, 0.95, 0.55, 0.45, 0.65, 0.85],
      retail: [1, 0.9, 0.62, 0.5, 0.78, 0.92],
    },
    exposureWeight: { domestic: 1, diversified: 0.85, single: 1 },
    rumorBaskets: { 5: 'health' },

    news: [
      [ // Lượt 1
        { id: 'p1a', type: 'Vĩ mô', title: 'Cơ quan y tế cảnh báo một bệnh hô hấp mới ở nước láng giềng', summary: 'Nhiều nơi bắt đầu đo thân nhiệt ở sân bay. Chưa có hạn chế đi lại diện rộng.',
          report: 'Báo cáo ngành du lịch: lượng hỏi đổi vé tăng gấp ba trong một tuần, nhưng số vé đã bán chưa giảm.',
          expert: 'Chuyên gia: nếu bệnh lây giữa người với người ở diện rộng, du lịch và hàng không chịu trước tiên. Nhận định này đổi nếu các ca được khoanh vùng sớm.' },
        { id: 'p1b', type: 'Ngành', title: 'Một hãng bay cho đổi vé miễn phí trong mùa lễ', summary: 'Chính sách áp dụng cho các đường bay đến vùng có cảnh báo.',
          report: 'Tỷ lệ đổi vé mới chiếm phần nhỏ doanh thu, nhưng là tín hiệu sớm về nhu cầu.' },
        { id: 'p1c', type: 'Tin đồn', title: 'Nhóm chat: “Sắp đóng hết các chuyến bay quốc tế”', summary: 'Không rõ nguồn.', rumor: true, verify: 'Có dấu hiệu sai',
          verifyNote: 'Ở thời điểm này chưa có thông báo chính thức nào về đóng toàn bộ đường bay.' },
      ],
      [ // Lượt 2
        { id: 'p2a', type: 'Ngành', title: 'Lượng đặt phòng khách sạn ven biển giảm rõ', summary: 'Nhiều đoàn khách huỷ hoặc dời lịch.',
          report: 'Hiệp hội lữ hành ghi nhận số đoàn huỷ tăng mạnh. Doanh nghiệp vé máy bay, nhà hàng ở điểm đến bắt đầu cắt ca.',
          expert: 'Chuyên gia: cú sốc lan từ nhu cầu đi lại sang dịch vụ tại điểm đến trong vài tuần. Nếu có gói hỗ trợ, tốc độ lan có thể chậm lại.' },
        { id: 'p2b', type: 'Vĩ mô', title: 'Nhà máy chờ nguyên liệu nhập vì chuỗi cung ứng gián đoạn', summary: 'Một số xưởng may chờ vải từ nước ngoài.',
          report: 'Thời gian giao nguyên liệu kéo dài thêm 2–3 tuần. Đơn hàng xuất khẩu chưa bị huỷ hàng loạt.' },
        { id: 'p2c', type: 'Tin đồn', title: 'Diễn đàn: “Khẩu trang sẽ hết hàng, cổ phiếu y tế tăng gấp đôi”', summary: 'Bài đăng lan nhanh.', rumor: true, verify: 'Chưa đủ căn cứ',
          verifyNote: 'Giá khẩu trang bán lẻ tăng là có thật, nhưng không có dữ liệu cho thấy doanh thu các doanh nghiệp y tế tăng gấp đôi.' },
      ],
      [ // Lượt 3
        { id: 'p3a', type: 'Vĩ mô', title: 'Tổ chức y tế quốc tế nâng cảnh báo lên mức toàn cầu', summary: 'Thị trường chứng khoán nhiều nước giảm mạnh trong vài phiên.',
          report: 'Các chỉ số giảm sâu. Khối ngoại bán ròng. Nhóm hàng không, du lịch giảm nhiều nhất.',
          expert: 'Chuyên gia: giá giảm phản ánh cả lo ngại lợi nhuận lẫn nhu cầu giữ tiền mặt. Người cần tiền sớm có thể phải bán ở giá thấp. Nếu có gói hỗ trợ lớn, đáy có thể đến sớm hơn dự kiến.' },
        { id: 'p3b', type: 'Doanh nghiệp', title: 'Doanh nghiệp dịch vụ sân bay giảm ca, cho nhân viên nghỉ luân phiên', summary: 'Tác động đến từ số chuyến bay giảm.',
          report: 'Doanh thu dịch vụ mặt đất phụ thuộc số lượt cất hạ cánh, giảm theo sau hãng bay.' },
        { id: 'p3c', type: 'Biến cố đời sống', title: 'Trường học chuyển sang học trực tuyến', summary: 'Các gia đình sắp xếp lại chi tiêu và thiết bị học.' },
      ],
      [ // Lượt 4
        { id: 'p4a', type: 'Vĩ mô', title: 'Áp dụng giãn cách xã hội trên diện rộng', summary: 'Cửa hàng không thiết yếu tạm đóng. Đi lại giữa các tỉnh hạn chế.',
          report: 'Doanh thu bán lẻ tại cửa hàng giảm sâu, bán hàng trực tuyến tăng. Một số nhà máy duy trì sản xuất có điều kiện.',
          expert: 'Chuyên gia: nếu giãn cách ngắn, ngành tiêu dùng hồi nhanh. Nếu kéo dài, doanh nghiệp đệm mỏng gặp áp lực trả lương.' },
        { id: 'p4b', type: 'Vĩ mô', title: 'Giá dầu kỳ hạn gần ở một sàn quốc tế xuống dưới 0', summary: 'Kho chứa đầy, người giữ hợp đồng phải trả tiền để thoát vị thế.',
          report: 'Giá âm áp dụng cho hợp đồng sắp đáo hạn, không phải giá dầu giao ngay mọi nơi. Nhu cầu nhiên liệu giảm vì đi lại đóng băng.' },
        { id: 'p4c', type: 'Tin đồn', title: 'Tin nhắn: “Ngân hàng sắp phong toả tiền gửi”', summary: 'Chia sẻ trong nhóm gia đình.', rumor: true, verify: 'Có dấu hiệu sai',
          verifyNote: 'Không có thông báo chính thức. Ngân hàng vẫn hoạt động, một số chi nhánh giảm giờ.' },
      ],
      [ // Lượt 5
        { id: 'p5a', type: 'Vĩ mô', title: 'Nới giãn cách, nhiều cửa hàng mở cửa trở lại', summary: 'Đi lại nội địa phục hồi dần, quốc tế vẫn hạn chế.',
          report: 'Thép và vật liệu xây dựng hồi theo đầu tư công. Công nghệ hưởng lợi từ làm việc từ xa.',
          expert: 'Chuyên gia: các rổ phục hồi lệch nhịp. Rổ gắn với khách quốc tế phục hồi sau cùng. Nhận định đổi nếu đường bay quốc tế mở sớm.' },
        { id: 'p5b', type: 'Ngành', title: 'Xưởng may nhận đơn khẩu trang vải và đồ bảo hộ', summary: 'Một phần dây chuyền chuyển đổi.',
          report: 'Biên lợi nhuận thấp hơn hàng thời trang nhưng thu tiền nhanh hơn.' },
        { id: 'p5c', type: 'Tin đồn', title: 'Nhóm chat: “Rổ y tế sẽ tăng gấp đôi nữa”', summary: 'Nhiều người khoe lãi.', rumor: true, verify: 'Chưa đủ căn cứ',
          verifyNote: 'Giá rổ y tế đã tăng trước đó. Không có thông tin mới về lợi nhuận.' },
      ],
      [ // Lượt 6
        { id: 'p6a', type: 'Ngành', title: 'Du lịch nội địa có kích cầu, khách quốc tế vẫn gần như bằng 0', summary: 'Hãng bay tăng chuyến nội địa.',
          report: 'Doanh thu du lịch phục hồi một phần. Dịch vụ sân bay quốc tế vẫn thấp.',
          expert: 'Chuyên gia: lợi nhuận hãng bay vẫn âm dù giá cổ phiếu hồi một phần. Nhận định đổi nếu có lộ trình mở cửa quốc tế.' },
        { id: 'p6b', type: 'Biến cố vận hành', title: 'Doanh nghiệp đàm phán lại lịch thanh toán với nhà cung cấp', summary: 'Nhiều hợp đồng kéo dài hạn trả.' },
      ],
    ],

    chain: {
      nodes: [
        { id: 'shock', label: 'Tin sức khoẻ', icon: 'health', col: 0, row: 1 },
        { id: 'demand', label: 'Nhu cầu đi lại', icon: 'people', col: 1, row: 0 },
        { id: 'travel', label: 'Hàng không–du lịch', icon: 'travel', col: 2, row: 0, basket: 'travel' },
        { id: 'airport', label: 'Dịch vụ sân bay', icon: 'factory', col: 3, row: 0 },
        { id: 'retail', label: 'Bán lẻ', icon: 'retail', col: 1, row: 1, basket: 'retail' },
        { id: 'textile', label: 'Đơn may xuất khẩu', icon: 'textile', col: 2, row: 1 },
        { id: 'health', label: 'Y tế', icon: 'health', col: 1, row: 2, basket: 'health' },
        { id: 'tech', label: 'Công nghệ', icon: 'tech', col: 2, row: 2, basket: 'tech' },
        { id: 'steel', label: 'Thép', icon: 'steel', col: 3, row: 1, basket: 'steel' },
      ],
      edges: [
        { from: 'shock', to: 'demand', label: 'Ngại đi lại', lag: 0 },
        { from: 'demand', to: 'travel', label: 'Ít khách → doanh thu giảm', lag: 0 },
        { from: 'travel', to: 'airport', label: 'Ít chuyến → ít dịch vụ mặt đất', lag: 1 },
        { from: 'shock', to: 'retail', label: 'Giãn cách → ít khách tại cửa hàng', lag: 2 },
        { from: 'shock', to: 'textile', label: 'Nhu cầu nước nhập khẩu giảm → huỷ đơn', lag: 2 },
        { from: 'shock', to: 'health', label: 'Nhu cầu vật tư y tế tăng', lag: 1 },
        { from: 'shock', to: 'tech', label: 'Làm việc từ xa → dùng dịch vụ số', lag: 3 },
        { from: 'textile', to: 'steel', label: 'Sản xuất chậm → ít đầu tư nhà xưởng', lag: 1 },
      ],
      // trạng thái từng nút theo lượt: hit = Bị tác động, seen = Đã quan sát, maybe = Có thể lan
      status: [
        { shock: ['hit', -1], demand: ['maybe', -1], travel: ['maybe', -1] },
        { shock: ['hit', -1], demand: ['seen', -1], travel: ['seen', -1], airport: ['maybe', -1], health: ['maybe', 1] },
        { shock: ['hit', -1], demand: ['seen', -1], travel: ['seen', -1], airport: ['seen', -1], health: ['seen', 1], retail: ['maybe', -1], textile: ['seen', -1], steel: ['maybe', -1] },
        { shock: ['hit', -1], demand: ['seen', -1], travel: ['seen', -1], airport: ['seen', -1], health: ['seen', 1], retail: ['seen', -1], textile: ['seen', -1], steel: ['seen', -1], tech: ['maybe', 1] },
        { shock: ['hit', -1], demand: ['seen', -1], travel: ['seen', -1], airport: ['seen', -1], health: ['seen', 1], retail: ['seen', 1], textile: ['seen', -1], steel: ['seen', 1], tech: ['seen', 1] },
        { shock: ['hit', -1], demand: ['seen', -1], travel: ['seen', -1], airport: ['seen', -1], health: ['seen', 1], retail: ['seen', 1], textile: ['seen', 1], steel: ['seen', 1], tech: ['seen', 1] },
      ],
      twoWay: { textile: 'Huỷ đơn thời trang (giảm) và đơn đồ bảo hộ mới (tăng). Tác động ròng tuỳ phần dây chuyền chuyển đổi được.' },
    },

    events: [
      { id: 'pi_tuition', kind: 'investor', turn: 3, prio: 1,
        when: (c) => c.p.debt === 'tuition',
        card: (c) => {
          const amt = 5, out = Math.max(0, c.cashOutsideReserve()), fromRes = Math.max(0, Math.min(amt - out, c.s.cash - out));
          return {
            title: 'Học phí kỳ mới đến hạn sớm', trigger: 'Nợ hiện có · Học phí trả góp',
            body: `Trường thông báo thu học phí kỳ mới ${c.fmt(amt)} ngay trong lượt này. Bạn đang có ${c.fmt(c.s.cash)} khả dụng, gồm ${c.fmt(c.reserveAmt())} dự phòng.`,
            amount: amt, deadline: 'Trong lượt này',
            options: [
              { id: 'pay', label: `Dùng ${c.fmt(Math.min(amt, out))} ngoài dự phòng` + (fromRes > 0 ? ` · mở quỹ thêm ${c.fmt(fromRes)}` : ''),
                apply: (c) => c.payNow(amt, 'Học phí kỳ mới') },
              { id: 'defer', label: 'Dời sang lượt 4 · phí trễ 0,3 triệu', desc: 'Nhà trường cho phép dời một lần.',
                apply: (c) => c.defer(amt, 0.3, 'Học phí kỳ mới (đã dời)') },
              { id: 'savings', label: 'Rút tiết kiệm trước hạn để trả', disabled: c.s.savings.principal < amt ? 'Sổ tiết kiệm không đủ 5 triệu' : null,
                apply: (c) => c.payFromSavings(amt, 'Học phí kỳ mới') },
            ],
          };
        } },
      { id: 'pi_dependent', kind: 'investor', turn: 4, prio: 1,
        when: (c) => c.p.family === 'dependent',
        card: (c) => ({
          title: 'Khoản chăm sóc người nhà', trigger: 'Nghĩa vụ gia đình · Chăm người phụ thuộc',
          body: `Người nhà cần chi khám và thuốc ${c.fmt(4)} trong lượt này. Khoản này không dời được.`, amount: 4, deadline: 'Trong lượt này',
          options: [
            { id: 'pay', label: 'Trả từ tiền khả dụng', apply: (c) => c.payNow(4, 'Chi chăm sóc người nhà') },
            { id: 'savings', label: 'Rút tiết kiệm trước hạn để trả', disabled: c.s.savings.principal < 4 ? 'Sổ tiết kiệm không đủ' : null,
              apply: (c) => c.payFromSavings(4, 'Chi chăm sóc người nhà') },
          ],
        }) },
      { id: 'pi_goal', kind: 'investor', turn: 3, prio: 1,
        when: (c) => c.p.horizon === 'in',
        card: (c) => {
          const amt = c.goalDeposit();
          return {
            title: 'Mốc cần tiền ở đầu lượt 4', trigger: 'Thời hạn cần tiền · Trong chương',
            body: `Khoản ${c.fmt(amt)} cho mục tiêu sẽ được trừ đầu lượt 4. Tiền bán tài sản trong lượt này chỉ về đầu lượt 4, cùng lúc khoản này đến hạn.`,
            amount: amt, deadline: 'Đầu lượt 4',
            options: [
              { id: 'reserve', label: `Nâng dự phòng để giữ đủ ${c.fmt(amt)} tiền`, apply: (c) => c.raiseReserveTo(amt) },
              { id: 'keep', label: 'Giữ phương án, chấp nhận có thể phải rút tiết kiệm', apply: (c) => c.note('Giữ phương án trước mốc cần tiền') },
            ],
          };
        } },
      { id: 'pi_trip', kind: 'investor', turn: 3, prio: 2,
        when: (c) => c.p.income === 'tour',
        card: (c) => ({
          title: 'Hai đoàn khách huỷ tour', trigger: 'Nguồn thu · Thu nhập theo chuyến du lịch',
          body: `Thu nhập theo chuyến lượt này chỉ còn ${c.fmt(c.incomeThisTurn())} thay vì ${c.fmt(c.incomeBase())}. Lượt sau có thể không có đoàn nào.`,
          options: [
            { id: 'cut', label: 'Cắt chi linh hoạt 1 triệu ở lượt 4 và 5', apply: (c) => { c.livingAdj(4, -1); c.livingAdj(5, -1); c.note('Cắt chi linh hoạt'); } },
            { id: 'side', label: 'Nhận việc phụ trực tuyến · thêm 1,5 triệu ở lượt 4', apply: (c) => c.incomeAdj(4, 1.5, 'Việc phụ trực tuyến') },
            { id: 'keep', label: 'Giữ nhịp chi tiêu', apply: (c) => c.note('Giữ nhịp chi tiêu khi mất thu nhập') },
          ],
        }) },
      { id: 'pi_shop', kind: 'investor', turn: 4, prio: 2,
        when: (c) => c.p.income === 'household',
        card: (c) => ({
          title: 'Cửa hàng phải tạm đóng', trigger: 'Nguồn thu · Hộ kinh doanh',
          body: `Doanh thu lượt này giảm còn ${c.fmt(c.incomeThisTurn())}. Có thể chuyển sang bán trực tuyến với chi phí thêm.`,
          options: [
            { id: 'online', label: 'Bán trực tuyến · chi 1 triệu, thêm 2,5 triệu ở lượt 5', apply: (c) => { c.payNow(1, 'Chi phí bán trực tuyến'); c.incomeAdj(5, 2.5, 'Doanh thu trực tuyến'); } },
            { id: 'pause', label: 'Tạm nghỉ, giữ tiền', apply: (c) => c.note('Tạm nghỉ kinh doanh') },
          ],
        }) },
      { id: 'pi_hold_travel', kind: 'investor', turn: 3, prio: 2,
        when: (c) => c.holdingValue('travel') > 0,
        card: (c) => ({
          title: 'Rổ bạn đang giữ giảm mạnh', trigger: 'Danh mục · đang giữ Hàng không–du lịch',
          body: `Rổ Hàng không–du lịch đã giảm ${Math.round((1 - c.priceNow('travel') / 100) * 100)}% từ đầu chương. Tác động đến từ nhu cầu đi lại, theo chuỗi đã quan sát.`,
          options: [
            { id: 'keep', label: 'Giữ tỷ trọng', apply: (c) => c.note('Giữ rổ du lịch sau khi giảm') },
            { id: 'cut', label: 'Giảm 10% tỷ trọng rổ này', apply: (c) => c.shiftTarget('travel', -10) },
          ],
        }) },
      { id: 'pi_rumor_health', kind: 'investor', turn: 5, prio: 3,
        when: (c) => c.selected('health'),
        card: (c) => ({
          title: 'Lời rủ mua từ nhóm chat', trigger: 'Danh mục · đang theo dõi rổ Y tế',
          body: '“Rổ y tế sắp tăng gấp đôi nữa, vào nhanh kẻo lỡ.” Tin này chưa được kiểm chứng.',
          options: [
            { id: 'verify', label: 'Kiểm chứng · 1 điểm', disabled: c.s.cur.points < 1 ? 'Không còn điểm thời gian' : null,
              apply: (c) => c.verifyNews('p5c') },
            { id: 'buy', label: 'Tăng 10% rổ Y tế ngay', apply: (c) => c.fomo('health', 10) },
            { id: 'skip', label: 'Bỏ qua', apply: (c) => c.note('Bỏ qua tin đồn rổ y tế') },
          ],
        }) },

      // ---- CFO ----
      { id: 'pc_import', kind: 'cfo', turn: 2, prio: 2,
        when: (c) => c.p.industry === 'retail',
        card: (c) => ({
          title: 'Nhà cung cấp xác nhận lịch nhập', trigger: 'Ngành · Bán lẻ · nhập hàng theo lịch',
          body: `Đợt nhập kế tiếp ${c.fmt(c.baseCost())}. Hợp đồng cho phép giảm một nửa đợt này với phí ${c.fmt(2 * c.k())}.`,
          options: [
            { id: 'keep', label: 'Giữ lịch nhập 100%', apply: (c) => c.setPurchase(100) },
            { id: 'cut', label: `Giảm còn 50% · phí ${c.fmt(2 * c.k())}`, apply: (c) => { c.setPurchase(50); c.oneOff(2 * c.k(), 'Phí giảm đợt nhập'); } },
          ],
        }) },
      { id: 'pc_cancel', kind: 'cfo', turn: 3, prio: 2,
        when: (c) => c.p.industry === 'textile',
        card: (c) => {
          const v = 0.4 * c.plannedPurchaseCost();
          return {
            title: 'Khách huỷ 40% đơn sau khi bạn đã mua vải', trigger: 'Ngành · Dệt may · ' + c.marketLabel(),
            body: `Phần nguyên liệu cho đơn bị huỷ trị giá ${c.fmt(v)}. Chọn cách xử lý trước khi chốt lượt.`,
            options: [
              { id: 'keep', label: 'Giữ làm tồn kho chờ đơn mới', apply: (c) => c.cancel(0.4, 'keep') },
              { id: 'resell', label: `Bán lại nguyên liệu · thu ${c.fmt(v * 0.7)}`, apply: (c) => c.cancel(0.4, 'resell') },
              { id: 'fee', label: 'Giữ tiền cọc theo hợp đồng', disabled: c.p.collection !== 'deposit' ? 'Chỉ có khi hợp đồng có đặt cọc' : null,
                apply: (c) => c.cancel(0.4, 'fee') },
            ],
          };
        } },
      { id: 'pc_clear', kind: 'cfo', turn: 4, prio: 2,
        when: (c) => c.p.industry === 'retail' && c.s.inventory > 0.5,
        card: (c) => ({
          title: 'Doanh thu tại cửa hàng giảm, tồn kho đọng', trigger: 'Ngành · Bán lẻ nội địa',
          body: `Tồn kho hiện ${c.fmt(c.s.inventory)} theo giá vốn. Xả một nửa với giá bằng 80% giá vốn sẽ có tiền ngay.`,
          options: [
            { id: 'clear', label: `Xả 50% · thu ${c.fmt(c.s.inventory * 0.5 * 0.8)}`, apply: (c) => c.clearance(0.5, 0.8) },
            { id: 'keep', label: 'Giữ hàng chờ mở cửa', apply: (c) => c.note('Giữ tồn kho') },
          ],
        }) },
      { id: 'pc_convert', kind: 'cfo', turn: 5, prio: 2,
        when: (c) => c.p.industry === 'textile',
        card: (c) => {
          const need = 30 * c.k(), rev = 42 * c.k(), avail = c.availableCash();
          return {
            title: 'Đề nghị chuyển một phần dây chuyền', trigger: 'Ngành · Dệt may · có công suất trống',
            body: `Đơn đồ bảo hộ cần ứng ${c.fmt(need)} ở lượt này, thu ${c.fmt(rev)} sau 1 lượt. Tiền khả dụng sau kế hoạch hiện tại: ${c.fmt(avail)}.`,
            options: [
              { id: 'full', label: 'Nhận toàn bộ', disabled: avail < need ? `Thiếu ${c.fmt(need - avail)}` : null,
                apply: (c) => c.special({ cost: need, revenue: rev, lag: 1, label: 'Đơn đồ bảo hộ' }) },
              { id: 'half', label: 'Nhận một nửa', disabled: avail < need / 2 ? `Thiếu ${c.fmt(need / 2 - avail)}` : null,
                apply: (c) => c.special({ cost: need / 2, revenue: rev / 2, lag: 1, label: 'Nửa đơn đồ bảo hộ' }) },
              { id: 'no', label: 'Từ chối', apply: (c) => c.note('Từ chối chuyển dây chuyền') },
            ],
          };
        } },
    ],

    predictions: [
      { turn: 1, q: 'Sau hàng không và du lịch, ngành nào có thể bị ảnh hưởng tiếp theo?', options: ['airport', 'health', 'steel'] },
      { turn: 2, q: 'Ngành nào có thể đi ngược chiều với du lịch?', options: ['health', 'retail', 'airport'] },
      { turn: 3, q: 'Khi bắt đầu giãn cách, ngành nào bị ảnh hưởng tiếp theo?', options: ['retail', 'tech', 'health'] },
      { turn: 4, q: 'Khi hoạt động trở lại, rổ nào có thể hồi trước?', options: ['tech', 'travel', 'airport'] },
      { turn: 5, q: 'Ở lượt cuối, ngành nào vẫn còn gặp khó riêng?', options: ['travel', 'steel', 'retail'] },
    ],

    reveal: {
      months: ['Tháng 1/2020', 'Tháng 2/2020', 'Tháng 3/2020', 'Tháng 4/2020', 'Tháng 5/2020', 'Tháng 6/2020'],
      timeline: [
        { turn: 1, text: 'WHO tuyên bố dịch COVID-19 là tình trạng khẩn cấp y tế công cộng gây quan ngại quốc tế (30/1/2020).', source: 'WHO · Dòng thời gian COVID-19', url: 'https://www.who.int/news/item/29-06-2020-covidtimeline' },
        { turn: 2, text: 'Nhiều đường bay quốc tế bị cắt giảm, du lịch và lưu trú suy giảm.', source: 'Nguồn thống kê du lịch · đang được kiểm tra', url: '' },
        { turn: 3, text: 'WHO nhận định COVID-19 là đại dịch (11/3/2020). Thị trường chứng khoán toàn cầu và Việt Nam giảm mạnh trong tháng 3.', source: 'WHO · Dòng thời gian COVID-19', url: 'https://www.who.int/news/item/29-06-2020-covidtimeline' },
        { turn: 4, text: 'Việt Nam thực hiện cách ly xã hội toàn quốc từ 1/4/2020 (Chỉ thị 16/CT-TTg). Ngày 20/4/2020, hợp đồng dầu WTI kỳ hạn gần đóng cửa ở mức âm.', source: 'Chỉ thị 16/CT-TTg; dữ liệu giá dầu WTI · nguồn đang được kiểm tra', url: '' },
        { turn: 5, text: 'Nới giãn cách, hoạt động sản xuất và tiêu dùng nội địa trở lại dần.', source: 'Nguồn tổng hợp · đang được kiểm tra', url: '' },
        { turn: 6, text: 'Du lịch nội địa phục hồi một phần, đường bay quốc tế vẫn bị hạn chế.', source: 'Nguồn tổng hợp · đang được kiểm tra', url: '' },
      ],
      lesson: 'Một tài sản có lời trên giấy vẫn có thể phải bán đúng lúc giá thấp, nếu khoản chi đến hạn trước khi tiền bán về.',
    },
    reflection: {
      investor: 'Nếu quỹ dự phòng của bạn dài thêm một tháng, lượt nào bạn sẽ quyết định khác?',
      cfo: 'Nếu khách trả tiền sớm hơn một lượt, quyết định nhập hàng nào của bạn sẽ thay đổi?',
    },
    quiz: {
      q: 'Bạn có 26 triệu cổ phiếu và 1 triệu tiền khả dụng. Khoản 5 triệu đến hạn trong lượt này. Điều gì đúng?',
      options: [
        { t: 'Đủ tiền, vì tổng tài sản 27 triệu', ok: false },
        { t: 'Vẫn thiếu tiền trong lượt, vì tiền bán cổ phiếu về đầu lượt sau', ok: true },
        { t: 'Không thiếu, vì cổ phiếu sẽ tăng lại', ok: false },
      ],
      explain: 'Tổng tài sản khác tiền dùng được ngay. Tiền bán chờ về đầu lượt sau, nên khoản đến hạn trong lượt phải trả bằng tiền khả dụng.',
    },
  };

  // Dữ liệu thật (nếu đã tải): thay chuỗi mô phỏng bằng chỉ số lịch sử, giữ nguyên số lượt
  const RV = G.REAL && G.REAL.vn2020;
  const ch = G.CH.pandemic;
  if (RV && RV.turnIndex) {
    const ok = Object.keys(ch.prices).every((k) => Array.isArray(RV.turnIndex[k]) && RV.turnIndex[k].length === ch.prices[k].length && RV.turnIndex[k].every((v) => typeof v === 'number' && v > 0));
    if (ok) {
      for (const k of Object.keys(ch.prices)) ch.prices[k] = RV.turnIndex[k].slice();
      ch.real = {
        tickers: RV.baskets, vnindexClose: RV.vnindexClose, generated: RV.meta && RV.meta.generated,
        sources: (RV.meta && RV.meta.sources) || [],
        note: 'Giá là chỉ số thật của các rổ cổ phiếu đại diện (bình quân đều), VN-Index và vàng thế giới quy đổi VND, đóng cửa 31/12/2019 = 100.',
      };
    }
  }
})();
