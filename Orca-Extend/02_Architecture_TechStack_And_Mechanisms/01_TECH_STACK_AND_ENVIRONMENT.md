# Nền tảng và cấu hình

| Thành phần | Công nghệ | Cách kiểm tra |
|---|---|---|
| Giao diện | Next.js 15, React 18, TypeScript | Kiểm tra kiểu, ESLint và Vitest |
| API | Java 21, Spring Boot, JPA, WebSocket STOMP | Maven và JUnit 5 |
| Lưu trữ | PostgreSQL 16 và Flyway | psql, đếm bảng nghiệp vụ và trạng thái migration |
| Điều phối | Docker Compose, Caddy | docker ps, HTTP, HTTPS |
| Trình duyệt | Chromium và Playwright | Bộ 24 tình huống giao diện kết hợp API |

Xem [bước cài đặt](../../README.md) và [mẫu tên biến](../../Orca-Platform/.env.example). Mỗi cổng công bố trên máy chỉ lắng nghe trên địa chỉ loopback. Không chuyển tiếp cổng cơ sở dữ liệu ra Internet.
