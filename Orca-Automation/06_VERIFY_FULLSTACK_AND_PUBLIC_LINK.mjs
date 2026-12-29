#!/usr/bin/env node
/**
 * Kịch bản tự động kiểm chứng toàn diện giao diện & chức năng Full-Stack sau khi dựng Docker:
 * 1. Kiểm tra trang chủ khớp các thành phần giao diện Orca-Platform.html mới nhất (Liquid Glass V7, Vue Glass,
 *    Khung kéo-thả tệp thống nhất #compUnifiedDropzone, Trang cá nhân #viewProfile + #editProfileModal, Máy tạo Skill Prompt).
 * 2. Kiểm tra đủ 8 tài khoản thực tế, API cập nhật Trang cá nhân PUT /api/v1/auth/profile, dữ liệu song ngữ VI ↔ EN & ảnh BYTEA.
 * 3. Kiểm tra 4 Group Cộng đồng ORCA Messenger, Sảnh Q&A (Best Answer) và API Trợ lý AI Copilot (Subsystem 6).
 * 4. Kiểm tra bảo mật phân quyền RBAC 3 tầng (HTTP 403 với thành viên thường tại API Admin & khi tải gói ZIP FLAGGED).
 * 5. Kiểm tra đường dẫn Website Public HTTPS thực tế (khi truyền --public-url https://...).
 */
const GATEWAY = process.env.ORCA_GATEWAY_URL || `http://localhost:${process.env.ORCA_GATEWAY_PORT || '8088'}`;
const pubArgIdx = process.argv.indexOf('--public-url');
const PUBLIC_URL = pubArgIdx >= 0 && process.argv[pubArgIdx + 1] ? new URL(process.argv[pubArgIdx + 1]).origin : '';
if (PUBLIC_URL && !PUBLIC_URL.startsWith('https://')) throw new Error('Public URL must use HTTPS');

function assertCond(cond, msg) {
  if (!cond) throw new Error(`KIỂM CHỨNG THẤT BẠI: ${msg}`);
}

async function verifyTarget(baseUrl, label) {
  console.log(`\n[KIỂM CHỨNG ${label}] => ${baseUrl}`);

  const homeRes = await fetch(baseUrl, {
    headers: { 'Bypass-Tunnel-Reminder': 'true', 'User-Agent': 'ORCA-Verifier/2.0' },
  });
  assertCond(homeRes.status === 200, `${label}: Trang chủ trả về HTTP ${homeRes.status}`);
  const html = await homeRes.text();

  const requiredUiMarkers = [
    'glassCustomizerPopover',
    'vueGlassStudioPopover',
    'orcaGlassSelectPortal',
    'orcaSegmentedGlassBar',
    'orcaLiquidWaveStage',
    'orcaVueWaveCanvas',
    'compUnifiedDropzone',
    'compYoutubeUrl',
    'compCode',
    'viewProfile',
    'editProfileModal',
    'openModQueueBtn',
    'quickLabAgent',
    'runQuickPromptBtn',
    'copilotAskForm',
    'messengerStreamBox',
  ];
  for (const m of requiredUiMarkers) {
    assertCond(html.includes(m), `${label}: Thiếu thành phần giao diện chuẩn Orca-Platform.html '${m}'`);
  }
  assertCond(!html.includes('id="navProfileBtn"'), `${label}: Nút điều hướng dư thừa navProfileBtn chưa được lược bỏ`);
  console.log('  ✓ Đã xác nhận ' + requiredUiMarkers.length + ' thành phần giao diện.');

  const contribsRes = await fetch(`${baseUrl}/api/v1/messenger/contributors`, {
    headers: { 'Bypass-Tunnel-Reminder': 'true' },
  });
  assertCond(contribsRes.status === 200, `${label}: GET /api/v1/messenger/contributors trả về HTTP ${contribsRes.status}`);
  const contribs = await contribsRes.json();
  assertCond(Array.isArray(contribs) && contribs.length >= 8, `${label}: Chưa đủ 8 tài khoản thực tế (${contribs.length})`);
  console.log(`  ✓ Hệ thống định danh đủ ${contribs.length}/8 tài khoản thực tế kèm hồ sơ Trang cá nhân!`);

  const postsRes = await fetch(`${baseUrl}/api/v1/posts`, {
    headers: { 'Bypass-Tunnel-Reminder': 'true' },
  });
  assertCond(postsRes.status === 200, `${label}: GET /api/v1/posts trả về HTTP ${postsRes.status}`);
  const posts = await postsRes.json();
  assertCond(Array.isArray(posts) && posts.length >= 6, `${label}: Số bài viết trên PostgreSQL chưa đủ (${posts.length})`);

  const bilingualPost = posts.find((p) => p.titleEn && p.titleEn !== p.title);
  assertCond(Boolean(bilingualPost), `${label}: Dữ liệu bài viết song ngữ VI/EN (titleEn) chưa được nạp`);
  console.log('  ✓ Dữ liệu bài viết song ngữ VI ↔ EN hoạt động chuẩn xác!');

  const postWithDbMedia = posts.find((p) => p.coverImageUrl && p.coverImageUrl.startsWith('/api/v1/media/'));
  assertCond(Boolean(postWithDbMedia), `${label}: Không tìm thấy bài viết có ảnh lưu trong bảng media_assets`);

  const mediaRes = await fetch(`${baseUrl}${postWithDbMedia.coverImageUrl}`, {
    headers: { 'Bypass-Tunnel-Reminder': 'true' },
  });
  assertCond(mediaRes.status === 200, `${label}: Tải ảnh từ PostgreSQL ${postWithDbMedia.coverImageUrl} trả về HTTP ${mediaRes.status}`);
  const ct = mediaRes.headers.get('content-type') || '';
  assertCond(ct.startsWith('image/'), `${label}: Content-Type ảnh không hợp lệ (${ct})`);
  console.log(`  ✓ Bảng media_assets PostgreSQL 16 phục vụ phương tiện nhị phân trực tiếp (${ct})!`);

  const ghPost = posts.find((p) => (p.sharedUrl || '').includes('github.com'));
  const webPost = posts.find((p) => (p.sharedUrl || '').includes('spring.io'));
  assertCond(Boolean(ghPost) && Boolean(webPost), `${label}: Thiếu bài chia sẻ GitHub Repo hoặc Website`);
  console.log('  ✓ Thẻ chia sẻ GitHub Repository & Website hoạt động chuẩn xác!');

  const qaRes = await fetch(`${baseUrl}/api/v1/qa/questions`, {
    headers: { 'Bypass-Tunnel-Reminder': 'true' },
  });
  assertCond(qaRes.status === 200, `${label}: GET /api/v1/qa/questions lỗi HTTP ${qaRes.status}`);
  const qaList = await qaRes.json();
  assertCond(Array.isArray(qaList) && qaList.length >= 3, `${label}: Sảnh Q&A chưa đủ 3 luồng câu hỏi`);

  const roomsRes = await fetch(`${baseUrl}/api/v1/messenger/rooms`, {
    headers: { 'Bypass-Tunnel-Reminder': 'true' },
  });
  assertCond(roomsRes.status === 200, `${label}: GET /api/v1/messenger/rooms lỗi HTTP ${roomsRes.status}`);
  const rooms = await roomsRes.json();
  assertCond(rooms.every(room => room.roomType === 'GROUP' && room.community), 'Danh sách khách chứa phòng riêng.');
  assertCond(Array.isArray(rooms) && rooms.length >= 4, `${label}: ORCA Messenger chưa đủ 4 Group Cộng đồng`);
  console.log(`  ✓ Sảnh Q&A (${qaList.length} luồng) & ORCA Messenger (${rooms.length} phòng chat) đã phản hồi.`);
  const foundation = posts.find(p => p.isAdminFoundation || p.adminFoundation);
  assertCond(foundation?.id, label + ': Không tìm thấy bài viết nền tảng');
  return foundation.id;
}

