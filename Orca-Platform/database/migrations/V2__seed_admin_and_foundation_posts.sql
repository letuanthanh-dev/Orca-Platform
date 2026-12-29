-- =============================================================================
-- KHỞI TẠO DỮ LIỆU NỀN TẢNG CHUẨN SONG NGỮ (VI ↔ EN) KHỚP 100% ORCA-PLATFORM.HTML
-- =============================================================================

INSERT INTO roles (id, code, description) VALUES
  (1, 'ROLE_ADMIN', 'Quản trị viên hệ thống ORCA TECHNOLOGY GROUP'),
  (2, 'ROLE_MODERATOR', 'Kiểm duyệt viên học thuật và an toàn gói tài nguyên'),
  (3, 'ROLE_MEMBER', 'Thành viên cộng đồng đăng ký chính thức');

INSERT INTO categories (id, slug, name_vi, name_en, sort_order) VALUES
  (1, 'nen-tang-orca', 'Kiến thức Nền tảng ORCA', 'ORCA Foundation Guides', 1),
  (2, 'tin-tuc-cong-nghe', 'Tin tức & Xu hướng AI', 'AI News & Trends', 2),
  (3, 'kho-mcp-tai-nguyen', 'Cấu hình & Server MCP', 'MCP Servers & Configs', 3),
  (4, 'khoa-hoc-may-tinh', 'Bài giảng & Học thuật', 'Academic Articles', 4),
  (5, 'du-an-open-source', 'Dự án Phần mềm & Open Source', 'Software & Open Source', 5),
  (6, 'chia-se-web-cong-nghe', 'Chia sẻ Web, Link & Công nghệ', 'Web, Links & Tech Share', 6),
  (7, 'bai-dang-khac', 'Bài đăng khác & Thảo luận', 'General & Other Posts', 7);

INSERT INTO tags (id, slug, display_name) VALUES
  (1, 'orca-foundation', '#ORCA-Foundation'),
  (2, 'agents-md', '#AGENTS.md'),
  (3, 'self-attention', '#Self-Attention'),
  (4, 'mcp-postgresql', '#MCP-PostgreSQL'),
  (5, 'skill-prompt', '#Skill-Prompt'),
  (6, 'antigravity', '#Antigravity'),
  (7, 'deepseek', '#DeepSeek'),
  (8, 'webgl2-liquid', '#WebGL2-LiquidGlass');

-- 1. Khởi tạo quản trị viên một lần từ biến môi trường.
INSERT INTO users (id, username, email, password_hash, is_active, created_at, updated_at) VALUES (
  '00000000-0000-4000-8000-000000000001',
  'orca_admin',
  'admin@orcatech.vn',
  '!bootstrap',
  TRUE,
  '2026-12-01T08:00:00+07:00',
  '2026-12-01T08:00:00+07:00'
);

INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 1, '2026-12-01T08:00:00+07:00'),
  ('00000000-0000-4000-8000-000000000001', 2, '2026-12-01T08:00:00+07:00');

INSERT INTO user_profiles (
  user_id, full_name, cover_gradient, headline, badge_title, status_text,
  organization, location, skills_text, github_url, website_url,
  reputation_points, preferred_locale, timezone, bio
) VALUES (
  '00000000-0000-4000-8000-000000000001',
  'Ban Quản trị ORCA',
  'from-amber-500 via-orange-600 to-rose-700',
  'System Architect · ORCA TECHNOLOGY GROUP',
  'QUẢN TRỊ VIÊN · ADMIN',
  'Đang điều phối Kho Tri thức & Kiểm duyệt An toàn 3 tầng',
  'ORCA Technology Group',
  'Quy Nhơn, Việt Nam',
  'System Architecture, AI Agents, Security Moderation, PostgreSQL 16',
  'https://github.com/orcatech-vn',
  'https://orcatech.vn',
  3200,
  'vi',
  'Asia/Ho_Chi_Minh',
  'Tài khoản Quản trị viên chính thức điều phối bài viết nền tảng (ORCA Official), kiểm duyệt an toàn gói tài nguyên và vận hành cộng đồng ORCA.'
);

