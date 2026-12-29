-- =============================================================================
-- ORCA TECHNOLOGY GROUP - V1 PRODUCTION SCHEMA (32 TABLES · 3NF + GIN FTS)
-- Synchronized 100% with Spring Boot 3.3.5 (Java 21) & Orca-Platform.html UI
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 1: IDENTITY, RBAC, LIQUID/VUE GLASS PREFERENCES & AUDIT (7 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id SMALLSERIAL PRIMARY KEY,
    code VARCHAR(32) UNIQUE NOT NULL, -- ROLE_ADMIN, ROLE_MODERATOR, ROLE_MEMBER
    description VARCHAR(160) NOT NULL
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(40) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(120) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id SMALLINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    cover_banner_url TEXT,
    cover_gradient VARCHAR(120) NOT NULL DEFAULT 'from-cyan-500 via-sky-600 to-indigo-700',
    headline VARCHAR(180) NOT NULL DEFAULT 'AI & Software Builder',
    badge_title VARCHAR(60) NOT NULL DEFAULT 'Member',
    status_text VARCHAR(160),
    organization VARCHAR(160),
    location VARCHAR(120),
    skills_text VARCHAR(320),
    github_url VARCHAR(255),
    website_url VARCHAR(255),
    reputation_points INTEGER NOT NULL DEFAULT 0,
    preferred_locale VARCHAR(8) NOT NULL DEFAULT 'vi',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    bio TEXT
);

CREATE TABLE user_ui_preferences (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    theme_mode VARCHAR(12) NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('dark', 'light')),
    locale VARCHAR(8) NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi', 'en')),
    ultra_wide BOOLEAN NOT NULL DEFAULT TRUE,
    city_code VARCHAR(32) NOT NULL DEFAULT 'quynhon',
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    liquid_glass_json JSONB NOT NULL DEFAULT '{"palette":"cyan","opacityPct":22,"blurPx":28,"refractionPx":28,"dispersionPct":65,"bubbleEnabled":true,"bubblePowerPct":100,"dropletCursor":false}'::jsonb,
    vue_glass_json JSONB NOT NULL DEFAULT '{"enabled":true,"bendMode":"bezel","waveMode":"oklab","wavePalette":"ocean","tempo":"default","rubberPull":true,"thinkingOrbs":true,"heroLens":false}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_code VARCHAR(64) NOT NULL,
    entity_type VARCHAR(48) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 2: BILINGUAL AI KNOWLEDGE, OPEN SOURCE LINKS & DB MEDIA (7 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(64) UNIQUE NOT NULL,
    name_vi VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(64) UNIQUE NOT NULL,
    display_name VARCHAR(64) NOT NULL
);

