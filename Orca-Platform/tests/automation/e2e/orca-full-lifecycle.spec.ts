import { test, expect, Page, APIRequestContext } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

const main = process.env.ORCA_WEB_URL || 'http://localhost:8088';
const scratch = process.env.ORCA_WRITE_URL || main;
const api = '/api/v1';
const guestMember = 'thu_ha_fe';
function credential(name: string) {
  const key = name === 'orca_admin' ? 'ORCA_ADMIN_PASSWORD' : 'ORCA_PASSWORD_' + name.toUpperCase();
  const value = process.env[key];
  if (!value) throw new Error('Missing ' + key);
  return value;
}
function writable() {
  if (!['127.0.0.1', 'localhost'].includes(new URL(scratch).hostname) ||
      (scratch === main && process.env.ORCA_DISPOSABLE !== '1')) {
    throw new Error('Provide a disposable loopback instance as ORCA_WRITE_URL for write tests.');
  }
  return scratch;
}
async function session(request: APIRequestContext, username: string, origin=main) {
  const res = await request.post(origin + api + '/auth/login', { data: { identifier: username, password: credential(username) } });
  expect(res.status()).toBe(200);
  const { accessToken, user } = await res.json();
  expect(user.username).toBe(username);
  return { headers: { Authorization: 'Bearer ' + accessToken }, user };
}
async function home(page: Page, origin=main) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#viewExplore')).toBeVisible();
  await expect(page.locator('#explorePreviewGrid [data-action="open-reader"][data-post-id]').first()).toHaveAttribute('data-post-id', /^[a-f0-9-]{36}$/);
}
async function login(page: Page, who=guestMember, origin=main) {
  await home(page,origin);
  await page.locator('#openLoginModalBtn').click();
  await page.locator('#loginIdentifierInput').fill(who);
  await page.locator('#loginPasswordInput').fill(credential(who));
  await page.locator('#orcaLoginForm button[type=submit]').click();
  await expect(page.locator('#authUserGroup')).toBeVisible();
  await expect(page.locator('#authModal')).toBeHidden();
}
async function capture(page: Page, name: string) {
  const dir = process.env.ORCA_EVIDENCE_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(dir,name+'.png'), animations: 'disabled' });
}

test('01 · Guest sees the live feed and no moderation controls', async ({page}) => {
  await home(page);
  await expect(page.locator('#authGuestGroup')).toBeVisible();
  await expect(page.locator('#openModQueueBtn')).toBeHidden();
  await expect(page.locator('#explorePreviewGrid')).toContainText('Ban Quản trị ORCA');
  await capture(page,'overview');
});

test('02 · Three foundation posts lead the live feed', async ({page,request}) => {
  const posts = await (await request.get(api+'/posts')).json();
  expect(posts.length).toBeGreaterThanOrEqual(6);
  expect(posts.slice(0,3).every((x:any) => x.isAdminFoundation && x.authorUsername === 'orca_admin')).toBe(true);
  await home(page);
  await page.locator('#goFullFeedBtn').click();
  await expect(page.locator('#viewFeed [data-action="open-reader"]').first()).toHaveAttribute('data-post-id',posts[0].id);
  await expect(page.locator('#viewFeed')).toContainText(posts[0].title);
  await capture(page,'feed');
});

test('03 · A wrong password is rejected and no session remains', async ({page}) => {
  await home(page);
  await page.locator('#openLoginModalBtn').click();
  await page.locator('#loginIdentifierInput').fill(guestMember);
  await page.locator('#loginPasswordInput').fill(randomUUID());
  const response = page.waitForResponse(r=>r.url().endsWith('/auth/login'));
  await page.locator('#orcaLoginForm button[type=submit]').click();
  expect((await response).status()).toBe(401);
  await expect(page.locator('#authModal')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('orca_access_token') === null)).toBe(true);
});

test('04 · Registration blocks a mismatched confirmation before submission',async({page})=>{
  await page.goto('/register');
  const sent:string[]=[];
  page.on('request',r=>{ if(r.url().endsWith('/auth/register')) sent.push(r.method()); });
  await page.getByTestId('reg-fullname').fill('ORCA QA');
  await page.getByTestId('reg-username').fill('registration_qa');
  await page.getByTestId('reg-email').fill('qa@example.invalid');
  await page.getByTestId('reg-headline').fill('Test');
  await page.getByTestId('reg-password').fill(randomUUID());
  await page.getByTestId('reg-confirm-password').fill(randomUUID());
  await page.getByTestId('reg-submit').click();
  await expect(page.getByText(/Mật khẩu nhập lại không khớp/).first()).toBeVisible();
  expect(sent).toHaveLength(0);
});

