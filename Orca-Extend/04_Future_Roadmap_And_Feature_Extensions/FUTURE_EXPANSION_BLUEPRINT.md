# ĐỊNH HƯỚNG MỞ RỘNG & PHÁT TRIỂN DỰ ÁN TRONG TƯƠNG LAI (FUTURE EXPANSION BLUEPRINT)

Kiến trúc 32 bảng 3NF và mô hình tách lớp `Controller -> Service -> Repository` của **ORCA WEB** đã được thiết kế sẵn các điểm nối mở rộng (Extension Hooks) để nâng cấp lên quy mô nền tảng hàng chục nghìn người dùng mà không cần đập đi xây lại.

## Giai đoạn 1 (Phase 1): Tích hợp AI Thực Chiến Thời Gian Thực & Tìm kiếm Ngữ nghĩa Vector (`pgvector` RAG)
1. **Cổng Streaming LLM Đa Mô Hình (Server-Sent Events — SSE)**:
   - Nâng cấp `WorkspaceController` (`/api/v1/workspace/copilot/stream`) kết nối trực tiếp Gemini 2.5 Flash API, Claude Sonnet API và DeepSeek API qua khóa cấu hình môi trường (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`).
   - Phản hồi từng token theo thời gian thực vào khung **Trợ lý ORCA AI Copilot** trong chế độ Đọc sâu.
2. **Tìm kiếm Ngữ nghĩa Hybrid (GIN Full-Text + `pgvector` Embeddings)**:
   - Cài đặt extension `CREATE EXTENSION IF NOT EXISTS vector;` trên PostgreSQL 16.
   - Bổ sung bảng `post_embeddings (post_id UUID PRIMARY KEY, embedding vector(768))` giúp sinh viên gõ câu hỏi tự nhiên bằng tiếng Việt vẫn tìm ra đúng đoạn bài giảng hoặc gói MCP tiếng Anh tương ứng.

## Giai đoạn 2 (Phase 2): Đăng nhập Liên kết OAuth2 SSO & Hồ sơ Học thuật Đã Xác thực
1. **OAuth2 / OIDC Single Sign-On (GitHub & Google Edu)**:
   - Tích hợp `spring-boot-starter-oauth2-client` cho phép lập trình viên đăng nhập 1 chạm bằng tài khoản **GitHub** (tự động đồng bộ danh sách Public Repositories lên tab *Dự án* trong Trang cá nhân) hoặc email học thuật **`.edu.vn`**.
2. **Hệ thống Huy hiệu Đóng góp & Bảng Xếp hạng Uy tín Tự động**:
   - Tự động cộng điểm `reputation_points` qua Database Trigger hoặc Spring ApplicationEvent: `+15 XP` khi bài viết được Upvote, `+30 XP` khi câu trả lời Q&A được chọn `✓ Best Answer`, `+50 XP` khi gói MCP `.zip` vượt mốc 100 lượt tải.

## Giai đoạn 3 (Phase 3): Lưu trữ Đám mây S3 / Cloudflare R2 & Buồng Cách ly Quét Mã độc Container
1. **Chuyển dịch Kho Tệp Lớn sang Cloudflare R2 / AWS S3 (Presigned Multipart Upload)**:
   - Với các bộ trọng số mô hình nhỏ (LoRA adapters, Datasets `100 MB – 5 GB`), bổ sung `StorageProvider` interface hỗ trợ tải trực tiếp lên **Cloudflare R2** (miễn phí 10 GB lưu trữ & miễn phí 100% băng thông tải ra Egress!) trong khi vẫn giữ bảng `media_assets` (`BYTEA`) cho ảnh đại diện và ảnh bìa tốc độ cao.
2. **Buồng Quét Mã độc Đa tầng (ClamAV Daemon + YARA Rules)**:
   - Bổ sung container `orca-av-scanner` chạy bất đồng bộ qua hàng đợi sự kiện để quét chữ ký virus sâu bên trong các tệp nhị phân đính kèm trước khi chuyển trạng thái từ `PENDING` sang `APPROVED`.

## Giai đoạn 4 (Phase 4): Phòng Học Nhóm Trực tuyến WebRTC & Triển khai Cụm Kubernetes
1. **Phòng Thảo luận Âm thanh & Chia sẻ Màn hình Code (WebRTC / LiveKit)**:
   - Nâng cấp 4 Group Cộng đồng trong **ORCA Messenger** thêm nút *Vào Phòng Code Chung* hỗ trợ chia sẻ màn hình debug trực tiếp và đồng bộ đồng hồ Pomodoro nhóm.
2. **Mở rộng Ngang (Horizontal Scaling) với Redis Pub/Sub & Stomp Broker Relay**:
   - Khi chạy nhiều bản sao `orca-backend` phía sau Load Balancer, thay Simple In-Memory STOMP Broker bằng **RabbitMQ STOMP Relay** hoặc **Redis Streams** để đồng bộ tin nhắn tức thì giữa mọi node máy chủ.

## Mẫu Migration Mở rộng Chuẩn bị Sẵn (`V3__future_oauth_and_rag_hooks.sql`)
```sql
-- Tệp mẫu sẵn sàng đặt vào database/migrations/ khi triển khai Phase 1 & Phase 2
CREATE TABLE IF NOT EXISTS user_oauth_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(24) NOT NULL CHECK (provider IN ('GITHUB', 'GOOGLE')),
    provider_subject_id VARCHAR(128) NOT NULL,
    access_token_encrypted TEXT,
    linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_subject_id)
);
```
