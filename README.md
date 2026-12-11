# Planora · nguyên mẫu v0.3

Game mô phỏng tài chính 2D theo lượt, ưu tiên điện thoại. Code bám theo `PLANORA-GAME-DESIGN.md`: hai chương thử **Du hành 07 · Đại dịch** và **Du hành 10 · Thuế quan**, mỗi chương 6 lượt, hai loại hồ sơ **Nhà đầu tư cá nhân** và **CFO** (dệt may, bán lẻ).

## Mới trong v0.3 (theo feedback sản phẩm)

- **Chương học mẫu "Có lãi mà vẫn hết tiền"** (`js/lesson-cfo.js`, mở từ sảnh và hành trình): Tình huống → Khái niệm → Công thức → Quyết định → Kết quả → Vận dụng → Tổng kết. Hai cấp Cơ bản / Nâng cao (DSO, DIO, DPO, CCC).
- **Quyết định**: mỗi lựa chọn hiện ngay két thấp nhất, lợi nhuận, tồn kho, thời điểm thu tiền; biểu đồ tiền theo tháng; sơ đồ vòng tiền Tiền → Tồn kho → Doanh thu → Phải thu → Tiền; thử biến số bất định (khách trả trễ, đơn giảm).
- **Kết quả**: ba cột Bạn chọn → Phép tính → Hệ quả; nút "Vì sao?" chứa giải thích nhân quả, công thức, giả định và giới hạn mô hình.
- **Thử lại cùng điều kiện và so sánh phương án**: trong chương mẫu và cả hai chương cũ (`E.retryTurn`, ảnh chụp trạng thái sau khi mở lượt).
- **Vận dụng**: tình huống cửa hàng điện máy bán trả góp, chấm theo "Giải thích được" và "Vận dụng được", không theo lợi nhuận.
- **Độ rõ**: 1 lượt = 1 tháng ở mọi màn; nhãn "chuỗi giá mô phỏng"; chuỗi tác động ghi rõ là quan hệ có điều kiện; tên chương kèm chủ đề học.
- **Hoạt hoạ 3D vòng tiền** (`js/scene3d.js`, CSS 3D, không cần thư viện): két, kho, khách hàng, sổ nợ; tiền bay sang kho thành hàng, hàng giao cho khách, giấy nợ vào sổ, đến hạn quay về két. Chiều cao khối theo số tiền, két âm thì đỏ và rung. Có ở màn Khái niệm, Quyết định, Kết quả của chương mẫu. Tắt hạt bay khi bật Giảm chuyển động.
- **Chuẩn bị ngày dùng thử**: màn chào lần đầu (Giới thiệu ở sảnh); 3 nhân vật dựng sẵn Lan, Tuấn, chị Hoa vào chương ngay, phần tuỳ chỉnh chuyển vào mục nâng cao; Nora hướng dẫn từng bước ở lượt 1 (tắt được); kiểm tra nhanh 3 câu trước và 3 câu sau chương mẫu, tổng kết hiện điểm trước → sau; nút ← Về hành trình và nút quay lại của trình duyệt.
- Sửa lỗi: `minCash = Infinity` thành `null` sau khi lưu làm số dư thấp nhất bị tính thành 0.

## Chạy

Mở `index.html` bằng trình duyệt. Không cần cài đặt hay build: script thường, chạy được cả khi mở file trực tiếp.
Muốn chạy qua máy chủ cục bộ: `python -m http.server` trong thư mục này rồi vào `http://localhost:8000`.

## Cấu trúc

```
index.html              khung trang, nạp script theo thứ tự
css/style.css           bàn hồ sơ 2D: nền #142638, giấy #F7F4EC, nút khối pixel
js/sprites.js           đồ hoạ pixel khối vuông sinh bằng code (nhân vật 16×26, icon 8×8, khối 16×16)
js/data/profiles.js     đặc điểm hồ sơ cá nhân và CFO, mẫu nhanh, chú giải thuật ngữ
js/data/ch07-pandemic.js  gói chương Đại dịch: rổ, chuỗi giá, tin, chuỗi giá trị, biến cố, công bố
js/data/ch10-tariff.js    gói chương Thuế quan
js/engine.js            luật chơi thuần, không chạm DOM: mở lượt, điểm thời gian, biến cố, khớp lệnh, dòng tiền CFO, chấm dự đoán, hồ sơ hành vi
js/ui.js                15 màn theo mục 4 tài liệu thiết kế, xử lý thao tác qua data-act
```

