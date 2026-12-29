// 이벤트 맵의 「시작할 곳」: 고르기 앞 · 답마다 비교 · 주차부터 · 새 게임 · 상태 보관과 다시 열기를 진짜 게임 탭으로 눌러 본다.
// 실행(game/에서): node tests/event-tool-start.mjs [이미 묶은 events.html]   (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
let file = process.argv[2];
if (!file) { file = join(mkdtempSync(join(tmpdir(), 'tool-start-')), 'events.html'); execSync(`node tools/event-tool/build.mjs --out ${file}`); }
const html = readFileSync(file);
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 }, plugins: [{ name: 'tool', configureServer: (s) => { s.middlewares.use('/events.html', (q, r) => r.setHeader('content-type', 'text/html; charset=utf-8').end(html)); } }] });
await server.listen();
const base = server.resolvedUrls.local[0], errors = [];
let browser;
const shot = (p, name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/start-${name}.png`, fullPage: true });
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const c = await browser.newContext({ viewport: { width: 1363, height: 800 } }), tool = await c.newPage();
  tool.on('pageerror', (e) => errors.push('이벤트 맵 ' + e.message));
  await tool.goto(base + 'events.html');
  await tool.evaluate(() => localStorage.setItem('debut-save', '내 저장'));
  /** 이벤트를 열고 「시작할 곳」을 편다 */
  const at = async (id) => {
    await tool.goto('about:blank'); await tool.goto(`${base}events.html#v=list&e=${encodeURIComponent(id)}`);
    const box = tool.locator('.pane details[data-key="start"]'); await box.waitFor();
    if (!(await box.evaluate((d) => d.open))) await box.locator('summary').first().click();
    return box;
  };
  /** 단추를 눌러 열린 테스트 탭 */
  const open = async (press) => {
    const [p] = await Promise.all([c.waitForEvent('page'), press()]);
    p.setDefaultTimeout(60000);
    p.on('pageerror', (e) => errors.push(e.message));
    return p;
  };
  const saved = (p) => p.waitForFunction(() => { const w = document.querySelector('iframe')?.contentWindow, s = w && '__debutTest' in w && w.localStorage.getItem('debut-save'); return s && JSON.parse(s); }).then((h) => h.jsonValue());

  // ── 답마다 비교: 답 수만큼 칸이 있고, 답마다 결과가 다르다
  let box = await at('INC/sick');
  await shot(tool, 'pane');
  let p = await open(() => box.getByRole('button', { name: /^답마다 비교/ }).click());
  await p.locator('.cmp table').waitFor();
  const cells = await p.locator('.cmp tbody tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.cells[0].innerText, [...r.cells].slice(1).map((x) => x.innerText)])));
  await shot(p, 'compare');
  assert.ok(cells['지표'].length > 1 && new Set(cells['지표']).size > 1, '답마다 지표가 달라야 해요');
  assert.ok(cells['오류'].every((x) => x === '없음'), cells['오류'].join());
  assert.match(await p.locator('.cmp').innerText(), /실제로 플레이해서 여기까지 온다는 뜻은 아니에요/);
  // 자료가 그대로면 다시 견줘도 같고, 달라지면 지난번 결과가 나란히 보인다
  await tool.waitForFunction(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('debut.tool.compare'))) ?? '{}')['INC/sick']);
  let again = await open(() => box.getByRole('button', { name: /^답마다 비교/ }).click());
  await again.getByText('지난번 비교와 결과가 같아요.').waitFor(); await again.close();
  await tool.evaluate(() => { const k = Object.keys(localStorage).find((y) => y.startsWith('debut.tool.compare')), x = JSON.parse(localStorage.getItem(k)); Object.values(x['INC/sick'])[0].지표 = '표승재 신뢰도 1 → 2'; localStorage.setItem(k, JSON.stringify(x)); });
  again = await open(() => box.getByRole('button', { name: /^답마다 비교/ }).click());
  await again.locator('.cmp table').waitFor(); assert.equal(await again.locator('.cmp .was').count(), 1); assert.match(await again.locator('.cmp .was').innerText(), /신뢰도 1 → 2/); await shot(again, 'compare-again'); await again.close();
  // 이 답으로 이어서: 그 답을 고른 저장으로 게임이 열린다
  await p.getByRole('button', { name: '이 답으로 이어서' }).first().click();
  assert.equal((await saved(p)).incidents.find((i) => i.id === 'sick')?.status === 'open', false, '고른 답이 저장에 없어요');
  assert.match(await p.locator('.game-stage + div').innerText(), /보관한 상태/);
  await p.close();

  // ── 고르기 앞부터: 앞 글을 넘기고 답이 보이는 곳에서 멈춘다
  box = await at('TUT/w08');
  p = await open(() => box.getByRole('button', { name: /^고르기 앞부터/ }).click());
  const g = p.frameLocator('iframe');
  await g.locator('.vn-chwrap .choice').first().waitFor();
  // ── 상태 보관 → 이벤트 맵에 남는다 → 같은 상태로 다시 열린다
  await p.getByRole('button', { name: '상태 보관' }).click();
  await p.getByText('보관했어요').waitFor();
  const kept = await saved(p); await shot(p, 'choice'); await p.close();
  const card = box.locator('.st-kept'); await card.waitFor(); await shot(tool, 'kept');
  await tool.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.copied = t; }; });
  await card.getByRole('button', { name: '재현 정보 복사' }).click();
  await tool.waitForFunction(() => window.copied);
  const text = await tool.evaluate(() => window.copied);
  assert.match(text, /이벤트: TUT\/w08/); assert.match(text, new RegExp(`저장 ${kept.version}판 · 난수 ${kept.rng}`)); assert.match(text, /표승재: 체력/);
  p = await open(() => card.getByRole('button', { name: '같은 상태로 열기' }).click());
  const back = await saved(p);
  assert.deepEqual([back.day, back.rng, back.members], [kept.day, kept.rng, kept.members]);
  await p.close();
  p = await open(() => card.getByRole('button', { name: '답마다 비교' }).click());
  await p.locator('.cmp table').waitFor(); await p.close();
  // 못 여는 판이면 까닭을 말하고 이벤트 앞에서 다시 연다
  await tool.evaluate(() => { localStorage.setItem('debut-test', JSON.stringify({ id: 'TUT/w08', mode: 'kept', save: '{"version":999}', mine: {} })); });
  p = await open(() => tool.evaluate(() => { window.open('./?test=TUT%2Fw08', '_blank'); }));
  await saved(p); assert.match(await p.locator('.game-stage + div').innerText(), /더 새 게임\(저장 999판\).*이벤트 앞에서 다시 열었어요/s);
  await p.close();

  // ── 주차부터 · 새 게임
  p = await open(() => box.getByRole('button', { name: /주 월요일부터/ }).click());
  assert.equal((await saved(p)).day % 7, 0); await p.close();
  p = await open(() => box.getByRole('button', { name: /^새 게임으로 처음부터/ }).click());
  await p.locator('iframe').waitFor(); await p.waitForTimeout(1500); assert.equal(await p.locator('.cmp').count(), 0); await p.close();

  assert.equal(await tool.evaluate(() => localStorage.getItem('debut-save')), '내 저장', '플레이어의 저장이 바뀌었어요');
  assert.deepEqual(errors, []);
  console.log('시작할 곳 통과');
} finally { await browser?.close(); await server.close(); }
