# Planora · Cỗ máy thời gian tài chính (v1.18.0)

Trò chơi tài chính bằng tiếng Việt, chạy hoàn toàn trên trình duyệt, ưu tiên điện thoại. Người chơi ngồi lên cỗ máy thời gian và quản lý một quỹ qua ba giai đoạn thị trường có thật, với giá lịch sử thật, nhưng không được biết trước mình đang ở thời kỳ nào. Tên thời kỳ, tên công ty và tên người chỉ hiện ra ở màn kết quả.

## Ba chuyến đi

- **I · Credit Storm**: bốn vai (nhà đầu tư cá nhân, quỹ hưu trí, quỹ phòng hộ, bàn tự doanh ngân hàng đầu tư), 12 phiên, đơn vị USD. Nhà đầu tư cá nhân có mục tiêu thắng thị trường và không có hạn mức; thắng thị trường thì mở vai quỹ hưu trí. Các vai quỹ có mục tiêu lãi 30% và hạn mức; vai sau mở khi vai trước đạt lãi từ 30%. Có hướng dẫn chơi cơ bản ở lần đầu.
- **II · Quarantine Red**: 9 phiên, quỹ 1 tỷ đồng, rổ ngành Việt Nam.
- **III · Tariff Ambush**: 8 phiên, quỹ 1 tỷ đồng, rổ ngành Việt Nam.

Mỗi màn có mục tiêu lợi nhuận, hạn mức của quỹ, chỉ báo rủi ro, tin tức và 2 lời đồn mỗi phiên, đồng hồ phiên (30 giây, 60 giây, 90 giây, 2 phút hoặc không giới hạn; chọn ở màn giới thiệu hoặc trong Cài đặt) và chấm sao ở cuối.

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

## Cải tiến theo feedback người chơi (v1.13)

- **Bớt chữ**: mỗi phiên chỉ còn 2 lời đồn (chương I trước đây có 3, độ khó Khủng hoảng còn thêm 2 lời đồn nhiễu). Độ khó Khủng hoảng giờ khác ở diễn biến: thị trường mỏng hơn (lệnh lệch giá nhiều hơn, chương II–III trượt giá 0,5%), 2 phiên sốc thanh khoản được báo trước (lệnh khớp lệch 4%), chỉ báo rủi ro kém tin cậy hơn, đồng hồ tối đa 30 giây.
- **Hạn mức dễ theo dõi**: thanh "Hạn mức" luôn hiện ở thanh trên cùng khi đặt lệnh, mỗi chỉ tiêu có màu xanh / vàng / đỏ. Ô Rủi ro có thước đo từng hạn mức. Bảng đặt lệnh báo trước khi bấm, ví dụ "Lệnh này sẽ đẩy Vàng lên 24% tài sản, vượt hạn mức 20%". Điều lệ quỹ ở chương II và III rút gọn còn 3 dòng, phần còn lại trong "Xem đầy đủ".
- **Nhà đầu tư cá nhân**: mục tiêu đổi từ lãi 30% thành thắng thị trường (kết quả cuối tốt hơn mua và giữ S&P 500), bỏ hạn mức tỷ trọng. Ba sao của vai này: thắng thị trường, giữ được vốn, không bị gọi ký quỹ.
- **Thuật ngữ minh họa (tuỳ chọn)**: từ khó như ký quỹ, bán khống, đòn bẩy, hạn mức, trái phiếu được gạch chân. Bấm vào mở thẻ truyện tranh 4 khung kèm thanh kéo để thử con số. Màn giới thiệu có hàng chip "Từ khó trong màn".
- **Bối cảnh rõ hơn**: màn giới thiệu có sơ đồ thị trường (bối cảnh, từng mã thuộc nhóm nào, vì sao có mặt). Màn kết quả có bảng "Các mã trong màn là ai?" với tên thật và biến động cả màn.
- **Điện thoại**: chỉ báo rủi ro hiện đủ chữ; chữ trên trang chính (Chuyến đi, tên màn, nút Khởi hành) to và rõ hơn, "Khởi hành" thành nút; lần đầu vào game có gợi ý bấm vào đâu, thẻ Đặt lệnh có gợi ý "Bấm vào đây để mua bán".
- **Phân tích hành vi**: cuối mỗi chương có bảng khẩu vị rủi ro (Thận trọng / Cân bằng / Mạo hiểm) dựa trên tỷ trọng tài sản rủi ro, mức tập trung, đòn bẩy, tần suất giao dịch và phản ứng khi thị trường giảm.
- **v1.13.1, màn đặt lệnh trên máy tính**: cột trái (Rủi ro, Tin tức, Tin đồn) cao đúng bằng cột phải (bảng giá, ô lệnh, nút đóng phiên). Tin tức và tin đồn dài thì cuộn bên trong khung, có dòng "cuộn để đọc tiếp"; vị trí cuộn được giữ khi đặt lệnh. Điện thoại không đổi.
- Mã mới: `public/js/learn.js` (thuật ngữ, sơ đồ thị trường), `public/js/profile.js` (phân tích hành vi); `public/js/mandate.js` có thước đo, thanh hạn mức và cảnh báo.

