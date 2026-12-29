# Triển khai và xác minh ORCA WEB

Chuẩn bị cấu hình theo [README](../README.md). Lệnh 07 quản lý các dịch vụ có tên orca-postgres, orca-backend, orca-frontend và orca-gateway. Script kiểm tra cổng hiện có, xây dựng image, chờ dịch vụ khỏe, chạy lệnh 05 và 06. Dữ liệu PostgreSQL và kho ZIP nằm ngoài lớp ghi của container.

```sh
node Orca-Automation/07_DEPLOY_CLEAN_AND_OPEN_LIVE_WEB.mjs
```

Lệnh 05 khởi tạo hồ sơ, hình ảnh, câu hỏi, phòng thảo luận và tệp mẫu trên cơ sở dữ liệu được chọn. Lệnh 06 kiểm tra API, ảnh, quyền và dữ liệu. Bước xác thực trên gateway đăng nhập bằng tài khoản mẫu, ghi nhật ký phân tích và lưu lại trạng thái hồ sơ hiện có. Khi truyền --public-url, bước xác minh địa chỉ công khai chỉ đọc nội dung và API công khai.

| Biến | Ý nghĩa |
|---|---|
| ORCA_ENV_FILE | Tệp riêng cho lệnh 07. Các biến do tiến trình cấp được ưu tiên. |
| ORCA_GATEWAY_URL | Địa chỉ gateway cho lệnh 06. Các biến xác thực phải có sẵn trong môi trường của lệnh 06. |
| ORCA_API_URL | Đường dẫn kết thúc bằng /api/v1 cho lệnh 05. |
| ORCA_PUBLIC_URL | Địa chỉ HTTPS ổn định có tên chứa orca. Địa chỉ phải hoạt động trước khi kiểm tra. |
| ORCA_ENABLE_TUNNEL | Đặt bằng 1 để khởi động thêm Cloudflare Quick Tunnel và mở dịch vụ cục bộ ra Internet. |
| ORCA_TUNNEL_WAIT_SECONDS | Số giây chờ tên miền Cloudflare, trang chủ và API, từ 1 đến 3600. Mặc định là 1200. |

Nếu Cloudflare đã kết nối nhưng tên miền chưa phân giải, hãy giữ nguyên đường hầm để DNS cập nhật. Địa chỉ dự phòng chỉ được ghi sau khi trang chủ và API bài viết phản hồi. Khi hết thời gian, lệnh 07 ghi địa chỉ chính đã xác minh và trả lỗi cho bước đường hầm. Có thể chạy lại với cùng cấu hình mà không cần khởi động lại container đường hầm.

Xem địa chỉ và cổng trong LAST_LIVE_DEPLOYMENT.json. Cloudflare Quick Tunnel thay đổi địa chỉ khi tạo lại. Để ngừng chia sẻ bản cục bộ, dùng `docker stop orca-public-tunnel`. Để chẩn đoán, kiểm tra `docker ps`, trạng thái healthcheck và các dòng nhật ký cần thiết. Không đăng nhật ký chứa thông tin xác thực.
