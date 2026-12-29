# Ứng dụng ORCA WEB

Chạy script 07 từ [thư mục gốc](../README.md) để chọn cổng còn trống, giữ lại dữ liệu và khởi động Caddy, Next.js, Spring Boot và PostgreSQL.

| Thư mục | Nội dung |
|---|---|
| backend | REST, JWT, WebSocket STOMP, xử lý ZIP, JUnit |
| frontend | Next.js, TypeScript, giao diện đọc bài và trao đổi nhóm |
| database | [Lược đồ](database/ERD_ARCHITECTURE.md), hàm mở rộng và migration |
| deploy | Caddy cho máy cá nhân và cấu hình chạy trong một dịch vụ Railway |
| tests | Playwright, Vitest, kiểm tra Node và kế hoạch kiểm thử thủ công |
| docs | [Tài khoản, kiến trúc và kiểm thử](docs/) |

Hai thư mục migration phải đồng bộ. Không sửa migration đã áp dụng trên cơ sở dữ liệu khác. Sao lưu và lập migration phù hợp khi nâng cấp từ một phiên bản cũ.
