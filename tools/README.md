# Script tải dữ liệu thật

Chạy một lần, kết quả được lưu kèm game nên game không gọi API khi chơi và không cần key.

```bash
pip install -r tools/requirements.txt
python tools/fetch_wall2008.py   # Phố Wall 2008 → data/real-wall2008.json, js/data/real-wall2008.js
python tools/fetch_vn2020.py     # Du hành 07 · Đại dịch → data/real-vn2020.json, js/data/real-vn2020.js
```

- FRED: script dùng file CSV công khai, không cần key. Nếu muốn dùng API chính thức, lấy key miễn phí tại https://fredaccount.stlouisfed.org/apikey rồi đặt biến môi trường `FRED_API_KEY`. Key không được ghi vào game.
- Nếu chưa có file `js/data/real-*.js`, game tự quay về số liệu mô phỏng cũ.
- Lehman, lãi suất NHNN và GDP quý của Tổng cục Thống kê là số nhập tay, có ghi nguồn trong script.

## Ghi chú lần chạy 7/12/2026
- Cần Python 3.10 trở lên (máy đang dùng `py -3.14`), cài thư viện trong `tools/.venv`.
- vnstock đã bị gỡ khỏi PyPI; bản mới (thế hệ 6) phải cài từ vnstocks.com và cần tài khoản, key riêng. Khi không có vnstock, `fetch_vn2020.py` tự lấy 13 mã cổ phiếu từ Yahoo Finance (đuôi .VN) và dùng 7 giá đóng cửa VN-Index nhập tay.
- FRED và World Bank treo kết nối nếu gửi User-Agent lạ, nên hai lời gọi đó dùng User-Agent mặc định của requests.
- Giá Yahoo của cổ phiếu Việt Nam đã điều chỉnh theo các đợt chia cổ phiếu về sau, nên giá tuyệt đối trong `monthly` thấp hơn giá niêm yết năm 2020; `turnIndex` chuẩn hoá về 100 nên không bị ảnh hưởng.