## Nhân vật

Mọi nhân vật là thiết kế gốc, vẽ bằng bộ sinh trong `sprites.js` (đầu to 12×12 kiểu chibi khối vuông). Thêm nhân vật mới: khai báo một dòng trong `CHARS` với màu da, tóc, kiểu tóc (`short`, `bob`, `long`, `cap`, `bun`, `spiky`, `ahoge`), áo, quần và phụ kiện (`tie`, `lanyard`, `apron`, `backpack`, `scarf`, `vest`, `clock`).

| id | vai |
| --- | --- |
| `nora` | Nora, người vận hành cỗ máy: tóc xanh ngọc, kính thời gian, áo khoác, đồng hồ trước ngực |
| `student`, `office`, `tour`, `factory`, `household` | các nghề của Nhà đầu tư cá nhân |
| `cfo_textile`, `cfo_retail` | hai CFO của nguyên mẫu |

## Thêm một chương

Sao chép một file `js/data/ch*.js`, đổi `id`, rồi nạp thêm trong `index.html` và thêm vào mảng `CHAPTERS` trong `ui.js`. Mỗi biến cố khai báo `kind`, `turn`, `prio` (1 nghĩa vụ ngay, 2 tác động trực tiếp, 3 câu hỏi điều tra), điều kiện `when(c)` và `card(c)` với các phương án. Hàm trong `c` (ví dụ `payNow`, `defer`, `special`, `setPurchase`) do `engine.js` cung cấp.

## Quy tắc đã cài

- Ẩn tên thật, ngày, năm trong lượt chơi. Thẻ chương dùng `Du hành 07`, `Du hành 10` cho tới khi công bố.
- 3 điểm thời gian mỗi lượt: báo cáo và kiểm chứng 1 điểm, chuyên gia 2 điểm. Mở lại mục đã đọc không tốn điểm.
- Biến cố được xét ở lần `Xem lại phương án` đầu tiên, tối đa một thẻ, ưu tiên nghĩa vụ ngay. Chọn rồi thì không áp dụng lần hai.
- Tiền bán chờ đến đầu lượt sau. Lệnh mua vượt sức mua sẽ khớp một phần. Rút tiết kiệm trước hạn mất lãi tích luỹ.
- Chốt lượt idempotent: bấm lặp hoặc tải lại vẫn trả về kết quả đã lưu. Tiến trình lưu trên thiết bị (localStorage).
- Hai mốc nghiệm thu đã kiểm bằng script: đổi đệm CFO từ mỏng (90) sang dày (150) ở Thuế quan làm đơn ứng 120 triệu chuyển từ thiếu tiền sang khả dụng. Đổi nghề du lịch sang lương cố định ở Đại dịch làm nhánh biến cố đổi, chuỗi giá giữ nguyên.

## Cần làm trước khi phát hành

- **Chuỗi giá đang là chuỗi mô phỏng theo xu hướng** (chỉ số 100 ở đầu chương). Thay bằng dữ liệu lịch sử đã duyệt nguồn trong gói chương.
- Các mốc công bố có nhãn `cần duyệt` cần gắn đường dẫn nguồn từ `PLANORA-REFERENCES.md`.
- Thu nhập, chi phí và vốn là giá trị giả lập, chưa quy đổi CPI.

## v0.4 · Cảm giác "đang sống trong khủng hoảng" (Du hành 07)

