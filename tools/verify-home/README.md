# Kiểm tra trang chính

Chạy `npm run verify:home` từ thư mục repo. Chỉ dùng Node.js tích hợp sẵn, không cần cài thêm thư viện hoặc build.

- `home.cjs`: tên chương cùng nguồn dữ liệu, trạng thái mới/đang chơi, đúng một thẻ đề xuất, nhãn truy cập, đường vẽ canvas theo yêu cầu, dừng vẽ khi ẩn/rời trang, cỡ chữ/tương phản và tài nguyên/phiên bản.
- `motion.cjs`: chạy mã chuyển động trong môi trường DOM giả để kiểm tra sương, thị sai, giảm chuyển động hệ thống/trong game, ẩn/hiện tab, huỷ listener và vòng lặp khi rời trang.

Kiểm tra thủ công trên trình duyệt: 1280×720, 375×812, 360×740; cả trạng thái mới và đang ở phiên 1/9; các nút bằng chuột, chạm và bàn phím; phông có dấu; WebGL tắt; mở đúng giới thiệu và tiếp tục bản lưu. Môi trường DOM giả không đo GPU hoặc tốc độ khung hình trên điện thoại thật. Các phép tính tương phản áp dụng cho màu chữ và nền đặc của thẻ.
