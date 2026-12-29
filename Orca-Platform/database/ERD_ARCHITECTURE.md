# Kiến Trúc Cơ Sở Dữ Liệu PostgreSQL 16 Chuẩn 3NF (32 Bảng · 6 Phân Hệ) — ORCA WEB

Cơ sở dữ liệu `orca_production` trên **PostgreSQL 16** được chuẩn hóa nghiêm ngặt theo **Dạng chuẩn 3 (3NF)**, kiểm soát toàn vẹn khóa ngoại, ràng buộc miền giá trị (`CHECK`), tìm kiếm toàn văn song ngữ (`TSVECTOR` + chỉ mục `GIN`), lưu trữ ảnh nhị phân `BYTEA` xác thực `SHA-256` và đối chiếu tự động ở chế độ `spring.jpa.hibernate.ddl-auto: validate`.

## 1. Sơ đồ Thực thể Kết hợp (Mermaid ERD — 32 Bảng)

```mermaid
erDiagram
    users ||--o{ user_roles : "phan_quyen"
    roles ||--o{ user_roles : "cap_cho"
    users ||--|| user_profiles : "ho_so"
    users ||--|| user_ui_preferences : "cau_hinh_liquid_vue_glass"
    users ||--o{ refresh_tokens : "phien_jwt"
    users ||--o{ audit_logs : "nhat_ky_bao_mat"

    users ||--o{ media_assets : "tai_anh_bytea"
    categories ||--o{ posts : "phan_loai"
    users ||--o{ posts : "xuat_ban"
    media_assets ||--o{ posts : "anh_bia"
    posts ||--o{ post_tags : "gan_nhan"
    tags ||--o{ post_tags : "thuoc_nhan"
    posts ||--o{ post_comments : "thao_luan_bai_doc"
    posts ||--o{ post_reactions : "upvote"

    users ||--o{ ai_resources : "chia_se_mcp"
    posts ||--o{ ai_resources : "dinh_kem_tai_nguyen"
    ai_resources ||--o{ resource_versions : "phien_ban_v1_v2"
    resource_versions ||--o{ resource_files : "goi_zip_100mb"
    ai_resources ||--o{ moderation_reviews : "kiem_duyet_3_tang"

    users ||--o{ qa_questions : "dat_cau_hoi"
    qa_questions ||--o{ qa_answers : "tra_loi"
    qa_answers ||--o{ qa_votes : "binh_chon_diem"
    users ||--o{ saved_bookmarks : "luu_tien_do_ghi_chu"
    posts ||--o{ saved_bookmarks : "bai_da_luu"

    users ||--o{ friendships : "ket_ban_1_1"
    chat_rooms ||--o{ chat_room_members : "thanh_vien_phong"
    chat_rooms ||--o{ chat_messages : "tin_nhan_stomp"
    chat_messages ||--o| chat_polls : "binh_chon_nhom"
    chat_polls ||--o{ chat_poll_options : "phuong_an"
    chat_poll_options ||--o{ chat_poll_votes : "la_phieu"

    users ||--o{ copilot_analysis_logs : "tro_ly_ai_copilot"
    users ||--o{ skill_prompt_templates : "may_tao_skill_prompt"
    users ||--o{ focus_timer_sessions : "dong_ho_pomodoro"
```

## 2. Danh mục Chi tiết 32 Bảng Chuẩn 3NF Đối chiếu Trực tiếp Giao diện `Orca-Platform.html`

