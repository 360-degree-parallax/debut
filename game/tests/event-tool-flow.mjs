// 이벤트 툴의 「플로우」: 전체 구조 · 이벤트 연결 · 조건 추적 · 연결 고치기와 되돌리기.
// 실행(game/에서): node tests/event-tool-flow.mjs [이미 만든 html]
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  if (path === '/favicon.ico' || !file) return r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
  r.writeHead(200, path.endsWith('.html') ? { 'content-type': 'text/html; charset=utf-8' } : {}).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html#v=week`;

const say = { c: 'say', who: '', text: '글.' };
const scene = (title, cmds = [say], more = {}) => ({ title, kind: '장면', who: [], cmds, ...more });
const SEED = {
  events: {
    'e.a': scene('연습실 앞', [say, { c: 'ask', opts: [{ id: 'o1', label: '다가간다', go: 'e.b', list: [] }, { id: 'o2', label: '기다린다', list: [] }] }]),
    'e.b': scene('태건의 연락'), 'e.c': scene('혼자 남은 연습실'), 'e.d': scene('다음 날 아침', [say], { cond: { all: [{ ev: 'e.b' }, { ev: 'e.gone' }] } }),
  },
};

let browser;
const t0 = Date.now();
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (width, height) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    await c.addInitScript((seed) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', seed); }, JSON.stringify(SEED));
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await p.evaluate(() => TOOL.setView('map'));
    return p;
  };
  const p = await open(1363, 800);
  const btn = (name) => p.getByRole('button', { name, exact: true });
  const mode = (name) => p.getByRole('group', { name: '플로우 보기' }).getByRole('button', { name }).click();
  const card = (id) => p.locator(`.fl-card[data-id="${id}"]`);
  const state = () => p.evaluate(() => FLOW.state());
  const events = () => p.evaluate(() => TOOL.mine.events);
  const center = (id) => p.evaluate((id) => { TOOL.ui.sel = null; FLOW.center(id); TOOL.setView('map'); }, id);
  const toast = () => p.locator('.toast').textContent();

  // ── 색인(있던 것 전부 + 위의 넷)
  const info = await p.evaluate(() => { const t = performance.now(), R = FLOW.refs(), ms = performance.now() - t; return { ms, broken: R.broken.map((b) => b.ev), run: R.loops.run.length, wait: R.loops.wait.length, edges: [...R.out.values()].flat().length }; });
  assert.deepEqual([info.broken, info.run, info.wait], [['e.gone'], 0, 0]);
  console.log(`브라우저 색인 ${Math.round(info.ms)}ms, 선 ${info.edges}`);

  // ── 처음은 「이어짐」, 「전체 구조」는 그대로
  assert.equal(await p.locator('.fl-start').count(), 1);
  await mode('전체 구조');
  assert.equal(await p.locator('.n.root').count(), 1);

  // ── 이어짐: 위에 지금 이벤트, 답마다 세로 길
  await mode('이어짐');
  await center('e.a');
  assert.deepEqual(await p.locator('.fl-ans b').allTextContents(), ['“다가간다”', '“기다린다”']);
  assert.equal(await p.locator('.fl-wires path[data-from="col:main=o1"][data-to="e.b"]:not(.tip)').count(), 1);
  assert.equal(await p.locator('.fl-wires path[data-from="e.b"][data-to="e.d"]:not(.tip)').count(), 1);
  await center('e.d');
  assert.equal(await p.locator('.fl-wires path.lost:not(.tip)').count(), 1);
  assert.equal(await p.locator('.fl-why.lost').textContent(), '끊어짐');
  await btn('끊어짐 1 · 고리 0').click();
  assert.match(await p.locator('.pane').textContent(), /끊어진 연결 1/);

  // 있던 이벤트: 답 셋(안 고름 포함), 카드는 안 겹치고, 옛 저장 전용은 접어 둔다
  const overlap = () => p.locator('.fl-box').evaluateAll((l) => { const r = l.map((e) => e.getBoundingClientRect()); return r.some((a, i) => r.slice(i + 1).some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); });
  await center('TUT/d2.junhee');
  assert.equal(await p.locator('.fl-ans').count(), 3);
  assert.equal(await overlap(), false);
  assert.match(await p.locator('.fl-box.now').textContent(), /STORY/);
  const n = await p.locator('.fl-card').count();
  await p.getByRole('button', { name: /옛 저장 전용 \d+개 보기/ }).click();
  assert.ok(await p.locator('.fl-card').count() > n, '옛 저장 전용 펼치기');
  await btn('옛 저장 전용 접기').click();
  await p.getByRole('button', { name: /^단계 \d/ }).click();
  await p.getByLabel('뒤 몇 단계').selectOption('1'); assert.equal((await state()).fwd, 1);
  await p.getByLabel('뒤 몇 단계').selectOption('2');

  // 답을 누르면 그 길만 진하게, 오른쪽 칸. 있던 이벤트의 수치는 보기만
  await p.locator('.fl-ans[data-col="main=time"]').click();
  assert.ok(await p.locator('.fl-box.off').count() > 0);
  assert.match(await p.locator('.pane').textContent(), /누른 답 · 답 1[\s\S]*안준희 신뢰도 \+1[\s\S]*이어지는 이벤트/);
  assert.equal(await p.locator('.pane [contenteditable]').count(), 0);
  await p.getByRole('button', { name: /^\d+줄 모두 보기$/ }).click();
  assert.ok(await p.locator('.pane .fl-lines p').count() > 4);
  assert.equal(await btn('이 답으로 테스트').count(), 1);
  await p.locator('.fl-ans[data-col="main=time"]').click();
  assert.equal(await p.locator('.fl-box.off').count(), 0);
  // 밀어도 답 머리는 남고, 새로 고쳐도 보던 자리
  const y = await p.locator('.fl-canvas').evaluate((e) => { e.scrollTop = 400; return e.scrollTop; });
  assert.ok(y > 200);
  await p.waitForFunction(() => document.querySelector('.fl-canvas').classList.contains('below'));
  assert.equal(await p.locator('.fl-heads button').first().isVisible(), true);
  await p.evaluate(() => TOOL.setView('list')); await p.evaluate(() => TOOL.setView('map'));
  assert.equal(await p.locator('.fl-canvas').evaluate((e) => e.scrollTop), y);

  // 답이 16개인 이벤트: 여섯 길만, 더 펼치기
  await center('JOB/advert/reply');
  assert.equal(await p.locator('.fl-ans').count(), 6);
  await p.getByRole('button', { name: /^답 \d+개 더$/ }).click();
  assert.ok(await p.locator('.fl-ans').count() > 6);
  assert.equal(await overlap(), false);

  // 누르면 오른쪽 칸, 「가운데로」, 두 번 누르기, 글쇠
  await center('e.a');
  await card('e.b').click();
  assert.equal(await p.evaluate(() => TOOL.ui.sel), 'e.b');
  assert.equal((await state()).center, 'e.a');
  await btn('가운데로').click();
  assert.equal((await state()).center, 'e.b');
  await btn('이전').click();
  assert.equal((await state()).center, 'e.a');
  await card('e.b').dblclick();
  assert.equal((await state()).center, 'e.b');
  await card('e.b').focus(); await p.keyboard.press('ArrowUp');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.id), 'e.a');
  await p.keyboard.press('c');
  assert.equal((await state()).center, 'e.a');

  // 새 이벤트의 답은 오른쪽 칸에서 고친다
  await p.locator('.fl-ans[data-col="main=o2"]').click();
  await p.locator('.pane [contenteditable]').first().fill('조금 기다린다'); await p.locator('.pane h3').first().click();
  assert.equal((await events())['e.a'].cmds[1].opts[1].label, '조금 기다린다');
  await btn('되돌리기').first().click();
  assert.equal((await events())['e.a'].cmds[1].opts[1].label, '기다린다');

  // ── 연결 고치기: 이미 있는 것에 잇기 → 되돌리기 한 번
  await center('e.a');
  await btn('연결 고치기').click();
  const way = (head) => p.locator('.fl-way', { hasText: head }).first();
  await way('답 「기다린다」').locator('select').selectOption('e.c');
  assert.equal((await events())['e.a'].cmds[1].opts[1].go, 'e.c');
  assert.equal(await card('e.c').count(), 1);
  await btn('되돌리기').first().click();
  assert.equal((await events())['e.a'].cmds[1].opts[1].go, undefined);
  // 이어지는 새 이벤트
  await btn('연결 고치기').click();
  await way('답 「기다린다」').locator('select').selectOption('+');
  const made = (await events())['e.a'].cmds[1].opts[1].go;
  assert.ok((await events())[made]);
  // 잇기 풀기
  await p.getByRole('button', { name: '태건의 연락와 잇기 풀기' }).click();
  assert.equal((await events())['e.a'].cmds[1].opts[0].go, undefined);
  // 서로 기다리게 되는 연결은 막는다: e.d는 e.b를 기다리니 e.b가 e.d를 기다릴 수 없다
  await center('e.d'); await btn('연결 고치기').click();
  await way('다 본 뒤').locator('select').selectOption('e.b');
  assert.match(await toast(), /서로를 기다리게/);
  assert.equal((await events())['e.b'].cond, undefined);
  // 있던 이벤트의 답에서 만든 이벤트 잇기와 새 이벤트, 게임이 안 적는 답은 막고 까닭
  await center('TUT/d2.junhee'); await btn('연결 고치기').click();
  const first = p.locator('.fl-way').filter({ has: p.locator('select') }).first();
  await first.locator('select').selectOption('e.c');
  assert.equal((await events())['e.c'].cond.ev, 'TUT/d2.junhee');
  const before = Object.keys(await events()).length;
  await btn('연결 고치기').click();
  await p.locator('.fl-way').first().getByRole('button', { name: '이어지는 새 이벤트' }).click();
  assert.equal(Object.keys(await events()).length, before + 1);
  assert.equal((await state()).center, 'TUT/d2.junhee');
  const deaf = await p.evaluate(() => TOOL.entries().find((e) => !e.v.own && !e.v.old && /^(EARLY|PRACTICE|NEWS)\//.test(e.v.id)).v.id);
  await center(deaf); await btn('연결 고치기').click();
  assert.match(await p.locator('.fl-edit').textContent(), /따로 적지 않아서/);

  // ── 조건 추적
  await p.evaluate(() => FLOW.traceCond('stat:rapport'));
  assert.equal(await p.locator('.fl-detail h2').textContent(), '신뢰도');
  const heads = await p.locator('.fl-detail h3').allTextContents();
  assert.deepEqual(heads.map((t) => t.split(' ')[0]), ['올리는', '내리는', '참조하는']);
  await p.locator('.fl-detail .go').first().click();
  assert.ok(await p.evaluate(() => TOOL.ui.sel));
  await p.evaluate(() => FLOW.traceCond('ev:e.b'));
  assert.deepEqual(await p.locator('.fl-detail .go b').allTextContents(), ['태건의 연락', '다음 날 아침']);
  // 새로 고쳐도 보던 조건
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.equal(await p.locator('.fl-detail h2').textContent(), '「태건의 연락」 봄');

  // ── 어느 답이든은 한 띠, 한 묶음은 처음 6개 + 「+n」, 카드는 한 칸 폭. 대사 0줄 · 수치 없음은 안 그린다
  await p.getByRole('group', { name: '플로우 보기' }).getByRole('button', { name: '이어짐' }).click();
  await center('EVAL/month1');
  assert.ok(await p.locator('.fl-band').count() > 0);
  assert.equal(await p.locator('.fl-band b').first().textContent(), '어느 답이든');
  const widths = await p.locator('.fl-box:not(.now) .fl-card').evaluateAll((l) => [...new Set(l.map((e) => e.offsetWidth))]);
  assert.deepEqual(widths, [232]);
  assert.doesNotMatch(await p.locator('.fl-sheet').textContent(), /대사 0줄|수치 변화 없음/);
  assert.equal(await overlap(), false);
  // 「+n」은 따로 한 줄을 쓰지 않고 마지막 카드 옆에
  assert.ok(await p.locator('.fl-box:has(.fl-more)').evaluateAll((l) => l.every((m) => [...document.querySelectorAll('.fl-box:has(.fl-card)')].some((c) => Math.abs(c.offsetTop - m.offsetTop) < 2))), '+n은 카드 옆');
  const shown = await p.locator('.fl-card').count(), rest = p.locator('.fl-sheet .fl-more').first();
  await rest.click();
  assert.ok(await p.locator('.fl-card').count() > shown, '+n 펼치기');
  // 범례는 「?」로 접는다
  assert.equal(await p.locator('.fl-key').count(), 0);
  await btn('범례').click(); assert.equal(await p.locator('.fl-key').count(), 1);
  await btn('범례').click();
  // 조건 추적은 처음에 고른 이벤트의 조건, 없으면 가장 많이 쓰는 지표를 골라 둔다
  await p.evaluate(() => { Object.assign(FLOW.state(), { key: null, kind: 'stat', center: null }); TOOL.ui.sel = null; TOOL.setView('map'); });
  await mode('조건 추적');
  assert.equal(await p.locator('.fl-detail h2').textContent(), '신뢰도');

  // ── 크기: 넘침 없음, 누르는 자리 44px
  const sizes = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]];
  for (const [w, h] of sizes) {
    const q = await open(Math.max(w, 720), w === 568 ? 406 : h);
    for (const m of ['links', 'trace']) {
      await q.evaluate((m) => { Object.assign(FLOW.state(), { mode: m, center: 'STORY/first-post', cam: null, key: 'stat:rapport', kind: 'stat' }); TOOL.ui.sel = null; TOOL.setView('map'); }, m);
      const bad = await q.evaluate(() => ({
        wide: document.documentElement.scrollWidth > innerWidth,
        small: [...document.querySelectorAll('.fl-tools button, .fl-tools select, .fl-zoom button, .fl-more, .fl-extra button, .fl-card, .fl-ans, .fl-conds button, .fl-kinds button, .fl-jump button, .fl-modes button')].filter((e) => e.offsetParent && e.offsetHeight < 43.5).map((e) => e.className + e.textContent),
      }));
      assert.deepEqual(bad, { wide: false, small: [] }, `${w}x${h} ${m}`);
    }
    await q.context().close();
  }
  assert.deepEqual(errors, []);
  console.log(`플로우 확인 통과 (${Math.round((Date.now() - t0) / 1000)}초)`);
} finally {
  await browser?.close(); server.close();
}