test('05 · New account becomes a member on the isolated instance', async ({page})=>{
  const username='orcaqa_'+randomUUID().slice(0,8);
  const pw=randomUUID();
  await page.goto(writable()+'/register');
  for(const [field,value] of Object.entries({fullname:'ORCA QA',username,email:username+'@example.invalid',headline:'Kiểm thử',password:pw,'confirm-password':pw})) {
    await page.getByTestId('reg-'+field).fill(value);
  }
  const response=page.waitForResponse(r=>r.url().endsWith('/auth/register'));
  await page.getByTestId('reg-submit').click();
  const res=await response;
  expect(res.status()).toBe(201);
  expect((await res.json()).user.roles).toEqual(['ROLE_MEMBER']);
  await expect(page.locator('#loggedUserDisplayName')).toContainText('ORCA QA');
  await expect(page.locator('#openModQueueBtn')).toBeHidden();
  expect(await page.evaluate(()=>localStorage.getItem('orca_registered_accounts_v8'))).toBeNull();
});

test('06 · Member profile is restored by the authenticated API',async({page})=>{
  await login(page);
  await expect(page.locator('#loggedUserDisplayName')).toContainText('Võ Thu Hà');
  await expect(page.locator('#openModQueueBtn')).toBeHidden();
  await page.reload();
  await expect(page.locator('#loggedUserDisplayName')).toContainText('Võ Thu Hà');
  await page.locator('#loggedUserChipBox').click();
  await expect(page.locator('#viewProfile')).toBeVisible();
  await expect(page.locator('#viewProfile')).toContainText('Võ Thu Hà');
  await capture(page,'profile');
});

test('07 · Sign out clears credentials and returns Messenger to guest mode',async({page})=>{
  await login(page);
  await page.locator('#headerLogoutBtn').click();
  await expect(page.locator('#authGuestGroup')).toBeVisible();
  expect(await page.evaluate(()=>['orca_access_token','orca_refresh_token','orca_user'].every(k=>!localStorage.getItem(k)))).toBe(true);
  await page.locator('[data-seg-view="chat"]').first().click();
  await expect(page.locator('#messengerGuestLockGate')).toBeVisible();
});

test('08 · Admin opens the actual moderation queue',async({page})=>{
  const queue=page.waitForResponse(r=>r.url().endsWith('/admin/moderation/pending') && r.ok());
  await login(page,'orca_admin');
  const list=await (await queue).json();
  expect(list.length).toBeGreaterThan(0);
  await page.locator('#openModQueueBtn').click();
  await expect(page.locator('#modQueueModal')).toContainText(list[0].title);
  await expect(page.locator('#modQueueModal')).toContainText('FLAGGED');
  await capture(page,'queue');
});

test('09 · Member cannot read moderation data or delete another author’s article',async({request})=>{
  const target=writable()+api;
  const {headers}=await session(request,guestMember,writable());
  const posts=await(await request.get(target+'/posts')).json();
  const first=posts.find((p:any)=>p.isAdminFoundation);
  expect(first).toBeTruthy();
  expect((await request.get(target+'/admin/moderation/pending',{headers})).status()).toBe(403);
  expect((await request.delete(target+'/posts/'+first.id,{headers})).status()).toBe(403);
  expect((await request.get(target+'/posts/'+first.id)).status()).toBe(200);
});

test('10 · The reader opens a live article and shows its table of contents and progress',async({page})=>{
  await home(page);
  await page.locator('#explorePreviewGrid [data-action="open-reader"]').first().click();
  await expect(page.locator('#viewReader')).toBeVisible();
  await expect(page.locator('#readerArticleBox')).toContainText('AGENTS.md');
  await expect(page.locator('#readerTocList')).toBeVisible();
  await expect(page.locator('#readingProgressPct')).toHaveText(/^\d+%$/);
  await capture(page,'reader');
});

test('11 · Language switch changes a bilingual post and persists',async({page,request})=>{
  await home(page);
  const article=(await(await request.get(api+'/posts')).json())[0];
  await page.locator('#langToggleBtn').click();
  await expect(page.locator('#explorePreviewGrid')).toContainText(article.titleEn);
  await page.reload();
  await expect(page.locator('#explorePreviewGrid')).toContainText(article.titleEn);
});

