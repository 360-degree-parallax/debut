// 이벤트 목록의 등급 보드: 묶음 고르기, 칸마다 편수, 말풍선으로 읽고 단추 · 글쇠로 매기기, 끌어 놓기와 되돌리기, 표로 바꾸기, 가로 여섯 크기.
// 실행(game/에서): node tests/event-tool-board.mjs [이미 만든 html]
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { qualityFixture } from './event-tool-fixture.mjs';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const body = readFileSync(html), errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
const open = async (width, height, more = {}, pageBody = body) => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'], ...more }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
  await p.route('**/*', (r) => (new URL(r.request().url()).pathname === '/events.html' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: pageBody }) : r.fulfill({ status: 204 })));
  await p.goto('http://localhost:9/events.html#v=list'); await p.waitForFunction(() => window.TOOL); await p.locator('.bd-card').first().waitFor();
  const col = (g) => p.locator('.bd-col.lv-' + g), count = async (g) => Number((await col(g).locator('.bd-head > b').textContent()).replace(',', ''));
  return { p, col, count, card: (g, i = 0) => col(g).locator('.bd-card').nth(i), by: (name) => p.getByRole('button', { name, exact: true }), sel: () => p.evaluate(() => TOOL.ui.sel), grade: (id) => p.evaluate((i) => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('debut.tool.quality'))) ?? '{}')[i]?.[0], id) };
};
async function rating() {
  const { p, count, card, sel, grade } = await open(1363, 800);
  // 칸의 편수는 매겨 둔 파일과 같고, 손볼 칸만 펴져 있다
  const book = await p.evaluate(() => { const n = {}; for (const e of [...TOOL.DATA.events, ...Object.entries(TOOL.DATA.db.events).map(([id, x]) => ({ ...x, id }))]) if (['LINK', '단톡'].includes(e.kind) && !e.old) { const g = TOOL.DATA.quality[e.id]?.[0] ?? 'none'; n[g] = (n[g] ?? 0) + 1; } return n; });
  for (const g of Object.keys(book)) assert.equal(await count(g), book[g], g + ' 칸');
  assert.deepEqual(await p.locator('.bd-col:not(.shut) .bd-head .qg').allTextContents(), ['D', 'C', 'B']);
  // 읽기: 말풍선, 톡 순서, 매기면 같은 칸의 다음 톡
  await card('D').click(); const first = await sel(); await p.locator('.bd-read .me').first().waitFor();
  const tabs = p.getByRole('group', { name: '톡 순서' }).locator('button'); if (await tabs.count()) { await tabs.nth(1).click(); assert.equal(await tabs.nth(1).getAttribute('aria-pressed'), 'true'); }
  const second = await card('D', 1).getAttribute('data-id'), third = await card('D', 2).getAttribute('data-id');
  await p.locator('.bd-dock').getByRole('button', { name: /^A / }).click();
  assert.equal(await grade(first), 'A'); assert.equal(await sel(), second); assert.equal(await count('D'), book.D - 1); assert.equal(await count('A'), book.A + 1);
  // 되돌리기: 등급과 읽던 톡이 함께 돌아온다
  await p.locator('.toast button').click(); assert.equal(await grade(first), undefined); assert.equal(await sel(), first); assert.equal(await count('D'), book.D);
  // 글쇠: 한글 자판에서도. 찾는 말을 적는 동안에는 매기지 않는다
  await p.keyboard.press('ArrowDown'); assert.equal(await sel(), second);
  await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ㅠ', code: 'KeyB', bubbles: true }))); assert.equal(await grade(second), 'B'); assert.equal(await sel(), third);
  await p.getByRole('searchbox', { name: '이벤트 찾기' }).focus(); await p.keyboard.press('KeyA'); assert.equal(await grade(third), undefined); await p.getByRole('searchbox', { name: '이벤트 찾기' }).fill('');
  // 글 고치기 ↔ 읽기
  await p.locator('.pane').getByRole('button', { name: '글 고치기' }).click(); await p.locator('.pane .qbox').waitFor(); assert.equal(await p.locator('.bd-read').count(), 0); await p.locator('.pane').getByRole('button', { name: '읽기로' }).click(); await p.locator('.bd-read').waitFor();
  await p.locator('.pane').getByRole('button', { name: '수정 요청 복사' }).click(); await p.waitForFunction(() => /복사했어요/.test(document.querySelector('.toast')?.textContent)); assert.ok((await p.evaluate(() => navigator.clipboard.readText())).includes(await sel()));
  // 새로 고쳐도 그대로
  await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await count('D'), book.D - 1); assert.equal(await grade(second), 'B');
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.pane').count(), 0);
}
async function dropping() {
  const { p, col, count, card, by, grade } = await open(1363, 800, {}, qualityFixture(body, ({ quality }) => { delete quality['FOLLOW/practice_fail']; })), D = await count('D'), S = await count('S'), id = await card('D').getAttribute('data-id');
  await card('D').dragTo(col('S')); assert.equal(await grade(id), 'S'); assert.deepEqual([await count('D'), await count('S')], [D - 1, S + 1]);
  await p.locator('.toast button').click(); assert.deepEqual([await count('D'), await count('S')], [D, S]);
  // 등급 없음 칸에는 놓을 수 없다
  await card('D').dragTo(col('none')); assert.equal(await count('D'), D);
  // 여러 개를 골라 함께 끌기
  await by('여러 개').click(); await card('D').click(); await card('D', 1).click(); await card('D', 1).dragTo(col('C')); assert.equal(await count('D'), D - 2); assert.equal(await p.locator('.pane').count(), 0);
  await p.locator('.toast button').click(); assert.equal(await count('D'), D);
}
async function choosing() {
  const { p, count, by } = await open(1363, 800, {}, qualityFixture(body, ({ quality, events }) => {
    for (const e of events) if (!['LINK', '단톡'].includes(e.kind)) delete quality[e.id];
  })), nav = p.getByRole('navigation', { name: '묶음' }), sum = async () => { let n = 0; for (const h of await p.locator('.bd-head > b').allTextContents()) n += Number(h.replace(',', '')); return n; };
  const all = await sum(), row = nav.getByRole('button', { name: /^단톡 잡담/ }), size = Number(/(\d+)편 중/.exec(await row.getAttribute('aria-label'))[1]);
  await row.click(); assert.equal(await sum(), size); assert.ok(size < all);
  // 다른 이벤트는 등급이 없어 「등급 없음」 칸이 펴진다
  await nav.locator('p', { hasText: '다른 이벤트' }).locator('+ button').click(); assert.equal(await p.locator('.bd-col.lv-none').evaluate((e) => e.classList.contains('shut')), false); assert.ok(await count('none') > 100);
  // 묶음에 없는 말을 찾으면 모든 이벤트로 가는 길을 준다
  await nav.getByRole('button', { name: /^급한 부탁/ }).click(); await p.getByRole('searchbox', { name: '이벤트 찾기' }).fill('나를 뭐라고 저장해 놨어'); await p.locator('.bd-empty button').click(); assert.ok(await p.locator('.bd-card').count() > 0);
  await p.getByRole('searchbox', { name: '이벤트 찾기' }).fill('');
  // 보드 ↔ 표. 고른 보기는 새 탭에서도 남는다
  await nav.getByRole('button', { name: /^모든 톡/ }).click(); await by('표').click(); await p.locator('.lr').first().waitFor(); assert.equal(await p.locator('.bd').count(), 0);
  const other = await p.context().newPage(); await other.route('**/*', (r) => (new URL(r.request().url()).pathname === '/events.html' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body }) : r.fulfill({ status: 204 })));
  await other.goto('http://localhost:9/events.html#v=list'); await other.locator('.lr').first().waitFor(); await other.close();
  await by('보드').click(); await p.locator('.bd-card').first().waitFor();
}
async function sizes() {
  // 한 번에 셋씩: 큰 파일을 여섯 창에서 함께 열면 느린 컴퓨터에서 여는 시간을 넘긴다
  for (const three of [[[568, 320], [720, 406], [667, 375]], [[844, 390], [932, 430], [1024, 768]], [[1363, 800]]]) await Promise.all(three.map(async ([w, h]) => {
    const { p, card } = await open(w, h, { hasTouch: h < 500 });
    const look = (name) => p.evaluate(() => {
      const out = document.documentElement.scrollWidth > innerWidth ? ['화면이 옆으로 밀림'] : [];
      for (const s of ['.lhead', '.howrow', '.pane']) for (const b of document.querySelectorAll(s)) { const r = b.getBoundingClientRect(); if (r.width) for (const x of b.querySelectorAll('*')) { const q = x.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1)) out.push(`넘침 ${x.className || x.tagName}`); } }
      for (const x of document.querySelectorAll('.lt button,.lt select,.bd-dock button,.bd-read button')) { const r = x.getBoundingClientRect(); if (r.width && r.height < 43.5) out.push(`작은 단추 ${x.textContent.slice(0, 12)} ${r.height}`); }
      return out;
    }).then((bad) => assert.deepEqual(bad, [], `${w}×${h} ${name}`));
    await look('보드'); const box = await card('D').boundingBox(); assert.ok(box.y + box.height <= h, `${w}×${h} 첫 카드가 다 보인다`);
    if (h < 500) assert.ok(await p.getByLabel('묶음', { exact: true }).isVisible());
    await card('D').click(); await p.locator('.bd-read').waitFor(); await look('읽기');
    const say = await p.locator('.bd-chat p').first().boundingBox(), dock = await p.locator('.bd-dock').boundingBox(); assert.ok(say.y + say.height <= dock.y && dock.y + dock.height <= h + 1, `${w}×${h} 첫 말풍선과 등급 단추가 함께 보인다`);
  }));
}
try { await Promise.all([rating(), dropping(), choosing()]); await sizes(); assert.deepEqual(errors, []); console.log('통과: 등급 보드 읽기 · 매기기 · 끌어 놓기 · 되돌리기 · 묶음 · 표 전환 · 여섯 크기'); } finally { await browser.close(); }
