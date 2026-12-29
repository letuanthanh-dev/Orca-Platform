# Quy trình kiểm thử

Kiểm tra trên bản sao mới nhất của mã nguồn. Dùng đường dẫn tương đối từ thư mục gốc kho mã. Các lệnh dưới đây dành cho Bash.

```sh
node Orca-Platform/tests/unit/run_all_unit_tests.mjs
node Orca-Extend/01_Full_System_Test_Suite_100Pct/run_orca_100pct_system_audit.mjs
(cd Orca-Platform/backend && mvn test -B)
(cd Orca-Platform/frontend && npm ci && npx tsc --noEmit && npm run lint && npm run test:unit)
(cd Orca-Platform/tests/automation && npm ci && npx playwright install chromium)
```

## Kiểm thử trình duyệt và API

Khởi động bản chính bằng script 07. Trên bản thử nghiệm riêng, dùng bộ biến môi trường cục bộ để khởi tạo đúng thành viên mẫu. Không gắn volume của bản chính. Ví dụ dưới đây chọn cổng trống tự động.

```sh
export ORCA_ENV_FILE="${ORCA_ENV_FILE:-$HOME/.config/Orca-Web/local.env}"
docker build -t orca-test-local .
docker run -d --rm --name orca-qa-isolated --env-file "$ORCA_ENV_FILE" -p 127.0.0.1::8080 orca-test-local
export ORCA_WEB_URL="$(node -p "require('./Orca-Automation/LAST_LIVE_DEPLOYMENT.json').localGatewayUrl")"
export ORCA_WRITE_URL="http://$(docker port orca-qa-isolated 8080/tcp)"
curl --retry 60 --retry-connrefused --retry-delay 2 -fsS "$ORCA_WRITE_URL/api/v1/posts" -o /dev/null
(cd Orca-Platform/tests/automation && node --env-file="$ORCA_ENV_FILE" node_modules/@playwright/test/cli.js test)
docker stop orca-qa-isolated
```

Chạy trên môi trường cục bộ dùng cho QA. Các ca tạo tài khoản, bài viết, tin nhắn và gói ZIP dùng ORCA_WRITE_URL. Không đặt địa chỉ website công khai cho biến này. Trình chạy mặc định tắt trace và video để tránh ghi thông tin đăng nhập. Có thể đặt ORCA_EVIDENCE_DIR bên ngoài kho mã để lưu một số màn hình đã chọn.

Các tệp trong tests/manual là kế hoạch cần thực hiện riêng. Bảng kết quả Node, JUnit, Vitest và Playwright chỉ đại diện cho lần chạy tương ứng. Xem [danh mục bộ kiểm thử](../tests/SCRUM_QA_METRICS_REPORT.md).
