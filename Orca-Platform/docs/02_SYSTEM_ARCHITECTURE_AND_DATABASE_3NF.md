# Luồng dữ liệu ORCA WEB

Trình duyệt gọi API cùng nguồn qua Caddy. Máy cá nhân dùng máy chủ Next.js. Railway phục vụ giao diện được xuất tĩnh. Cả hai môi trường chuyển /api/v1 và /ws-orca tới ứng dụng Spring Boot.

Flyway áp dụng V1 để tạo 32 bảng nghiệp vụ và V2 để tạo dữ liệu nền. Bảng flyway_schema_history được tính riêng. Ảnh trong media_assets được lưu dưới dạng BYTEA. Tệp ZIP nằm trên volume và có bản ghi liên kết với tài nguyên. Xem [sơ đồ cơ sở dữ liệu](../database/ERD_ARCHITECTURE.md).

Bài viết nền do quản trị viên đăng. Tài khoản tự đăng ký chỉ có quyền thành viên. Ngay cả khi truy cập ngoài giao diện, máy chủ vẫn kiểm tra quyền đọc phòng, gửi tin, tải tài nguyên và thao tác quản trị. Kết quả quét định dạng ZIP và tên tệp chỉ là bước lọc ban đầu.
