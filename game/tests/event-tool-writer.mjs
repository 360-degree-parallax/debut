// 집필 화면: 빈 채로 닫기 · 첫 글자 · 글쇠 · 종류 · 답 고르기 · 되돌리기 · 새로 고침 · 돌아온 자리 · 조건 분기 지키기 · 가로 두 크기.
// 실행(game/에서): node tests/event-tool-writer.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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
const url = `http://127.0.0.1:${server.address().port}/events.html#v=week`;

// 조건 분기 · 지표 바꾸기가 섞인 이벤트(2주 화)
const BRANCH = { c: 'if', stat: 'vocal', who: 'T01', arms: [{ id: 'a1', min: 60 }, { id: 'a2' }] }, SET = { c: 'set', stat: 'vocal', who: 'T01', op: '+', a: 3 };
const SEED = {
  events: { 'e.b': { title: '갈림길', kind: '장면', who: ['T01'], cmds: [{ c: 'say', who: 'T01', text: '먼저 갈게요.' }, BRANCH, SET] } },
  days: { 'e.b': { day: 8, spot: 'noon', map: '본편', lane: '2주', sub: '화', order: 500, time: '12:07' } },
};

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const errors = [];
  const open = async (width, height, seed = SEED) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    await c.addInitScript((x) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', x); }, JSON.stringify(seed));
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await p.evaluate(() => { TOOL.ui.week = 2; TOOL.ui.day = 9; TOOL.setView('week'); });
    return { c, p };
  };
  const { c, p } = await open(1363, 800);
  const mine = () => p.evaluate(() => ({ events: TOOL.mine.events, days: TOOL.mine.days }));
  const added = async () => Object.entries((await mine()).events).filter(([id]) => id !== 'e.b');
  const only = async () => { const list = await added(); assert.equal(list.length, 1); return list[0]; };
  const btn = (name) => p.getByRole('button', { name, exact: true });
  const box = p.locator('.writer'), line = (i) => box.locator(`[data-line="${i}"]`);
  const focused = () => p.evaluate(() => document.activeElement?.getAttribute('data-line'));
  const count = () => p.evaluate(() => { const b = document.querySelector('.savebtn'); return b.dataset.at === 'none' ? '0' : b.querySelector('b').textContent; });
  const shot = (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/writer-${name}.png` });

  // ── 눌러서 바로 쓰고, 빈 채로 닫으면 아무것도 남지 않는다
  const before = await count();
  await btn('새 이벤트').click();
  assert.equal(await focused(), '0', '첫 대사 칸에 커서');
  assert.equal(await box.locator('.wr-back, header .btn').first().textContent(), '‹ 2주차 캘린더');
  await btn('다 썼어요').click();
  assert.equal(await box.count(), 0); assert.equal((await added()).length, 0); assert.equal(await count(), before);
  await btn('새 이벤트').click(); await btn('PULSE').click(); await p.keyboard.press('Escape');
  assert.equal(await box.count(), 0); assert.equal((await added()).length, 0, '종류만 바꾼 것은 안 남는다'); assert.equal(await count(), before);

  // ── 첫 글자에 하나 생긴다. 글을 치는 동안 그 칸은 그대로
  await btn('새 이벤트').click();
  await line(0).evaluate((el) => { el.dataset.same = '1'; });
  await p.keyboard.type('안');
  let [id, e] = await only();
  assert.deepEqual([e.title, e.cmds], ['새 이벤트', [{ c: 'say', who: '', text: '안' }]]);
  assert.equal((await mine()).days[id].day, 9);
  await p.keyboard.type('녕하세요.');
  assert.equal(await line(0).getAttribute('data-same'), '1', '친 칸을 다시 그리지 않는다'); assert.equal(await focused(), '0');
  assert.match(await box.locator('.wr-ph').textContent(), /안녕하세요\./);
  assert.match(await box.locator('.wr-day .me').textContent(), /새 이벤트/);
  await box.getByLabel('제목', { exact: true }).fill('밤의 연습실');
  assert.match(await box.locator('.wr-day .me').textContent(), /밤의 연습실/);

  // ── Enter · Shift+Enter · Tab · Backspace · 한글 조합 중 Enter
  await line(0).click(); await p.keyboard.press('End'); await p.keyboard.press('Enter');
  assert.equal(await focused(), '1');
  await p.keyboard.press('Tab'); assert.equal(await focused(), '1');
  await p.keyboard.type('첫 줄'); await p.keyboard.press('Shift+Enter'); await p.keyboard.type('둘째 줄');
  await line(1).dispatchEvent('keydown', { key: 'Enter', isComposing: true }); assert.equal(await line(2).count(), 0);
  await p.keyboard.press('Enter'); assert.equal(await focused(), '2');
  await p.keyboard.press('Backspace'); assert.equal(await focused(), '1'); assert.equal(await line(2).count(), 0);
  [, e] = await only();
  assert.deepEqual(e.cmds[1], { c: 'say', who: 'T01', text: '첫 줄\n둘째 줄' }); assert.deepEqual(e.who, ['T01']);
  await p.keyboard.press('Shift+Tab'); assert.notEqual(await focused(), '1', 'Shift+Tab은 초점을 옮긴다');

  // ── 답 고르기 · 종류 바꾸기
  await btn('+ 답 고르기').click(); await p.keyboard.type('가요');
  [, e] = await only(); assert.equal(e.cmds.at(-1).c, 'ask'); assert.equal(e.cmds.at(-1).opts[0].label, '가요');
  await btn('PULSE').click(); assert.match(await p.locator('.toast').textContent(), /답 고르기를 넣을 수 없어요/);
  await btn('LINK').click();
  [, e] = await only(); assert.deepEqual([e.kind, e.room], ['LINK', 'T01']); assert.equal((await mine()).days[id].map, 'LINK');
  await box.locator('[data-line="2"]').locator('xpath=ancestor::*[contains(@class,"wr-line")]').getByRole('button', { name: '이 줄 지우기' }).click();
  await btn('PULSE').click();
  [, e] = await only(); assert.equal(e.kind, 'PULSE'); assert.equal(await btn('+ 답 고르기').count(), 0);
  await btn('STORY').click();
  [, e] = await only(); assert.equal(e.kind, '장면'); assert.equal((await mine()).days[id].map, '본편');

  // ── 되돌리기: 집필 화면도 그 상태로
  await line(0).click(); await p.keyboard.press('End'); await p.keyboard.type(' 또');
  assert.equal(await line(0).inputValue(), '안녕하세요. 또');
  await btn('되돌리기').click();
  assert.equal(await line(0).inputValue(), '안녕하세요.', '이어 친 글은 한 번에 되돌린다');
  await btn('다시 하기').click(); assert.equal(await line(0).inputValue(), '안녕하세요. 또');
  await shot('mid');

  // ── 새로 고침 뒤에도 남는다
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.equal(await line(0).inputValue(), '안녕하세요. 또'); assert.equal(await box.getByLabel('제목', { exact: true }).inputValue(), '밤의 연습실');

  // ── 돌아가면 보던 주 · 스크롤 그대로, 쓴 이벤트가 선택
  await btn('다 썼어요').click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.week, TOOL.ui.sel]), ['week', 2, id]);
  assert.ok(await p.locator(`.wkv .wk-card[data-id="${id}"]`).isVisible());
  // 옆 창: 툴에서 만든 이벤트는 「글 쓰기」 하나
  assert.equal(await p.locator('.pane .open-edit').count(), 0);
  await p.locator('.pane').getByRole('button', { name: '글 쓰기' }).click();
  assert.equal(await line(0).inputValue(), '안녕하세요. 또');
  await btn('지우기').click(); assert.equal(await box.count(), 0); assert.equal((await added()).filter(([, v]) => v).length, 0);
  await p.evaluate(() => { TOOL.ui.f.ch = '본편'; TOOL.setView('week'); });
  const top = await p.locator('.wk-scroll').evaluate((s) => { s.scrollTop = 90; return s.scrollTop; });
  await p.waitForFunction((y) => Object.values(TOOL.ui.scroll.week ?? {}).includes(y), top);
  await btn('새 이벤트').click(); await p.keyboard.type('자리'); await btn('다 썼어요').click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.week, TOOL.ui.f.ch, document.querySelector('.wk-scroll').scrollTop]), [2, '본편', top]);
  assert.ok(top > 0, '스크롤이 있는 상태에서 본다');

  // ── 조건 분기 · 지표 바꾸기는 보기만. 대사를 고쳐도 그대로
  await p.evaluate(() => TOOL.openEvent('e.b'));
  await p.locator('.pane').getByRole('button', { name: '글 쓰기' }).click();
  assert.equal(await box.locator('.wr-ro', { hasText: '조건 분기' }).count(), 1);
  await line(0).fill('먼저 갈게요. 정말로.');
  await line(0).press('Enter'); await p.keyboard.type('네.');
  let after = (await mine()).events['e.b'];
  assert.deepEqual(after.cmds.filter((x) => x.c !== 'say'), [BRANCH, SET]); assert.deepEqual(after.cmds.map((x) => x.c), ['say', 'say', 'if', 'set']);
  await btn('조건 · 수치 고치기').click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.item]), ['list', 'e.b']); assert.equal(await box.count(), 0);
  after = (await mine()).events['e.b']; assert.deepEqual(after.cmds.filter((x) => x.c !== 'say'), [BRANCH, SET]);
  await c.close();

  // ── 저장 단추: 막 만든 빈 줄은 「고칠 것」이 아니고, 눌러도 쓰던 화면이 그대로다
  {
    const { c: cc, p: pp } = await open(1363, 800, {}), save = pp.locator('.savebtn');
    assert.equal(await save.textContent(), '변경 없음');
    await pp.getByRole('button', { name: '새 이벤트', exact: true }).click(); await pp.keyboard.type('한 줄'); await pp.keyboard.press('Enter');
    await pp.waitForTimeout(600); assert.match(await save.textContent(), /^GitHub에 올리기/);
    await save.click(); await pp.locator('.savepop').waitFor(); assert.match(await save.textContent(), /^GitHub에 올리기/);
    assert.equal(await pp.locator('.wr-line textarea').count(), 1); assert.equal(await pp.locator('.savepop .popgo a').count(), 1);
    await pp.keyboard.press('Escape'); assert.equal(await pp.locator('.savepop').count(), 0); assert.equal(await pp.locator('.writer').count(), 1);
    await cc.close();
  }

  // ── 가로 세 크기: 넘침 없음, 단추 글자, 12px 이상
  for (const [w, hh] of [[1363, 800], [1024, 768], [844, 390]]) {
    const { c: cc, p: pp } = await open(w, hh);
    await pp.getByRole('button', { name: '새 이벤트', exact: true }).click(); await pp.keyboard.type('크기 확인');
    const bad = await pp.evaluate(() => [...document.querySelectorAll('.writer, .writer *')].filter((el) => el.offsetParent !== null || el.classList.contains('writer')).flatMap((el) => {
      const r = el.getBoundingClientRect(), own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      return [r.right > innerWidth + 1 && `넘침 ${el.className}`, own && parseFloat(getComputedStyle(el).fontSize) < 12 && `작은 글 ${el.textContent}`, el.matches('header button') && !el.textContent.trim() && '글 없는 단추'].filter(Boolean);
    }));
    assert.deepEqual(bad, [], `${w}×${hh}`);
    // 상단 바에 틈 없이 붙고, 미리보기는 게임이 쓰는 그 장소의 그림을 쓴다. 시각을 안 정한 밤은 시각을 지어내지 않는다
    assert.equal(await pp.evaluate(() => document.querySelector('.writer').getBoundingClientRect().top - document.querySelector('.top').getBoundingClientRect().bottom), 0);
    await pp.waitForFunction(() => document.querySelector('.wr-ph .bg').naturalWidth > 0);
    assert.match(await pp.locator('.wr-ph .bg').getAttribute('src'), /^scene\/portrait\/ilshin-office/);
    assert.match(await pp.locator('.wr-ph .top2').textContent(), /밤$/);
    assert.ok(await pp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.SHOT) await pp.screenshot({ path: `${process.env.SHOT}/writer-${w}.png` });
    await cc.close();
  }
  assert.deepEqual(errors, []);
  console.log('집필 화면 시험 통과');
} finally {
  await browser?.close();
  server.close();
}
