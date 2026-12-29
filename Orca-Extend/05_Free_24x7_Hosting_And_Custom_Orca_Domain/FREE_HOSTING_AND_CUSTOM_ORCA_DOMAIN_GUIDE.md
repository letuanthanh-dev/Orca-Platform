# Vận hành ORCA WEB qua HTTPS

## Railway

Kết nối nhánh main của kho mã, đặt thư mục gốc là thư mục có Dockerfile và chọn một bản chạy. Gắn volume bền vững vào /data trước lần khởi động đầu tiên. PostgreSQL và kho ZIP nằm trong hai thư mục con. Caddy phục vụ giao diện tĩnh và chuyển API cùng WebSocket tới Spring Boot.

Cấu hình PORT=8080, tên miền Railway trỏ tới cổng này, đường dẫn kiểm tra là /api/v1/posts. Đặt ORCA_PUBLIC_URL và ORCA_CORS_ALLOWED_ORIGINS theo nguồn HTTPS chính xác. Cấp riêng mười biến bí mật theo [danh mục](../../Orca-Platform/.env.example). Không dùng lại mật khẩu trên máy cá nhân. Tệp tải lên bản này giới hạn 8 MB.

Tên miền có thể giữ qua các lần triển khai lại. Dịch vụ có thể ngủ hoặc tạm dừng theo tài nguyên và tín dụng còn lại. Theo dõi hạn mức trong bảng điều khiển Railway. Không đặt yêu cầu giữ máy thức. Trước khi thay đổi dịch vụ hoặc volume, sao lưu PostgreSQL và thư mục uploads. Thử khôi phục trên môi trường riêng.

## Máy cá nhân

Caddy sử dụng CA cục bộ cho HTTPS trên localhost. Chỉ tin cậy chứng chỉ sau khi xác minh nguồn. Để chia sẻ ngắn hạn, đặt ORCA_ENABLE_TUNNEL=1 cho script 07. URL trycloudflare.com chỉ có hiệu lực khi đường hầm chạy. Tắt máy sẽ ngắt kết nối này. Dữ liệu cục bộ độc lập với Railway.
