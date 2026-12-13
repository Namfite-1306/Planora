# Planora · Cỗ máy thời gian tài chính (v1.12)

Trò chơi tài chính bằng tiếng Việt, chạy hoàn toàn trên trình duyệt, ưu tiên điện thoại. Người chơi ngồi lên cỗ máy thời gian và quản lý một quỹ qua ba giai đoạn thị trường có thật, với giá lịch sử thật, nhưng không được biết trước mình đang ở thời kỳ nào. Tên thời kỳ, tên công ty và tên người chỉ hiện ra ở màn kết quả.

## Ba chuyến đi

- **I · Mùa hè tiền rẻ**: bốn vai (nhà đầu tư cá nhân, quỹ hưu trí, quỹ phòng hộ, bàn tự doanh ngân hàng đầu tư), 12 phiên, đơn vị USD. Vai sau mở khi vai trước đạt lãi từ 30%. Có hướng dẫn chơi cơ bản ở lần đầu.
- **II · Nhịp bảy phần trăm**: 9 phiên, quỹ 1 tỷ đồng, rổ ngành Việt Nam.
- **III · Trời quang mây tạnh**: 8 phiên, quỹ 1 tỷ đồng, rổ ngành Việt Nam.

Mỗi màn có mục tiêu lợi nhuận, hạn mức của quỹ, chỉ báo rủi ro, tin tức và lời đồn, đồng hồ phiên (30 giây, 60 giây, 90 giây, 2 phút hoặc không giới hạn; chọn ở màn giới thiệu hoặc trong Cài đặt) và chấm sao ở cuối.

## Trên điện thoại (v1.9)

- Màn giới thiệu chia 3 trang ngắn có nút "Tiếp".
- Mỗi phiên chia ba thẻ **Tin tức / Danh mục / Đặt lệnh** dưới thanh trên cùng mỏng (phiên, tài sản, đồng hồ). Tin chỉ hiện một dòng, chạm để đọc hết.
- Mỗi tài sản một dòng với nút **Bán / Mua**; chọn cỡ lệnh ở đầu thẻ. Nút đóng phiên luôn ghim ở đáy màn hình.
- Kết quả phiên hiện trong cửa sổ trượt lên; vuốt xuống để sang phiên sau.
- Máy tính (rộng hơn 900px) giữ bố cục hai cột như cũ.

## Giao diện theo nguyên tắc UX/UI (v1.10)

- Mọi nút trên điện thoại tối thiểu 44×44px, cách nhau ít nhất 8px; không còn chữ dưới 12px; chữ đạt tương phản tối thiểu 4,5:1 (WCAG 2.1 AA).
- Lãi/lỗ luôn có mũi tên ▲/▼ đi kèm màu xanh/đỏ. Tổng tài sản là con số to nhất; cột số trong bảng căn phải.
- Hệ thống thiết kế trong `public/css/style.css`: thang chữ 12 · 14 · 16 · 18 · 20 · 24 · 30 · 36; độ đậm 400 · 600 · 700; khoảng cách bước 4/8px; bo góc 6 · 12 · 20px; bóng đổ 3 mức.

## Giao diện truyện tranh

Trang chính giữ nguyên. Trong màn chơi, mỗi ô là một khung truyện trên kính tối, nhãn phiên và tin tức là hộp lời dẫn, lời đồn là bóng thoại, đồng hồ phiên là mặt đồng hồ có vòng sáng cạn dần. Thông báo (kết quả phiên, gọi ký quỹ, hết giờ) hiện thành khung truyện có chữ hiệu ứng.

Mỗi chuyến đi có một cut scene khi đóng phiên 5, ngay trước biến cố lớn nhất: vài khung tranh rồi trang "Chuyện gì vừa xảy ra?" với biến động giá thật của màn và ảnh hưởng tới tài khoản người chơi. Ngày trong cut scene đi qua `timemask.js`, tên riêng đi qua `anon.js`, nên không lộ thời kỳ trước màn kết quả. Màn kết quả của phiên đó có nút xem lại.

## Cấu trúc repo

