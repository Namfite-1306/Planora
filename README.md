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