INSERT INTO user_ui_preferences (user_id, theme_mode, locale, ultra_wide, city_code, timezone) VALUES (
  '00000000-0000-4000-8000-000000000001',
  'dark',
  'vi',
  TRUE,
  'quynhon',
  'Asia/Ho_Chi_Minh'
);

-- 2. Bài viết Nền tảng #1 (Multi-Agent AGENTS.md Orchestration — Song ngữ VI/EN)
INSERT INTO posts (
  id, author_id, category_id, slug, post_type, audience_tier, is_admin_foundation,
  title, title_en, summary, summary_en, content_markdown, content_markdown_en,
  cover_caption_vi, cover_caption_en, topic_tags, mod_badge,
  toc_json, reading_time_minutes, reaction_count, status, created_at, updated_at
) VALUES (
  '10000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  2,
  'tieu-diem-agent-harness-chuan-hoa-tep-agents-md',
  'FOUNDATION_GUIDE',
  'APPLIED',
  TRUE,
  'Tiêu điểm Agent Harness: Chuẩn hóa tệp AGENTS.md giúp đội ngũ lập trình giảm 40% lỗi sửa nhầm kiến trúc khi dùng đa AI Agent',
  'Agent Harness Spotlight: Standardized AGENTS.md Cuts Multi-Agent Architecture Drift by 40%',
  'Khi kết hợp cùng lúc Claude, Codex, Gemini và Antigravity trên một dự án lớn, vấn đề đau đầu nhất là mỗi Agent tự suy diễn một quy ước thư mục khác nhau. Bài viết này phân tích cấu trúc 4 phần của một tệp AGENTS.md chuẩn thực chiến: ranh giới Monorepo, quy tắc kiểm thử bắt buộc, chuẩn đặt tên API và danh sách các vùng mã nhạy cảm không được tự ý ghi đè.',
  'When running Claude, Codex, Gemini, and Antigravity side-by-side on a production repository, unaligned folder conventions quickly cause regressions. This briefing breaks down the 4-part AGENTS.md contract—monorepo boundaries, mandatory test gates, API naming rules, and protected modules—that keeps every AI agent aligned.',
  '## 01. Bối cảnh & Xung đột khi dùng đa Agent
Khi kết hợp cùng lúc Claude, Codex, Gemini và Antigravity trên một dự án lớn, việc thiếu một bản quy ước chung ngay tại gốc dự án khiến mỗi Agent tự suy diễn kiến trúc khác nhau và dẫn tới xung đột ngầm rất khó phát hiện.

## 02. Cấu trúc 4 phần của tệp AGENTS.md chuẩn
Một tệp AGENTS.md hiệu quả khóa chặt 4 hợp đồng kỹ thuật: (1) Ranh giới thư mục Monorepo, (2) Lệnh kiểm thử và kiểm tra kiểu dữ liệu bắt buộc chạy trước khi hoàn tất, (3) Quy ước chia sẻ kiểu dữ liệu TypeScript/Java DTO chung, và (4) Các module bảo mật nhạy cảm không được phép tự ý sửa đổi.

## 03. Tối ưu ngữ cảnh & Chuẩn kiểm duyệt 3 tầng ORCA
Giữ hợp đồng kiến trúc súc tích dưới 250 dòng và kết hợp quy trình kiểm duyệt 3 tầng cho mọi gói tài nguyên .zip tối đa 100 MB (Magic Bytes 0x504B0304, AI Safety Adapter và Hàng đợi Admin).',
  '## 01. Context & Multi-Agent Friction
Without a single source of truth at the repository root, concurrent AI coding agents introduce conflicting query layers and folder structures across pull requests.

## 02. The 4-Part AGENTS.md Blueprint
A production-grade AGENTS.md defines four non-negotiable contracts: Monorepo directory ownership, mandatory verification commands, shared DTO boundaries, and protected security modules.

## 03. Context Optimization & 3-Layer ORCA Moderation
Keep root instructions concise under 250 lines while enforcing 3-layer moderation on every 100 MB .zip package (0x504B0304 Magic Bytes, AI Safety Adapter, and Admin Review Queue).',
  'Sơ đồ điều phối Đa AI Agent (Antigravity · Claude · Gemini · Codex) qua hợp đồng kiến trúc AGENTS.md',
  'Multi-Agent Orchestration Topology synchronized via standardized AGENTS.md contract',
  ARRAY['Antigravity', 'Claude', 'Gemini', 'Codex', 'DeepSeek'],
  'Gemini Flash Verified',
  '[{"id":"sec-01","num":"01","title":"Bối cảnh & Xung đột khi dùng đa Agent"},{"id":"sec-02","num":"02","title":"Cấu trúc 4 phần của tệp AGENTS.md chuẩn"},{"id":"sec-03","num":"03","title":"Tối ưu ngữ cảnh & Chuẩn kiểm duyệt 3 tầng ORCA"}]'::jsonb,
  4,
  264,
  'PUBLISHED',
  '2026-12-01T08:05:00+07:00',
  '2026-12-01T08:05:00+07:00'
);

