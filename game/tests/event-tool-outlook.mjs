// 날을 옮길 때의 세 줄(언제 · 필요한 조건 · 결과)과 이벤트 화면에서 원래 수치 고치기.
// 실행(game/에서): node tests/event-tool-outlook.mjs [이미 만든 html]  (SHOT=폴더)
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
const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  file && path !== '/' ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(204).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  for (const [w, h] of [[720, 406], [844, 390], [1363, 800]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await c.newPage();
    p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${w} ${e.message}`));
    await p.goto(`http://127.0.0.1:${server.address().port}/events.html#v=week`); await p.waitForFunction(() => window.TOOL);
    const say = (id, at) => p.evaluate(([id, at]) => Object.fromEntries(TOOL.outlook(id, at)), [id, at]);
    const cough = await say('TALK/cough', { day: 30, until: 31 });
    assert.equal(cough.언제, '5주 수~목'); assert.match(cough['필요한 조건'], /단체 연습/); assert.match(cough.결과, /늦어도 5주 목에 와요. 그날 일정에 그 일이 없으면 안 와요/);
    assert.match((await say('OFFER/pr_fan', { day: 30, until: 30 })).결과, /이날 추첨 후보에 들어가요. 안 뽑히면 오지 않아요/);
    const call = await say('CALL/phone03', { day: 30, until: 30 });
    assert.equal(call['필요한 조건'], '발생 조건 확인 필요'); assert.match(call.결과, /LINK에 답할 것이 남아 있으면 답한 뒤에/);
    assert.equal((await say('JUNK/j_loan', { day: 30 }))['필요한 조건'], '없어요');
    assert.match((await say('PP/S24', { day: 30 })).결과, /꼭 나오지는 않아요/);
    // 옮길 수 있는 것은 모두 세 줄이 나온다
    assert.deepEqual(await p.evaluate(() => TOOL.DATA.move.filter((id) => TOOL.EV.has(id)).filter((id) => { const l = TOOL.outlook(id, { day: 30 }); return l.length !== 3 || l.some(([, t]) => !t || /undefined|null/.test(t)); })), []);
    // 이벤트 화면의 「나오는 때」
    assert.deepEqual(await p.evaluate(() => TOOL.moveEvents(['TALK/cough'], { day: 30 }).done), ['TALK/cough']);
    await p.evaluate(() => TOOL.openItem('이벤트', 'TALK/cough'));
    const box = p.locator('.outlook:visible').first(); await box.scrollIntoViewIfNeeded();
    assert.match(await box.textContent(), /언제.*필요한 조건.*단체 연습.*결과/s);
    assert.ok(await box.evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth));
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/outlook-${w}x${h}.png` });
    await p.evaluate(() => TOOL.undo());
    // 답의 원래 수치: ＋를 누르면 화면 · 내 변경이 같은 값, 원래 값으로 돌아간다
    await p.evaluate(() => TOOL.openItem('이벤트', 'LINK/rice'));
    const step = p.locator('.fxstep:visible').first(); await step.scrollIntoViewIfNeeded();
    const was = await step.locator('b').textContent(), size = await step.locator('button').first().boundingBox();
    assert.ok(size.width >= 43.5 && size.height >= 43.5, JSON.stringify(size));
    await step.locator('button').first().click();
    const now = await p.locator('.fxstep:visible b').first().textContent(); assert.notEqual(now, was);
    assert.equal(await p.evaluate(() => Object.keys(TOOL.mine.patch).length), 1);
    // 자세한 규칙은 제자리에 있고 답을 가리지 않는다
    const rule = await p.locator('.at-rules').first().boundingBox(), first = await p.locator('.fxstep:visible').first().boundingBox();
    assert.ok(rule && rule.y + rule.height <= first.y, `규칙과 답이 겹침 ${JSON.stringify([rule, first])}`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/fxstep-${w}x${h}.png` });
    assert.deepEqual(await p.evaluate(() => TOOL.problems()), []);
    await p.locator('.fxstep:visible .undo').first().click();
    assert.equal(await p.locator('.fxstep:visible b').first().textContent(), was);
    assert.deepEqual(await p.evaluate(() => TOOL.mine.patch), {});
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('옮길 때 안내 · 수치 고치기 시험 통과');
} finally { await browser?.close(); server.close(); }