## Tinh chỉnh giao diện điện thoại (v1.14)

- Sửa lỗi trang rộng hơn màn hình khi hiện hướng dẫn chơi lần đầu (khung hướng dẫn bị cắt bên phải, nút "Tiếp" bị che).
- Nút không ghi cỡ chữ giờ hiện đúng 16px (trước đây khai báo `font` sai nên trình duyệt dùng 13,3px).
- Màn chọn vai: thẻ đã chọn có nhãn "✓ Đã chọn", vai đang khoá có biểu tượng 🔒. Ở trang cuối, nếu chưa chọn vai, nút chính đưa về trang chọn vai thay vì bị khoá.
- Trang chính: nút "Khởi hành" trên thẻ chuyến đi to và dễ đọc hơn.
- Đặt lệnh: tên tài sản xuống dòng thay vì bị cắt, "Vị thế" thẳng hàng ở phiên đầu. Bảng giá: tên tài sản tối đa 2 dòng. Thanh trên cùng không còn cắt "Phiên 1/12".
- Không còn chữ dưới 12px; chip "Từ khó" cao 44px.

## Bảng tài sản bằng hình (v1.18.0)

- Khung **Tài sản của bạn** ở cả ba chương, thay cho việc chỉ đọc con số: đường tăng trưởng của bạn so với thị trường và mục tiêu (nền xanh khi lãi, đỏ khi lỗ), biểu đồ mức giảm từ đỉnh (drawdown), và thanh tỷ trọng kèm lãi/lỗ phiên trước của từng tài sản đang giữ.
- Vị trí: máy tính nằm trên Bảng giá; điện thoại nằm đầu thẻ Danh mục. Hai biểu đồ cũng hiện sau mỗi phiên và ở màn kết quả (thay biểu đồ cũ).
- Trỏ chuột, chạm, hoặc dùng phím trái phải để xem số của từng phiên. Đỉnh và mức giảm tính theo giá trị lúc đóng phiên.
- Mã ở `public/js/dash.js` và `public/css/dash.css`.

## Sửa trang chính (v1.17.8)

- Thẻ chương trên trang chính được căn lại: dòng "CHUYẾN ĐI" và nút "Khởi hành"/"Tiếp tục" không còn sát mép thẻ.

## Sửa trang chính (v1.17.7)

- Sửa lại lỗi thẻ chương I tự sáng khi mở trang: bản 1.17.6 vô tình đưa lại hiệu ứng này. Giờ không thẻ nào sáng cho đến khi trỏ chuột hoặc chọn bằng bàn phím.
- Nút Cài đặt và nút âm thanh trên trang chính sáng lên khi trỏ chuột, chọn bằng bàn phím hoặc bấm.

## Sửa trang chính (v1.17.5)

- Trang chính không còn đánh dấu sẵn chương nào; thẻ chỉ sáng lên khi trỏ chuột hoặc chọn bằng bàn phím.
- Đổi tên chương III thành **Tariff Ambush**.
- Thêm biểu đồ nến, đường trung bình động và chỉ số tài chính (P/E, YTM, β, σ, ROE) trên bầu trời ở màn hình rộng.

## Sửa trang chính (v1.17.4)

- Thẻ được chỉ chuột hoặc chọn bằng bàn phím sẽ sáng lên và có nút đặc; thẻ gợi ý (Chuyến đi I hoặc chuyến đang chơi) tạm tắt sáng trong lúc đó, nên không còn cảnh chọn Chuyến đi II mà Chuyến đi I vẫn sáng.
- Cổng thời gian: bỏ các vệt sáng vẽ cứng trong ảnh nền, thay bằng ba vòng vệt sáng quay quanh đúng ba vành cổng với tốc độ khác nhau. Khi bật giảm chuyển động, các vệt vẫn hiện nhưng đứng yên.
- Màn hình ngang: phóng nhẹ cả cảnh từ phía dưới để bớt khoảng trời trống, logo lớn theo màn hình. Ảnh nền đổi tên sang `-v1.17.3`.

## Sửa trang chính (v1.17.3)