test('12 · Light and dark themes can be selected independently',async({page})=>{
  await home(page);
  const current=await page.locator('html').evaluate(e=>e.classList.contains('dark'));
  await page.locator('#themeToggleBtn').click();
  await expect.poll(()=>page.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(!current);
  await page.reload();
  await expect.poll(()=>page.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(!current);
});

test('13 · The two glass control panels are accessible in the menu',async({page})=>{
  await home(page);
  await page.locator('#toggleLeftMenuBtn').click();
  for (const [button,panel] of [['glassCustomizerBtn','glassCustomizerPopover'],['vueGlassStudioBtn','vueGlassStudioPopover']]) {
    const content=page.locator('#'+panel);
    if(!await content.isVisible()) await page.locator('#'+button).click();
    await expect(content).toBeVisible();
    await expect(content.locator(button==='glassCustomizerBtn' ? '#glassBlurRange' : '#vgBendModeSelect').first()).toBeAttached();
  }
});

test('14 · Q&A renders the live titles, answers and resolved count',async({page,request})=>{
  const questions=await(await request.get(api+'/qa/questions')).json();
  expect(questions.length).toBeGreaterThanOrEqual(3);
  await home(page);
  await page.locator('[data-seg-view="qa"]').first().click();
  await expect(page.locator('#viewQa')).toBeVisible();
  await expect(page.locator('#qaForumThreadsList')).toContainText(questions[0].title);
  await expect(page.locator('#qaResolvedStatNum')).toHaveText(/^[1-9]\d*$/);
  await capture(page,'qa');
});

test('15 · ZIP publishing is unavailable for guests',async({page,request})=>{
  await home(page);
  await page.locator('#openComposerBtn').click();
  await expect(page.locator('#authModal')).toBeVisible();
  await expect(page.locator('#composerModal')).toBeHidden();
  expect((await request.post(api+'/resources',{multipart:{metadata:'{}'}})).status()).toBe(401);
});

async function draft(page:Page, title:string) {
  await login(page,guestMember,writable());
  await page.locator('#openComposerBtn').click();
  await expect(page.locator('#composerModal')).toBeVisible();
  await page.locator('#compTitle').fill(title);
  await page.locator('#compSummary').fill('Tài liệu tham khảo cho nhóm thực hành công nghệ phần mềm trên ORCA.');
}
async function attach(page:Page, filename:string) {
  const box=page.locator('#realFileInput');
  if (filename==='invalid.zip') {
    await box.setInputFiles({name:filename,mimeType:'application/zip',buffer:Buffer.from('plain text')});
  } else await box.setInputFiles(path.join(__dirname,'../fixtures',filename));
  await expect(page.locator('#compAttachedFilesList')).toContainText(filename);
  const response=page.waitForResponse(r=>r.url().endsWith('/resources') && r.request().method()==='POST');
  await page.locator('#submitComposerBtn').click();
  return response;
}
test('16 · Publish an approved ZIP and download the same bytes from the feed',async({page,request})=>{
  const name='orca-postgres-readonly-mcp-v2.zip';
  const title='Hướng dẫn truy vấn '+randomUUID().slice(0,8);
  await draft(page,title);
  const submitted=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/posts'));
  const upload=await attach(page,name);
  expect(upload.status()).toBe(201);
  const item=await upload.json();
  expect(item.moderationStatus).toBe('APPROVED');
  const created=await submitted;
  expect(created.status()).toBe(201);
  const post=await created.json();
  await expect(page.locator('#composerModal')).toBeHidden();
  await page.locator('#goFullFeedBtn').click();
  await page.locator('#searchInput').fill(title);
  const dl=page.waitForEvent('download',{timeout:10000});
  await page.locator('#viewFeed [data-action="download-attachment"][data-post-id="'+post.id+'"]').first().click();
  const file=await dl;
  expect(file.url()).toContain('/resources/'+item.id+'/download');
  const actual=fs.readFileSync(await file.path());
  expect(actual.equals(fs.readFileSync(path.join(__dirname,'../fixtures',name)))).toBe(true);
  expect((await request.get(writable()+api+'/resources/'+item.id+'/download-meta')).ok()).toBe(true);
});
test('17 · Flagged ZIP is hidden and download remains blocked until review',async({page,request})=>{
  const title='Gói chờ xét duyệt '+randomUUID().slice(0,8);
  await draft(page,title);
  const res=await attach(page,'flagged-installer-payload.zip');
  expect(res.status()).toBe(201);
  const data=await res.json();
  expect(data.moderationStatus).toBe('FLAGGED');
  await expect(page.locator('#composerModal')).toBeHidden();
  await expect(page.locator('#modQueueModal')).toBeHidden();
  const base=writable()+api;
  expect((await request.get(base+'/resources/'+data.id+'/download')).status()).toBe(403);
  const list=await (await request.get(base+'/resources')).json();
  expect(list.some((x:any)=>x.id===data.id)).toBe(false);
  const {headers}=await session(request,'orca_admin',writable());
  const pending=await (await request.get(base+'/admin/moderation/pending',{headers})).json();
  expect(pending.some((x:any)=>x.id===data.id)).toBe(true);
  expect((await (await request.get(base+'/posts')).json()).some((x:any)=>x.title===title)).toBe(false);
});
test('18 · Text renamed ZIP is rejected while retaining the draft',async({page,request})=>{
  const title='Kiểm tra định dạng '+randomUUID().slice(0,8);
  await draft(page,title);
  const res=await attach(page,'invalid.zip');
  expect(res.status()).toBe(400);
  await expect(page.locator('#composerModal')).toBeVisible();
  await expect(page.locator('#compTitle')).toHaveValue(title);
  const published=await (await request.get(writable()+api+'/posts')).json();
  expect(published.some((x:any)=>x.title===title)).toBe(false);
});
test('19 · All four default groups and a real message render in Messenger',async({page,request})=>{
  const {headers}=await session(request,guestMember);
  const rooms=await (await request.get(api+'/messenger/rooms',{headers})).json();
  const groups=rooms.filter((r:any)=>r.roomType==='GROUP' && r.community);
  expect(groups.length).toBeGreaterThanOrEqual(4);
  await login(page);
  await page.locator('[data-seg-view="chat"]').click();
  await expect(page.locator('#messengerAuthenticatedGrid')).toBeVisible();
  let visible=false;
  for(const group of groups) {
    const button=page.locator('#messengerThreadList [data-select-group="'+group.id+'"]');
    await expect(button).toBeAttached();
    if(visible) continue;
    const msgs=await(await request.get(api+'/messenger/rooms/'+group.id+'/messages',{headers})).json();
    const item=msgs.find((m:any)=>m.content);
    if(!item) continue;
    await button.click();
    await expect(page.locator('#messengerStreamBox')).toContainText(item.content.slice(0,25));
    visible=true;
  }
  expect(visible).toBe(true);
  await capture(page,'messenger');
});
test('20 · Direct messages are visible to participants and private to others',async({request})=>{
  const base=writable()+api+'/messenger';
  const owner=await session(request,'minh_quan_dev',writable());
  const outsider=await session(request,guestMember,writable());
  const eligible=await(await request.get(base+'/rooms',{headers:owner.headers})).json();
  const room=eligible.find((r:any)=>r.roomType==='DIRECT' && !r.memberIds.includes(outsider.user.id));
  expect(room).toBeTruthy();
  const url=base+'/rooms/'+room.id+'/messages';
  expect((await (await request.get(url,{headers:owner.headers})).json()).length).toBeGreaterThanOrEqual(2);
  expect((await request.get(url,{headers:outsider.headers})).status()).toBe(403);
  const list=await (await request.get(base+'/rooms',{headers:outsider.headers})).json();
  expect(list.some((r:any)=>r.id===room.id)).toBe(false);
  expect((await request.post(base+'/messages',{headers:outsider.headers,data:{roomId:room.id,content:'QA'}})).status()).toBe(403);
});

test('21 · A subscribed member sees another member’s STOMP message without reloading',async({page,request})=>{
  const base=writable()+api+'/messenger';
  const sender=await session(request,'minh_quan_dev',writable());
  let active='';
  const content='Tin nhắn thử nghiệm '+randomUUID().slice(0,8);
  let delivered=false;
  page.on('websocket',socket=>{
    if(!socket.url().endsWith('/ws-orca')) return;
    socket.on('framesent',frame=>{
      const match=String(frame.payload).match(/destination:\/topic\/rooms\/([\da-f-]+)\r?\n/);
      if(match) active=match[1];
    });
    socket.on('framereceived',frame=>{
      if(String(frame.payload).includes(content)) delivered=true;
    });
  });
  await login(page,guestMember,writable());
  await expect.poll(()=>!!active).toBe(true);
  await page.locator('[data-seg-view="chat"]').click();
  await page.locator('#messengerThreadList [data-select-group="'+active+'"]').click();
  const sent=await request.post(base+'/messages',{headers:sender.headers,data:{roomId:active,content}});
  expect(sent.ok()).toBe(true);
  await expect.poll(()=>delivered).toBe(true);
  await expect(page.locator('#messengerStreamBox')).toContainText(content);
});
test('22 · Group message survives a reload and is read back from the API',async({page,request})=>{
  const text='Trao đổi học liệu '+randomUUID().slice(0,8);
  await login(page,guestMember,writable());
  await page.locator('[data-seg-view="chat"]').click();
  const button=page.locator('#messengerThreadList [data-select-group]').first();
  await expect(button).toHaveAttribute('data-select-group',/^[a-f0-9-]{36}$/);
  const id=await button.getAttribute('data-select-group');
  await button.click();
  await page.locator('#messengerInputBox').fill(text);
  const sent=page.waitForResponse(r=>r.request().method()==='POST' && r.url().endsWith('/messenger/messages'));
  await page.locator('#messengerSendForm button[type=submit]').click();
  expect((await sent).ok()).toBe(true);
  await expect(page.locator('#messengerStreamBox')).toContainText(text);
  await page.reload();
  await expect(page.locator('#authUserGroup')).toBeVisible();
  await page.locator('[data-seg-view="chat"]').click();
  await page.locator('#messengerThreadList [data-select-group="'+id+'"]').click();
  await expect(page.locator('#messengerStreamBox')).toContainText(text);
  const {headers}=await session(request,guestMember,writable());
  const msgs=await (await request.get(writable()+api+'/messenger/rooms/'+id+'/messages',{headers})).json();
  expect(msgs.some((x:any)=>x.content===text)).toBe(true);
});
test('23 · A member publishes a regular article and finds it by title',async({page})=>{
  const title='Nhật ký học tập '+randomUUID().slice(0,8);
  await draft(page,title);
  await expect(page.locator('#compIsFoundationChk')).toBeHidden();
  const response=page.waitForResponse(r=>r.url().endsWith('/posts') && r.request().method()==='POST');
  await page.locator('#submitComposerBtn').click();
  const res=await response;
  expect(res.status()).toBe(201);
  const post=await res.json();
  expect(post.isAdminFoundation).toBe(false);
  expect(post.authorUsername).toBe(guestMember);
  await expect(page.locator('#composerModal')).toBeHidden();
  await page.locator('#goFullFeedBtn').click();
  await page.locator('#searchInput').fill(title);
  await expect(page.locator('#viewFeed [data-action="open-reader"][data-post-id="'+post.id+'"]').first()).toBeVisible();
  await expect(page.locator('#viewFeed')).toContainText(title);
});
test('24 · Bookmarks persist for the signed-in reader',async({page,request})=>{
  await login(page,guestMember,writable());
  await page.locator('#goFullFeedBtn').click();
  const first=page.locator('#viewFeed [data-action="bookmark"]').first();
  await expect(first).toBeVisible();
  const id=await first.getAttribute('data-post-id');
  const {headers}=await session(request,guestMember,writable());
  const saved=async()=>{
    const list=await (await request.get(writable()+api+'/posts/bookmarks/me',{headers})).json();
    return list.some((x:any)=>x.postId===id && x.bookmarked);
  };
  const original=await saved();
  const update=async()=>{
    const result=page.waitForResponse(r=>r.url().endsWith('/posts/'+id+'/bookmark'));
    await page.locator('#viewFeed [data-action="bookmark"][data-post-id="'+id+'"]').first().click();
    expect((await result).ok()).toBe(true);
  };
  if(original) await update();
  await update();
  await expect.poll(saved).toBe(true);
  await page.reload();
  await expect(page.locator('#authUserGroup')).toBeVisible();
  await page.locator('[data-seg-view="feed"]').click();
  await page.locator('#savedOnlyToggleBtn').click();
  await expect(page.locator('#viewFeed [data-action="bookmark"][data-post-id="'+id+'"]').first()).toBeVisible();
  if(!original) await update();
  await expect.poll(saved).toBe(original);
});