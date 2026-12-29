# ORCA WEB

ORCA WEB là diễn đàn học tập bằng tiếng Việt và tiếng Anh. Người dùng đọc bài, chia sẻ tài nguyên kỹ thuật, đặt câu hỏi, lưu bài và trò chuyện theo nhóm. Người kiểm duyệt xem các tệp ZIP bị gắn cờ trước khi cho phép tải.

## Cấu trúc

- [Orca-Platform](Orca-Platform/) chứa ứng dụng Next.js, API Spring Boot, lược đồ PostgreSQL và các bộ kiểm thử.
- [Orca-Automation](Orca-Automation/04_AUTOMATION_RUNBOOK.md) chứa các bước triển khai, khởi tạo dữ liệu mẫu và xác minh dịch vụ.
- [Orca-Extend](Orca-Extend/) chứa thuyết minh kỹ thuật, giao diện tham chiếu và chương trình kiểm tra mã nguồn.

## Chạy trên máy

Cài Docker Desktop hoặc Docker Engine với Compose v2 và Node.js 22. Dùng Node.js 22 trở lên cho các lệnh dưới đây. Từ thư mục gốc, tạo một tệp cấu hình mới bên ngoài kho mã. Lệnh sau chỉ ghi nếu tệp chưa tồn tại. Mỗi giá trị được tạo độc lập.

```sh
node -e "const fs=require('node:fs'),p=require('node:path'),c=require('node:crypto'),os=require('node:os'),dir=p.join(process.env.LOCALAPPDATA||p.join(os.homedir(),'.config'),'Orca-Web');fs.mkdirSync(dir,{recursive:true,mode:448});const data=fs.readFileSync('Orca-Platform/.env.example','utf8').replace(/=$/gm,()=> '='+c.randomBytes(36).toString('base64url'));fs.writeFileSync(p.join(dir,'local.env'),data,{flag:'wx',mode:384})"
node Orca-Automation/07_DEPLOY_CLEAN_AND_OPEN_LIVE_WEB.mjs
```

Trên Windows, tệp mặc định là `%LOCALAPPDATA%/Orca-Web/local.env`. Trên Linux, tệp mặc định là `~/.config/Orca-Web/local.env`. Có thể đặt `ORCA_ENV_FILE` trỏ đến tệp riêng. Giữ tệp cho các lần khởi động sau. Không dùng cùng thông tin đăng nhập cho hai môi trường.

Mở URL do script in ra. Địa chỉ HTTP mặc định là [localhost](http://localhost:8088). Caddy cấp chứng chỉ nội bộ cho [HTTPS trên máy](https://localhost:8443). Trình duyệt chưa tin cậy CA nội bộ có thể hiển thị cảnh báo. Không tắt xác minh TLS. Cổng thực tế phụ thuộc dịch vụ đang chạy và được ghi vào `Orca-Automation/LAST_LIVE_DEPLOYMENT.json` trên máy.

## Kiểm thử

```sh
node Orca-Platform/tests/unit/run_all_unit_tests.mjs
node Orca-Extend/01_Full_System_Test_Suite_100Pct/run_orca_100pct_system_audit.mjs
```

Kiểm tra tĩnh trên cây nguồn sạch trước khi tạo `node_modules` và `target`. Xem [hướng dẫn QA](Orca-Platform/docs/03_QA_TEST_REPORT_AND_SCREENSHOTS.md) để chạy JUnit, Vitest và Playwright. Bài kiểm thử ghi dữ liệu yêu cầu một bản thử nghiệm độc lập.

## Triển khai HTTPS

[Hướng dẫn Railway và Cloudflare](Orca-Extend/05_Free_24x7_Hosting_And_Custom_Orca_Domain/FREE_HOSTING_AND_CUSTOM_ORCA_DOMAIN_GUIDE.md) mô tả Dockerfile, biến môi trường, ổ đĩa và giới hạn vận hành. Bản Docker Compose trên máy và bản Railway dùng hai cơ sở dữ liệu riêng.

Không lưu báo cáo cá nhân, mật khẩu, tệp khóa, trạng thái triển khai, ảnh chụp cũ hay bản sao lịch sử vào Git.
