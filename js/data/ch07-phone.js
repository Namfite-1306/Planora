/* Planora · data/ch07-phone.js
 * Du hành 07 · Không khí đầu mỗi tháng và tin nhắn trên điện thoại của nhân vật.
 * Mỗi tin: id, turn, when(c) (tuỳ chọn), from, av (chữ trên ảnh đại diện), tone (push | person | group),
 * text(c) hoặc chuỗi, replies (tuỳ chọn): [{ id, label, say, back(c), apply(c), off(c) → lý do không chọn được }],
 * timer (giây, chỉ cho tin cần trả lời gấp), timeout (id câu trả lời tự chọn khi hết giờ), late (câu người gửi nói khi hết giờ).
 * c là ngữ cảnh của engine (E.ctx) cộng thêm c.reply(idTin) và c.risky() (giá trị cổ phiếu đang giữ).
 * Không ghi năm, tên bệnh hay tên doanh nghiệp thật: chương giữ bí mật đến màn công bố.
 */
(function () {
  const G = (window.PLANORA = window.PLANORA || {});
  const ch = G.CH && G.CH.pandemic;
  if (!ch) return;

  const tour = (c) => c.p.income === 'tour';
  const office = (c) => c.p.income === 'office';
  const remit = (c) => c.p.family === 'remit';

  ch.mood = [
    'Phố xá vẫn đông. Ở sân bay, vài người bắt đầu đeo khẩu trang và đứng xếp hàng đo thân nhiệt.',
    'Khách sạn ven biển vắng dần. Bạn bè rủ nhau hoãn chuyến đi chơi “để xem tình hình đã”.',
    'Bảng điện đỏ rực mấy phiên liền. Ở quán cà phê, bàn nào cũng nói chuyện dịch bệnh.',
    'Đường phố vắng tanh. Cửa hàng kéo cửa, mọi người ở yên trong nhà, chỉ còn tiếng xe cứu thương.',
    'Quán xá mở cửa lại. Người ta ra đường dè dặt, ai cũng đeo khẩu trang.',
    'Du lịch trong nước có khách trở lại, còn sân bay quốc tế vẫn im ắng.',
  ];

  ch.phone = [
    /* ---------- Tháng 1 ---------- */
    { id: 'm1_push', turn: 1, tone: 'push', from: 'Tin nhanh', av: '!', text: 'Cơ quan y tế cảnh báo một bệnh hô hấp mới ở nước láng giềng. Sân bay bắt đầu đo thân nhiệt.' },
    { id: 'm1_tour', turn: 1, when: tour, tone: 'person', from: 'Chị Hạnh · điều phối tour', av: 'H',
      text: 'Tuấn ơi, đoàn 20 khách đi Đà Nẵng tháng sau hỏi có dời lịch được không. Họ đọc báo thấy lo vụ bệnh mới. Em tư vấn giúp chị nha.',
      timeout: 'keep',
      replies: [
        { id: 'keep', label: 'Cứ giữ lịch, chắc không sao đâu', say: 'Chị cứ giữ lịch đi, chắc không sao đâu.', back: () => 'Ok em, chị báo khách giữ nguyên.' },
        { id: 'move', label: 'Cho dời lịch nhưng giữ tiền cọc', say: 'Mình cho khách dời lịch nhưng giữ lại tiền cọc nha chị.', back: () => 'Hợp lý. Phần cọc giữ lại chị chia em một ít ở tháng 3.',
          apply: (c) => c.incomeAdj(3, 1, 'Phần tiền cọc đoàn dời lịch') },
      ] },
    { id: 'm1_office', turn: 1, when: office, tone: 'person', from: 'Anh Minh · môi giới nhà', av: 'M',
      text: 'Chị Lan ơi, chủ căn hộ đồng ý giữ giá. Chị nhớ chuẩn bị tiền cọc đầu tháng thứ 4 như đã hẹn nha.' },
    { id: 'm1_rumor', turn: 1, tone: 'group', from: 'Nhóm “Đại gia đình” · Cô Ba', av: 'B',
      text: 'Nghe nói sắp đóng hết các chuyến bay quốc tế!! Ai có vé thì huỷ gấp, chuyển cho người nhà biết với 🙏',
      timer: 25, timeout: 'skip', late: 'Sao không ai trả lời hết vậy? Cô gửi lại lần nữa nè 😤',
      replies: [
        { id: 'fwd', label: 'Chuyển tiếp cho bạn bè', say: '(Đã chuyển tiếp tin)', back: () => 'Đó, phải vậy chứ 👍',
          apply: (c) => c.moment(2, 'Bạn chuyển tiếp tin “sắp đóng hết các chuyến bay” khi chưa kiểm chứng.') },
        { id: 'check', label: 'Kiểm tra lại đã · 1 điểm', say: 'Để con kiểm tra lại đã cô ơi.', check: 'p1c',
          off: (c) => (c.s.cur.points < 1 ? 'Hết điểm thời gian lượt này' : null), apply: (c) => c.verifyNews('p1c') },
        { id: 'skip', label: 'Không trả lời', say: null },
      ] },

    /* ---------- Tháng 2 ---------- */
    { id: 'm2_push', turn: 2, tone: 'push', from: 'Tin nhanh', av: '!', text: 'Lượng đặt phòng khách sạn ven biển giảm rõ. Nhiều đoàn khách huỷ hoặc dời lịch.' },
    { id: 'm2_tour', turn: 2, when: tour, tone: 'person', from: 'Chị Hạnh · điều phối tour', av: 'H',
      text: (c) => (c.reply('m1_tour') === 'move'
        ? 'Đoàn Đà Nẵng dời sang mấy tháng sau rồi, may mình giữ được cọc. Nhưng tháng sau chị chưa xếp được chuyến nào cho em đâu.'
        : 'Đoàn Đà Nẵng huỷ hẳn rồi em ơi, công ty phải trả lại cọc. Tháng sau chị chưa xếp được chuyến nào cho em đâu.') },
    { id: 'm2_mom', turn: 2, when: remit, tone: 'person', from: 'Mẹ', av: 'M',
      text: 'Con ơi, ba con mấy bữa nay ho hoài, mẹ tính đưa ba đi khám. Tháng này con gửi tiền về sớm giúp mẹ nha.',
      timer: 30, timeout: 'normal', late: 'Mẹ chưa thấy con trả lời. Thôi con gửi như mọi tháng là được rồi.',
      replies: [
        { id: 'normal', label: 'Gửi 2 triệu như mọi tháng', say: 'Dạ, con gửi 2 triệu như mọi tháng nha mẹ.', back: () => 'Ừ, con nhớ giữ sức khoẻ.' },
        { id: 'more', label: 'Gửi thêm 1 triệu cho ba đi khám', say: 'Con gửi thêm 1 triệu cho ba đi khám nha mẹ.', back: () => 'Mẹ cảm ơn con. Con cũng phải lo cho mình nữa nghe.',
          apply: (c) => { c.payNow(1, 'Gửi thêm cho ba đi khám'); c.moment(3, 'Bạn gửi thêm 1 triệu cho ba đi khám dù thu nhập đang giảm.'); } },
        { id: 'less', label: 'Tháng này chỉ gửi được 1 triệu', say: 'Tháng này con kẹt quá, con gửi 1 triệu thôi mẹ nhé.', back: () => 'Ừ, không sao. Con lo cho mình trước đã.',
          apply: (c) => { c.refund(1, 'Gửi về nhà ít hơn 1 triệu'); c.moment(3, 'Bạn giảm tiền gửi về nhà để giữ tiền mặt.'); } },
      ] },
    { id: 'm2_office', turn: 2, when: office, tone: 'person', from: 'Phòng nhân sự', av: 'NS',
      text: 'Từ tuần sau công ty làm việc luân phiên ở nhà. Lương tháng này vẫn giữ nguyên.' },
    { id: 'm2_rumor', turn: 2, tone: 'group', from: 'Nhóm “Đầu tư F0” · Hưng', av: 'F0',
      text: 'Khẩu trang cháy hàng rồi anh em ơi! Cổ phiếu y tế sắp x2, ai chưa vào thì vào nhanh 🚀🚀',
      timer: 25, timeout: 'skip', late: 'Không vào thì thôi, mai đừng tiếc nha 😏',
      replies: [
        { id: 'buy', label: 'Mua thêm rổ Y tế 10%', say: 'Vào luôn! Mua thêm rổ Y tế.', back: () => 'Chuẩn, lên tàu! 🚀',
          off: (c) => (c.selected('health') ? null : 'Bạn không theo dõi rổ Y tế'), apply: (c) => c.fomo('health', 10) },
        { id: 'check', label: 'Kiểm tra lại đã · 1 điểm', say: 'Nguồn ở đâu vậy? Để mình kiểm tra đã.', check: 'p2c',
          off: (c) => (c.s.cur.points < 1 ? 'Hết điểm thời gian lượt này' : null), apply: (c) => c.verifyNews('p2c') },
        { id: 'skip', label: 'Lướt qua', say: null },
      ] },

    /* ---------- Tháng 3 ---------- */
    { id: 'm3_push', turn: 3, tone: 'push', urgent: true, from: 'TIN KHẨN', av: '!', text: 'Tổ chức y tế quốc tế nâng cảnh báo lên mức toàn cầu. Chứng khoán nhiều nước giảm sâu trong vài phiên.' },
    { id: 'm3_panic', turn: 3, tone: 'group', from: 'Nhóm “Đầu tư F0” · Hưng', av: 'F0',
      text: 'Sàn đỏ lửa rồi!!! Mình cắt lỗ sạch, giữ tiền mặt là vua. Anh em bán nhanh kẻo mai còn thấp nữa 😱',
      timer: 20, timeout: 'calm', late: 'Không ai trả lời à? Tôi bán sạch rồi đó nha.',
      replies: [
        { id: 'sell', label: 'Bán hết cổ phiếu ngay', say: 'Bán! Bán hết!', back: () => 'Quyết đoán đó 👍',
          note: 'Lệnh bán toàn bộ cổ phiếu đã được đưa vào phương án. Bạn vẫn sửa lại được ở mục Quyết định.',
          off: (c) => (c.risky() > 0.05 ? null : 'Bạn đang không giữ cổ phiếu nào'),
          apply: (c) => { c.s.baskets.forEach((b) => c.shiftTarget(b, -100)); c.moment(2, 'Bạn đặt bán toàn bộ cổ phiếu ngay sau tin nhắn hoảng loạn trong nhóm chat.'); c.note('Đặt bán toàn bộ cổ phiếu theo nhóm chat'); } },
        { id: 'calm', label: 'Bình tĩnh, xem lại kế hoạch đã', say: 'Để mình xem lại kế hoạch đã, chưa vội.', back: () => 'Tuỳ ông, mất thêm đừng kêu nha 😅' },
      ] },
    { id: 'm3_tour', turn: 3, when: tour, tone: 'person', from: 'Long · bạn cùng nghề', av: 'L',
      text: 'Công ty tôi cho nghỉ không lương hết tháng sau rồi. Ông tính sao? Tôi đang tính chạy xe ôm công nghệ đây.' },
    { id: 'm3_office', turn: 3, when: office, tone: 'person', from: 'Chị Thu · đồng nghiệp', av: 'T',
      text: 'Phòng kế bên vừa có 3 người bị cắt hợp đồng. Mình còn may đó Lan.' },

    /* ---------- Tháng 4 ---------- */
    { id: 'm4_push', turn: 4, tone: 'push', urgent: true, from: 'TIN KHẨN', av: '!', text: 'Áp dụng giãn cách xã hội trên diện rộng. Cửa hàng không thiết yếu tạm đóng, hạn chế đi lại giữa các tỉnh.' },
    { id: 'm4_landlord', turn: 4, when: tour, tone: 'person', from: 'Chú Sáu · chủ nhà trọ', av: 'S',
      text: 'Tháng này giãn cách, chú giảm cho con 500 nghìn tiền phòng. Ráng lên nghe con.',
      replies: [
        { id: 'thanks', label: 'Dạ con cảm ơn chú nhiều', say: 'Dạ con cảm ơn chú nhiều lắm.', back: () => 'Ừ, khó khăn thì nói chú.',
          apply: (c) => c.refund(0.5, 'Chủ nhà giảm tiền phòng') },
      ] },
    { id: 'm4_office', turn: 4, when: office, tone: 'person', from: 'Anh Minh · môi giới nhà', av: 'M',
      text: 'Chị Lan, tiền cọc căn hộ đến hạn tháng này nha. Chủ nhà nói nếu chị chưa đủ thì họ bán cho người khác.' },
    { id: 'm4_rumor', turn: 4, tone: 'group', from: 'Nhóm “Đại gia đình” · Dì Tư', av: 'T',
      text: 'Ngân hàng sắp phong toả tiền gửi đó!!! Ai có sổ tiết kiệm thì rút ra cất ở nhà liền đi, chậm là mất hết!',
      timer: 25, timeout: 'skip', late: 'Cả nhà nghe dì đi, dì rút hết rồi đó!',
      replies: [
        { id: 'pull', label: 'Rút hết tiết kiệm về nhà', say: 'Con đi rút liền đây dì.', back: () => 'Đúng rồi, cầm tiền trong tay mới yên tâm.',
          note: 'Lệnh rút toàn bộ tiết kiệm trước hạn đã được đưa vào phương án. Rút trước hạn sẽ mất phần lãi đã tích luỹ.',
          off: (c) => (c.s.targets.savings > 0 || c.s.savings.principal > 0 ? null : 'Bạn không có sổ tiết kiệm'),
          apply: (c) => { c.shiftTarget('savings', -100); c.moment(2, 'Bạn rút tiết kiệm trước hạn vì tin đồn ngân hàng phong toả tiền gửi.'); } },
        { id: 'check', label: 'Kiểm tra lại đã · 1 điểm', say: 'Dì đọc ở đâu vậy? Để con kiểm tra đã.', check: 'p4c',
          off: (c) => (c.s.cur.points < 1 ? 'Hết điểm thời gian lượt này' : null), apply: (c) => c.verifyNews('p4c') },
        { id: 'skip', label: 'Không trả lời', say: null },
      ] },

    /* ---------- Tháng 5 ---------- */
    { id: 'm5_push', turn: 5, tone: 'push', from: 'Tin nhanh', av: '!', text: 'Nới giãn cách, nhiều cửa hàng mở cửa trở lại. Đi lại trong nước phục hồi dần.' },
    { id: 'm5_tour', turn: 5, when: tour, tone: 'person', from: 'Chị Hạnh · điều phối tour', av: 'H',
      text: 'Có đoàn 12 khách đi Phan Thiết cuối tháng sau. Thù lao chỉ bằng nửa ngày trước thôi, em nhận không? Chị cần trả lời liền.',
      timer: 20, timeout: 'wait', late: 'Em không trả lời nên chị giao đoàn cho người khác rồi nha.',
      replies: [
        { id: 'take', label: 'Em nhận ạ!', say: 'Em nhận ạ! Cảm ơn chị.', back: () => 'Ok, chị xếp em. Tháng sau em có thêm 1,5 triệu.',
          apply: (c) => c.incomeAdj(6, 1.5, 'Đoàn nội địa nhỏ') },
        { id: 'wait', label: 'Em chờ đoàn lớn hơn', say: 'Em chờ đoàn lớn hơn chị ạ.', back: () => 'Ừ, nhưng chị không chắc có đâu nghen.' },
      ] },
    { id: 'm5_office', turn: 5, when: office, tone: 'person', from: 'Phòng nhân sự', av: 'NS', text: 'Từ tuần sau toàn bộ nhân viên đi làm lại bình thường.' },
    { id: 'm5_fomo', turn: 5, when: (c) => !c.selected('health'), tone: 'group', from: 'Nhóm “Đầu tư F0” · Hưng', av: 'F0',
      text: 'Y tế lại lên nữa rồi, ai không vào giờ tiếc chưa 😎' },

    /* ---------- Tháng 6 ---------- */
    { id: 'm6_push', turn: 6, tone: 'push', from: 'Tin nhanh', av: '!', text: 'Du lịch nội địa có kích cầu. Khách quốc tế vẫn gần như bằng 0.' },
    { id: 'm6_mom', turn: 6, when: remit, tone: 'person', from: 'Mẹ', av: 'M',
      text: 'Ba khoẻ hẳn rồi con. Mẹ biết mấy tháng nay con vất vả. Có gì khó thì nói mẹ nghe.',
      replies: [{ id: 'ok', label: 'Dạ, con ổn mẹ ạ ❤️', say: 'Dạ, con ổn mẹ ạ ❤️', back: () => '❤️' }] },
    { id: 'm6_tour', turn: 6, when: tour, tone: 'person', from: 'Chị Hạnh · điều phối tour', av: 'H',
      text: 'Tháng sau có kích cầu du lịch trong nước, chị xếp cho em 2 đoàn. Khách nước ngoài thì chắc còn lâu.' },
    { id: 'm6_office', turn: 6, when: office, tone: 'person', from: 'Anh Minh · môi giới nhà', av: 'M',
      text: 'Giá căn hộ khu đó giảm nhẹ rồi chị. Chị muốn đi xem lại không?' },
  ];

  // Biến cố hiện như tin nhắn đến từ một người cụ thể
  const EV = {
    pi_trip: { from: 'Chị Hạnh · điều phối tour', av: 'H' },
    pi_tuition: { from: 'Phòng đào tạo', av: 'PĐ' },
    pi_dependent: { from: 'Người nhà', av: 'N' },
    pi_goal: { from: 'Anh Minh · môi giới nhà', av: 'M' },
    pi_shop: { from: 'Tổ trưởng dân phố', av: 'T' },
    pi_hold_travel: { from: 'Ứng dụng chứng khoán', av: '↓' },
    pi_rumor_health: { from: 'Nhóm “Đầu tư F0” · Hưng', av: 'F0' },
  };
  ch.events.forEach((e) => { if (EV[e.id]) e.phone = EV[e.id]; });
})();