- **Màn Đầu tháng** trước mỗi lượt (nhà đầu tư cá nhân): dòng TIN NÓNG chạy ngang, một câu tả không khí của tháng.
- **Ví tiền 3D** (`js/phone.js`): tiền lương bay vào ví, tiền sinh hoạt, gửi về nhà, trả góp bay ra. Ví cao thấp theo số tiền, thước "đủ sống bao nhiêu tháng" chuyển vàng rồi đỏ và rung khi còn dưới 1,5 tháng.
- **Điện thoại nhân vật** (`js/data/ch07-phone.js`): 25 tin nhắn cho 6 tháng từ người thân, đồng nghiệp, nhóm chat. Có tin cần trả lời gấp với đồng hồ đếm ngược (chỉ chạy khi điện thoại hiện trên màn hình, tắt khi bật Giảm chuyển động). Câu trả lời đổi tiền, đổi phương án (ví dụ bán tháo theo nhóm chat, rút tiết kiệm vì tin đồn) hoặc ghi vào nhật ký hành vi. Kiểm tra tin đồn ngay trong điện thoại tốn 1 điểm như ở mục Tin.
- **Biến cố** của Du hành 07 hiện dạng tin nhắn từ một người cụ thể.
- **Kết quả lượt**: thêm "Thị trường tháng này" (giá từng nhóm tăng giảm bao nhiêu, viền vàng là tài sản đang giữ).
- **Chuỗi tác động**: chỉ nêu mối nối mới đổi trạng thái, phần còn lại gói trong "Xem … mối nối không đổi".
- **Màn công bố**: thêm "Sau 6 tháng" kể kết cục của nhân vật; biểu đồ chuyển sang lãi/lỗ nhờ đầu tư (đã bỏ thu nhập, chi tiêu) để không hiểu lầm "đầu tư là mất sạch".
- Engine: `E.ctx` được xuất ra, thêm `refund`, `moment` trong ngữ cảnh; lượt mở lưu `cashPrev`, `cashOpen`; kết quả lượt lưu `extNet`.

## v0.5 · Chế độ Giả định thay cho chương học mẫu

- Bỏ "Chương học mẫu · Có lãi mà vẫn hết tiền" (không còn nạp `js/lesson-cfo.js`, `js/scene3d.js`; hai file được giữ trong `_backup-v0.4-lesson/`).
- Thêm chế độ **Giả định** (`js/scenario-2008.js`). Du hành bám đúng lịch sử; Giả định cho người chơi nhập vai người trong cuộc và đổi được diễn biến.
- **Màn 01 · 2008 · Nếu bạn ở trong cơn bão**: 5 nhân vật hư cấu (chị Mai · Ngân hàng Hải Âu, anh Khoa · Chứng khoán Đỉnh Cao, bà Hằng · Bảo hiểm Trường An, ông Bảo · Bộ trưởng Tài chính, Linh · y tá có quỹ hưu trí). 3 giai đoạn (9/2008, 10–11/2008, 2–3/2009), mỗi giai đoạn người chơi quyết định lần lượt cho cả 5 người: 15 quyết định.
- Quyết định đẩy tiền mặt, vốn của người khác và 4 chỉ số chung (thị trường, sợ hãi, tín dụng, lòng tin). Tổ chức cạn tiền mặt hoặc hết vốn sẽ sụp đổ và kéo theo người nợ nó.
- Mỗi lượt có ô "Vừa ảnh hưởng tới bạn", sơ đồ mũi tên ai tác động ai, hộp "Ngoài đời thật" đối chiếu lịch sử, khái niệm (MBS, CDS, đòn bẩy, thanh khoản, rủi ro đạo đức, bảo hiểm tiền gửi) và nút chơi lại giai đoạn.
- 5 kết cục: Sụp đổ dây chuyền; Một cú ngã kéo cả thị trường; Hệ thống được cứu, lòng tin thì không; Hạ cánh cứng nhưng an toàn; Suy thoái kéo dài. Biểu đồ so với S&P 500 ngoài đời.