-- 3. Bài viết Nền tảng #2 (Self-Attention & KV-Cache + YouTube 3Blue1Brown — Song ngữ VI/EN)
INSERT INTO posts (
  id, author_id, category_id, slug, post_type, audience_tier, is_admin_foundation,
  title, title_en, summary, summary_en, content_markdown, content_markdown_en,
  cover_caption_vi, cover_caption_en, shared_url, topic_tags, mod_badge,
  toc_json, reading_time_minutes, reaction_count, status, created_at, updated_at
) VALUES (
  '10000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  4,
  'bai-giang-truc-quan-co-che-self-attention-va-bo-nho-dem-kv-cache',
  'ACADEMIC_LECTURE',
  'STUDENT',
  TRUE,
  'Bài giảng trực quan: Cơ chế Self-Attention & Bộ nhớ đệm KV-Cache hoạt động ra sao bên trong các mô hình ngôn ngữ lớn?',
  'Visual Lecture: How Self-Attention & KV-Cache Actually Work Inside Large Language Models',
  'Dành cho học sinh, sinh viên muốn hiểu bản chất toán học đằng sau ChatGPT, Claude và Gemini thay vì chỉ gọi API. Chúng ta sẽ đi từng bước qua phép nhân ma trận Query – Key – Value, lý do phải chia cho căn bậc hai chiều vector và cách KV-Cache tránh tính toán lặp lại ở mỗi bước sinh từ mới, kèm 35 dòng code NumPy thuần.',
  'Written for students who want true mathematical intuition behind modern LLMs instead of treating APIs as black boxes. We walk step-by-step through Query-Key-Value projections, scaled dot-product normalization, and how KV-Cache eliminates redundant matrix multiplications during autoregressive decoding.',
  '## 01. Trực giác Toán học về Query, Key và Value
Hãy hình dung Query (Q) là câu hỏi tìm kiếm của từ hiện tại, Key (K) là nhãn nhận diện của từng từ đứng trước, còn Value (V) là thông tin ngữ nghĩa được trích xuất sau khi nhân trọng số chú ý qua hàm Softmax.

Video bài giảng trực quan: https://www.youtube.com/watch?v=KJtZARuO3JY

## 02. Tại sao phải chia cho căn bậc hai của d_k?
Khi số chiều không gian vector d_k lớn (ví dụ 64 hoặc 128), tích vô hướng Q·K^T dễ phình to khiến hàm Softmax rơi vào vùng bão hòa có đạo hàm gần bằng 0. Phép chia cho căn bậc hai của d_k giữ phương sai ổn định quanh mức 1.

## 03. Cơ chế KV-Cache giảm độ phức tạp xuống O(T)
Khi mô hình sinh từng từ tiếp theo, ma trận Key và Value của các từ phía trước hoàn toàn không đổi. Việc lưu sẵn K và V vào bộ nhớ đệm giúp giảm khối lượng phép nhân từ bậc hai O(T^2) xuống tuyến tính O(T) ở mỗi bước.',
  '## 01. Mathematical Intuition Behind Query, Key & Value
Think of Query (Q) as what the current token is looking for, Key (K) as the index label advertised by every past token, and Value (V) as the semantic payload retrieved once attention weights are normalized.

Visual Lecture Video: https://www.youtube.com/watch?v=KJtZARuO3JY

## 02. Why Scale by Square Root of d_k?
When vector dimension d_k grows large, raw dot products push softmax into saturation zones with vanishing gradients. Dividing by sqrt(d_k) stabilizes variance near 1.0.

## 03. How KV-Cache Accelerates Autoregressive Generation
Caching past Key and Value tensors eliminates quadratic O(T^2) matrix recomputation and reduces per-token decoding complexity to linear O(T).',
  'Mô phỏng không gian 3D ma trận trọng số Self-Attention (Q · K · V) và các khối bộ nhớ đệm KV-Cache',
  '3D Visualization of Transformer Self-Attention Weight Matrices and KV-Cache Memory Blocks',
  'https://www.youtube.com/watch?v=KJtZARuO3JY',
  ARRAY['Gemini', 'DeepSeek'],
  'Academic Verified',
  '[{"id":"sec-01","num":"01","title":"Trực giác Toán học về Query, Key và Value"},{"id":"sec-02","num":"02","title":"Tại sao phải chia cho căn bậc hai của d_k?"},{"id":"sec-03","num":"03","title":"Cơ chế KV-Cache giảm độ phức tạp xuống O(T)"}]'::jsonb,
  7,
  318,
  'PUBLISHED',
  '2026-12-01T08:10:00+07:00',
  '2026-12-01T08:10:00+07:00'
);

