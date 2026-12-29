#!/usr/bin/env node
// Rebuild ORCA in place. Existing PostgreSQL data and ZIP volumes are preserved.
import { execFileSync, execSync, spawn } from 'node:child_process';
import { parseEnv } from 'node:util';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROJ_DIR = path.join(ROOT_DIR, 'Orca-Platform');
const isWin = os.platform() === 'win32';
const isMac = os.platform() === 'darwin';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function runQuiet(cmd, cwd = ROOT_DIR, env = process.env) {
  try {
    return execSync(cmd, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function runInherit(cmd, cwd = ROOT_DIR, env = process.env) {
  execSync(cmd, { cwd, env, stdio: 'inherit' });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

async function pickFreePort(preferred, fallbacks) {
  if (await isPortFree(preferred)) return String(preferred);
  for (const fb of fallbacks) {
    if (await isPortFree(fb)) return String(fb);
  }
  return new Promise((resolve, reject) => {
    const sock = net.createServer().once('error', reject);
    sock.listen(0, '127.0.0.1', () => { const p = sock.address().port; sock.close(() => resolve(String(p))); });
  });
}

async function ensureDockerDaemonReady() {
  console.log('\n[BƯỚC 1/6] Kiểm tra trạng thái Docker Engine...');
  if (runQuiet('docker info') !== null) {
    console.log('  ✓ Docker Engine đã sẵn sàng.');
    return;
  }
  console.log('  ⟳ Docker Desktop chưa bật — đang tự động khởi chạy Docker Engine...');
  if (isWin) {
    const winDocker = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';
    if (fs.existsSync(winDocker)) {
      spawn(winDocker, [], { detached: true, windowsHide: true, stdio: 'ignore' }).unref();
    } else {
      runQuiet('powershell -NoProfile -Command "Start-Process -WindowStyle Hidden \'Docker Desktop\'"');
    }
  } else if (isMac) {
    runQuiet('open -a Docker');
  } else {
    runQuiet('systemctl start docker');
  }

  for (let i = 1; i <= 55; i++) {
    await sleep(3000);
    if (runQuiet('docker info') !== null) {
      console.log('  ✓ Docker Engine đã khởi động hoàn tất!');
      return;
    }
  }
  throw new Error('Không thể kết nối Docker Engine sau 165 giây. Hãy kiểm tra cài đặt Docker Desktop.');
}

function printSelfHealingDiagnostics() {
  console.log('\n[SELF-HEALING DIAGNOSTICS] Trạng thái các container hiện tại:');
  console.log(runQuiet('docker ps -a') || '(Không đọc được docker ps)');
  for (const svc of ['orca-postgres', 'orca-backend', 'orca-frontend', 'orca-gateway']) {
    const lg = runQuiet(`docker logs --tail 60 ${svc} 2>&1`);
    if (lg) console.log(`\n--- Logs ${svc} ---\n${lg}`);
  }
}

function compose(args, env) {
  execFileSync('docker', ['compose', '-f', 'docker-compose.yml', '-f', 'docker-compose.public.yml', ...args],
    { cwd: PROJ_DIR, env, stdio: 'inherit', windowsHide: true });
}

async function buildAndStartStackWithSelfHealing(env) {
  try {
    compose(['build'], env);
  } catch {
    await sleep(2500);
    compose(['build'], env);
  }
  // Start the tunnel only after the database is ready and all demo accounts are reserved.
  compose(['up', '-d', '--wait', '--wait-timeout', '240', 'orca-gateway'], env);
}

async function waitForRealOrcaHtml(url, maxWaitSec = 45) {
  const attempts = Math.max(1, Math.floor(maxWaitSec / 2));
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        const html = await res.text();
        if (html.includes('orcaSegmentedGlassBar') && html.includes('ORCA')) {
          return true;
        }
      }
    } catch {}
    await sleep(2000);
  }
  return false;
}

async function waitForHttp200(url, maxWaitSec = 160) {
  const attempts = Math.max(1, Math.floor(maxWaitSec / 2));
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return true;
    } catch {}
    await sleep(2000);
  }
  return false;
}

async function servicePort(envKey, name, inside, ports) {
  const mapped = runQuiet('docker port ' + name + ' ' + inside + '/tcp');
  const actual = mapped?.match(/:(\d+)$/)?.[1];
  const wanted = process.env[envKey] || actual;
  if (wanted) {
    if (!/^\d{1,5}$/.test(wanted) || Number(wanted) < 1 || Number(wanted) > 65535) throw new Error(envKey);
    return wanted;
  }
  return pickFreePort(ports[0], ports.slice(1));
}

async function waitForQuickTunnel(maxWaitSec) {
  const deadline = Date.now() + maxWaitSec * 1000;
  let nextNotice = 0;
  while (Date.now() < deadline) {
    // A container can serve the same URL for days. Ignore previous restarts.
    const started = runQuiet('docker inspect -f "{{.State.StartedAt}}" orca-public-tunnel');
    const logs = started && /^[0-9TZ.:-]+$/.test(started)
      ? runQuiet('docker logs --since ' + started + ' orca-public-tunnel 2>&1') : '';
    const edge = logs?.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/g)?.at(-1);
    if (edge) {
      try {
        const signal = AbortSignal.timeout(Math.max(1, Math.min(15000, deadline - Date.now())));
        const page = await fetch(edge, { signal, redirect: 'error' });
        const html = await page.text();
        if (page.status === 200 && html.includes('orcaSegmentedGlassBar') && html.includes('ORCA')) {
          const response = await fetch(edge + '/api/v1/posts', { signal, redirect: 'error' });
          const posts = response.ok && await response.json();
          if (Array.isArray(posts) && posts.some(p => p.isAdminFoundation || p.adminFoundation)) {
            return edge;
          }
        }
      } catch {
        // DNS can lag behind a healthy cloudflared connector.
      }
    }
    if (Date.now() >= nextNotice) {
      console.log('Chờ DNS, trang chủ và API Cloudflare. Giữ nguyên đường hầm hiện tại.');
      nextNotice = Date.now() + 60000;
    }
    await sleep(Math.min(edge ? 10000 : 2000, Math.max(0, deadline - Date.now())));
  }
  return null;
}