## v0.6 · Giả định 2008 thành màn giao dịch Phố Wall
- `js/scenario-2008.js` viết lại hoàn toàn (bản v0.5 năm nhân vật hư cấu được giữ ở `_backup-v0.5-scenario/`).
- Một người chơi xuyên suốt: quản lý Quỹ Planora Capital (hư cấu, 2 tỷ USD) qua 8 phiên từ 12/9/2008 đến 9/3/2009, chốt sổ 31/12/2009.
- Tài sản: S&P 500, Lehman, AIG, Goldman Sachs, JPMorgan, vàng. Giá S&P 500 là giá đóng cửa thật, các giá khác làm tròn, gần đúng.
- Nhân vật có thật (Paulson, Bernanke, Fuld, Lewis, Blankfein, Dimon, Buffett, Liddy, Bush, Obama, SEC, Quốc hội) chỉ xuất hiện qua việc làm đã được ghi nhận công khai.
- Cơ chế: mua, bán, bán khống; đòn bẩy tối đa 2 lần vốn; gọi ký quỹ khi vốn dưới 30% tổng vị thế; phá sản khi vốn về 0; SEC cấm bán khống cổ phiếu tài chính ở phiên 29/9; Lehman sau phá sản chỉ được đóng vị thế.
- Giả định (có nhãn): lệnh lớn làm giá lệch theo độ sâu thị trường và mức hoảng loạn từng phiên, độ lệch phai một nửa mỗi phiên, giá cuối trở về lịch sử; chọn Lehman làm môi giới thì 40% vốn bị kẹt, cuối màn lấy lại 70%.
- Màn kết: so với mua và giữ S&P 500, nhận xét hành vi giao dịch, đối chiếu việc làm thật của các nhân vật.
- Trạng thái lưu ở `store.wall`; `store.sc` của bản cũ bị bỏ qua.

## v0.7 · Nhiều vai, bàn tin, so sánh (Phố Wall 2008)
- Đầu màn chọn vai, mọi vai dùng chung giá lịch sử nhưng có luật riêng:
  - Quỹ phòng hộ (2 tỷ USD): được bán khống, đòn bẩy 2 lần, gọi ký quỹ ở 30%, chọn bên môi giới Lehman hoặc Goldman.
  - Quỹ hưu trí (5 tỷ USD, có sẵn danh mục): không bán khống, không vay; S&P giảm hơn 3% trong một giai đoạn thì thành viên rút tiền (tối đa 8%), thiếu tiền mặt thì buộc bán với trượt giá 1%.
  - Nhà đầu tư cá nhân (200 nghìn USD): không bán khống, ký quỹ 1,5 lần, gọi ký quỹ ở 40%; chỉ thấy tin "Thị trường" đúng phiên, các tin khác đến chậm một phiên.
  - Bàn tự doanh ngân hàng đầu tư (1 tỷ USD): đòn bẩy 4 lần; sau khi Lehman sụp hạn mức còn 2 lần, phần vượt bị buộc bán, phạt 3%.
- Bàn tin: mỗi phiên 3 lời đồn từ người trong cuộc hư cấu, ẩn danh; phiên sau lật "Đúng" hay "Nhiễu" kèm sự kiện thật.
- Chơi xong một vai thì mở vai tiếp theo; `store.wallRes` lưu lần chơi tốt nhất của từng vai và hiện bảng so sánh ở màn chọn vai và màn kết.
- Lượt đang chơi dở của bản v0.6 (không có vai) được đặt lại về màn chọn vai.

## v0.8 · Dữ liệu thật cho Phố Wall 2008 và Du hành 07
- `tools/`: script tải một lần (`fetch_wall2008.py`, `fetch_vn2020.py`), ghi `data/real-*.json` và `js/data/real-*.js`. Game không gọi API khi chơi, không chứa key. Khi chưa có file thật, game dùng số mô phỏng cũ.
- Phố Wall 2008, lớp lịch sử: giá đóng cửa thật ^GSPC, GS, JPM, AIG (chia 20 về giá trước gộp), vàng COMEX từ Yahoo Finance; VIX, TED, lãi suất Fed, lợi suất 10 năm từ FRED (hiện ở đầu mỗi phiên); Lehman nhập tay.
- Phố Wall 2008, lớp giả định: độ sâu = 7,5% giá trị giao dịch trung bình 20 phiên (thật); mức hoảng loạn = 0,5 + VIX/40 (VIX thật); lệch tối đa ±15%, phai một nửa mỗi phiên, giá cuối trở về lịch sử.
- Du hành 07: rổ ngành là bình quân đều các mã thật (du lịch HVN, VJC; thép HPG, HSG, NKG; công nghệ FPT, CMG; y tế DHG, IMP, DMC; bán lẻ MWG, PNJ, FRT), VN-Index nhập tay 7 mốc, vàng thế giới quy đổi VND. Tên mã công bố ở màn tổng kết.
- File `js/data/real-*.js` trong bản web là bản rút gọn (bỏ chuỗi ngày, giá theo tháng); bản đầy đủ nằm ở thư mục game trên máy.

