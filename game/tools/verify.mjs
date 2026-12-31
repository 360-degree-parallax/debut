// 검사를 한 번에, 겹쳐서 돌림. 검사 목록은 여기 한 곳(CI · 배포 · 손으로 돌릴 때 모두 같은 목록).
//   node tools/verify.mjs                 전부(형식 · 시험 · 빌드 · 화면)
//   node tools/verify.mjs --screens       화면만(dist가 이미 있어야 함. --build를 붙이면 먼저 빌드)
//   node tools/verify.mjs --unit          형식 · 시험만
//   --shard 2/4  화면을 네 묶음으로 나눈 둘째 · --only 844,readable  고른 것만 · --jobs 4  동시에 몇 개 · --list  목록만
// 실패한 화면 시험은 다른 것이 끝난 뒤 혼자 한 번 더 돌리고, 다시 돌린 것은 결과에 꼭 적음(숨기지 않음).
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { createServer as net } from 'node:net';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined);
const node = process.execPath;
const SIZES = [720, 667, 844, 932, 1024, 1363];
// [이름, 어림 초]. 어림 초(2026-12-26 GitHub에서 잰 값)는 묶음을 고르게 나누고 긴 것부터 시작하는 데만 씀
const UI = [['purchase-flow', 60], ['urgent-link', 125], ['rel-fx', 60], ['link-auto', 80], ['week1-night', 70], ['road-wall', 55], ['friday-bye', 100], ['empty-preview', 35],
  ['home-day', 100], ['scene-resume', 60], ['story-stuck', 45], ['vn-answer', 80], ['vn-gauge', 45], ['offseason-studio', 50], ['feedback-routes', 130], ['readable', 30], ['night-bubble', 145], ['offer-fit-ui', 75],
  ['shoot-partner-ui', 95], ['member-practice-ui', 40], ['pair-practice-ui', 160], ['week-theme-ui', 250], ['morning-card-ui', 200], ['exit-watch-ui', 110], ['crisis-ui', 60], ['album-take-ui', 60], ['path-ui', 90], ['outside-friends-ui', 70], ['together-ui', 70], ['day-dial-ui', 100], ['weekend-four-ui', 60], ['play-errors-ui', 215], ['seen-live-ui', 120], ['live-link-ui', 150], ['story-wait-ui', 60], ['rival-ui', 50], ['entrust-ui', 40], ['pair-fit-ui', 45], ['event-tool-ui', 60], ['event-tool-play', 60], ['event-tool-outlook', 30], ['event-tool-member', 50], ['event-tool-people', 60], ['event-tool-level', 30], ['event-tool-source', 40], ['event-tool-set', 40], ['event-tool-dash', 40], ['event-tool-find', 40], ['event-tool-quality', 20], ['event-tool-board', 25], ['event-tool-life', 25], ['event-tool-start', 60], ['test-play', 90]];
const unit = [
  { name: 'types', sec: 15, cmd: [node, 'node_modules/typescript/bin/tsc', '--noEmit'] },
  { name: 'tests', sec: 90, cores: 2, first: true, cmd: [node, 'node_modules/vitest/vitest.mjs', 'run'] },
  { name: 'config', sec: 2, cmd: [node, 'tools/check-config.mjs'] },
  { name: 'screen-db', sec: 2, cmd: [node, 'tests/screen-db.mjs'] },
  { name: 'cg-page', sec: 2, cmd: ['python3', '../04-scenario/cg-page.py', '--check'] },
  { name: 'event-db', sec: 1, cmd: [node, 'tools/event-apply.mjs', '--check'] },
  { name: 'event-tool', sec: 10, cmd: [node, 'tools/event-tool/build.mjs', '--check'] },
];
const screens = [
  ...SIZES.map((w) => ({ name: `layout-${w}`, sec: 170, site: 'dist', cmd: [node, 'tools/layout-check.mjs'], env: { LAYOUT_SIZE: String(w) } })),
  { name: 'mobile', sec: 70, site: 'dist', cmd: [node, 'tools/mobile-landscape.mjs'] },
  { name: 'desktop', sec: 40, site: 'dist', cmd: [node, 'tools/desktop-landscape.mjs'] },
  { name: 'pages', sec: 5, cmd: ['python3', 'tools/check-pages.py', 'dist'] },
  { name: 'store146', sec: 60, site: 'dev', cmd: [node, 'tests/store146.mjs'] },
  ...UI.map(([n, sec]) => ({ name: n, sec, cmd: [node, `tests/${n}.mjs`] })),
];
let list = has('--unit') ? unit : has('--screens') ? screens : [...unit, ...screens];
const shard = val('--shard')?.split('/').map(Number);
if (shard) {
  const box = Array.from({ length: shard[1] }, () => ({ s: 0, t: [] }));
  for (const t of [...list].sort((a, b) => b.sec - a.sec || a.name.localeCompare(b.name))) { const b = box.reduce((x, y) => (y.s < x.s ? y : x)); b.t.push(t); b.s += t.sec; }
  list = box[shard[0] - 1].t;
}
const only = val('--only')?.split(',');
if (only) {
  list = [...unit, ...screens].filter((t) => only.includes(t.name) || only.includes(t.name.replace('layout-', '')));
  if (list.length !== only.length) { console.error('모르는 이름이 있음: ' + only.join(', ')); process.exit(2); }
}
list = [...list].sort((a, b) => Number(!!b.first) - Number(!!a.first) || b.sec - a.sec); // 자리를 둘 쓰는 시험은 맨 먼저
if (has('--list')) { for (const t of list) console.log(t.name, t.sec); process.exit(0); }

