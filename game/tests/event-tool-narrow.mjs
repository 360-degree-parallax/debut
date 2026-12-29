// 이벤트 맵을 세로로 든 폰(390×844 · 360×740)과 PC에서 볼 때: 글자와 단추가 겹치거나 화면 밖으로 잘리지 않고, 가장 작은 글자가 12px이다.
// 게임은 가로 전용이고, 세로로도 보는 것은 이 도구뿐이다. 실행(game/에서): node tests/event-tool-narrow.mjs [만든 HTML]
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html#`;
const VIEWS = ['v=road', 'v=week', 'v=day', 'v=list', 'v=map', 'v=dash', 'v=check', 'v=week&e=TALK%2Fcough', 'v=list&e=TALK%2Fcough', ...['멤버', '지표', '음악', '의상', '운영', '원본 자료'].map((db) => ({ db }))];

/** 눈에 보이는 것만 재서 돌려준다: 가로로 넘친 폭, 서로 겹친 단추, 12px보다 작은 글자 */
const look = () => {
  const seen = (e) => {
    let r = e.getBoundingClientRect(), b = { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) };
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return null;
    for (let a = e.parentElement; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflow === 'visible') continue; const q = a.getBoundingClientRect(); b = { left: Math.max(b.left, q.left), top: Math.max(b.top, q.top), right: Math.min(b.right, q.right), bottom: Math.min(b.bottom, q.bottom) }; }
    return b.right - b.left > 1 && b.bottom - b.top > 1 ? b : null;
  };
  const name = (e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 16), hits = [];
  for (const bar of document.querySelectorAll('.top, .viewbar, .dbtabs, .lhead, .rd-top, .dtools, .tv-row, .pacts, .ds-top')) {
    const l = [...bar.querySelectorAll('button, select, .week, h2, .tv-title b, .tv-time, .tv-fx, .tv-count')].filter((e) => !e.parentElement.closest('button')).map((e) => [e, seen(e)]).filter((x) => x[1]);
    l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, q]) => { if (!a.contains(b) && !b.contains(a) && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) hits.push(`${bar.className}: ${name(a)} × ${name(b)}`); }));
  }
  const small = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const e = walk.currentNode.parentElement; if (walk.currentNode.data.trim() && e.getClientRects().length && !['SCRIPT', 'STYLE'].includes(e.tagName) && parseFloat(getComputedStyle(e).fontSize) < 12) small.add(`${e.className?.baseVal ?? e.className} ${getComputedStyle(e).fontSize} ${name(e)}`); }
  const top = document.querySelector('.top');
  return { over: Math.max(document.documentElement.scrollWidth - innerWidth, Math.round(Math.max(...[...top.querySelectorAll('button')].map((e) => e.getBoundingClientRect().right)) - innerWidth)), hits, small: [...small] };
};

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const bad = [];
  await Promise.all([[390, 844], [360, 740], [1363, 800]].map(async ([width, height]) => {
    const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' }); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => bad.push(`${width} ${e.message}`));
    await p.goto(url + 'v=week'); await p.waitForFunction(() => window.TOOL);
    for (const v of VIEWS) {
      if (typeof v === 'string') await p.evaluate((h) => { location.hash = h; }, v);
      else { await p.evaluate(() => { location.hash = 'v=db'; }); await p.locator('.dbtabs .tabs button', { hasText: v.db }).click(); }
      await p.waitForTimeout(200);
      const r = await p.evaluate(look), at = `${width}×${height} ${v.db ?? v}`;
      if (r.over > 0 || r.hits.length || r.small.length) bad.push([at, r]);
      if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/narrow-${width}-${VIEWS.indexOf(v)}.png` });
    }
    if (width > 640) return;
    // 타임라인의 「목록」: 한 이벤트가 두 줄이라 제목과 시각이 겹치지 않는다
    for (const day of [0, 4, 11]) {
      await p.evaluate((d) => { location.hash = 'v=day'; TOOL.ui.day = d; TOOL.show('이벤트'); }, day); await p.getByRole('group', { name: '보기 방식' }).getByRole('button', { name: '목록' }).click(); await p.locator('.tv-row').first().waitFor();
      const r = await p.evaluate(look); if (r.over > 0 || r.hits.length || r.small.length) bad.push([`${width} 목록 ${day}`, r]);
      if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/narrow-${width}-tv${day}.png` });
    }
    // 이벤트 화면: 고르기가 그림보다 위, 멤버 이름이 화면 안. 목록 머리는 한 줄
    await p.evaluate(() => { location.hash = 'v=db'; }); await p.locator('.dbtabs .tabs button', { hasText: '멤버' }).click();
    const [who, art, head] = await Promise.all(['.mbwho select', '.mbart', '.mbhead h2'].map((s) => p.locator(s).boundingBox()));
    assert.ok(who.y + who.height <= art.y && art.y + art.height <= head.y && art.height < 200 && head.y + head.height < height * .65, '멤버: 고르기 → 그림 → 이름');
    await p.evaluate(() => { location.hash = 'v=list'; }); await p.locator('.lt .bd').waitFor();
    // 보드(위에서 봤다)에서 표로 바꿔 표의 겹침 · 넘침도 본다
    await p.getByRole('button', { name: '표', exact: true }).click(); await p.locator('.lr').first().waitFor();
    { const r = await p.evaluate(look); if (r.over > 0 || r.hits.length || r.small.length) bad.push([`${width} 표`, r]); }
    assert.equal(await p.locator('.lt .lhead > *').evaluateAll((l) => new Set(l.map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2 / 12); })).size), 1, '목록 머리 한 줄');
    assert.ok((await p.locator('.vrows').boundingBox()).y < 220, '첫 이벤트가 화면 위쪽에서 시작한다');
  }));
  assert.deepEqual(bad, [], JSON.stringify(bad, null, 1));
  console.log('좁은 화면: 겹침 · 넘침 · 12px 통과');
} finally { await browser?.close(); server.close(); }
