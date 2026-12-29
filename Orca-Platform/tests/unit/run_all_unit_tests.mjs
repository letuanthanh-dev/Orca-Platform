import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n','\n');
const template = read('frontend/src/lib/orca-approved-template.ts');
const source = JSON.parse(template.split('export const ORCA_APPROVED_ENGINE_JS = ')[1].trim().replace(/;$/, ''));
const state = {currentUser:null, friendPairs:{}, bookmarksByUser:{}};
const ctx = vm.createContext({URL, TextDecoder, window:{}, state});

// Load the actual pure functions from the approved browser bundle. No DOM or API mocks.
function definition(prefix) {
  const start = source.indexOf('\n      '+prefix);
  assert.notEqual(start, -1, 'Missing '+prefix);
  const end = source.indexOf('\n      }',start);
  assert.ok(end>start);
  return source.slice(start, end+8)+';\n';
}
const fns = ['escapeHtml','readingPercent','formatBytesHuman','getPostText','getCurrentUserId',
 'isCurrentUserAdmin','isPostSavedByCurrent','getFilteredPosts','areUsersFriends',
 'makeDmPairKey','extractYouTubeVideoId','parseZipEntriesAndSecurity'];
const re = source.match(/const RISKY_EXEC_RE = [^\n]+/);
assert.ok(re);
vm.runInContext(re[0]+'\n'+fns.map(n=>definition('function '+n+'(')).join('')+
  definition('window.parseOrcaSharedLink = function'),ctx,{timeout:1000});

const results = [];
function check(suite,name,fn) {
  const then = performance.now();
  const result = {suite,name,status:'PASSED'};
  try { fn(); }
  catch (e) {
    result.status='FAILED';
    result.error=String(e.message).slice(0,180);
    console.error(suite, name, result.error);
    process.exitCode=1;
  }
  result.durationMs = +(performance.now()-then).toFixed(3);
  results.push(result);
}

for (const [name,input,out] of [
 ['plain','Học ORCA','Học ORCA'],['empty',null,''],['ampersand','A&B','A&amp;B'],
 ['open bracket','<','&lt;'],['close bracket','>','&gt;'],['quotes','"ORCA"','&quot;ORCA&quot;']
]) check('HTML',name,()=>assert.equal(ctx.escapeHtml(input),out));

for (const [size,out] of [[-10,'0 KB'],[0,'0 KB'],[1,'1 KB'],[1536,'2 KB'],[1048576,'1.0 MB'],[1572864,'1.5 MB']])
  check('File size',size+' bytes',()=>assert.equal(ctx.formatBytesHuman(size),out));
for (const [name,top,h,view,out] of [
 ['short',0,400,700,100],['fits',0,600,600,100],['top',0,2000,1000,0],
 ['negative',-80,1400,400,0],['midpoint',500,2000,1000,50],['rounding',1,6,3,33],['overscroll',2000,1500,500,100]
]) check('Reader',name,()=>assert.equal(ctx.readingPercent(top,h,view),out));

for (const [text,field,answer] of [
 ['https://github.com/example/orca.git','cloneCmd','git clone https://github.com/example/orca.git'],
 ['https://gist.github.com/example/123','isGist',true],
 ['https://youtu.be/abcdefghijk','videoId','abcdefghijk'],
 ['https://www.youtube.com/watch?v=abcdefghijk','type','youtube'],
 ['example.org/path','hostname','example.org'],['http://example.org/','isSecure',false],
 ['  ',null,null],['https://example.org/%zz',null,null]
]) check('Link parser',text||'empty',()=>{
  const result=ctx.window.parseOrcaSharedLink(text);
  assert.equal(field ? result[field] : result,answer);
});

for (const [lang,translated,answer] of [['vi',false,'Chào'],['vi',true,'Hello'],['en',false,'Hello'],['en',true,'Chào']])
  check('Locale',lang+' translated='+translated,()=>{
    state.lang=lang;
    assert.equal(ctx.getPostText({titleVi:'Chào',titleEn:'Hello',aiTranslated:translated},'title'),answer);
  });
for (const [role,ok] of [[null,false],['MEMBER',false],['ADMIN',true]])
  check('Admin UI',role||'guest',()=>{
    state.currentUser=role ? {id:'me',role} : null;
    assert.equal(ctx.isCurrentUserAdmin(),ok);
  });
state.friendPairs[ctx.makeDmPairKey('a','b')]=true;
for (const [a,b,out] of [['a','b',true],['b','a',true],['a','a',false],['a','c',false],[null,'b',false]])
  check('Friend list',a+' / '+b,()=>assert.equal(ctx.areUsersFriends(a,b),out));