CREATE TABLE media_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    original_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(80) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/ogg')),
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 104857600),
    sha256_checksum VARCHAR(64) NOT NULL,
    binary_data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    slug VARCHAR(220) UNIQUE NOT NULL,
    post_type VARCHAR(32) NOT NULL CHECK (post_type IN ('FOUNDATION_GUIDE', 'AI_NEWS', 'ACADEMIC_LECTURE', 'ENGINEERING_DEEP_DIVE', 'OPEN_SOURCE_PROJECT', 'WEB_TECH_SHARE', 'GENERAL_DISCUSSION')),
    audience_tier VARCHAR(24) NOT NULL DEFAULT 'GENERAL' CHECK (audience_tier IN ('GENERAL', 'STUDENT', 'APPLIED', 'ENGINEER')),
    is_admin_foundation BOOLEAN NOT NULL DEFAULT FALSE,
    title VARCHAR(260) NOT NULL,
    title_en VARCHAR(260),
    summary TEXT NOT NULL,
    summary_en TEXT,
    content_markdown TEXT NOT NULL,
    content_markdown_en TEXT,
    cover_media_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
    cover_image_url TEXT,
    cover_caption_vi VARCHAR(300),
    cover_caption_en VARCHAR(300),
    shared_url TEXT,
    topic_tags TEXT[] NOT NULL DEFAULT '{}',
    mod_badge VARCHAR(80) NOT NULL DEFAULT 'PostgreSQL 3NF Verified',
    toc_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    reading_time_minutes SMALLINT NOT NULL DEFAULT 5 CHECK (reading_time_minutes >= 1),
    view_count INTEGER NOT NULL DEFAULT 0,
    reaction_count INTEGER NOT NULL DEFAULT 0,
    comment_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(24) NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED')),
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(title_en, '')), 'A') ||
        setweight(to_tsvector('simple', coalesce(summary, '') || ' ' || coalesce(summary_en, '')), 'B') ||
        setweight(to_tsvector('simple', coalesce(content_markdown, '')), 'C')
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE post_tags (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES post_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE post_reactions (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(16) NOT NULL DEFAULT 'UPVOTE' CHECK (reaction_type IN ('UPVOTE', 'INSIGHTFUL', 'FIRE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, user_id)
);

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 3: 3-LAYER AI RESOURCE HUB, ZIP VAULT & MODERATION (4 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE ai_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    linked_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    resource_type VARCHAR(24) NOT NULL CHECK (resource_type IN ('PROMPT', 'PLUGIN', 'MCP_SERVER', 'AGENT_HARNESS', 'GENERAL_PACKAGE')),
    supported_platforms TEXT[] NOT NULL DEFAULT '{}',
    title VARCHAR(240) NOT NULL,
    description TEXT NOT NULL,
    current_version VARCHAR(32) NOT NULL DEFAULT 'v1.0.0',
    forked_from_id UUID REFERENCES ai_resources(id) ON DELETE SET NULL,
    copy_count INTEGER NOT NULL DEFAULT 0,
    download_count INTEGER NOT NULL DEFAULT 0,
    fork_count INTEGER NOT NULL DEFAULT 0,
    moderation_status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (moderation_status IN ('PENDING', 'APPROVED', 'FLAGGED', 'REJECTED')),
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('simple', coalesce(description, '')), 'B')
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resource_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES ai_resources(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    version_number VARCHAR(32) NOT NULL,
    changelog TEXT NOT NULL,
    inline_snippet TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (resource_id, version_number)
);

CREATE TABLE resource_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_version_id UUID NOT NULL REFERENCES resource_versions(id) ON DELETE CASCADE,
    original_filename VARCHAR(255) NOT NULL,
    storage_path TEXT NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 104857600), -- Max 100 MB
    sha256_checksum VARCHAR(64) NOT NULL,
    zip_entries_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    magic_bytes_valid BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE moderation_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES ai_resources(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    layer1_file_guard_passed BOOLEAN NOT NULL,
    layer2_ai_engine VARCHAR(48) NOT NULL,
    layer2_risk_score NUMERIC(4,3) NOT NULL DEFAULT 0.000,
    decision VARCHAR(24) NOT NULL CHECK (decision IN ('APPROVED', 'FLAGGED', 'REJECTED')),
    review_notes TEXT NOT NULL,
    reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 4: DEDICATED Q&A FORUM & BOOKMARKS / STUDY NOTES (4 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE qa_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    related_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    category_tag VARCHAR(64) NOT NULL DEFAULT 'Full-Stack & AI',
    title VARCHAR(260) NOT NULL,
    title_en VARCHAR(260),
    body_markdown TEXT NOT NULL,
    body_markdown_en TEXT,
    tags_array TEXT[] NOT NULL DEFAULT '{}',
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    answers_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE qa_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES qa_questions(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body_markdown TEXT NOT NULL,
    body_markdown_en TEXT,
    is_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    vote_score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE qa_votes (
    answer_id UUID NOT NULL REFERENCES qa_answers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vote_value SMALLINT NOT NULL CHECK (vote_value IN (-1, 1)),
    voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (answer_id, user_id)
);

CREATE TABLE saved_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    resource_id UUID REFERENCES ai_resources(id) ON DELETE CASCADE,
    is_bookmarked BOOLEAN NOT NULL DEFAULT TRUE,
    reading_progress_pct SMALLINT NOT NULL DEFAULT 0 CHECK (reading_progress_pct BETWEEN 0 AND 100),
    personal_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_bookmark_target CHECK (post_id IS NOT NULL OR resource_id IS NOT NULL),
    UNIQUE (user_id, post_id),
    UNIQUE (user_id, resource_id)
);

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 5: ORCA MESSENGER (FRIENDS, ROOMS, MESSAGES, POLLS) (7 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'BLOCKED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (requester_id, addressee_id),
    CHECK (requester_id <> addressee_id)
);

CREATE TABLE chat_rooms (
    is_community BOOLEAN NOT NULL DEFAULT FALSE,
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_type VARCHAR(16) NOT NULL CHECK (room_type IN ('DIRECT', 'GROUP')),
    name VARCHAR(120),
    name_en VARCHAR(120),
    topic VARCHAR(260),
    topic_en VARCHAR(260),
    icon_code VARCHAR(4) DEFAULT 'OR',
    avatar_gradient VARCHAR(80) NOT NULL DEFAULT 'from-sky-400 via-blue-500 to-indigo-600',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_room_members (
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role VARCHAR(16) NOT NULL DEFAULT 'MEMBER' CHECK (member_role IN ('OWNER', 'MODERATOR', 'MEMBER')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (room_id, user_id)
);

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    content TEXT NOT NULL DEFAULT '',
    reply_to_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
    attached_mcp_resource_id UUID REFERENCES ai_resources(id) ON DELETE SET NULL,
    origin_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    search_vector TSVECTOR GENERATED ALWAYS AS (
        to_tsvector('simple', coalesce(content, ''))
    ) STORED,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_polls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    message_id UUID UNIQUE NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    question VARCHAR(260) NOT NULL,
    allow_multiple BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_poll_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id UUID NOT NULL REFERENCES chat_polls(id) ON DELETE CASCADE,
    option_label VARCHAR(160) NOT NULL,
    display_order SMALLINT NOT NULL DEFAULT 0,
    vote_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE chat_poll_votes (
    poll_id UUID NOT NULL REFERENCES chat_polls(id) ON DELETE CASCADE,
    option_id UUID NOT NULL REFERENCES chat_poll_options(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (option_id, user_id)
);

-- -----------------------------------------------------------------------------
-- SUBSYSTEM 6: ORCA BUILDER UTILITIES (AI COPILOT, PROMPT LAB, FOCUS) (3 TABLES)
-- -----------------------------------------------------------------------------
CREATE TABLE copilot_analysis_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    analysis_mode VARCHAR(24) NOT NULL CHECK (analysis_mode IN ('SUMMARY', 'EXPLAIN', 'SECURITY', 'CUSTOM')),
    prompt_query TEXT,
    response_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE skill_prompt_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    target_agent VARCHAR(40) NOT NULL,
    topic VARCHAR(200) NOT NULL,
    compiled_prompt TEXT NOT NULL,
    copy_count INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE focus_timer_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    related_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    duration_minutes SMALLINT NOT NULL CHECK (duration_minutes IN (25, 50)),
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- -----------------------------------------------------------------------------
-- PERFORMANCE, FOREIGN KEY & GIN FULL-TEXT SEARCH INDEXES (12 INDEXES)
-- -----------------------------------------------------------------------------
CREATE INDEX idx_posts_foundation_chron ON posts (is_admin_foundation DESC, created_at ASC);
CREATE INDEX idx_posts_category_status ON posts (category_id, status, created_at DESC);
CREATE INDEX idx_posts_fts_gin ON posts USING GIN (search_vector);
CREATE INDEX idx_post_comments_post_time ON post_comments (post_id, created_at ASC);
CREATE INDEX idx_ai_resources_fts_gin ON ai_resources USING GIN (search_vector);
CREATE INDEX idx_ai_resources_mod_status ON ai_resources (moderation_status, resource_type);
CREATE INDEX idx_qa_questions_resolved_time ON qa_questions (is_resolved, created_at DESC);
CREATE INDEX idx_saved_bookmarks_user ON saved_bookmarks (user_id, is_bookmarked);
CREATE INDEX idx_chat_messages_room_time ON chat_messages (room_id, sent_at ASC);
CREATE INDEX idx_chat_messages_pinned ON chat_messages (room_id) WHERE is_pinned = TRUE;
CREATE INDEX idx_chat_messages_fts_gin ON chat_messages USING GIN (search_vector);
CREATE INDEX idx_copilot_logs_post_mode ON copilot_analysis_logs (post_id, analysis_mode, created_at DESC);