## v0.9 · Thiết kế lại cho người chơi bình thường
- Bỏ phần kiến thức: dòng "Bạn học", chú giải thuật ngữ, hướng dẫn từng bước của Nora, nút "Vì sao?", câu hỏi và câu suy ngẫm sau chương, "Bài học của chương", bước "Ảnh hưởng lan" trong mỗi tháng (giờ chỉ còn Tin → Quyết định).
- Màn chào và sảnh tối giản: một câu giới thiệu, nút Chơi / Chọn màn chơi.
- Màn chọn chương: chỉ hiện các màn chơi được dưới dạng thẻ lớn (Phố Wall 2008, Du hành 07, Du hành 10); các chương chưa mở gom thành một dòng.
- Phố Wall 2008: bỏ thẻ giải thích và thuật ngữ, luật của vai hiện dạng chip, kết quả hiện dạng huy hiệu, "Bàn tin" đổi thành "Lời đồn", bảng so sánh đổi thành bảng xếp hạng các vai.
- Bản v0.8 được giữ ở `_backup-v0.8` (thư mục dự án) và file zip v0.8.

## v1.0 · Giao diện kiểu game (tham khảo cách trình bày của các game tài chính thể loại giả lập)
- Màn mở đầu mới: phố đêm vẽ pixel, logo lớn, "Bấm phím bất kỳ để bắt đầu", dải giá chạy bằng số liệu lịch sử thật (VN-Index và các ngành tháng 3/2020, S&P 500, GS, JPM, AIG, vàng tháng 3/2009).
- Sảnh thành "hub": thẻ hạng người chơi (6 hạng, thanh kinh nghiệm tính từ các vai Phố Wall đã xong và các chuyến Du hành đã hoàn thành), nút âm thanh và cài đặt dạng biểu tượng, Nora nói một câu ngắn, ba nút lớn (Tiếp tục, Chọn màn chơi, Phố Wall 2008).
- Lên hạng có thông báo. Thẻ hạng hiện cả ở màn Chọn màn.
- Phố Wall 2008: dải giá chạy trên đầu màn giao dịch; giá nháy xanh/đỏ khi sang phiên mới.
- Bỏ mục "Chú giải thuật ngữ" còn sót trong Cài đặt.
- Sao lưu bản trước: _backup-v0.9/.

## v1.1 · Chất riêng: thị trường giữa khủng hoảng
- Bỏ hết phong cách vay mượn ở v1.0 (màn phố đêm pixel, thẻ hạng, nút to). Giao diện mới là phòng giao dịch tối giữa khủng hoảng: số liệu dùng phông IBM Plex Mono, viền đỏ quanh màn hình đậm dần và đập nhanh dần theo mức hoảng loạn tính từ dữ liệu thật (VIX cho 2008, mức rơi của VN-Index cho 2020), dải giá chạy nhanh hơn khi thị trường hoảng.
- Trang chính có hai phần:
  - **Giả định · Phố Wall 2008** (js/scenario-2008.js, giữ nguyên luật chơi bốn vai).
  - **Hành trình thời gian · Việt Nam 2019–2020** (js/trip-2020.js, mới): 1 tỷ đồng, sáu phiên từ 31/12/2019 tới 30/6/2020, bảy tài sản (quỹ chỉ số VN-Index, các rổ hàng không, thép, công nghệ, dược, bán lẻ, vàng) theo giá thật; tin là sự kiện có thật; lời đồn lộ đúng sai ở phiên sau, tính thẳng từ giá thật.
- Nhịp độ: đồng hồ mỗi phiên (mặc định 90 giây, chỉnh được 60 giây hoặc tắt trong Cài đặt, có nút tạm dừng). Hết giờ thì phiên đóng với lệnh đã đặt. Mở phiên có màn tiêu đề ngắn, chuông, tin đến dồn dập, giá nháy xanh đỏ, tích tắc 10 giây cuối.
- Chỉ còn thị trường: bỏ chọn nhân vật, điện thoại, ví lương, biến cố đời sống, vai CFO và chương thuế quan khỏi game.
- Vỏ game mới là js/app.js. Các tệp cũ (js/ui.js, engine.js, phone.js, sprites.js, data/profiles.js, data/ch07-*.js, data/ch10-tariff.js) không còn được nạp; giữ lại để tham khảo và có trong _backup-v1.0/.