-- 4. Bài viết Nền tảng #3 (PostgreSQL 16 Read-Only MCP Server + YouTube Anthropic MCP — Song ngữ VI/EN)
INSERT INTO posts (
  id, author_id, category_id, slug, post_type, audience_tier, is_admin_foundation,
  title, title_en, summary, summary_en, content_markdown, content_markdown_en,
  cover_caption_vi, cover_caption_en, shared_url, topic_tags, mod_badge,
  toc_json, reading_time_minutes, reaction_count, status, created_at, updated_at
) VALUES (
  '10000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000001',
  3,
  'cam-nang-ket-noi-mcp-server-che-do-read-only-an-toan-cho-postgresql',
  'FOUNDATION_GUIDE',
  'ENGINEER',
  TRUE,
  'Chia sẻ Bộ MCP Server kết nối PostgreSQL 16 chế độ Read-Only an toàn tuyệt đối cho Antigravity & Claude Desktop',
  'Production-Safe Read-Only PostgreSQL 16 MCP Server & Schema Inspector for Antigravity & Claude',
  'Hướng dẫn triển khai MCP Server cho phép AI Agent tự động tra cứu cấu trúc bảng 3NF, khóa ngoại và chạy câu lệnh phân tích dữ liệu trên cơ sở dữ liệu thật nhưng bị khóa cứng quyền ghi ở tầng Transaction và giới hạn thời gian truy vấn tối đa 5 giây.',
  'Step-by-step guide and starter package for giving AI Coding Agents live PostgreSQL 3NF schema visibility while enforcing strict read-only database transactions and a 5-second query timeout.',
  '## 01. Kiến trúc Cổng giao tiếp Model Context Protocol (MCP)
Giao thức MCP chuẩn hóa lớp kết nối giữa Antigravity, Claude và Codex với hệ quản trị cơ sở dữ liệu PostgreSQL 16, cho phép tra cứu tức thì toàn bộ lược đồ 32 bảng 3NF.

Video kiến trúc chuẩn MCP: https://www.youtube.com/watch?v=CQywdSdi5iA

## 02. Khóa cứng Quyền Ghi ở Tầng Transaction & Timeout 5000ms
Mọi truy vấn đều được bọc trong phiên giao dịch chỉ đọc (BEGIN READ ONLY) kết hợp SET LOCAL statement_timeout = 5000ms nhằm bảo vệ tuyệt đối toàn vẹn dữ liệu sản xuất.

## 03. Lịch sử Phiên bản v1.0 / v2.0 & Kiểm chứng Mã băm SHA-256
Bạn có thể chuyển đổi giữa cấu hình v1.0 và v2.0, sao chép nhanh cấu hình 1 chạm, tạo nhánh Fork cải tiến hoặc tải gói nén .zip đã xác thực SHA-256 ngay bên dưới.',
  '## 01. Model Context Protocol (MCP) Gateway Architecture
MCP standardizes how Antigravity, Claude, and Codex inspect live PostgreSQL 16 3NF schemas and foreign-key relationships safely.

MCP Engineering Deep Dive: https://www.youtube.com/watch?v=CQywdSdi5iA

## 02. Transaction-Level Read-Only Lock & 5000ms Statement Timeout
Every tool query executes inside BEGIN READ ONLY with SET LOCAL statement_timeout = 5000ms to prevent accidental mutations or expensive blocking scans.

## 03. Interactive v1.0 / v2.0 Releases & SHA-256 Checksum Verification
Switch between v1.0 and v2.0 snippets, copy in one click, fork a custom branch, or download the SHA-256 verified .zip bundle below.',
  'Kiến trúc Lõi PostgreSQL Read-Only được bảo vệ trong buồng cách ly giao dịch MCP Server (Timeout 5000ms)',
  'PostgreSQL Read-Only Core inside isolated MCP Transaction Security Vault (5000ms Timeout)',
  'https://www.youtube.com/watch?v=CQywdSdi5iA',
  ARRAY['Antigravity', 'Claude', 'Codex'],
  'Gemini Flash Verified',
  '[{"id":"sec-01","num":"01","title":"Kiến trúc Cổng giao tiếp Model Context Protocol (MCP)"},{"id":"sec-02","num":"02","title":"Khóa cứng Quyền Ghi ở Tầng Transaction & Timeout 5000ms"},{"id":"sec-03","num":"03","title":"Lịch sử Phiên bản v1.0 / v2.0 & Kiểm chứng Mã băm SHA-256"}]'::jsonb,
  5,
  195,
  'PUBLISHED',
  '2026-12-01T08:15:00+07:00',
  '2026-12-01T08:15:00+07:00'
);

