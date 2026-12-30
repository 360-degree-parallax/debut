// 이벤트맵의 퀄리티 등급: 목록에서 거르기 · 정렬, 바꾸기와 되돌리기, 새로 고침 뒤에도 남기, 글이 바뀌면 다시 볼 것, 여러 개 함께.
// 실행(game/에서): node tests/event-tool-quality.mjs [이미 만든 html]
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
const open = async (width, height, edit = (b) => b) => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }); await c.addInitScript(() => { localStorage['debut.tool.lmode'] ??= 'table'; }); // 표를 보는 시험. 보드는 event-tool-board.mjs
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
  await p.route('**/*', (r) => (new URL(r.request().url()).pathname === '/events.html' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: edit(body) }) : r.fulfill({ status: 204 })));
  await p.goto('http://localhost:9/events.html#v=list'); await p.waitForFunction(() => window.TOOL); await p.locator('.lr').first().waitFor();
  return p;
};
async function wide() {
  const p = await open(1363, 800), book = await p.evaluate(() => TOOL.DATA.quality), row = p.getByRole('group', { name: '퀄리티', exact: true });
  const count = async (g) => Number((await row.locator('button', { has: p.locator('.q-' + g) }).locator('small').innerText()).replace(',', '')), D = await count('D');
  assert.equal(D, Object.values(book).filter((x) => x[0] === 'D').length);
  await row.locator('button', { has: p.locator('.q-D') }).click();
  assert.match(await p.locator('.lhead h2 small').innerText(), new RegExp(`^${D} / `)); assert.equal(await p.locator('.lr .cq').first().innerText(), 'D');
  // 바꾸면 목록에서 빠지고, 새로 고쳐도 남고, 처음 등급으로 돌아온다
  await p.locator('.lr').first().click(); const box = p.getByRole('region', { name: '퀄리티' }), id = await p.evaluate(() => TOOL.ui.sel);
  await box.getByRole('button', { name: /^A / }).click(); assert.equal(await count('D'), D - 1);
  await p.reload(); await p.waitForFunction(() => window.TOOL); await p.waitForFunction((i) => TOOL.ui.sel === i, id);
  await box.getByRole('button', { name: '처음 등급 D로' }).click(); assert.equal(await box.locator('.on .qg').innerText(), 'D'); assert.equal(await box.getByRole('button', { name: /처음 등급/ }).count(), 0);
  // 여러 개 함께
  await p.keyboard.press('Escape'); if (await p.getByRole('button', { name: '모두 지우기' }).count()) await p.getByRole('button', { name: '모두 지우기' }).click();
  await p.evaluate(() => { TOOL.ui.lsort = 'q'; }); await row.locator('button', { has: p.locator('.q-C') }).click(); const C = await count('C'), S = await count('S');
  await p.getByRole('button', { name: '여러 개', exact: true }).click(); await p.locator('.lr').nth(0).click(); await p.locator('.lr').nth(1).click();
  await p.locator('.pane').getByRole('button', { name: /^S / }).click(); assert.deepEqual([await count('C'), await count('S')], [C - 2, S + 2]);
}
async function stale() {
  // 매긴 뒤 글이 달라진 기록
  const p = await open(1024, 768, (b) => qualityFixture(b, ({ quality }) => {
    for (const row of Object.values(quality)) row.length = 3;
    quality['FOLLOW/practice_fail'] = ['C', ['slip'], '재검토 시험', 1];
  }));
  await p.getByRole('button', { name: /^거르기/ }).first().click(); await p.getByLabel('퀄리티', { exact: true }).and(p.locator('select')).selectOption('stale'); await p.keyboard.press('Escape');
  assert.equal(await p.locator('.lr').count(), 1); await p.locator('.lr').click(); await p.getByRole('region', { name: '퀄리티' }).getByText('글이 바뀜 · 다시 볼 것').waitFor();
}
async function low() {
  for (const [w, h] of [[720, 406], [844, 390]]) {
    const p = await open(w, h); await p.getByRole('button', { name: /^거르기/ }).first().click(); await p.getByLabel('낮은 까닭').selectOption('slip'); await p.keyboard.press('Escape');
    assert.ok(await p.locator('.lr').count() > 0); assert.ok(await p.locator('.lr .q-C').first().isVisible());
    assert.equal(await p.evaluate(() => { const l = document.querySelector('.items'); return l.scrollWidth - l.clientWidth; }), 0, `${w} 가로 넘침`);
  }
}
try { await Promise.all([wide(), stale(), low()]); assert.deepEqual(errors, []); console.log('통과: 퀄리티 거르기 · 바꾸기 · 되돌리기 · 여러 개 · 다시 볼 것'); } finally { await browser.close(); }