const LOG = process.env.VERIFY_LOGS ?? 'verify-logs';
mkdirSync(LOG, { recursive: true });
const cache = mkdtempSync(join(tmpdir(), 'verify-')); // 시험마다 따로 쓰는 vite 캐시. 끝나면 지움
const port = () => new Promise((ok, no) => { const s = net(); s.once('error', no); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const kids = new Set();
const start = (cmd, env, log) => {
  const fd = openSync(log, 'w');
  const c = spawn(cmd[0], cmd.slice(1), { stdio: ['ignore', fd, fd], detached: true, env: { ...process.env, PLAIN_EVENTS: '1', ...env } });
  closeSync(fd); kids.add(c); c.once('exit', () => kids.delete(c)); return c;
};
const stop = (c) => { try { process.kill(-c.pid); } catch { /* 이미 끝남 */ } };
const cleanup = () => { for (const c of kids) stop(c); rmSync(cache, { recursive: true, force: true }); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const run = (t, tag = '') => new Promise((ok) => {
  const at = Date.now();
  const c = start(t.site ? [...t.cmd, sites[t.site]] : t.cmd, { VITE_CACHE_DIR: join(cache, t.name + tag), ...t.env }, join(LOG, `${t.name}${tag}.log`));
  const timer = setTimeout(() => stop(c), 900_000);
  c.once('error', () => ok({ code: 127, sec: 0 }));
  c.once('exit', (code) => { clearTimeout(timer); ok({ code: code ?? 1, sec: Math.round((Date.now() - at) / 1000) }); });
});
const sites = {};
const site = async (kind) => {
  const p = await port();
  const c = start([node, 'node_modules/vite/bin/vite.js', ...(kind === 'dist' ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(p), '--strictPort', '--bypass-lock'], { VITE_CACHE_DIR: join(cache, `site-${kind}`) }, join(LOG, `site-${kind}.log`));
  sites[kind] = `http://127.0.0.1:${p}/`;
  for (let i = 0; i < 240; i++) { try { if ((await fetch(sites[kind])).ok) return; } catch { /* 아직 안 뜸 */ } if (c.exitCode !== null) break; await wait(250); }
  throw new Error(`${kind} 서버가 뜨지 않음(${LOG}/site-${kind}.log)`);
};

const t0 = Date.now();
const result = {};
let fail = [];
try {
  const needDist = list.some((t) => t.site === 'dist' || t.name === 'pages');
  if (has('--build') || (needDist && !has('--screens') && !only)) {
    const r = await run({ name: 'build', cmd: [node, 'node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn', '--bypass-lock'] });
    console.log(`${r.code ? '실패' : '통과'} build ${r.sec}초`);
    if (r.code) throw new Error('빌드 실패');
  }
  if (needDist && !existsSync('dist/index.html')) throw new Error('dist가 없음. --build를 붙이세요');
  await Promise.all([...new Set(list.map((t) => t.site).filter(Boolean))].map(site));
  const JOBS = Number(val('--jobs') ?? Math.max(2, cpus().length));
  const queue = [...list];
  let used = 0;
  await new Promise((done) => {
    const next = () => {
      if (!queue.length && !used) return done();
      for (let i = 0; i < queue.length; i++) {
        const t = queue[i], w = Math.min(t.cores ?? 1, JOBS);
        if (used + w > JOBS) continue;
        queue.splice(i--, 1); used += w;
        run(t).then((r) => { used -= w; result[t.name] = r; if (r.code) fail.push(t); console.log(`${r.code ? '실패' : '통과'} ${t.name} ${r.sec}초`); next(); });
      }
    };
    next();
  });
  const again = fail.filter((t) => screens.includes(t));
  for (const t of again) { // 화면 시험만 한 번 더. 형식 · 단위 시험은 다시 돌리지 않음
    const r = await run(t, '-again');
    result[t.name] = { ...r, retried: true };
    if (!r.code) fail = fail.filter((x) => x !== t);
    console.log(`${r.code ? '또 실패' : '두 번째에 통과'} ${t.name} ${r.sec}초`);
  }
} catch (e) { console.error(String(e.message ?? e)); fail.push({ name: 'setup' }); } finally { cleanup(); }
const retried = Object.keys(result).filter((k) => result[k].retried);
let sha = ''; try { sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* git 밖 */ }
const sum = { sha, ok: !fail.length, seconds: Math.round((Date.now() - t0) / 1000), failed: fail.map((t) => t.name), retried, result };
writeFileSync(join(LOG, 'result.json'), JSON.stringify(sum, null, 1));
for (const t of fail) if (t.cmd) { const f = join(LOG, `${t.name}${result[t.name]?.retried ? '-again' : ''}.log`); console.log(`\n── ${t.name}\n` + readFileSync(f, 'utf8').split('\n').slice(-40).join('\n')); }
console.log(`\n${sum.ok ? '모두 통과' : '실패: ' + sum.failed.join(', ')} · ${Object.keys(result).length}개 · ${sum.seconds}초${retried.length ? ' · 다시 돌린 것: ' + retried.join(', ') : ''}`);
process.exit(sum.ok ? 0 : 1);