| STT | Tên bảng SQL | Phân hệ | Ánh xạ Entity Java 21 & Chức năng Giao diện `Orca-Platform.html` |
| :---: | :--- | :--- | :--- |
| 01 | `roles` | Định danh & RBAC | `Role.java` — `ROLE_ADMIN`, `ROLE_MODERATOR`, `ROLE_MEMBER` |
| 02 | `users` | Định danh & RBAC | `User.java` — Tài khoản xác thực BCrypt + Stateless JWT |
| 03 | `user_roles` | Định danh & RBAC | Bảng nối N-N phân quyền tài khoản |
| 04 | `user_profiles` | Định danh & RBAC | `UserProfile.java` — Họ tên, học hàm/vai trò, huy hiệu & điểm XP |
| 05 | `user_ui_preferences` | Định danh & Kính lỏng | `UserUiPreference.java` — Lưu cấu hình Ngăn Liquid Glass V7, Ngăn Vue Glass, Sáng/Tối, VI/EN, Múi giờ |
| 06 | `refresh_tokens` | Định danh & RBAC | `RefreshToken.java` — Quản lý và thu hồi phiên làm mới JWT |
| 07 | `audit_logs` | Định danh & RBAC | `AuditLog.java` — Nhật ký bảo mật đăng ký, đăng nhập và kiểm duyệt |
| 08 | `categories` | Tri thức & Liên kết | `Category.java` — 7 chuyên mục song ngữ (Nền tảng, Tin AI, MCP, Học thuật, Open Source, Web/Link, Khác) |
| 09 | `tags` | Tri thức & Liên kết | `Tag.java` — Từ khóa xu hướng (`#AGENTS.md`, `#Self-Attention`, `#MCP-PostgreSQL`...) |
| 10 | `media_assets` | Tri thức & Liên kết | `MediaAsset.java` — Lưu nhị phân `BYTEA` ảnh bìa tối đa 10 MB, kiểm tra `SHA-256`, phục vụ qua `/api/v1/media/{id}` |
| 11 | `posts` | Tri thức & Liên kết | `Post.java` — Bài viết song ngữ (`title`/`title_en`, `summary`/`summary_en`, `content_markdown`/`content_markdown_en`), `shared_url` (GitHub/Web/YouTube), `topic_tags`, `toc_json`, `search_vector` GIN |
| 12 | `post_tags` | Tri thức & Liên kết | Bảng nối N-N giữa bài viết và nhãn chủ đề |
| 13 | `post_comments` | Tri thức & Liên kết | `PostComment.java` — Hỏi đáp & thảo luận dưới chân Chế độ Đọc sâu |
| 14 | `post_reactions` | Tri thức & Liên kết | `PostReaction.java` — Lượt Upvote (`▲`) chống trùng lặp theo `(post_id, user_id)` |
| 15 | `ai_resources` | Kho MCP 3 Lớp | `AiResource.java` — Gói MCP Server, Skill Prompt, Plugin, Agent Harness liên kết bài viết (`linked_post_id`) |
| 16 | `resource_versions` | Kho MCP 3 Lớp | `ResourceVersion.java` — Lịch sử đa phiên bản (`v1.0`, `v2.0`, nhánh `Fork`) và khối mã copy 1 chạm |
| 17 | `resource_files` | Kho MCP 3 Lớp | `ResourceFile.java` — Kho gói nén `.zip <= 100 MB`, kiểm tra Magic Bytes `0x504B0304`, cây thư mục & `SHA-256` |
| 18 | `moderation_reviews` | Kho MCP 3 Lớp | `ModerationReview.java` — Biên bản kiểm duyệt 3 tầng (File Guard + AI Safety Adapter + Quyết định Admin) |
| 19 | `qa_questions` | Sảnh Hỏi đáp Q&A | `QaQuestion.java` — Câu hỏi kỹ thuật song ngữ, nhãn chuyên đề & cờ `is_resolved` |
| 20 | `qa_answers` | Sảnh Hỏi đáp Q&A | `QaAnswer.java` — Lời giải kỹ thuật song ngữ, điểm bình chọn `vote_score` & cờ `is_accepted` (`✓ Best Answer`) |
| 21 | `qa_votes` | Sảnh Hỏi đáp Q&A | `QaVote.java` — Phiếu bình chọn `+1 / -1` tính tổng điểm tự động |
| 22 | `saved_bookmarks` | Đọc sâu & Ghi chú | `SavedBookmark.java` — Lưu đọc sau (`★`), phần trăm tiến độ đọc `[0..100%]` & Sổ tay ghi chú nhanh |
| 23 | `friendships` | ORCA Messenger | `Friendship.java` — Kết nối bạn bè cá nhân 1–1 (`PENDING`, `ACCEPTED`, `BLOCKED`) |
| 24 | `chat_rooms` | ORCA Messenger | `ChatRoom.java` — Phòng chat cá nhân (`DIRECT`) và 4 Group Cộng đồng (`GROUP`) song ngữ kèm màu nhận diện |
| 25 | `chat_room_members` | ORCA Messenger | `ChatRoomMember.java` — Danh sách thành viên và vai trò trong phòng chat |
| 26 | `chat_messages` | ORCA Messenger | `ChatMessage.java` — Tin nhắn thời gian thực STOMP, trích dẫn trả lời (`reply_to_id`), ghim đầu nhóm (`is_pinned`), đính kèm Thẻ MCP & tìm kiếm `GIN` |
| 27 | `chat_polls` | ORCA Messenger | `ChatPoll.java` — Bình chọn nhanh trong Group Cộng đồng (1 hoặc nhiều lựa chọn) |
| 28 | `chat_poll_options` | ORCA Messenger | `ChatPollOption.java` — Các phương án lựa chọn và bộ đếm phiếu thời gian thực |
| 29 | `chat_poll_votes` | ORCA Messenger | `ChatPollVote.java` — Phiếu bầu của từng thành viên trong Group Poll |
| 30 | `copilot_analysis_logs` | Tiện ích Builder | `CopilotAnalysisLog.java` — Lưu lịch sử phân tích của Trợ lý ORCA AI Copilot (Tóm tắt / Giải thích / Độ an toàn / Câu hỏi riêng) |
| 31 | `skill_prompt_templates` | Tiện ích Builder | `SkillPromptTemplate.java` — Lưu các mẫu Skill Prompt tạo nhanh trong hộp Tiện ích |
| 32 | `focus_timer_sessions` | Tiện ích Builder | `FocusTimerSession.java` — Lưu phiên tập trung học & code Pomodoro (`25 phút` / `50 phút`) |
