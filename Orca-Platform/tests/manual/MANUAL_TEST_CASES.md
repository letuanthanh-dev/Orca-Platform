# Kế hoạch kiểm thử thủ công ORCA WEB

Bộ 36 kịch bản này dành cho kiểm thử thủ công. Chỉ ghi kết quả sau khi người kiểm thử thực hiện và thu bằng chứng trên môi trường riêng. Các kết quả Playwright được ghi độc lập.

| Mã | Nhóm | Mục tiêu | Dữ liệu | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| TC-MAN-01 | US-01: Auth, JWT/BCrypt & RBAC | Đăng nhập tài khoản Admin khởi tạo | orca_admin | Nhận Access/Refresh JWT, hiện tab Kiểm duyệt Admin | Chưa chạy |
| TC-MAN-02 | US-01: Auth, JWT/BCrypt & RBAC | Đăng ký tài khoản Thành viên thật mới | minh_quan_dev / ORCA_PASSWORD_MINH_QUAN_DEV | Tạo user DB với BCrypt, gán ROLE_MEMBER, tự đăng nhập | Chưa chạy |
| TC-MAN-03 | US-01: Auth, JWT/BCrypt & RBAC | Chặn đăng ký trùng Username hoặc Email | orca_admin | Trả HTTP 400 thông báo Username đã tồn tại | Chưa chạy |
| TC-MAN-04 | US-01: Auth, JWT/BCrypt & RBAC | Chặn mật khẩu yếu dưới 8 ký tự | Chuỗi sáu chữ số | Form chặn gửi và báo tối thiểu 8 ký tự | Chưa chạy |
| TC-MAN-05 | US-01: Auth, JWT/BCrypt & RBAC | Kiểm tra phân quyền Member truy cập API Admin | JWT duc_huy_sv | Trả HTTP 403 FORBIDDEN | Chưa chạy |
| TC-MAN-06 | US-01: Auth, JWT/BCrypt & RBAC | Thu hồi & xoay vòng Refresh Token | refreshToken SHA-256 | Cấp Access Token mới, lưu vết audit_logs | Chưa chạy |
| TC-MAN-07 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Hiển thị 3 bài Kiến thức Nền tảng Admin đầu tiên | GET /api/v1/posts | 3 bài is_admin_foundation=true gắn nhãn ORCA FOUNDATION đứng đầu | Chưa chạy |
| TC-MAN-08 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Không còn bất kỳ dữ liệu Mock cứng nào trên UI | Fetch /api/v1/posts | 100% bài viết đến từ JSON API PostgreSQL | Chưa chạy |
| TC-MAN-09 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Thành viên đăng bài kỹ thuật mới (Stage 2) | categoryId=3, ENGINEER | Lưu đúng author_id của minh_quan_dev, is_admin_foundation=false | Chưa chạy |
| TC-MAN-10 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Chặn Thành viên xóa bài Nền tảng của Admin | Post ID của Admin | Trả HTTP 403 FORBIDDEN | Chưa chạy |
| TC-MAN-11 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Tác giả tự xóa bài viết do chính mình đăng | Owner == Actor | Trả HTTP 204 No Content, xóa khỏi DB | Chưa chạy |
| TC-MAN-12 | US-02: Stage 1 Admin Foundation & Stage 2 Member Posts | Tìm kiếm toàn văn bài viết qua chỉ mục GIN tsvector | q=PostgreSQL | Trả đúng danh sách bài khớp xếp theo ts_rank | Chưa chạy |
| TC-MAN-13 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Đồng bộ Logo ORCA TECHNOLOGY GROUP & nền vi mạch | /logo-orca.svg | Logo cá voi cyan phát sáng trên nền tối mạch điện tử đồng nhất | Chưa chạy |
| TC-MAN-14 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Hai thanh bên cố định khi cuộn cột bài viết giữa | Wheel center | Hai thanh bên trái - phải đứng yên 100% | Chưa chạy |
| TC-MAN-15 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Thanh bên chỉ cuộn độc lập khi rê chuột vào | Hover + Wheel | Chỉ thanh đang trỏ chuột cuộn mượt độc lập | Chưa chạy |
| TC-MAN-16 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Thanh % tiến độ đọc trong Chế độ Đọc sâu | Scroll 0 -> max | Thanh tiến độ tăng mượt từ 0% đến 100% | Chưa chạy |
| TC-MAN-17 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Mục lục tự động (Auto-TOC) trích xuất từ tiêu đề ## | toc_json | Trượt mượt tới đúng đoạn 02 và tô sáng mục đang đọc | Chưa chạy |
| TC-MAN-18 | US-03: Liquid Glass UI, Fixed Sidebars & Deep Reading | Lưu tiến độ đọc & ghi chú học tập vào PostgreSQL | PUT /reading-progress | Lưu 78% và personal_note vào bảng saved_bookmarks | Chưa chạy |
| TC-MAN-19 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Hiển thị tách bạch 3 lớp trên Thẻ Tài nguyên AI | MCP_SERVER | Hiển thị đủ Lớp 1 Mô tả, Lớp 2 Snippet Copy, Lớp 3 Version & ZIP | Chưa chạy |
| TC-MAN-20 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Lọc tài nguyên theo 6 nền tảng Agent | platform=VS Code | Chỉ trả về tài nguyên tương thích nền tảng đã chọn | Chưa chạy |
| TC-MAN-21 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Upload gói .zip hợp lệ (<= 100MB) & băm SHA-256 | SHA256: 1fa341cd554be3ab... | Xác thực PK Magic Bytes, lưu mã SHA-256 64 ký tự | Chưa chạy |
| TC-MAN-22 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Chặn tệp giả mạo đuôi .zip sai Magic Bytes | fake.zip | Backend từ chối HTTP 400 InvalidArchiveException | Chưa chạy |
| TC-MAN-23 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Tự động gắn cờ FLAGGED gói .zip chứa script .bat | install_hook.bat | Chuyển trạng thái sang FLAGGED chờ Admin duyệt | Chưa chạy |
| TC-MAN-24 | US-04: 3-Layer AI Resource Hub, 100MB ZIP & Moderation | Chặn tải xuống công khai tài nguyên chưa APPROVED | flaggedId | Trả HTTP 403 FORBIDDEN không cho tải | Chưa chạy |
| TC-MAN-25 | US-05: Q&A Forum, Voting Score & Bookmarks | Thành viên đặt câu hỏi chuyên môn mới | POST /api/v1/qa/questions | Câu hỏi xuất hiện đầu danh sách Q&A | Chưa chạy |
| TC-MAN-26 | US-05: Q&A Forum, Voting Score & Bookmarks | Thành viên khác gửi câu trả lời giải đáp | POST /answers | Tăng answers_count lên +1 | Chưa chạy |
| TC-MAN-27 | US-05: Q&A Forum, Voting Score & Bookmarks | Bình chọn Upvote (+1) và chống cộng dồn trùng lặp | voteValue=+1 | Điểm vote_score chỉ cộng 1 lần duy nhất cho mỗi user | Chưa chạy |
| TC-MAN-28 | US-05: Q&A Forum, Voting Score & Bookmarks | Tác giả câu hỏi đánh dấu Câu trả lời được chấp nhận | POST /accept | is_accepted=true, câu hỏi chuyển sang is_resolved=true | Chưa chạy |
| TC-MAN-29 | US-05: Q&A Forum, Voting Score & Bookmarks | Chặn người không phải chủ câu hỏi bấm Accept | Stranger user | Trả HTTP 403 FORBIDDEN | Chưa chạy |
| TC-MAN-30 | US-05: Q&A Forum, Voting Score & Bookmarks | Lưu bài viết & tài nguyên vào Tủ sách cá nhân | saved_bookmarks | Lưu bản ghi unique (user_id, post_id) | Chưa chạy |
| TC-MAN-31 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Gửi và chấp nhận lời mời Kết bạn cá nhân 1-1 | POST /friends/{id} | Trạng thái chuyển từ PENDING sang ACCEPTED | Chưa chạy |
| TC-MAN-32 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Tạo Group Cộng đồng mới & tham gia thảo luận | roomType=GROUP | Tạo phòng chat mới và gán quyền OWNER | Chưa chạy |
| TC-MAN-33 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Gửi tin nhắn Trích dẫn trả lời (Quote Reply) & Thẻ MCP | replyToId + mcpId | Lưu khóa ngoại reply_to_id và hiển thị thẻ trích dẫn | Chưa chạy |
| TC-MAN-34 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Ghim tin nhắn quan trọng lên đầu phòng chat | PATCH /pin?pinned=true | is_pinned=true, xuất hiện trên thanh ghim đầu nhóm | Chưa chạy |
| TC-MAN-35 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Tạo Bình chọn nhanh (Group Poll) & bỏ phiếu trực tiếp | POST /messenger/polls | Hiển thị thanh tỷ lệ % cập nhật ngay khi bỏ phiếu | Chưa chạy |
| TC-MAN-36 | US-06: ORCA Messenger (Friends, Groups, Pin, Reply, Poll, Search) | Tìm kiếm nhanh từ khóa tin nhắn ngay trong hội thoại | GET /messages?q=Inspector | Truy vấn chỉ mục GIN search_vector và tô sáng kết quả | Chưa chạy |