INSERT INTO post_tags (post_id, tag_id) VALUES
  ('10000000-0000-4000-8000-000000000001', 1),
  ('10000000-0000-4000-8000-000000000001', 2),
  ('10000000-0000-4000-8000-000000000002', 1),
  ('10000000-0000-4000-8000-000000000002', 3),
  ('10000000-0000-4000-8000-000000000003', 4),
  ('10000000-0000-4000-8000-000000000003', 6);

-- 5. Gói Tài nguyên NumPy Self-Attention gắn với Bài #2
INSERT INTO ai_resources (
  id, owner_id, linked_post_id, slug, resource_type, supported_platforms,
  title, description, current_version, copy_count, fork_count, moderation_status, created_at, updated_at
) VALUES (
  '20000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  'attention-numpy-lab',
  'PROMPT',
  ARRAY['Gemini', 'DeepSeek'],
  'Self-Attention & KV-Cache Pure NumPy Lab',
  'Bản học liệu chuẩn cài đặt phép chiếu Q-K-V và chuẩn hóa Softmax ổn định số học bằng NumPy thuần.',
  'v1.0',
  164,
  19,
  'APPROVED',
  '2026-12-01T08:11:00+07:00',
  '2026-12-01T08:11:00+07:00'
);

INSERT INTO resource_versions (
  id, resource_id, author_id, version_number, changelog, inline_snippet, created_at
) VALUES (
  '21000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  'v1.0',
  'Bản học liệu chuẩn kèm code minh họa NumPy',
  'import numpy as np

def scaled_dot_attention(Q, K, V):
    d_k = Q.shape[-1]
    scores = (Q @ K.swapaxes(-2, -1)) / np.sqrt(d_k)
    weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
    weights /= weights.sum(axis=-1, keepdims=True)
    return weights @ V',
  '2026-12-01T08:11:00+07:00'
);

