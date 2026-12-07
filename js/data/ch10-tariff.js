/* Planora · data/ch10-tariff.js
 * Gói chương 10 · Thuế quan (2025). Sáu lượt.
 * Chuỗi giá là CHUỖI MÔ PHỎNG (chỉ số 100 = mở lượt 1). Thay bằng dữ liệu đã duyệt trước khi phát hành.
 * Con số thuế thật (46%, 20%, 40%) chỉ hiện ở màn công bố.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  G.CH = G.CH || {};

  G.CH.tariff = {
    id: 'tariff', code: 'Du hành 10', number: 10,
    realName: 'Thuế quan', realSub: 'Việt Nam, 2025', icon: 'port', turns: 6,
    teaser: 'Cùng một thông báo thuế, mỗi nhà máy và hãng vận tải bị ảnh hưởng một kiểu.',
    noraOpen: 'Một thị trường nhập khẩu vừa công bố mức thuế mới. Bản tin nhắc đến áo, gỗ và cá. Hãy xem bên nào sẽ nhận cuộc gọi huỷ đơn đầu tiên.',
    baskets: [
      { id: 'textile', name: 'Dệt may', icon: 'textile', code: 'Dệt may A' },
      { id: 'wood', name: 'Gỗ', icon: 'wood', code: 'Gỗ B' },
      { id: 'fish', name: 'Thuỷ sản', icon: 'fish', code: 'Thuỷ sản C' },
      { id: 'park', name: 'Khu công nghiệp', icon: 'park', code: 'KCN D' },
      { id: 'port', name: 'Cảng–logistics', icon: 'port', code: 'Cảng E' },
    ],
    prices: {
      textile: [100, 78, 87, 83, 85, 89, 92],
      wood: [100, 76, 85, 80, 82, 86, 88],
      fish: [100, 86, 91, 88, 91, 94, 96],
      park: [100, 73, 84, 88, 93, 100, 104],
      port: [100, 80, 89, 87, 90, 96, 98],
      gold: [100, 104, 103, 105, 108, 115, 118],
      vnindex: [100, 86, 93, 97, 103, 110, 107],
    },
    savingsRate: 0.4,
    incomeMod: {
      student: [1, 1, 1, 1, 1, 1], office: [1, 1, 1, 1, 1, 1], tour: [1, 1, 1, 1, 1, 1],
      factory: [0.95, 1.3, 1.1, 0.8, 0.95, 1],
      household: [1, 0.97, 0.97, 0.95, 1, 1],
    },
    cfoDemand: {
      textile: [0.85, 1, 0.8, 0.72, 0.85, 0.95],
      retail: [1, 1, 0.98, 0.95, 1, 1],
    },
    exposureWeight: { domestic: 1, diversified: 0.5, single: 1 },
    rumorBaskets: { 3: 'textile' },

    news: [
      [
        { id: 't1a', type: 'Vĩ mô', title: 'Một thị trường nhập khẩu lớn công bố mức thuế đối ứng cao với hàng của nhiều nước', summary: 'Mức áp cho nước ta thuộc nhóm cao. Áo, đồ gỗ và thuỷ sản được nhắc tên.',
          report: 'Thị trường này chiếm phần lớn kim ngạch của dệt may và đồ gỗ. Ngày hiệu lực chưa rõ.',
          expert: 'Chuyên gia: tác động đến doanh nghiệp tuỳ tỷ trọng doanh thu ở thị trường đó và khả năng chia sẻ thuế với người mua. Nhận định đổi nếu có đàm phán hoặc tạm hoãn.' },
        { id: 't1b', type: 'Ngành', title: 'Chỉ số chứng khoán giảm sâu trong vài phiên', summary: 'Nhóm khu công nghiệp và xuất khẩu giảm mạnh nhất.',
          report: 'Khu công nghiệp giảm vì lo ngại nhà đầu tư nước ngoài chậm mở nhà máy mới.' },
        { id: 't1c', type: 'Tin đồn', title: 'Nhóm chat: “Hàng xuất đi sẽ bị chặn hoàn toàn từ tuần sau”', summary: 'Không có nguồn.', rumor: true, verify: 'Có dấu hiệu sai',
          verifyNote: 'Thông báo nói về thuế suất, không nói cấm nhập khẩu.' },
      ],
      [
        { id: 't2a', type: 'Vĩ mô', title: 'Thị trường nhập khẩu tạm hoãn phần thuế cao trong 90 ngày', summary: 'Áp mức cơ sở thấp hơn trong thời gian đàm phán.',
          report: 'Nhiều nhà nhập khẩu muốn giao hàng sớm trước khi hết thời hạn tạm hoãn.',
          expert: 'Chuyên gia: đơn giao sớm làm doanh thu ngắn hạn tăng, nhưng có thể kéo nhu cầu của các tháng sau về trước. Nhận định đổi nếu mức cuối thấp.' },
        { id: 't2b', type: 'Doanh nghiệp', title: 'Xưởng may tăng ca để kịp đơn giao sớm', summary: 'Một số xưởng cần ứng thêm nguyên liệu.',
          report: 'Đơn giao sớm thường thanh toán sau khi giao, nên doanh nghiệp phải ứng tiền trước.' },
      ],
      [
        { id: 't3a', type: 'Tin đồn', title: 'Diễn đàn: “Mức thuế cuối chỉ 10%, dệt may sắp bật mạnh”', summary: 'Bài đăng được chia sẻ nhiều.', rumor: true, verify: 'Chưa đủ căn cứ',
          verifyNote: 'Đàm phán đang diễn ra, chưa có thông báo chính thức về mức cuối.' },
        { id: 't3b', type: 'Ngành', title: 'Lịch tàu đi thị trường lớn kín chỗ, cước tăng', summary: 'Cảng và logistics nhận tín hiệu từ lịch giao hàng.',
          report: 'Sản lượng qua cảng tăng ngắn hạn do giao sớm. Hợp đồng thuê kho dài hạn chưa đổi.',
          expert: 'Chuyên gia: cảng hưởng lợi ngắn hạn, nhưng nếu đơn hàng sau đó giảm thì sản lượng giảm theo với độ trễ. Khu công nghiệp phụ thuộc kế hoạch nhà máy hơn là sản lượng tức thời.' },
        { id: 't3c', type: 'Doanh nghiệp', title: 'Nhà đầu tư nước ngoài hoãn quyết định thuê đất khu công nghiệp', summary: 'Chờ kết quả đàm phán.' },
      ],
      [
        { id: 't4a', type: 'Vĩ mô', title: 'Thị trường nhập khẩu ban hành mức thuế điều chỉnh và quy định chống chuyển tải', summary: 'Mức áp thấp hơn công bố ban đầu. Hàng bị xác định chuyển tải chịu mức cao hơn.',
          report: 'Doanh nghiệp xuất khẩu cần chứng minh xuất xứ nguyên liệu. Hồ sơ bổ sung có thể làm chậm giao hàng và thanh toán.',
          expert: 'Chuyên gia: cần tách bốn thứ: thuế suất, chi phí tuân thủ, độ trễ thu tiền và rủi ro mất đơn. Doanh nghiệp dùng nhiều nguyên liệu nhập từ một nước thứ ba chịu rủi ro xuất xứ cao hơn.' },
        { id: 't4b', type: 'Biến cố vận hành', title: 'Ngân hàng yêu cầu bổ sung chứng từ trước khi thanh toán L/C', summary: 'Tiền hàng về chậm hơn dự kiến.' },
      ],
      [
        { id: 't5a', type: 'Ngành', title: 'Tổ chức xếp hạng chỉ số thông báo nâng hạng thị trường theo lộ trình', summary: 'Hiệu lực sau một kỳ rà soát, không phải ngay lập tức.',
          report: 'Dòng vốn theo chỉ số thường đến quanh ngày hiệu lực. Thông báo hôm nay là kỳ vọng.',
          expert: 'Chuyên gia: kỳ vọng dòng vốn là một nhánh riêng, không thay đổi đơn hàng của xưởng may. Nhận định đổi nếu kỳ rà soát có kết quả khác.' },
        { id: 't5b', type: 'Tin đồn', title: 'Nhóm chat: “Dồn hết vào chứng khoán trước khi tiền ngoại đổ về”', summary: 'Lời rủ mua lan nhanh.', rumor: true, verify: 'Chưa đủ căn cứ',
          verifyNote: 'Ngày hiệu lực còn xa và phụ thuộc kỳ rà soát.' },
      ],
      [
        { id: 't6a', type: 'Vĩ mô', title: 'Hai bên thông báo đạt khung thoả thuận thương mại', summary: 'Chi tiết triển khai sẽ được đàm phán tiếp.',
          report: 'Khung thoả thuận chưa phải văn bản cuối. Doanh nghiệp vẫn cần theo dõi điều kiện xuất xứ.',
          expert: 'Chuyên gia: tin tích cực cho kỳ vọng, nhưng đơn hàng thực tế đổi chậm hơn tin. Hãy so tiền về thực tế với kế hoạch chi.' },
        { id: 't6b', type: 'Ngành', title: 'Nhà nhập khẩu đặt lại đơn mùa sau với khối lượng thận trọng', summary: 'Đơn hàng hồi một phần.' },
      ],
    ],

    chain: {
      nodes: [
        { id: 'shock', label: 'Thông báo thuế', icon: 'news', col: 0, row: 1 },
        { id: 'textile', label: 'Dệt may', icon: 'textile', col: 1, row: 0, basket: 'textile' },
        { id: 'wood', label: 'Gỗ', icon: 'wood', col: 1, row: 1, basket: 'wood' },
        { id: 'fish', label: 'Thuỷ sản', icon: 'fish', col: 1, row: 2, basket: 'fish' },
        { id: 'port', label: 'Cảng–logistics', icon: 'port', col: 2, row: 0, basket: 'port' },
        { id: 'park', label: 'Khu công nghiệp', icon: 'park', col: 2, row: 2, basket: 'park' },
        { id: 'pack', label: 'Bao bì', icon: 'factory', col: 3, row: 0 },
        { id: 'market', label: 'Chứng khoán · nút thị trường', icon: 'stock', col: 3, row: 2 },
      ],
      edges: [
        { from: 'shock', to: 'textile', label: 'Thuế cao → nguy cơ mất đơn', lag: 0 },
        { from: 'shock', to: 'wood', label: 'Thuế cao → nguy cơ mất đơn', lag: 0 },
        { from: 'shock', to: 'fish', label: 'Thuế cao, nhưng nhiều thị trường khác', lag: 0 },
        { from: 'textile', to: 'port', label: 'Đơn đổi → sản lượng qua cảng đổi', lag: 1 },
        { from: 'textile', to: 'pack', label: 'Đơn dệt may giảm → nhu cầu bao bì giảm', lag: 1 },
        { from: 'shock', to: 'park', label: 'Nhà máy mới hoãn → thuê đất chậm', lag: 2 },
        { from: 'shock', to: 'market', label: 'Kỳ vọng dòng vốn · nhánh riêng', lag: 4 },
      ],
      status: [
        { shock: ['hit', -1], textile: ['seen', -1], wood: ['seen', -1], fish: ['maybe', -1], park: ['maybe', -1] },
        { shock: ['hit', -1], textile: ['seen', 1], wood: ['seen', 1], fish: ['seen', -1], port: ['maybe', 1], park: ['maybe', -1] },
        { shock: ['hit', -1], textile: ['seen', 1], wood: ['seen', -1], fish: ['seen', -1], port: ['seen', 1], park: ['seen', -1], pack: ['maybe', -1] },
        { shock: ['hit', -1], textile: ['seen', -1], wood: ['seen', -1], fish: ['seen', -1], port: ['seen', -1], park: ['seen', -1], pack: ['seen', -1] },
        { shock: ['hit', -1], textile: ['seen', -1], wood: ['seen', -1], fish: ['seen', 1], port: ['seen', -1], park: ['seen', 1], pack: ['seen', -1], market: ['seen', 1] },
        { shock: ['hit', 1], textile: ['seen', 1], wood: ['seen', 1], fish: ['seen', 1], port: ['seen', 1], park: ['seen', 1], pack: ['seen', 1], market: ['seen', 1] },
      ],
      twoWay: { port: 'Đơn giao sớm làm sản lượng tăng ngắn hạn, sau đó đơn giảm làm sản lượng giảm. Tác động ròng tuỳ thời điểm bạn đo.' },
    },

    events: [
      { id: 'ti_overtime', kind: 'investor', turn: 2, prio: 2,
        when: (c) => c.p.income === 'factory',
        card: (c) => ({
          title: 'Lịch ca mới vì đơn giao sớm', trigger: 'Nguồn thu · Lương và tăng ca nhà máy xuất khẩu',
          body: `Nhà máy nhận đơn giao sớm. Thu nhập lượt này là ${c.fmt(c.incomeThisTurn())}. Có thể nhận thêm ca cuối tuần ở lượt 3.`,
          options: [
            { id: 'more', label: 'Nhận thêm ca · +1,5 triệu ở lượt 3', apply: (c) => c.incomeAdj(3, 1.5, 'Ca cuối tuần') },
            { id: 'normal', label: 'Giữ lịch ca thường', apply: (c) => c.note('Giữ lịch ca thường') },
          ],
        }) },
      { id: 'ti_cut', kind: 'investor', turn: 4, prio: 2,
        when: (c) => c.p.income === 'factory',
        card: (c) => ({
          title: 'Nhà máy giảm ca chờ chứng từ xuất xứ', trigger: 'Nguồn thu · Lương và tăng ca nhà máy xuất khẩu',
          body: `Thu nhập lượt này giảm còn ${c.fmt(c.incomeThisTurn())}. Lương cơ bản vẫn giữ.`,
          options: [
            { id: 'cut', label: 'Cắt chi linh hoạt 1 triệu ở lượt 5', apply: (c) => c.livingAdj(5, -1) },
            { id: 'keep', label: 'Giữ nhịp chi tiêu', apply: (c) => c.note('Giữ nhịp chi khi giảm ca') },
          ],
        }) },
      { id: 'ti_goal', kind: 'investor', turn: 3, prio: 1,
        when: (c) => c.p.horizon === 'in',
        card: (c) => {
          const amt = c.goalDeposit();
          return {
            title: 'Mốc cần tiền ở đầu lượt 4', trigger: 'Thời hạn cần tiền · Trong chương',
            body: `Khoản ${c.fmt(amt)} cho mục tiêu sẽ được trừ đầu lượt 4. Tiền bán trong lượt này về cùng lúc khoản này đến hạn.`,
            amount: amt, deadline: 'Đầu lượt 4',
            options: [
              { id: 'reserve', label: `Nâng dự phòng để giữ đủ ${c.fmt(amt)}`, apply: (c) => c.raiseReserveTo(amt) },
              { id: 'keep', label: 'Giữ phương án', apply: (c) => c.note('Giữ phương án trước mốc cần tiền') },
            ],
          };
        } },
      { id: 'ti_tuition', kind: 'investor', turn: 4, prio: 1,
        when: (c) => c.p.debt === 'tuition',
        card: (c) => ({
          title: 'Học phí kỳ mới đến hạn', trigger: 'Nợ hiện có · Học phí trả góp',
          body: `Khoản học phí ${c.fmt(5)} đến hạn trong lượt này.`, amount: 5, deadline: 'Trong lượt này',
          options: [
            { id: 'pay', label: 'Trả từ tiền khả dụng', apply: (c) => c.payNow(5, 'Học phí kỳ mới') },
            { id: 'defer', label: 'Dời sang lượt 5 · phí 0,3 triệu', apply: (c) => c.defer(5, 0.3, 'Học phí kỳ mới (đã dời)') },
          ],
        }) },
      { id: 'ti_rumor', kind: 'investor', turn: 3, prio: 3,
        when: (c) => c.selected('textile') || c.selected('wood'),
        card: (c) => ({
          title: 'Tin đồn mức thuế cuối', trigger: 'Danh mục · đang theo dõi rổ xuất khẩu',
          body: '“Mức thuế cuối chỉ 10%, dệt may sắp bật mạnh.” Tin chưa được kiểm chứng.',
          options: [
            { id: 'verify', label: 'Kiểm chứng · 1 điểm', disabled: c.s.cur.points < 1 ? 'Không còn điểm thời gian' : null, apply: (c) => c.verifyNews('t3a') },
            { id: 'buy', label: 'Tăng 10% rổ Dệt may ngay', apply: (c) => c.fomo('textile', 10) },
            { id: 'skip', label: 'Bỏ qua', apply: (c) => c.note('Bỏ qua tin đồn thuế') },
          ],
        }) },
      { id: 'ti_hype', kind: 'investor', turn: 5, prio: 3,
        when: () => true,
        card: () => ({
          title: 'Lời rủ “dồn hết vào chứng khoán”', trigger: 'Tin thị trường chung',
          body: 'Nhóm chat bàn về thông báo nâng hạng. Thông báo có lịch hiệu lực sau một kỳ rà soát.',
          options: [
            { id: 'goal', label: 'Đối chiếu với mục tiêu của mình rồi quyết', apply: (c) => c.note('Đối chiếu tin nâng hạng với mục tiêu') },
            { id: 'verify', label: 'Kiểm chứng · 1 điểm', disabled: null, apply: (c) => c.verifyNews('t5b') },
          ],
        }) },

      // ---- CFO ----
      { id: 'tc_early', kind: 'cfo', turn: 2, prio: 1,
        when: (c) => c.p.industry === 'textile',
        card: (c) => {
          const need = 120 * c.k(), rev = 168 * c.k(), dep = 40 * c.k(), avail = c.availableCash();
          const canDeposit = c.p.collection === 'deposit' || c.p.market === 'diversified';
          return {
            title: 'Đề nghị giao sớm trước khi hết tạm hoãn', trigger: 'Ngành · Dệt may · ' + c.marketLabel(),
            body: `Đơn cần ứng ${c.fmt(need)} ở lượt này, thu ${c.fmt(rev)} sau giao hàng 2 lượt. Tiền khả dụng sau các nghĩa vụ đã biết và kế hoạch nhập hiện tại: ${c.fmt(avail)}.`,
            amount: need, deadline: 'Chốt trong lượt này',
            options: [
              { id: 'full', label: 'Nhận toàn bộ đơn', disabled: avail < need ? `Thiếu ${c.fmt(need - avail)} trước ngày nhập nguyên liệu` : null,
                apply: (c) => c.special({ cost: need, revenue: rev, lag: 2, label: 'Đơn giao sớm' }) },
              { id: 'half', label: 'Nhận một nửa đơn', disabled: avail < need / 2 ? `Thiếu ${c.fmt(need / 2 - avail)}` : null,
                apply: (c) => c.special({ cost: need / 2, revenue: rev / 2, lag: 2, label: 'Nửa đơn giao sớm' }) },
              { id: 'deposit', label: `Đàm phán đặt cọc ${c.fmt(dep)}`, disabled: !canDeposit ? 'Điều khoản hợp đồng không cho đặt cọc' : avail + dep < need ? `Thiếu ${c.fmt(need - avail - dep)}` : null,
                apply: (c) => c.special({ cost: need, revenue: rev, lag: 2, depositIn: dep, label: 'Đơn giao sớm có đặt cọc' }) },
              { id: 'no', label: 'Từ chối, giữ tiền', apply: (c) => c.note('Từ chối đơn giao sớm') },
            ],
          };
        } },
      { id: 'tc_other', kind: 'cfo', turn: 3, prio: 2,
        when: (c) => c.p.industry === 'textile' && c.p.market === 'single',
        card: (c) => {
          const need = 30 * c.k(), rev = 36 * c.k(), avail = c.availableCash();
          return {
            title: 'Đơn từ một thị trường khác', trigger: 'Thị trường đầu ra · Phụ thuộc một thị trường',
            body: `Một đối tác ở thị trường khác đề nghị đơn ứng ${c.fmt(need)}, biên thấp hơn, thu ${c.fmt(rev)} sau 1 lượt. Nhận đơn này dùng công suất còn trống.`,
            options: [
              { id: 'take', label: 'Nhận đơn', disabled: avail < need ? `Thiếu ${c.fmt(need - avail)}` : null,
                apply: (c) => c.special({ cost: need, revenue: rev, lag: 1, label: 'Đơn thị trường khác' }) },
              { id: 'hold', label: 'Giữ tiền chờ kết quả đàm phán', apply: (c) => c.note('Giữ tiền chờ đàm phán') },
            ],
          };
        } },
      { id: 'tc_docs', kind: 'cfo', turn: 4, prio: 1,
        when: (c) => c.p.industry === 'textile',
        card: (c) => ({
          title: 'Bổ sung chứng từ xuất xứ', trigger: 'Ngành · Dệt may xuất khẩu',
          body: 'Ngân hàng và nhà nhập khẩu yêu cầu chứng minh xuất xứ nguyên liệu. Nếu không bổ sung kịp, các khoản phải thu xuất khẩu về chậm thêm 1 lượt.',
          options: [
            { id: 'consult', label: `Thuê tư vấn chứng từ · chi ${c.fmt(5 * c.k())}, giữ lịch thu`, apply: (c) => c.oneOff(5 * c.k(), 'Tư vấn chứng từ xuất xứ') },
            { id: 'delay', label: 'Tự làm, chấp nhận thu chậm 1 lượt', apply: (c) => c.delayReceivables(1) },
          ],
        }) },
      { id: 'tc_price', kind: 'cfo', turn: 4, prio: 2,
        when: (c) => c.p.industry === 'retail',
        card: (c) => ({
          title: 'Nhà cung ứng báo giá nhập tăng 6%', trigger: 'Ngành · Bán lẻ nội địa · có nhà cung ứng liên quan',
          body: 'Một nhà cung ứng có nguyên liệu nhập khẩu báo tăng giá từ lượt này.',
          options: [
            { id: 'absorb', label: 'Chấp nhận giá mới', apply: (c) => c.costMult(1.06, 'Giá nhập tăng 6%') },
            { id: 'switch', label: `Đổi nhà cung ứng · chi ${c.fmt(3 * c.k())} một lần, giá tăng 2%`, apply: (c) => { c.oneOff(3 * c.k(), 'Chi phí đổi nhà cung ứng'); c.costMult(1.02, 'Giá nhập tăng 2%'); } },
            { id: 'pass', label: 'Tăng giá bán · sức mua giảm 8%', apply: (c) => { c.costMult(1.06, 'Giá nhập tăng 6%'); c.passPrice(0.06, 0.08); } },
          ],
        }) },
    ],

    predictions: [
      { turn: 1, q: 'Sau các ngành xuất khẩu, ngành nào có thể bị ảnh hưởng tiếp theo?', options: ['port', 'park', 'market'] },
      { turn: 2, q: 'Khi hết đợt giao hàng sớm, ngành nào có thể giảm theo?', options: ['pack', 'fish', 'market'] },
      { turn: 3, q: 'Khi mức thuế được điều chỉnh, ngành nào đổi chiều tiếp theo?', options: ['port', 'park', 'fish'] },
      { turn: 4, q: 'Thông báo xếp loại thị trường ảnh hưởng tới ngành nào?', options: ['market', 'textile', 'pack'] },
      { turn: 5, q: 'Khi hai bên có khung thoả thuận, ngành nào thấy đơn hàng quay lại?', options: ['textile', 'park', 'market'] },
    ],

    reveal: {
      months: ['Đầu tháng 4/2025', 'Tháng 4/2025 · tạm hoãn', 'Tháng 5–6/2025', 'Tháng 7–8/2025', 'Tháng 10/2025', 'Cuối tháng 10/2025'],
      timeline: [
        { turn: 1, text: 'Ngày 2/4/2025, Hoa Kỳ công bố thuế đối ứng. Mức công bố cho hàng Việt Nam là 46%.', source: 'Nhà Trắng · thông báo thuế đối ứng · nguồn đang được kiểm tra', url: '' },
        { turn: 2, text: 'Ngày 9/4/2025, Hoa Kỳ tạm hoãn phần thuế đối ứng cao trong 90 ngày với nhiều đối tác, áp mức cơ sở 10%.', source: 'Nguồn chính thức · đang được kiểm tra', url: '' },
        { turn: 3, text: 'Hai bên đàm phán qua nhiều vòng. Nhiều doanh nghiệp đẩy nhanh giao hàng trong thời gian tạm hoãn.', source: 'Nguồn tổng hợp · đang được kiểm tra', url: '' },
        { turn: 4, text: 'Đầu tháng 7/2025 công bố mức 20%; hàng bị xác định chuyển tải nhằm né thuế chịu 40%. Sắc lệnh điều chỉnh ký 31/7, hiệu lực từ 7/8/2025.', source: 'Nguồn chính thức · đang được kiểm tra', url: '' },
        { turn: 5, text: 'Tháng 10/2025, FTSE Russell thông báo nâng hạng thị trường Việt Nam lên thị trường mới nổi thứ cấp, hiệu lực dự kiến tháng 9/2026, qua một kỳ rà soát giữa chừng.', source: 'FTSE Russell · thông báo phân loại quốc gia · nguồn đang được kiểm tra', url: '' },
        { turn: 6, text: 'Ngày 26/10/2025, hai nước ra tuyên bố chung về khung thoả thuận thương mại đối ứng; chi tiết triển khai đàm phán tiếp.', source: 'Tuyên bố chung · nguồn đang được kiểm tra', url: '' },
      ],
      lesson: 'Ngày thông báo, ngày hiệu lực và ngày một doanh nghiệp thật sự thấy đơn hàng đổi là ba mốc khác nhau.',
    },
    reflection: {
      investor: 'Bạn có tách được tác động trực tiếp (dệt may, gỗ) với tác động lan sau đó (cảng, khu công nghiệp) không? Mốc nào giúp bạn nhận ra?',
      cfo: 'Đơn giao sớm làm doanh thu tăng nhưng tiền mặt giảm trước. Bạn sẽ đổi điều khoản nào nếu được ký lại?',
    },
    quiz: {
      q: 'Đơn hàng may giảm trước. Ngành nào có thể chịu tác động sau, và theo đường nào?',
      options: [
        { t: 'Cảng · vì lượng hàng qua cảng giảm theo đơn', ok: true },
        { t: 'Ngân hàng · vì lãi suất', ok: false },
        { t: 'Y tế · vì nhu cầu khám', ok: false },
      ],
      explain: 'Cảng chịu tác động khi đơn giảm kéo sản lượng xuất khẩu giảm, thường trễ một nhịp. Nếu hàng chuyển sang thị trường khác qua cùng cảng, tác động có thể nhỏ hơn.',
    },
  };
})();
