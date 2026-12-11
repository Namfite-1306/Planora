# Deploy Planora lên Cloudflare Workers

Repo đã cấu hình sẵn. Game là trang tĩnh nên Workers chỉ phục vụ tệp trong `public/`, không có mã máy chủ.

## Cấu trúc

- `wrangler.jsonc`: cấu hình Worker tên `planora`, phục vụ thư mục `public/`.
- `public/`: game (index.html, css, js, audio/bgm.mp3).
- `public/_headers`: header bảo mật cơ bản và thời gian lưu cache.
- `package.json`: lệnh `npm run dev` (chạy thử) và `npm run deploy` (đưa lên mạng).

## Các bước

1. Cài Node.js 20 trở lên (https://nodejs.org).
2. Mở Terminal ở thư mục gốc của repo, chạy:
   ```
   npm install
   ```
3. Đăng nhập Cloudflare (mở trình duyệt để xác nhận):
   ```
   npx wrangler login
   ```
4. Chạy thử trên máy (không bắt buộc), mở http://localhost:8787:
   ```
   npm run dev
   ```
5. Deploy:
   ```
   npm run deploy
   ```
   Xong sẽ có địa chỉ dạng `https://planora.<tên-tài-khoản>.workers.dev`.

## Tuỳ chọn

- Đổi tên miền con: sửa `"name"` trong `wrangler.jsonc` rồi deploy lại.
- Gắn tên miền riêng: Cloudflare Dashboard › Workers & Pages › planora › Settings › Domains & Routes › Add › Custom domain (tên miền phải đang dùng DNS của Cloudflare).
- Cập nhật game: thay tệp trong `public/` rồi chạy lại `npm run deploy`.

## Lưu ý

- Tiến trình người chơi lưu trên trình duyệt của họ (localStorage), không lưu trên Cloudflare.
- Tài khoản quản trị chỉ là cửa ẩn phía trình duyệt, không phải bảo mật máy chủ.
