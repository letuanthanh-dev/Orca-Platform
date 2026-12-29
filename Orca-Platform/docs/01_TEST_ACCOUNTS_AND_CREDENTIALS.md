# Tài khoản kiểm thử ORCA WEB

Có một tài khoản quản trị kiêm kiểm duyệt và bảy tài khoản thành viên. Các tên chỉ dùng cho dữ liệu mẫu. Mỗi môi trường dùng một bộ thông tin đăng nhập riêng.

| Tên đăng nhập | Quyền | Biến môi trường |
|---|---|---|
| orca_admin | ROLE_ADMIN, ROLE_MODERATOR | ORCA_ADMIN_PASSWORD |
| minh_quan_dev | ROLE_MEMBER | ORCA_PASSWORD_MINH_QUAN_DEV |
| lan_anh_scholar | ROLE_MEMBER | ORCA_PASSWORD_LAN_ANH_SCHOLAR |
| hoang_nam_pm | ROLE_MEMBER | ORCA_PASSWORD_HOANG_NAM_PM |
| duc_huy_sv | ROLE_MEMBER | ORCA_PASSWORD_DUC_HUY_SV |
| thu_ha_fe | ROLE_MEMBER | ORCA_PASSWORD_THU_HA_FE |
| quoc_bao_sec | ROLE_MEMBER | ORCA_PASSWORD_QUOC_BAO_SEC |
| khanh_linh_data | ROLE_MEMBER | ORCA_PASSWORD_KHANH_LINH_DATA |

Script 07 đọc biến môi trường từ tệp bên ngoài dự án qua ORCA_ENV_FILE. Dùng mật khẩu ngẫu nhiên riêng cho từng tài khoản. Máy chủ chỉ đặt mật khẩu quản trị khi tài khoản chưa khởi tạo. Chạy lại script không ghi đè mật khẩu hiện có.

Không đưa tệp môi trường, mã truy cập hay mật khẩu vào Git hoặc báo cáo. Khách có thể đọc nội dung công khai. Người dùng tự đăng ký chỉ được cấp quyền thành viên.