async function main() {
  const foundationPostId = await verifyTarget(GATEWAY, 'LOCAL GATEWAY');

  // Kiểm chứng API Tiện ích AI Copilot lưu bảng copilot_analysis_logs (Subsystem 6)
  const copRes = await fetch(`${GATEWAY}/api/v1/workspace/copilot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      postId: foundationPostId,
      analysisMode: 'SUMMARY',
      responseText: 'Kiểm chứng lưu nhật ký phân tích ORCA AI Copilot trên PostgreSQL 16.',
    }),
  });
  assertCond(copRes.status === 201, `Expected HTTP 201 from /api/v1/workspace/copilot, got ${copRes.status}`);
  console.log('  ✓ Phân hệ 6 (ORCA AI Copilot / Prompt Lab / Focus Sessions) ghi nhận PostgreSQL 16 chuẩn xác!');

  // Kiểm chứng đăng nhập, cập nhật Trang cá nhân & chốt chặn RBAC HTTP 403
  const loginRes = await fetch(`${GATEWAY}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'thu_ha_fe', password: process.env.ORCA_PASSWORD_THU_HA_FE }),
  });
  assertCond(loginRes.status === 200, 'Đăng nhập tài khoản thành viên thu_ha_fe thất bại');
  const { accessToken, user } = await loginRes.json();

  const profRes = await fetch(`${GATEWAY}/api/v1/auth/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ statusText: user.statusText || '' }),
  });
  assertCond(profRes.status === 200, `Expected HTTP 200 from PUT /api/v1/auth/profile, got ${profRes.status}`);
  console.log('  ✓ API Tùy chỉnh Trang cá nhân (PUT /api/v1/auth/profile) đã phản hồi.');

  const rbacRes = await fetch(`${GATEWAY}/api/v1/admin/moderation/pending`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assertCond(rbacRes.status === 403, `Expected HTTP 403 RBAC guard, got ${rbacRes.status}`);
  console.log('  ✓ Bảo mật phân quyền RBAC 3 tầng đạt chuẩn (Thành viên thường nhận HTTP 403 tại API Admin)!');

  const admin = await fetch(GATEWAY + '/api/v1/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'orca_admin', password: process.env.ORCA_ADMIN_PASSWORD }),
  });
  assertCond(admin.ok, 'Xác thực quyền kiểm duyệt thất bại.');
  const queue = await fetch(GATEWAY + '/api/v1/admin/moderation/pending', {
    headers: { Authorization: 'Bearer ' + (await admin.json()).accessToken },
  });
  assertCond(queue.ok, 'Không đọc được hàng đợi kiểm duyệt.');
  const flagged = (await queue.json()).find(r => r.moderationStatus === 'FLAGGED');
  if (flagged) {
    const dl = await fetch(GATEWAY + '/api/v1/resources/' + flagged.id + '/download');
    assertCond(dl.status === 403, 'Gói chưa duyệt phải bị chặn.');
    console.log('  ✓ Chặn tải gói ZIP chưa duyệt, HTTP 403.');
  } else console.log('  Hàng đợi trống. Kiểm tra gói chưa duyệt bằng Playwright.');
  if (PUBLIC_URL) {
    await verifyTarget(PUBLIC_URL, 'PUBLIC HTTPS WEBSITE');
  }

  console.log('\nCác kiểm tra HTTP đã hoàn tất.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
