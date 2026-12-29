// 이벤트 맵의 레벨 조건: 조건 넣기 · 빼기 · 다시 열기, 바꾸기 목록에서 빠짐, 멤버 · 지표 화면에서 읽기만, 가로 화면 두 크기.
// 실행(game/에서): node tests/event-tool-level.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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

const NEW = { title: '레벨 이야기', kind: '장면', who: ['T20'], cmds: [{ c: 'say', who: 'T20', text: '요즘 좀 늘었죠?' }, { c: 'if', stat: 'rapport', who: 'T20', arms: [{ id: 'a', min: 50 }, { id: 'b' }] }] };
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  for (const [width, height] of [[1363, 800], [844, 390], [568, 320]]) {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', deviceScaleFactor: process.env.SHOT ? 2 : 1 }), p = await c.newPage();
    await c.addInitScript((x) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', x); }, JSON.stringify({ events: { 'e.lv': NEW } }));
    p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    const load = async () => { await p.goto(`http://127.0.0.1:${server.address().port}/events.html`); await p.waitForFunction(() => window.TOOL); };
    const show = (kind, id) => p.evaluate((x) => TOOL.openItem(...x), [kind, id]);
    const shot = (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/level-${width}x${height}-${name}.png` });
    const cond = () => p.evaluate(() => TOOL.mine.events['e.lv'].cond);
    /** 가로로 넘치거나, 누르는 곳이 화면 폭 밖으로 나가지 않는가 */
    const fits = async (what) => {
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} ${what}: 화면이 옆으로 넘침`);
      const out = await p.evaluate(() => [...document.querySelectorAll('.mini select,.mini input,.mini button,.mbread')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).map((e) => e.ariaLabel || e.textContent));
      assert.deepEqual(out, [], `${width} ${what}`);
    };
    await load(); await show('이벤트', 'e.lv');
    const adds = p.locator('.wide > .why + .adds').first(), mini = p.locator('.mini').last(), field = (n) => mini.getByLabel(n, { exact: true });

    // 멤버 레벨 20~39: 숫자만 견주고(등급 · 다른 지표 없음), 범위를 넘으면 알려 주고 저장하지 않는다
    await adds.getByRole('button', { name: '＋ 지표', exact: true }).click();
    await field('지표').selectOption({ label: '멤버 레벨' });
    await field('누구').selectOption('T20');
    assert.equal(await mini.getByLabel('상대', { exact: true }).count(), 0, '정한 숫자하고만 견준다');
    await field('견주기').selectOption('mid');
    await field('값').fill('0'); await field('까지').fill('39'); await field('까지').blur();
    await mini.getByRole('button', { name: '넣기' }).click();
    assert.match(await p.locator('.toast').textContent(), /1~100 사이의 정수/); assert.equal(await cond(), undefined);
    await field('값').fill('20'); await field('값').blur();
    await mini.scrollIntoViewIfNeeded(); await fits('조건 칸'); await shot('form');
    await mini.getByRole('button', { name: '넣기' }).click();
    assert.deepEqual(await cond(), { stat: 'memberLevel', who: 'T20', min: 20, max: 39 });
    // 팀 기준 레벨 40 이상을 더하고, 새로 열어도 그대로
    await adds.getByRole('button', { name: '＋ 지표', exact: true }).click();
    await field('지표').selectOption({ label: '팀 기준 레벨' });
    assert.equal(await field('누구').count(), 0);
    await field('값').fill('40'); await field('값').blur(); await mini.getByRole('button', { name: '넣기' }).click();
    const both = { all: [{ stat: 'memberLevel', who: 'T20', min: 20, max: 39 }, { stat: 'teamLevel', who: 'team', min: 40 }] };
    assert.deepEqual(await cond(), both);
    await load(); await show('이벤트', 'e.lv'); assert.deepEqual(await cond(), both);
    const why = await p.locator('.wide > .why').first().textContent();
    assert.match(why, /안준희 멤버 레벨 20~39/); assert.match(why, /팀 기준 레벨 40 이상/);
    assert.deepEqual(await p.evaluate(() => TOOL.mine.events['e.lv'].cmds), NEW.cmds, '글은 그대로');
    await p.locator('.wide > .why').first().scrollIntoViewIfNeeded(); await shot('conds');
    // 빼고 다시 넣기
    await p.locator('.wide > .why').first().getByRole('button', { name: '조건 빼기' }).first().click();
    assert.deepEqual(await cond(), both.all[1]);
    // 중간 갈래에서도 고를 수 있다
    await p.locator('.branch').first().getByLabel('지표', { exact: true }).first().selectOption({ label: '멤버 레벨' });
    assert.equal(await p.evaluate(() => TOOL.mine.events['e.lv'].cmds[1].stat), 'memberLevel');
    // 바꾸기 · 값 넣기 · 바꾸는 지표 목록에는 없다
    await p.getByRole('button', { name: '＋ 지표 바꾸기', exact: true }).click();
    const names = await p.locator('.cmds > .cmd').getByLabel('지표', { exact: true }).last().locator('option').allTextContents();
    assert.ok(names.includes('보컬')); assert.ok(!names.some((n) => /레벨|경험치/.test(n)), names.join());

    // 멤버 화면: 처음 값 칸 없이 읽기만, 이어진 이벤트가 보인다
    await show('멤버', 'T20'); assert.match(await p.locator('.mbscroll').textContent(), /경력 보정−10% · 영입할 때.*계약금.*원.*판마다 달라요/s);
    if (width > 600) { await p.locator('.mbscroll h4', { hasText: '경력' }).scrollIntoViewIfNeeded(); await shot('member'); }
    await p.getByRole('button', { name: '이벤트와 이어진 값', exact: true }).click();
    const row = p.locator('.mbrow[data-stat="memberLevel"]');
    assert.equal(await row.locator('input').count(), 0); assert.match(await row.textContent(), /조건에서 읽기만.*새 게임1/s);
    await row.locator('.mbname').click(); await row.scrollIntoViewIfNeeded(); await fits('멤버'); await shot('values');
    assert.ok(!(await row.textContent()).includes('바꾸는 이벤트'));
    // 지표 화면
    await show('지표', 'teamLevel');
    assert.match(await p.locator('.sdh').textContent(), /팀 기준 레벨.*상위|네 명의 평균/s); assert.equal(await p.locator('.starts input').count(), 0);
    assert.equal(await p.locator('.see .dbuse[data-id="e.lv"]').count(), 1); await fits('지표'); await shot('stat');
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('이벤트 맵 레벨 조건: 세 크기 통과');
} finally { await browser?.close(); server.close(); }
