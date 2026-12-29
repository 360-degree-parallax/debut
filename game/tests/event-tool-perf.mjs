// 이벤트 툴의 빠르기를 잰다. 이벤트가 3,000개가 되게 새 이벤트를 채워 넣고 네 가지 일의 걸린 시간을 찍는다.
// 실행(game/에서): node tests/event-tool-perf.mjs [이미 만든 html]
// 재는 값 = 화면 코드가 끝나고 자리까지 다시 잡을 때까지(그리기 시간은 뺀다).
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const SIZE = +(process.env.SIZE ?? 3000), TIMES = 9; // SIZE=10000이면 채운 이벤트로 1만 개를 만들어 잰다

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1363, height: 800 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // 그림은 재는 것과 상관없어 비워 둔다
  await page.route('http://tool.test/**', (r) => (new URL(r.request().url()).pathname === '/events.html' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: readFileSync(html) }) : r.fulfill({ status: 204 })));
  await page.goto('http://tool.test/events.html#v=week'); await page.waitForFunction(() => window.TOOL);
  const had = await page.evaluate(() => TOOL.EV.size), add = Math.max(1, SIZE - had);
  await page.evaluate((add) => {
    const events = {}, days = {};
    for (let i = 0; i < add; i++) {
      const id = 'e.perf' + String(i).padStart(4, '0');
      events[id] = { title: `채운 이벤트 ${i}`, kind: '장면', who: ['T01'], cmds: [{ c: 'say', who: 'T01', text: `채운 글 ${i}번` }, { c: 'say', who: 'manager', text: '다음에 봐요.' }] };
      days[id] = { day: i % 84, spot: 'night', order: 1000 + i };
    }
    localStorage.setItem('debut.tool.2', JSON.stringify({ events, days }));
  }, add);
  await page.reload(); await page.waitForFunction(() => window.TOOL);

  const rows = await page.evaluate(async (times) => {
    const frame = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));
    const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const out = [];
    const measure = async (name, run, ready = () => {}) => {
      const t = [];
      for (let i = 0; i < times; i++) {
        await ready(i); await frame();
        const a = performance.now(); run(i); void document.body.offsetHeight; t.push(performance.now() - a);
        await frame();
      }
      t.sort((a, b) => a - b); out.push([name, t[times >> 1], t.at(-1)]);
    };

    TOOL.openItem('이벤트', 'e.perf0000');
    let el;
    const line = () => $('.detail .say [contenteditable]');
    await measure('대사 한 글자 입력: 글쇠', () => document.execCommand('insertText', false, '가'), () => { el = line(); el.focus(); getSelection().selectAllChildren(el); getSelection().collapseToEnd(); });
    el.blur();
    await measure('대사 한 글자 입력: 칸을 벗어나 저장', () => el.blur(), () => { el = line(); el.focus(); el.textContent += '나'; });
    await measure('이벤트 고르기: 목록', (i) => $$('.items button')[i + 1].click());
    await measure('검색: 있는 말', () => { const q = $('.top input[type=search]'); q.value = '연습'; q.dispatchEvent(new Event('input')); });
    await measure('검색: 없는 말(끝까지 찾음)', () => { const q = $('.top input[type=search]'); q.value = '없는말없는말'; q.dispatchEvent(new Event('input')); });
    const q = $('.top input[type=search]'); q.value = ''; q.dispatchEvent(new Event('input'));
    TOOL.toMap('본편'); await frame();
    await measure('이벤트 고르기: 맵', (i) => $$('.world button.n.ev:not(.faint)')[i % 3].click());
    const maps = ['LINK', '본편', '전체'];
    await measure('맵 바꾸기', (i) => TOOL.toMap(maps[i % maps.length]));
    TOOL.setView('week'); await frame();
    await measure('주 바꾸기: 주간표', (i) => $$('.rail button.wk')[i % 8].click());
    await measure('보기 바꾸기', (i) => TOOL.setView(['list', 'day', 'week'][i % 3]));
    return { out, size: TOOL.EV.size, nodes: TOOL.nodes.size };
  }, TIMES);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`이벤트 ${rows.size}개(있던 ${had} + 채운 ${add}) · ${TIMES}번씩 · Chromium ${browser.version()} · ${cpus()[0].model.trim()} ${cpus().length}코어`);
  const pad = (s, n) => s + ' '.repeat(Math.max(0, n - [...s].reduce((w, c) => w + (c.charCodeAt(0) > 0x2000 ? 2 : 1), 0)));
  console.log(pad('한 일', 40) + '가운데값(ms)  최댓값(ms)');
  for (const [name, mid, max] of rows.out) console.log(pad(name, 40) + mid.toFixed(1).padStart(12) + max.toFixed(1).padStart(12));
} finally { await browser.close(); }
