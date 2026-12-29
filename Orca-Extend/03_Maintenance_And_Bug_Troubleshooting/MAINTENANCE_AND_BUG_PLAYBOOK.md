# Bảo trì và xử lý sự cố

| Dấu hiệu | Kiểm tra | Cách xử lý |
|---|---|---|
| Trùng cổng | Đối chiếu docker ps và LAST_LIVE_DEPLOYMENT.json | Khởi động bằng script 07 để chọn cổng còn trống. Giữ dịch vụ khác đang dùng cổng. |
| Lỗi migration | Đọc flyway_schema_history và so khớp hai thư mục migration | Sao lưu trước, phục hồi phiên bản migration đã áp dụng và dùng phiên bản mới cho thay đổi. |
| Thiếu dữ liệu sau khởi động | Kiểm tra volume và đầu ra của script 05 | Dùng đúng tệp cấu hình gốc. Không xóa volume để sửa lỗi đăng nhập. |
| Trang không nhận dữ liệu | Mở /api/v1/posts qua gateway | Kiểm tra Caddy, frontend và backend theo thứ tự. |
| Không nhận tin | Kiểm tra kết nối /ws-orca và quyền tham gia phòng | Đăng nhập lại khi phiên hết hạn. Chỉ thành viên phòng riêng mới được đọc nội dung. |
| Tệp bị từ chối | Kiểm tra dung lượng, định dạng và trạng thái kiểm duyệt | Gói sai định dạng trả mã 400. Gói bị giữ chờ duyệt trả 403 khi tải. |
| URL không phản hồi | Phân biệt miền Railway, đường hầm tạm và cổng cục bộ | Kiểm tra trạng thái dịch vụ, ổ đĩa và hạn mức. Ghi nhận URL mới nếu đường hầm được tạo lại. |

Chỉ chia sẻ nhật ký đã bỏ dữ liệu người dùng và thông tin xác thực.