- Máy tính bảng dọc (iPad…) dùng ảnh dọc và thẻ xếp chồng như điện thoại, thay vì ba thẻ nhỏ xíu và ảnh bị cắt mất sàn giao dịch.
- Màn hình ngang thấp (laptop thấp, điện thoại xoay ngang từ 760px) không còn đẩy thẻ chuyến đi xuống dưới mép màn hình.
- Ảnh nền có bản xem trước siêu nhỏ nhúng sẵn, nên khi mạng chậm không còn hiện nền tối trống trong lúc chờ ảnh.
- Thẻ chuyến đi: dòng "Đang ở phiên…" cách xa nút "Tiếp tục" hơn (cả bản 3D lẫn bản dự phòng khi thiếu WebGL), bỏ giãn chữ thừa.
- Logo không còn hiện hai vạch sáng ngang khi trang vừa mở (viền focus của tiêu đề).
- `hero3d.js` bỏ mã dựng thế giới 3D cũ không còn dùng: nhẹ hơn khoảng 66 KB (khoảng 22 KB sau nén).

## Trang chính nhiều lớp (v1.17.2)

- Giữ chiều sâu của cổng thời gian, lữ khách, sàn giao dịch và thành phố; sương, ánh sáng và thị sai nhẹ có hỗ trợ giảm chuyển động, tạm dừng khi ẩn trang và dọn vòng lặp khi rời trang chính.
- Tên chương I: **Credit Storm**; chương II: **Quarantine Red**. Chương III vẫn tạm dùng **Trời quang mây tạnh**, tên mới đang chờ quyết định; chỉ cần đổi trường `name` trong `public/js/trip-vn2024.js`.
- Thẻ chuyến đi chỉ vẽ khi cần, không dựng thế giới 3D cũ phía sau. Thẻ đang chơi có tiến độ và một nút chính; dự phòng HTML khi thiếu WebGL vẫn dùng cùng tên và thao tác.
- Ảnh WebP/AVIF có phiên bản, sprite lữ khách cắt gọn, không tải lớp tiền cảnh máy tính trên điện thoại. Phông Be Vietnam Pro và IBM Plex Mono WOFF2 tự lưu, giữ đầy đủ dấu tiếng Việt và giấy phép OFL.
- Kiểm tra độc lập, không thêm thư viện: `npm run verify:home`. Hướng dẫn và giới hạn kiểm tra ở `tools/verify-home/README.md`.

## Cấu trúc repo

```
public/                 toàn bộ game (đây là thư mục được deploy)
  index.html
  _headers              header bảo mật và thời gian cache cho Cloudflare
  css/style.css
  css/comic.css         lớp truyện tranh đêm cho các màn chơi (trang chính không dùng)
  js/                   mã game (script thường, không cần build)
  js/comic.js           popup dạng khung truyện, cut scene biến cố và trang tóm tắt
  js/learn.js           thuật ngữ minh họa, sơ đồ thị trường (v1.13)
  js/profile.js         phân tích hành vi, khẩu vị rủi ro (v1.13)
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

- Người chơi không cần tài khoản. Quản trị viên vào **Cài đặt › Giới thiệu**, chạm 5 lần liên tiếp vào dòng "Planora v1.14.0" để mở ô đăng nhập.
- Quyền quản trị hiện tại: mở mọi vai ở chuyến đi I mà không cần đạt điều kiện mở vai. Đăng xuất trong Cài đặt.
- Mật khẩu không nằm dạng chữ trong mã, chỉ có mã băm SHA-256. Vì game chạy hoàn toàn trên trình duyệt, đây là cổng chặn người chơi thường, không phải bảo mật máy chủ: người rành kỹ thuật vẫn có thể tự bật quyền trong trình duyệt của chính họ, và quyền này chỉ có tác dụng trên máy đó.

## Nguồn dữ liệu và bản quyền

- Giá lịch sử: FRED (Cục Dự trữ Liên bang St. Louis), Yahoo Finance, HOSE. Công cụ lấy và dựng dữ liệu nằm trong `tools/`.
- Nhạc nền mặc định: nhạc tự sinh trong trình duyệt. Nhạc tuỳ chọn trong Cài đặt: Unknown Brain - Why Do I (feat. Bri Tolani) [NCS Release], bản bỏ lời, nhạc do NoCopyrightSounds cung cấp; ghi công trong Cài đặt. Hiệu ứng âm thanh và âm thanh nền từng màn được tổng hợp ngay trong trình duyệt.
- three.js r187, MIT License (`public/js/lib/THREE-LICENSE.txt`). Phông chữ Be Vietnam Pro và IBM Plex Mono qua Google Fonts.