## v1.2 · Còi báo động khó tin hơn, hai độ khó
- Mỗi phiên có **còi báo động** (js/siren.js). Còi chỉ nói hướng rủi ro: đang tăng, có vẻ dịu, hoặc lẫn lộn. Còi không nói phiên nào sẽ sập hay sập bao nhiêu.
- Còi không đáng tin tuyệt đối. Mỗi lượt chơi có hạt giống ngẫu nhiên riêng, quyết định phiên nào còi đúng, báo muộn (phản ứng với cú rơi đã qua), báo sai hoặc im lặng. Chơi lại thì còi khác đi, nên không học thuộc được. Màn kết phiên cho biết còi phiên trước đúng, sai, muộn hay im lặng. Giá vẫn là giá lịch sử thật.
- **Hai độ khó**, chọn ở màn đầu mỗi phần hoặc trong Cài đặt, áp dụng cho lượt chơi mới:
  - Thường: còi kêu mọi phiên; đúng khoảng 65%, báo muộn 20%, báo sai 15%.
  - Khủng hoảng: còi đúng 35%, báo muộn 25%, báo sai 20%, im lặng 20%; đồng hồ 45 giây; thêm hai lời đồn nhiễu mỗi phiên, xáo lẫn với lời đồn thật.
- Còi hú thì viền đỏ đập nhanh hơn, màn mở phiên báo còi và có tiếng còi (nếu bật âm thanh). Kết quả ghi lại độ khó đã chơi.

## v1.3 · Âm thanh và nhạc nền
- js/audio.js: mọi âm thanh tổng hợp bằng Web Audio ngay trong trình duyệt, không dùng tệp nhạc nào, nên không vướng bản quyền.
- Nhạc nền: vòng hợp âm La thứ. Trong phiên, mức hoảng loạn của thị trường quyết định nhịp (khoảng 84 → 138 BPM), độ mở âm sắc, trống (nhịp tim lúc bình tĩnh, dồn bốn phách lúc hoảng), hi-hat và lớp dây căng. Còi hú thêm quãng nghịch tai; 10 giây cuối nhạc dồn nhanh hơn và có tiếng ngân như kim đồng hồ. Trang chính là nền tĩnh, thưa.
- Hiệu ứng: đặt lệnh mua hoặc bán, chuông mở phiên, tiếng còi, chuông đóng phiên, lãi, lỗ, rơi mạnh, gọi ký quỹ hay bị cắt vốn vay, hết giờ, thắng hoặc thua lúc kết thúc.
- Nút tắt tiếng nhanh ở trang chính và trên thanh phiên. Cài đặt có bật/tắt và thanh âm lượng riêng cho nhạc nền và hiệu ứng. Âm thanh bật mặc định.
- Sửa ô "Dấu chân của bạn trên thị trường" ở Phố Wall 2008 bị chữ sáng trên nền trắng.

## v1.4 · Nhạc nền "Why Do I" bản bỏ lời
- Nhạc nền mặc định: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], tệp audio/bgm.mp3. Lời được bỏ bằng cách khử kênh giữa (ffmpeg): giữ phần stereo hai bên, phần trầm dưới 180 Hz và phần cao trên 9 kHz của kênh giữa. Âm lượng tối đa khoảng 35%, to dần một chút khi thị trường hoảng, 10 giây cuối phát nhanh hơn 6%.
- Ghi nguồn bài nhạc ở trang chính và trong Cài đặt.
- Cài đặt cho chọn "Why Do I (bản bỏ lời)" hoặc "Nhạc tự sinh". Không có tệp audio/bgm.mp3 thì game tự dùng nhạc tự sinh (bản xem thử trên web không kèm tệp nhạc).
- Lưu ý: nhạc NCS được dùng miễn phí cho video khi ghi nguồn; dùng trong game hoặc ứng dụng phát hành công khai nên xin phép NCS trước.
