# Kiến trúc ORCA WEB và luồng dữ liệu

## 1. Hai môi trường triển khai

```mermaid
flowchart LR
    Browser[Trình duyệt] -->|HTTP hoặc HTTPS nội bộ| Local[Caddy của Docker Compose]
    Browser -.->|HTTPS tạm| Tunnel[Cloudflare Quick Tunnel]
    Tunnel --> Local
    Local --> Web[Next.js]
    Local -->|REST và STOMP| Back[Spring Boot]
    Back --> DB[(PostgreSQL cục bộ)]
    Back --> Zip[(Volume ZIP)]
    Browser -->|HTTPS| Rail[Railway]
    Rail --> Cloud[Caddy và Next.js tĩnh]
    Cloud -->|REST và STOMP| Boot[Spring Boot trên Railway]
    Boot --> Storage[(PostgreSQL và ZIP trong /data)]
```

## 2. Sơ đồ Tuần tự: Tải Tệp Hợp nhất (`Ảnh / Video / ZIP <= 100 MB`) & Kiểm duyệt Tự động Ngầm

```mermaid
sequenceDiagram
    actor User as Thành viên (ROLE_MEMBER)
    participant UI as Khung Kéo-Thả #compUnifiedDropzone
    participant API as Spring Boot 3 (MediaController / AiResourceService)
    participant DB as PostgreSQL 16 (32 Bảng 3NF)
    actor Admin as Quản trị viên (orca_admin)

    User->>UI: Kéo thả Ảnh / Video MP4 / Gói .zip vào khung duy nhất
    UI->>UI: Tính mã băm Web Crypto SHA-256 & Quét danh sách tệp PKZIP
    alt Tệp là Hình ảnh hoặc Video trực quan
        UI->>API: POST /api/v1/media/upload (Multipart + Bearer JWT)
        API->>API: Kiểm tra Magic Bytes (JPEG/PNG/WEBP/GIF/MP4/WEBM) & SHA-256
        API->>DB: INSERT INTO media_assets (binary_data BYTEA)
        UI->>API: POST /api/v1/posts (coverMediaId)
        API->>DB: INSERT INTO posts (PUBLISHED)
    else Tệp là Gói .zip Sạch (Không chứa mã thực thi)
        UI->>API: POST /api/v1/resources (metadata + zipArchive)
        API->>API: Xác thực Magic Bytes 0x504B0304, chống Zip-Slip & Zip-Bomb
        API->>DB: INSERT ai_resources (APPROVED) + resource_files + moderation_reviews
    else Tệp .zip chứa kịch bản thực thi (.bat / .exe / .cmd / .ps1)
        UI->>API: POST /api/v1/resources (metadata + zipArchive)
        API->>DB: INSERT ai_resources (FLAGGED) + moderation_reviews
        Note over UI,API: Khóa tải công khai (GET /download -> HTTP 403) & KHÔNG mở modal Admin cho Member
        Admin->>API: GET /api/v1/admin/moderation/pending (ROLE_ADMIN)
        Admin->>API: POST /api/v1/admin/moderation/{id}/review (APPROVED / REJECTED)
    end
```

## 3. Sơ đồ Tuần tự: Tùy biến Trang Cá nhân & Đồng bộ Định danh Toàn Hệ thống

```mermaid
sequenceDiagram
    actor Member as Thành viên Đăng nhập
    participant Prof as Trang Cá nhân (#viewProfile / #editProfileModal)
    participant AuthAPI as PUT /api/v1/auth/profile
    participant PG as PostgreSQL 16 (users + user_profiles + audit_logs)

    Member->>Prof: Cập nhật Avatar, Ảnh nền, @username, Tên hiển thị, Tiểu sử, Kỹ năng
    Prof->>Prof: Kiểm tra định dạng @username & xem trước trực tiếp
    Prof->>AuthAPI: PUT /api/v1/auth/profile (Bearer JWT)
    AuthAPI->>PG: Kiểm tra trùng @username (existsByUsernameIgnoreCase)
    AuthAPI->>PG: UPDATE users & user_profiles + INSERT audit_logs (PROFILE_UPDATED)
    AuthAPI-->>Prof: Cấp cặp AccessToken & UserSummaryDto mới nhất
    Prof->>Prof: Tự động cập nhật Avatar & Tên trên Header, Thẻ Bài viết, Top Builders & Messenger
```

## 4. Lược đồ Quan hệ Thực thể Tổng quát 32 Bảng Chuẩn 3NF (6 Phân hệ)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : "has"
    ROLES ||--o{ USER_ROLES : "assigned_to"
    USERS ||--|| USER_PROFILES : "owns_1_to_1"
    USERS ||--|| USER_UI_PREFERENCES : "customizes_glass"
    USERS ||--o{ REFRESH_TOKENS : "sessions"
    USERS ||--o{ AUDIT_LOGS : "records"

    USERS ||--o{ MEDIA_ASSETS : "uploads_bytea"
    CATEGORIES ||--o{ POSTS : "classifies"
    USERS ||--o{ POSTS : "authors"
    MEDIA_ASSETS ||--o{ POSTS : "cover_or_video"
    POSTS ||--o{ POST_TAGS : "tagged"
    TAGS ||--o{ POST_TAGS : "labels"
    POSTS ||--o{ POST_COMMENTS : "discusses"
    POSTS ||--o{ POST_REACTIONS : "upvotes"

    USERS ||--o{ AI_RESOURCES : "publishes"
    POSTS ||--o{ AI_RESOURCES : "attaches"
    AI_RESOURCES ||--o{ RESOURCE_VERSIONS : "versions"
    RESOURCE_VERSIONS ||--o{ RESOURCE_FILES : "stores_zip"
    AI_RESOURCES ||--o{ MODERATION_REVIEWS : "audited_by"

    USERS ||--o{ QA_QUESTIONS : "asks"
    QA_QUESTIONS ||--o{ QA_ANSWERS : "answered_by"
    QA_ANSWERS ||--o{ QA_VOTES : "voted"
    USERS ||--o{ SAVED_BOOKMARKS : "bookmarks_notes"

    USERS ||--o{ FRIENDSHIPS : "connects"
    CHAT_ROOMS ||--o{ CHAT_ROOM_MEMBERS : "includes"
    CHAT_ROOMS ||--o{ CHAT_MESSAGES : "streams"
    CHAT_MESSAGES ||--o| CHAT_POLLS : "hosts_poll"
    CHAT_POLLS ||--o{ CHAT_POLL_OPTIONS : "offers"
    CHAT_POLL_OPTIONS ||--o{ CHAT_POLL_VOTES : "tallies"

    USERS ||--o{ COPILOT_ANALYSIS_LOGS : "analyzes"
    USERS ||--o{ SKILL_PROMPT_TEMPLATES : "compiles"
    USERS ||--o{ FOCUS_TIMER_SESSIONS : "studies"
```