-- 6. Gói Tài nguyên MCP PostgreSQL Read-Only (v2.0 + v1.0) gắn với Bài #3
INSERT INTO ai_resources (
  id, owner_id, linked_post_id, slug, resource_type, supported_platforms,
  title, description, current_version, copy_count, fork_count, moderation_status, created_at, updated_at
) VALUES (
  '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000003',
  'orca-pg-readonly-mcp-v2',
  'MCP_SERVER',
  ARRAY['Antigravity', 'Claude', 'Codex'],
  'ORCA PostgreSQL 16 Read-Only MCP Server Blueprint',
  'Cấu hình MCP Server chuẩn hỗ trợ truy vấn lược đồ PostgreSQL 3NF ở chế độ chỉ đọc an toàn với ngưỡng timeout 5000ms.',
  'v2.0',
  218,
  34,
  'APPROVED',
  '2026-12-01T08:16:00+07:00',
  '2026-12-01T08:16:00+07:00'
);

INSERT INTO resource_versions (
  id, resource_id, author_id, version_number, changelog, inline_snippet, created_at
) VALUES
(
  '21000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'v1.0',
  'Bản phát hành đầu tiên kết nối schema public',
  '{
  "mcpServers": {
    "orca-postgres-ro": {
      "command": "npx",
      "args": ["-y", "@orca-hub/pg-mcp-ro"]
    }
  }
}',
  '2026-12-01T08:16:00+07:00'
),
(
  '21000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'v2.0',
  'Bổ sung timeout 5s và khóa quyền ghi cấp Transaction',
  '{
  "mcpServers": {
    "orca-postgres-ro": {
      "command": "npx",
      "args": ["-y", "@orca-hub/pg-mcp-ro", "--timeout=5000"],
      "env": { "PG_READONLY_MODE": "strict" }
    }
  }
}',
  '2026-12-01T08:18:00+07:00'
);