state.currentUser={id:'me',role:'MEMBER'};
state.bookmarksByUser={me:{one:true}};
state.posts=[
  {id:'one',titleVi:'Đọc sâu',titleEn:'Deep reading',summaryVi:'Ghi chú',summaryEn:'Notes',
   category:'read',level:'student',agents:['Codex'],topicTags:['UX']},
  {id:'two',titleVi:'Truy vấn',titleEn:'Query',summaryVi:'Dữ liệu',summaryEn:'Data',
   category:'mcp',level:'engineer',agents:[],topicTags:['SQL'],sharedUrl:'https://example.org/'}
];
for (const [filters,ids] of [
 [{},['one','two']],[{savedOnly:true},['one']],[{filterAudience:'engineer'},['two']],
 [{filterCategory:'read'},['one']],[{filterAgent:'Codex'},['one']],[{search:' đỌc '},['one']],
 [{search:'QUERY'},['two']],[{search:'example.org'},['two']],[{search:'UX',filterCategory:'mcp'},[]]
]) check('Feed',JSON.stringify(filters),()=>{
  Object.assign(state,{savedOnly:false,filterAudience:'all',filterCategory:'all',filterAgent:'All',search:''},filters);
  assert.deepEqual(Array.from(ctx.getFilteredPosts(),p=>p.id),ids);
});

const fixture = name=>fs.readFileSync(path.join(here,'../automation/fixtures',name));
const normal = fixture('orca-postgres-readonly-mcp-v2.zip');
const review = fixture('flagged-installer-payload.zip');
for(const [name,buf,property,expected] of [
 ['normal archive',normal,'validZipMagic',true],['normal entries',normal,'flaggedEntry',false],
 ['installer marker',review,'flaggedEntry',true],['path in fixture',normal,'zipSlip',false],
 ['plain text',Buffer.from('plain'),'validZipMagic',false],
 ['partial header',Buffer.from([80,75,3]),'validZipMagic',false]
]) check('ZIP preview',name,()=>{
  const bytes=Uint8Array.from(buf).buffer;
  const info=ctx.parseZipEntriesAndSecurity(bytes,'sample.zip');
  assert.equal(Boolean(info[property]),expected);
});

const migration='database/migrations/';
const backend='backend/src/main/resources/db/migration/';
const v1='V1__init_schema.sql';
const v2='V2__seed_admin_and_foundation_posts.sql';
const sql=read(migration+v1);
const tables=[...sql.matchAll(/CREATE\s+TABLE\s+([a-z0-9_]+)\s*\(([\s\S]*?)\n\);/gi)];
const schema = new Map(tables.map(m=>[m[1],m[2]]));
check('Schema','32 named application tables',()=>{assert.equal(tables.length,32);assert.equal(schema.size,32);});
for(const file of [v1,v2]) check('Migration',file,()=>assert.equal(read(migration+file),read(backend+file)));
for(const [table,pattern] of [
 ['chat_rooms',/is_community BOOLEAN NOT NULL DEFAULT FALSE/i],
 ['chat_room_members',/PRIMARY KEY \(room_id, user_id\)/i],
 ['saved_bookmarks',/UNIQUE \(user_id, post_id\)/i],
 ['posts',/title_en[\s\S]*content_markdown_en/i],
 ['qa_questions',/body_markdown_en/i],
 ['qa_votes',/PRIMARY KEY \(answer_id, user_id\)/i],
 ['media_assets',/binary_data BYTEA/i],
]) check('Schema',table,()=>assert.match(schema.get(table),pattern));
assert.equal(results.length,64);
const summary={
  executedAt:new Date().toISOString(),totalUnitTests:results.length,
  passed:results.filter(x=>x.status==='PASSED').length,
  failed:results.filter(x=>x.status==='FAILED').length,results
};
const reportDir=process.env.ORCA_NODE_REPORT_DIR || path.join(here,'reports');
fs.mkdirSync(reportDir,{recursive:true});
fs.writeFileSync(path.join(reportDir,'unit_test_results.json'),JSON.stringify(summary,null,2)+'\n');
const lines = ['# Kiểm thử Node.js của ORCA WEB','',
 'Các ca chạy trực tiếp hàm giao diện và kiểm tra lược đồ SQL. Kết quả JUnit, Vitest và Playwright được thống kê riêng.','',
 'Đạt '+summary.passed+'/'+results.length+' ca. Có '+summary.failed+' ca lỗi.','',
 '| Nội dung | Số ca đạt | Tổng |','|---|---:|---:|'];
for (const name of new Set(results.map(r=>r.suite))) {
  const group=results.filter(r=>r.suite===name);
  lines.push('| '+name+' | '+group.filter(r=>r.status==='PASSED').length+' | '+group.length+' |');
}
fs.writeFileSync(path.join(reportDir,'UNIT_TEST_SUMMARY.md'),lines.join('\n')+'\n');
console.log('NODE '+summary.passed+'/'+results.length);
