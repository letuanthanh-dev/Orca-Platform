#!/usr/bin/env node
/**
 * Kịch bản nạp dữ liệu thực tế song ngữ (VI ↔ EN) chuẩn 32 bảng PostgreSQL 16 (Idempotent — chạy lặp lại an toàn 100%):
 * 1. Nạp 4 ảnh bìa gốc từ ./seed-media/ vào bảng media_assets (BYTEA + SHA-256) và gắn cho 3 bài Nền tảng + các bài Thành viên.
 * 2. Khởi tạo đầy đủ 8 tài khoản thực tế (1 Admin + 7 Thành viên BCrypt + JWT) kèm thông tin Trang cá nhân phong phú.
 * 3. Xuất bản bộ bài viết song ngữ (Skill Prompt Senior PM, GitHub Repo Card, Website Share & Bài giảng Video).
 * 4. Nạp gói .zip hợp lệ (APPROVED + SHA-256) và gói .zip chứa .bat (FLAGGED -> kiểm chứng chặn tải công khai HTTP 403).
 * 5. Khởi tạo 3 luồng thảo luận Sảnh Q&A song ngữ (Vote + Best Answer), 4 Group Cộng đồng + hội thoại 1–1 hai chiều thực tế.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API = process.env.ORCA_API_URL || `http://localhost:${process.env.ORCA_BACKEND_PORT || '8080'}/api/v1`;
const MEDIA_DIR = path.join(__dirname, 'seed-media');
const FIXTURE_DIR = path.resolve(__dirname, '../Orca-Platform/tests/automation/fixtures');

function required(name) {
  if (!process.env[name]) throw new Error('Thiếu biến môi trường ' + name);
  return process.env[name];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForApiReady(maxRetries = 45) {
  for (let i = 1; i <= maxRetries; i++) {
    try {
      const res = await fetch(`${API}/posts`);
      if (res.ok) return;
    } catch {}
    await sleep(2000);
  }
  throw new Error(`Backend API tại ${API} chưa sẵn sàng sau ${maxRetries * 2} giây.`);
}

async function apiJson(endpoint, method = 'GET', token = null, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? (() => { try { return JSON.parse(text); } catch { return text; } })() : null;
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status} on ${method} ${endpoint}: ${JSON.stringify(data)}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function uploadImageToDb(token, filename) {
  const filePath = path.join(MEDIA_DIR, filename);
  const buf = fs.readFileSync(filePath);
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: 'image/jpeg' }), filename);
  const res = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Upload media failed (${filename}): HTTP ${res.status}`);
  return res.json();
}

async function uploadResourceWithZip(token, metadata, zipFilename) {
  const fd = new FormData();
  fd.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  if (zipFilename) {
    const zbuf = fs.readFileSync(path.join(FIXTURE_DIR, zipFilename));
    fd.append('zipArchive', new Blob([zbuf], { type: 'application/zip' }), zipFilename);
  }
  const res = await fetch(`${API}/resources`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  if (!res.ok) throw new Error(`Upload resource failed (${zipFilename}): HTTP ${res.status}`);
  return res.json();
}

async function registerOrLoginAndEnrichProfile(memberSpec) {
  let auth;
  try {
    auth = await apiJson('/auth/register', 'POST', null, {
      username: memberSpec.username,
      email: memberSpec.email,
      password: memberSpec.password,
      fullName: memberSpec.fullName,
      headline: memberSpec.badgeTitle,
    });
  } catch (error) {
    if (error.status !== 400 && error.status !== 409) throw error;
    return apiJson('/auth/login', 'POST', null, {
      identifier: memberSpec.username,
      password: memberSpec.password,
    });
  }
  const enriched = await apiJson('/auth/profile', 'PUT', auth.accessToken, {
    fullName: memberSpec.fullName,
    badgeTitle: memberSpec.badgeTitle,
    headline: memberSpec.badgeTitle,
    statusText: memberSpec.statusText,
    bio: memberSpec.bio,
    organization: memberSpec.organization,
    location: memberSpec.location,
    skillsText: memberSpec.skillsText,
    githubUrl: memberSpec.githubUrl,
    websiteUrl: memberSpec.websiteUrl,
    coverGradient: memberSpec.coverGradient,
  });
  return enriched;
}

async function main() {
  console.log(`[0/5] Kiểm tra kết nối Backend API tại ${API}...`);
  await waitForApiReady();

  console.log('[1/5] Đăng nhập Quản trị viên (orca_admin) và nạp 4 ảnh bìa lên bảng media_assets của PostgreSQL 16...');
  const adminAuth = await apiJson('/auth/login', 'POST', null, {
    identifier: 'orca_admin',
    password: required('ORCA_ADMIN_PASSWORD'),
  });
  const adminToken = adminAuth.accessToken;

  const posts = await apiJson('/posts');
  const foundations = posts.filter(p => p.isAdminFoundation || p.adminFoundation)
    .sort((a, b) => a.id.localeCompare(b.id));
  if (foundations.length < 3) throw new Error('Thiếu dữ liệu nền tảng Flyway V2.');
  const attachCover = async (index, filename) => {
    const post = foundations[index];
    if (post.coverMediaId || post.coverImageUrl?.startsWith('/api/v1/media/')) return;
    const media = await uploadImageToDb(adminToken, filename);
    await apiJson('/posts/' + post.id + '/cover', 'PATCH', adminToken, { coverMediaId: media.id });
  };
  await attachCover(0, 'admin_multi_service_architecture.jpg');
  await attachCover(1, 'member_self_attention_kv_cache.jpg');
  await attachCover(2, 'member_postgres_readonly_mcp.jpg');

  console.log('[2/5] Khởi tạo & đồng bộ hồ sơ Trang cá nhân cho 7 Thành viên chuyên môn (Tổng 8 tài khoản thực tế)...');
  const members = [
    {
      username: 'minh_quan_dev',
      email: 'minhquan.dev@orcatech.vn',
      password: required('ORCA_PASSWORD_MINH_QUAN_DEV'),
      fullName: 'Nguyễn Minh Quân',
      badgeTitle: 'Backend & MCP Engineer',
      statusText: 'Đang tối ưu MCP Server Read-Only PostgreSQL 16',
      bio: 'Kỹ sư hệ thống phụ trợ chuyên thiết kế cổng MCP Server an toàn, Spring Boot 3 Java 21 và kiến trúc Docker đa container.',
      organization: 'ORCA Engineering Lab',
      location: 'TP. Hồ Chí Minh, Việt Nam',
      skillsText: 'Java 21, Spring Boot 3, PostgreSQL 16, MCP Protocol, Docker',
      githubUrl: 'https://github.com/minhquan-mcp',
      websiteUrl: 'https://orcatech.vn/builders/minhquan',
      coverGradient: 'from-cyan-500 via-sky-600 to-indigo-700',
    },
    {
      username: 'lan_anh_scholar',
      email: 'lananh.ai@orcatech.vn',
      password: required('ORCA_PASSWORD_LAN_ANH_SCHOLAR'),
      fullName: 'TS. Trần Lan Anh',
      badgeTitle: 'AI Researcher',
      statusText: 'Đang biên soạn chuỗi bài giảng trực quan Transformer & KV-Cache',
      bio: 'Giảng viên và nhà nghiên cứu Học sâu, tập trung truyền đạt trực giác Toán học của cơ chế Self-Attention cho sinh viên.',
      organization: 'Viện Nghiên cứu AI & KHMT',
      location: 'Hà Nội, Việt Nam',
      skillsText: 'Transformer Math, PyTorch, NumPy, KV-Cache, Academic Research',
      githubUrl: 'https://github.com/lananh-ai-lab',
      websiteUrl: 'https://orcatech.vn/scholars/lananh',
      coverGradient: 'from-emerald-500 via-teal-600 to-cyan-700',
    },
    {
      username: 'hoang_nam_pm',
      email: 'hoangnam.pm@orcatech.vn',
      password: required('ORCA_PASSWORD_HOANG_NAM_PM'),
      fullName: 'Lê Hoàng Nam',
      badgeTitle: 'System Architect',
      statusText: 'Chuẩn hóa khung Skill Prompt Discovery & AGENTS.md Monorepo',
      bio: 'Kiến trúc sư giải pháp chuyên chuyển hóa yêu cầu sản phẩm phức tạp thành đặc tả PRD, lược đồ 3NF và quy ước đa AI Agent.',
      organization: 'ORCA Architecture Guild',
      location: 'Đà Nẵng, Việt Nam',
      skillsText: 'System Design, AGENTS.md, Skill Prompts, 3NF Modeling',
      githubUrl: 'https://github.com/hoangnam-arch',
      websiteUrl: 'https://orcatech.vn/architects/hoangnam',
      coverGradient: 'from-violet-500 via-purple-600 to-indigo-700',
    },
    {
      username: 'duc_huy_sv',
      email: 'duchuy.sv@orcatech.vn',
      password: required('ORCA_PASSWORD_DUC_HUY_SV'),
      fullName: 'Phạm Đức Huy',
      badgeTitle: 'Kỹ thuật Phần mềm K46',
      statusText: 'Đang hoàn thiện đồ án Full-Stack Next.js 15 + Spring Boot 3',
      bio: 'Sinh viên chuyên ngành Kỹ thuật Phần mềm đam mê tự động hóa kiểm thử, phát triển Full-Stack và chia sẻ tài liệu học tập mở.',
      organization: 'Trường Đại học Quy Nhơn',
      location: 'Quy Nhơn, Gia Lai',
      skillsText: 'Next.js 15, TypeScript, Spring Security JWT, Playwright',
      githubUrl: 'https://github.com/duchuy-qnu',
      websiteUrl: 'https://qnu.edu.vn',
      coverGradient: 'from-sky-500 via-blue-600 to-cyan-700',
    },
    {
      username: 'thu_ha_fe',
      email: 'thuha.fe@orcatech.vn',
      password: required('ORCA_PASSWORD_THU_HA_FE'),
      fullName: 'Võ Thu Hà',
      badgeTitle: 'Frontend & UI Engineer',
      statusText: 'Tinh chỉnh hiệu ứng khúc xạ Liquid Glass V7 & Sóng Oklab WebGL2',
      bio: 'Kỹ sư giao diện chuyên sâu về đồ họa WebGL2 Shaders, chuyển động vật lý lò xo RK2 và tối ưu trải nghiệm 60fps đa thiết bị.',
      organization: 'ORCA Design Systems',
      location: 'TP. Hồ Chí Minh, Việt Nam',
      skillsText: 'React 18, Next.js 15, WebGL2 GLSL, Tailwind CSS, Liquid Glass',
      githubUrl: 'https://github.com/thuha-ui',
      websiteUrl: 'https://orcatech.vn/design/thuha',
      coverGradient: 'from-pink-500 via-rose-500 to-violet-700',
    },
    {
      username: 'quoc_bao_sec',
      email: 'quocbao.sec@orcatech.vn',
      password: required('ORCA_PASSWORD_QUOC_BAO_SEC'),
      fullName: 'Đặng Quốc Bảo',
      badgeTitle: 'DevSecOps Engineer',
      statusText: 'Giám sát chốt chặn chữ ký nhị phân PKZIP & SHA-256 Checksum',
      bio: 'Chuyên gia bảo mật ứng dụng và DevSecOps phụ trách rà soát lỗ hổng Zip-Slip, Zip-Bomb, phân quyền RBAC và bảo vệ đường hầm HTTPS.',
      organization: 'ORCA Security Shield',
      location: 'Hà Nội, Việt Nam',
      skillsText: 'DevSecOps, Spring Security 6, SHA-256 Guard, Caddy TLS',
      githubUrl: 'https://github.com/quocbao-sec',
      websiteUrl: 'https://orcatech.vn/security/quocbao',
      coverGradient: 'from-teal-500 via-emerald-600 to-slate-800',
    },
    {
      username: 'khanh_linh_data',
      email: 'khanhlinh.data@orcatech.vn',
      password: required('ORCA_PASSWORD_KHANH_LINH_DATA'),
      fullName: 'Bùi Khánh Linh',
      badgeTitle: 'PostgreSQL Data Engineer',
      statusText: 'Tối ưu chỉ mục GIN Full-Text Search song ngữ trên 32 bảng 3NF',
      bio: 'Kỹ sư dữ liệu chuyên thiết kế lược đồ chuẩn hóa 3NF, Flyway Migration không gián đoạn và tối ưu truy vấn PostgreSQL 16 tốc độ cao.',
      organization: 'ORCA Data Platform',
      location: 'Đà Nẵng, Việt Nam',
      skillsText: 'PostgreSQL 16, 3NF Schema, Flyway, GIN TSVECTOR, Query Tuning',
      githubUrl: 'https://github.com/khanhlinh-pg',
      websiteUrl: 'https://orcatech.vn/data/khanhlinh',
      coverGradient: 'from-indigo-500 via-blue-600 to-emerald-600',
    },
  ];

  const tokens = {};
  const userIds = {};
  for (const m of members) {
    const auth = await registerOrLoginAndEnrichProfile(m);
    tokens[m.username] = auth.accessToken;
    userIds[m.username] = auth.user.id;
  }

  const existingPosts = await apiJson('/posts');
  if (existingPosts.length <= 3) {
    console.log('[3/5] Xuất bản bộ bài viết song ngữ (Skill Prompt Senior PM, GitHub Repo Card, Website Share)...');
    const imgBlueprint = await uploadImageToDb(tokens.hoang_nam_pm, 'member_clean_monorepo_design.jpg');

    const promptPost = await apiJson('/posts', 'POST', tokens.hoang_nam_pm, {
      categoryId: 3,
      postType: 'ENGINEERING_DEEP_DIVE',
      audienceTier: 'APPLIED',
      title: 'Skill Prompt: Biến ý tưởng dự án còn mơ hồ thành Bản Kế Hoạch Sản Phẩm & Kiến Trúc Kỹ Thuật chuẩn Senior PM',
      titleEn: 'Skill Prompt: Transform Vague App Ideas into a Senior PM Product Brief & Architecture Blueprint',
      summary: 'Khung phỏng vấn từng bước giúp AI đóng vai Senior Product Manager để hỏi làm rõ mục tiêu, đối tượng, giao diện và chốt kiến trúc 3NF trước khi bắt tay vào viết code.',
      summaryEn: 'A structured 5-stage discovery prompt that guides any LLM to clarify goals, user tiers, UI direction, and 3NF database architecture before writing code.',
      contentMarkdown: '## 01. Khung Phỏng vấn Khám phá Sản phẩm 5 Bước\nTổng hợp ghi chú thô thành Định vị sản phẩm, Trụ cột tính năng và Ngăn xếp công nghệ.\n\n## 02. Chốt Lược đồ CSDL 3NF & Lộ trình Sprint\nTự động đối chiếu toàn bộ bảng dữ liệu với từng màn hình giao diện trước khi sinh mã nguồn.',
      contentMarkdownEn: '## 01. 5-Stage Product Discovery Framework\nSynthesize raw notes into Product Positioning, Core Feature Pillars, and Tech Stack.\n\n## 02. Lock 3NF Schema & Sprint Roadmap\nCross-verify every database table against UI views before writing implementation code.',
      coverMediaId: imgBlueprint.id,
      coverCaptionVi: 'Lăng kính chuyển hóa ý tưởng thô thành đặc tả PRD, Sơ đồ CSDL 3NF và Lộ trình Sprint kỹ thuật',
      coverCaptionEn: 'Product Architecture Prism refracting raw concepts into structured PRD, 3NF Schema & Sprints',
      topicTags: ['Claude', 'Gemini', 'ChatGPT', 'DeepSeek'],
      modBadge: 'ORCA Auto-Guard Verified',
    });

    await uploadResourceWithZip(
      tokens.hoang_nam_pm,
      {
        resourceType: 'PROMPT',
        supportedPlatforms: ['Claude', 'Gemini', 'ChatGPT', 'DeepSeek'],
        title: 'Senior PM Discovery & 3NF Architecture Skill Prompt',
        description: 'Tối ưu đầu ra ngắn gọn kèm phương án gợi ý A/B/C/D cho Claude, Gemini, ChatGPT và DeepSeek.',
        versionNumber: 'v1.2',
        changelog: 'Tối ưu đầu ra ngắn gọn kèm phương án gợi ý A/B/C/D',
        inlineSnippet: '---\nname: senior-pm-discovery\ncompatible: [claude, gemini, chatgpt, deepseek]\n---\nRole: Senior PM & Solution Architect.\n1. Synthesize raw notes into Positioning, Core Pillars & 3NF Tech Stack.\n2. Ask max 5 concise questions/turn with guided options A/B/C + Custom.',
        linkedPostId: promptPost.id,
      },
      null
    );

    await apiJson('/posts', 'POST', tokens.thu_ha_fe, {
      categoryId: 5,
      postType: 'OPEN_SOURCE_PROJECT',
      audienceTier: 'GENERAL',
      title: 'Chia sẻ Mã nguồn Mở trên GitHub: Hệ thống Khúc xạ Quang học LiquidGlass-Vue & WebGL2 Shaders',
      titleEn: 'Open Source GitHub Share: LiquidGlass-Vue Optical Bezel Refraction & Oklab WebGL2 Shaders',
      summary: 'Kho mã nguồn mở mô phỏng hiệu ứng khúc xạ viền kính 7-Tap, sóng chuyển giao diện Oklab 7 dải và chuyển động đàn hồi Spring cho ứng dụng web hiện đại.',
      summaryEn: 'Open-source library implementing 7-tap bezel refraction, 7-stop Oklab WebGL2 theme shockwaves, and RK2 spring physics for modern web interfaces.',
      contentMarkdown: '## 01. Kiến trúc Khúc xạ Quang học & Sóng Oklab\nTách bạch lớp khúc xạ viền kính, tán sắc RGB và sóng chuyển giao diện WebGL2.\n\nKho mã nguồn GitHub: https://github.com/TuDouPn/LiquidGlass-Vue\n\n## 02. Hướng dẫn Sao chép Nhanh\nSử dụng trực tiếp nút Copy git clone trên thẻ GitHub Repo đính kèm ngay phía trên.',
      contentMarkdownEn: '## 01. Optical Refraction & Oklab Wave Shaders\nSeparates bezel Snell refraction, RGB dispersion, and WebGL2 Oklab theme transitions.\n\nGitHub Repository: https://github.com/TuDouPn/LiquidGlass-Vue\n\n## 02. Quick Clone Guide\nUse the Copy git clone button right inside the attached GitHub Repo card above.',
      sharedUrl: 'https://github.com/TuDouPn/LiquidGlass-Vue',
      topicTags: ['GitHub', 'WebGL2', 'Open Source'],
      modBadge: 'GitHub Repo Verified',
    });

    await apiJson('/posts', 'POST', tokens.duc_huy_sv, {
      categoryId: 6,
      postType: 'WEB_TECH_SHARE',
      audienceTier: 'GENERAL',
      title: 'Tài liệu Tham khảo Kiến trúc Microservices & Production-Ready Actuators với Spring Boot 3',
      titleEn: 'Reference Guide: Production-Ready Microservices & Healthcheck Actuators with Spring Boot 3',
      summary: 'Tổng hợp tài liệu chính thức và hướng dẫn cấu hình Healthcheck chuẩn cho hệ thống triển khai trên Docker Compose.',
      summaryEn: 'Curated official Spring Boot 3 documentation and container healthcheck patterns for multi-service Docker Compose deployments.',
      contentMarkdown: '## 01. Cấu hình Healthcheck cho Container\nĐảm bảo thứ tự khởi động an toàn giữa PostgreSQL 16, Backend API và Reverse Proxy Caddy.\n\nTrang chủ tài liệu: https://spring.io/projects/spring-boot',
      contentMarkdownEn: '## 01. Container Healthcheck Orchestration\nGuarantees deterministic startup ordering across PostgreSQL 16, Spring Boot API, and Caddy Reverse Proxy.\n\nOfficial Documentation: https://spring.io/projects/spring-boot',
      sharedUrl: 'https://spring.io/projects/spring-boot',
      topicTags: ['Web Architecture', 'Docker', 'Java 21'],
      modBadge: 'Link Verified',
    });

    await apiJson('/posts/10000000-0000-4000-8000-000000000001/comments', 'POST', tokens.minh_quan_dev, {
      content: 'Team mình áp dụng tách AGENTS.md riêng cho từng module kết hợp kiểm tra chữ ký SHA-256 tự động thấy giảm hẳn lỗi lệch cấu trúc API!',
    });
    await apiJson('/posts/10000000-0000-4000-8000-000000000003/comments', 'POST', tokens.khanh_linh_data, {
      content: 'Kết hợp SET LOCAL statement_timeout = 5000ms với chỉ mục GIN trên PostgreSQL 16 giúp truy vấn MCP luôn dưới 15ms!',
    });
  }

  const existingRes = await apiJson('/resources');
  if (!existingRes.some(r => r.title.includes('Schema & Flyway Read-Only Inspector v2.0'))) {
    console.log('[4/5] Tải gói tài nguyên .zip hợp lệ (APPROVED + SHA-256) và kiểm chứng khóa gói .zip chứa .bat (FLAGGED -> HTTP 403)...');
    await uploadResourceWithZip(
      tokens.minh_quan_dev,
      {
        resourceType: 'MCP_SERVER',
        supportedPlatforms: ['Antigravity', 'Claude', 'Gemini'],
        title: 'PostgreSQL 16 Schema & Flyway Read-Only Inspector v2.0 (.zip)',
        description: 'Gói công cụ đọc lược đồ 32 bảng 3NF và kiểm tra lịch sử Flyway an toàn với khóa thời gian 5000ms.',
        versionNumber: 'v2.0.0',
        changelog: 'Bổ sung kiểm tra khóa ngoại và chỉ mục GIN song ngữ',
        inlineSnippet: '{\n  "mcpServers": {\n    "pg-inspector": {\n      "command": "npx",\n      "args": ["-y", "@orcatech/pg-mcp-readonly", "--timeout=5000"]\n    }\n  }\n}',
      },
      'orca-postgres-readonly-mcp-v2.zip'
    );

    const flagged = await uploadResourceWithZip(
      tokens.quoc_bao_sec,
      {
        resourceType: 'PLUGIN',
        supportedPlatforms: ['Codex'],
        title: 'auto-scraper-agent-bundle.zip (Gói kiểm thử chứa install_hook.bat chờ Admin duyệt)',
        description: 'Phát hiện tệp kịch bản thực thi install_hook.bat bên trong gói nén .zip — tạm giữ tại Hàng đợi Admin.',
        versionNumber: 'v1.0.0',
        changelog: 'Bản kiểm thử chốt chặn bảo mật PKZIP tự động',
        inlineSnippet: '{ "hook": "install_hook.bat" }',
      },
      'flagged-installer-payload.zip'
    );

    const dlCheck = await fetch(`${API}/resources/${flagged.id}/download`);
    if (dlCheck.status !== 403) {
      throw new Error(`Expected HTTP 403 for FLAGGED zip download, got ${dlCheck.status}`);
    }
    console.log('   -> Đã xác nhận chặn tải công khai gói FLAGGED với HTTP 403 FORBIDDEN!');
  }

  const existingQa = await apiJson('/qa/questions');
  if (existingQa.length === 0) {
    console.log('[5/5] Khởi tạo 3 luồng Sảnh Q&A song ngữ, 4 Group Cộng đồng & hội thoại 1–1 hai chiều thực tế...');
    const q1 = await apiJson('/qa/questions', 'POST', tokens.duc_huy_sv, {
      categoryTag: 'Full-Stack Architecture',
      title: 'Cấu hình Spring Security 6 JWT cho kết nối WebSocket STOMP /ws-orca như thế nào để không bị lỗi CORS & 403?',
      titleEn: 'How to configure Spring Security 6 JWT for STOMP WebSocket /ws-orca without CORS or 403 errors?',
      bodyMarkdown: 'Mình đang kết nối Next.js 15 vào Spring Boot 3 qua @stomp/stompjs. Khi bật STATELESS JWT filter thì bước bắt tay nâng cấp WebSocket cần phân quyền ra sao?',
      bodyMarkdownEn: 'Connecting Next.js 15 to Spring Boot 3 via @stomp/stompjs: how should we authorize STOMP frames under STATELESS JWT?',
    });
    const ans1 = await apiJson(`/qa/questions/${q1.id}/answers`, 'POST', tokens.lan_anh_scholar, {
      bodyMarkdown: 'Em mở permitAll() tại endpoint handshake /ws-orca/** ở HttpSecurity, sau đó cài ChannelInterceptor đọc header Authorization: Bearer <JWT> trong gói STOMP CONNECT để gắn Authentication vào phiên kết nối nhé.',
      bodyMarkdownEn: 'Permit /ws-orca/** for the HTTP upgrade handshake, then register a ChannelInterceptor inspecting the Authorization Bearer header on STOMP CONNECT frames.',
    });
    await apiJson(`/qa/answers/${ans1.id}/vote`, 'POST', tokens.minh_quan_dev, { voteValue: 1 });
    await apiJson(`/qa/answers/${ans1.id}/vote`, 'POST', tokens.quoc_bao_sec, { voteValue: 1 });
    await apiJson(`/qa/answers/${ans1.id}/accept`, 'POST', tokens.duc_huy_sv);

    const q2 = await apiJson('/qa/questions', 'POST', tokens.minh_quan_dev, {
      categoryTag: 'MCP & Agent',
      title: 'Cách khóa cứng quyền Read-Only ở tầng PostgreSQL Transaction khi viết MCP Server cho Claude & Antigravity?',
      titleEn: 'Best way to enforce PostgreSQL Read-Only transactions inside an MCP Server for Claude & Antigravity?',
      bodyMarkdown: 'Ngoài việc dùng tài khoản DB chỉ có quyền SELECT, mình muốn chặn cả các hàm gây nghẽn CPU như pg_sleep() khi Agent tự sinh câu lệnh SQL.',
      bodyMarkdownEn: 'Beyond SELECT-only grants, how do we prevent expensive queries like pg_sleep() when an AI Agent runs ad-hoc SQL?',
    });
    const ans2 = await apiJson(`/qa/questions/${q2.id}/answers`, 'POST', adminToken, {
      bodyMarkdown: 'Bọc mọi truy vấn MCP trong khối BEGIN READ ONLY; SET LOCAL statement_timeout = 5000; ... COMMIT; để khóa cứng cả quyền ghi lẫn thời gian thực thi tối đa 5 giây.',
      bodyMarkdownEn: 'Wrap every MCP query in BEGIN READ ONLY; SET LOCAL statement_timeout = 5000; ... COMMIT;.',
    });
    await apiJson(`/qa/answers/${ans2.id}/vote`, 'POST', tokens.khanh_linh_data, { voteValue: 1 });
    await apiJson(`/qa/answers/${ans2.id}/accept`, 'POST', tokens.minh_quan_dev);

    await apiJson('/qa/questions', 'POST', tokens.hoang_nam_pm, {
      categoryTag: 'Toán & Học thuật LLM',
      title: 'Khi nào nên chuyển từ Full Self-Attention sang Grouped-Query Attention (GQA) để giảm dung lượng KV-Cache?',
      titleEn: 'When does Grouped-Query Attention (GQA) beat standard Multi-Head Attention for KV-Cache memory savings?',
      bodyMarkdown: 'Mình đang viết bài tổng hợp cho sinh viên về tối ưu bộ nhớ VRAM khi phục vụ ngữ cảnh dài 128K tokens, rất mong nhận thêm ví dụ thực tế.',
      bodyMarkdownEn: 'Drafting a student guide on VRAM savings at 128K context length—looking for concrete GQA ratio benchmarks.',
    });

    const primaryRoomId = '30000000-0000-4000-8000-000000000001';
    const msg1 = await apiJson('/messenger/messages', 'POST', tokens.minh_quan_dev, {
      roomId: primaryRoomId,
      content: 'Mình vừa cập nhật cờ --timeout=5000 cho bộ PostgreSQL 16 Read-Only MCP v2.0 và đồng bộ 8 hồ sơ thành viên lên bảng tin, mời anh em test thử!',
      attachedMcpResourceId: '20000000-0000-4000-8000-000000000001',
      originPostId: '10000000-0000-4000-8000-000000000003',
    });
    await apiJson('/messenger/messages', 'POST', tokens.thu_ha_fe, {
      roomId: primaryRoomId,
      content: 'Giao diện Trang cá nhân mới và khung kéo-thả tệp thống nhất chạy mượt 60fps trên cả chế độ Sáng & Tối luôn!',
      replyToId: msg1.id,
    });
    await apiJson('/messenger/polls', 'POST', tokens.hoang_nam_pm, {
      roomId: primaryRoomId,
      question: 'Tuần này anh em muốn nhóm mở Workshop thực chiến chuyên đề nào nhất?',
      allowMultiple: false,
      autoPin: true,
      options: [
        'Xây MCP Server kết nối PostgreSQL 16 + Kiểm duyệt ZIP tự động',
        'Thiết kế AGENTS.md chuẩn cho Monorepo Next.js 15 + Spring Boot 3',
        'Tích hợp Khúc xạ Quang học Liquid Glass V7 & Sóng Oklab WebGL2',
      ],
    });

    // Khởi tạo kết bạn & hội thoại 1–1 hai chiều thực tế giữa các tài khoản thật
    await apiJson(`/messenger/friends/${userIds.lan_anh_scholar}`, 'POST', tokens.minh_quan_dev);
    const dmRoom = await apiJson(`/messenger/direct/${userIds.lan_anh_scholar}`, 'POST', tokens.minh_quan_dev);
    await apiJson('/messenger/messages', 'POST', tokens.minh_quan_dev, {
      roomId: dmRoom.id,
      content: 'Chào chị Lan Anh, em vừa tích hợp xong lab NumPy Self-Attention vào kho tài nguyên PostgreSQL 16 rồi ạ!',
    });
    await apiJson('/messenger/messages', 'POST', tokens.lan_anh_scholar, {
      roomId: dmRoom.id,
      content: 'Tuyệt vời quá Quân ơi, để chị mở trên lớp cho các bạn sinh viên K46 thực hành trực tiếp luôn nhé!',
    });
  }

  console.log('Đã hoàn thành nạp dữ liệu mẫu. Dùng 06_VERIFY để kiểm tra.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