-- 7. Khởi tạo đầy đủ 4 Group Cộng đồng ORCA Messenger khớp 100% Orca-Platform.html
INSERT INTO chat_rooms (id, room_type, name, name_en, topic, topic_en, icon_code, avatar_gradient, created_by, created_at) VALUES
(
  '30000000-0000-4000-8000-000000000001',
  'GROUP',
  'Cộng đồng Antigravity & MCP Việt Nam',
  'Antigravity & MCP Builders Community',
  'Chia sẻ cấu hình MCP Server, AGENTS.md và workflow tự động hóa đa Agent.',
  'Share MCP Server configs, AGENTS.md blueprints, and multi-agent workflows.',
  'MC',
  'from-sky-400 via-blue-500 to-indigo-600',
  '00000000-0000-4000-8000-000000000001',
  '2026-12-01T08:20:00+07:00'
),
(
  '30000000-0000-4000-8000-000000000002',
  'GROUP',
  'Group Học thuật AI & Toán LLM (Sinh viên)',
  'Academic AI & LLM Math Study Group',
  'Giải đáp Đại số tuyến tính, Self-Attention, PyTorch/NumPy và đồ án tốt nghiệp.',
  'Peer study group for Linear Algebra, Self-Attention, NumPy labs, and CS theses.',
  'AI',
  'from-emerald-400 to-teal-600',
  '00000000-0000-4000-8000-000000000001',
  '2026-12-01T08:21:00+07:00'
),
(
  '30000000-0000-4000-8000-000000000003',
  'GROUP',
  'Hội Skill Prompt · Claude · Gemini · GPT',
  'Skill Prompt Architects · Claude · Gemini · GPT',
  'Thư viện Prompt thực chiến cho PM, Lập trình viên và Nghiên cứu viên.',
  'Battle-tested Skill Prompts for Product Managers, Engineers, and Researchers.',
  'PR',
  'from-violet-500 to-fuchsia-600',
  '00000000-0000-4000-8000-000000000001',
  '2026-12-01T08:22:00+07:00'
),
(
  '30000000-0000-4000-8000-000000000004',
  'GROUP',
  'Kênh DeepSeek & Open-Weight Agents',
  'DeepSeek & Open-Weight Agents Channel',
  'Tối ưu suy luận cục bộ, tinh chỉnh mô hình mở và đánh giá benchmark.',
  'Local inference tuning, open-weight reasoning models, and benchmarks.',
  'DS',
  'from-amber-400 to-orange-600',
  '00000000-0000-4000-8000-000000000001',
  '2026-12-01T08:23:00+07:00'
);

UPDATE chat_rooms SET is_community = TRUE WHERE room_type = 'GROUP';

INSERT INTO chat_room_members (room_id, user_id, member_role, joined_at) VALUES
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'OWNER', '2026-12-01T08:20:00+07:00'),
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'OWNER', '2026-12-01T08:21:00+07:00'),
  ('30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'OWNER', '2026-12-01T08:22:00+07:00'),
  ('30000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'OWNER', '2026-12-01T08:23:00+07:00');

INSERT INTO chat_messages (id, room_id, sender_id, content, attached_mcp_resource_id, origin_post_id, is_pinned, sent_at) VALUES
(
  '31000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'Chào mừng các thành viên tham gia Cộng đồng Antigravity & MCP Việt Nam! Mình đã ghim thẻ cấu hình PostgreSQL 16 Read-Only MCP v2.0 kèm mã SHA-256 ở đầu nhóm để anh em Copy nhanh test thử.',
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000003',
  TRUE,
  '2026-12-01T08:25:00+07:00'
),
(
  '31000000-0000-4000-8000-000000000002',
  '30000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  'Tối nay 20:30 nhóm mình cùng thảo luận bài giảng trực quan Self-Attention & cài đặt KV-Cache bằng NumPy thuần nhé các bạn sinh viên!',
  '20000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000002',
  TRUE,
  '2026-12-01T08:26:00+07:00'
),
(
  '31000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000001',
  'Chào mừng thành viên mới! Kho Skill Prompt chuẩn Senior PM & Solution Architect đã được cập nhật song ngữ VI ↔ EN.',
  NULL,
  '10000000-0000-4000-8000-000000000001',
  TRUE,
  '2026-12-01T08:27:00+07:00'
),
(
  '31000000-0000-4000-8000-000000000004',
  '30000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000001',
  'Đã tích hợp cổng DeepSeek Guard vào AI Moderation Adapter 3 tầng, tốc độ phản hồi dưới 400ms.',
  NULL,
  NULL,
  TRUE,
  '2026-12-01T08:28:00+07:00'
);

SELECT setval(pg_get_serial_sequence('roles', 'id'), COALESCE((SELECT MAX(id) FROM roles), 1), true);
SELECT setval(pg_get_serial_sequence('categories', 'id'), COALESCE((SELECT MAX(id) FROM categories), 1), true);
SELECT setval(pg_get_serial_sequence('tags', 'id'), COALESCE((SELECT MAX(id) FROM tags), 1), true);