async function tryProvisionOrcaBrandedDomain(env) {
  if (!env.ORCA_PUBLIC_URL) return null;
  const origin = new URL(env.ORCA_PUBLIC_URL);
  if (origin.protocol !== 'https:' || !origin.hostname.includes('orca')) throw new Error('Invalid ORCA_PUBLIC_URL');
  if (!await waitForRealOrcaHtml(origin.origin)) throw new Error('Điểm truy cập HTTPS chưa sẵn sàng');
  return origin.origin;
}

function runScript(filename, env, ...args) {
  execFileSync(process.execPath, [path.join(__dirname, filename), ...args], {
    cwd: ROOT_DIR, env, stdio: 'inherit', windowsHide: true,
  });
}

async function main() {
  await ensureDockerDaemonReady();
  const envFile = process.env.ORCA_ENV_FILE ||
    path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.config'), 'Orca-Web', 'local.env');
  const env = { ...(fs.existsSync(envFile) ? parseEnv(fs.readFileSync(envFile,'utf8')) : {}), ...process.env };
  const tunnelWait = Number(env.ORCA_TUNNEL_WAIT_SECONDS || 1200);
  if (env.ORCA_ENABLE_TUNNEL === '1' && (!Number.isSafeInteger(tunnelWait) || tunnelWait < 1 || tunnelWait > 3600)) {
    throw new Error('ORCA_TUNNEL_WAIT_SECONDS phải là số nguyên từ 1 đến 3600.');
  }
  const pg = await servicePort('ORCA_PG_PORT', 'orca-postgres', 5432, [5432,5433,15432]);
  const api = await servicePort('ORCA_BACKEND_PORT', 'orca-backend', 8080, [8080,8081,18080]);
  const web = await servicePort('ORCA_FRONTEND_PORT', 'orca-frontend', 3000, [3000,3001,13000]);
  const gw = await servicePort('ORCA_GATEWAY_PORT', 'orca-gateway', 80, [8088,8089,18088]);
  const tls = await servicePort('ORCA_TLS_PORT', 'orca-gateway', 443, [8443,8444,18443]);
  const localGatewayUrl = 'http://localhost:' + gw;
  Object.assign(env, {
    ORCA_PG_PORT: pg, ORCA_BACKEND_PORT: api, ORCA_FRONTEND_PORT: web, ORCA_GATEWAY_PORT: gw, ORCA_TLS_PORT: tls,
    ORCA_GATEWAY_URL: localGatewayUrl, ORCA_API_URL: localGatewayUrl + '/api/v1',
    ORCA_CORS_ALLOWED_ORIGINS: ['http://localhost:'+web, 'http://127.0.0.1:'+web,
      localGatewayUrl, 'https://localhost:'+tls].join(','),
  });
  await buildAndStartStackWithSelfHealing(env);
  if (!await waitForRealOrcaHtml(localGatewayUrl) || !await waitForHttp200(env.ORCA_API_URL + '/posts')) {
    throw new Error('Gateway chưa sẵn sàng');
  }
  runScript('05_SEED_LIVE_USERS_AND_DB_MEDIA.mjs', env);
  runScript('06_VERIFY_FULLSTACK_AND_PUBLIC_LINK.mjs', env);
  let cloudflareEdgeHttpsUrl = null;
  if (env.ORCA_ENABLE_TUNNEL === '1') {
    compose(['up', '-d', '--no-deps', 'orca-public-tunnel'], env);
    cloudflareEdgeHttpsUrl = await waitForQuickTunnel(tunnelWait);
  }
  const stable = await tryProvisionOrcaBrandedDomain(env);
  const publicHttpsUrl = stable || cloudflareEdgeHttpsUrl;
  if (publicHttpsUrl) runScript('06_VERIFY_FULLSTACK_AND_PUBLIC_LINK.mjs', env, '--public-url', publicHttpsUrl);
  const summary = {
    deployedAt: new Date().toISOString(), publicHttpsUrl, orcaBrandedHttpsUrl: stable, cloudflareEdgeHttpsUrl,
    localGatewayUrl, localHttpsUrl: 'https://localhost:' + tls, backendApiUrl: 'http://localhost:' + api + '/api/v1/posts',
    ports: { postgres: +pg, backend: +api, frontend: +web, gateway: +gw, https: +tls },
  };
  fs.writeFileSync(path.join(__dirname, 'LAST_LIVE_DEPLOYMENT.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(summary);
  if (env.ORCA_ENABLE_TUNNEL === '1' && !cloudflareEdgeHttpsUrl) throw new Error('Không xác nhận được Cloudflare Edge.');
}

main().catch((error) => {
  console.error(error.message);
  printSelfHealingDiagnostics();
  process.exitCode = 1;
});
