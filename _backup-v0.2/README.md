# Planora · nguyên mẫu v0.2

Game mô phỏng tài chính 2D theo lượt, ưu tiên điện thoại. Code bám theo `PLANORA-GAME-DESIGN.md`: hai chương thử **Du hành 07 · Đại dịch** và **Du hành 10 · Thuế quan**, mỗi chương 6 lượt, hai loại hồ sơ **Nhà đầu tư cá nhân** và **CFO** (dệt may, bán lẻ).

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