```
public/                 toàn bộ game (đây là thư mục được deploy)
  index.html
  _headers              header bảo mật và thời gian cache cho Cloudflare
  css/style.css
  css/comic.css         lớp truyện tranh đêm cho các màn chơi (trang chính không dùng)
  js/                   mã game (script thường, không cần build)
  js/comic.js           popup dạng khung truyện, cut scene biến cố và trang tóm tắt
  js/data/              dữ liệu giá lịch sử đã dựng sẵn
  js/lib/hero3d.js      ảnh bìa 3D (three.js đóng gói sẵn)
  audio/bgm.mp3         nhạc nền
wrangler.jsonc          cấu hình Cloudflare Workers (phục vụ thư mục public/)
package.json            lệnh npm run dev / npm run deploy
HUONG-DAN-DEPLOY.md     hướng dẫn deploy chi tiết
tools/                  script Python lấy và dựng dữ liệu giá (FRED, Yahoo Finance, HOSE)
data/                   dữ liệu thô do tools/ tạo ra
_backup-*/              bản lưu các phiên bản cũ, không dùng khi chạy game
```

## Bố cục màn chơi và bảng giá (v1.11)
- Trên cùng là băng chỉ số chạy ngang kiểu Phố Wall (chỉ số thị trường, VIX, lãi suất…).
- Máy tính: cột trái gồm Rủi ro, Tin tức, Tin đồn; bên phải là Bảng giá (bảng đèn LED, ▲▼ xanh/đỏ, giá, +/−, % phiên, từ đầu màn, cao, thấp), dưới là hai ô đặt lệnh "Cổ phiếu" và "Trái phiếu và vàng" (màn Việt Nam không có trái phiếu thì ô này là "Vàng").
- Điện thoại: 4 thẻ Tin tức / Bảng giá / Danh mục / Đặt lệnh.
- Bấm vào một mã trên bảng giá, hoặc vào tài sản / nút Mua, Bán ở ô đặt lệnh, sẽ mở bảng chi tiết: giá, đầu màn, cao, thấp, biểu đồ giá từ đầu màn, đang giữ, lệnh đang chờ, và khung đặt lệnh (chọn Mua/Bán, nhập số tiền hoặc chọn nhanh 1 bước, 4 bước, 25%, 50%, tối đa). (v1.12)
- Ô Cổ phiếu và ô Trái phiếu/Vàng xếp chồng, mỗi ô chia các tài sản thành cột đều nhau. (v1.12)
- Mã ở `public/js/board.js` và `public/css/board.css`.

## Chạy game trên máy

Cách nhanh nhất: mở `public/index.html` bằng trình duyệt. Không cần cài đặt, không cần đăng nhập. Tiến trình lưu trên trình duyệt (localStorage).

Chạy qua máy chủ cục bộ giống bản trên mạng (cần Node.js 20 trở lên):

```
npm install
npm run dev
```

Rồi mở http://localhost:8787.

## Deploy lên Cloudflare Workers

```
npm install
npx wrangler login
npm run deploy
```

Xong sẽ có địa chỉ dạng `https://planora.<tên-tài-khoản>.workers.dev`. Chi tiết, đổi tên miền và gắn tên miền riêng: xem `HUONG-DAN-DEPLOY.md`.

## Tài khoản quản trị

- Người chơi không cần tài khoản. Quản trị viên vào **Cài đặt › Giới thiệu**, chạm 5 lần liên tiếp vào dòng "Planora v1.12" để mở ô đăng nhập.
- Quyền quản trị hiện tại: mở mọi vai ở chuyến đi I mà không cần đạt lãi 30%. Đăng xuất trong Cài đặt.
- Mật khẩu không nằm dạng chữ trong mã, chỉ có mã băm SHA-256. Vì game chạy hoàn toàn trên trình duyệt, đây là cổng chặn người chơi thường, không phải bảo mật máy chủ: người rành kỹ thuật vẫn có thể tự bật quyền trong trình duyệt của chính họ, và quyền này chỉ có tác dụng trên máy đó.

## Nguồn dữ liệu và bản quyền

- Giá lịch sử: FRED (Cục Dự trữ Liên bang St. Louis), Yahoo Finance, HOSE. Công cụ lấy và dựng dữ liệu nằm trong `tools/`.
- Nhạc nền mặc định: nhạc tự sinh trong trình duyệt. Nhạc tuỳ chọn trong Cài đặt: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], bản bỏ lời, nhạc do NoCopyrightSounds cung cấp; ghi công trong Cài đặt. Hiệu ứng âm thanh và âm thanh nền từng màn được tổng hợp ngay trong trình duyệt.
- three.js r187, MIT License (`public/js/lib/THREE-LICENSE.txt`). Phông chữ Be Vietnam Pro và IBM Plex Mono qua Google Fonts.
