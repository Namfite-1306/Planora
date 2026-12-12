# Deploy Planora v1.9 lên Cloudflare Workers

Game là trang tĩnh nên Workers chỉ phục vụ tệp trong `public/`, không có mã máy chủ.

## Cập nhật bản đang chạy (đã deploy v1.8 trước đó)

1. Giải nén gói này, chép đè thư mục `public/` vào thư mục `planora-cloudflare` đang dùng (hoặc dùng luôn thư mục mới này).
2. Mở Terminal trong thư mục `planora-cloudflare`, chạy:
   ```
   npm install
   npm run deploy
   ```
   (Nếu máy chưa đăng nhập Cloudflare: `npx wrangler login` trước.)
3. Mở lại trang trên điện thoại. Tệp css/js được lưu đệm tối đa 1 giờ; nếu vẫn thấy giao diện cũ, tải lại trang hoặc mở tab ẩn danh.
4. Kiểm tra nhanh: Cài đặt › Giới thiệu phải ghi "Planora v1.9".

## Deploy lần đầu

1. Cài Node.js 20 trở lên (https://nodejs.org).
2. Trong thư mục `planora-cloudflare`: `npm install`, rồi `npx wrangler login`.
3. Chạy thử (không bắt buộc): `npm run dev`, mở http://localhost:8787.
4. Deploy: `npm run deploy`. Xong sẽ có địa chỉ dạng `https://planora.<tên-tài-khoản>.workers.dev`.

## Cấu trúc

- `wrangler.jsonc`: Worker tên `planora`, phục vụ thư mục `public/`.
- `public/`: game (index.html, css, js, audio/bgm.mp3).
- `public/_headers`: header bảo mật và thời gian lưu đệm.

## Lưu ý

- Tiến trình người chơi lưu trên trình duyệt của họ (localStorage); bản lưu v1.8 dùng tiếp được.
- Tài khoản quản trị (Cài đặt › Giới thiệu, chạm 5 lần vào dòng phiên bản) vẫn như cũ, chỉ là cửa ẩn phía trình duyệt.
