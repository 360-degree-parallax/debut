// 이벤트맵 대시보드 「생활 콘텐츠」: 자료와 같은 수 · 못 잰 주 · 원고를 열고 돌아오기 · 지시문 복사 · 휴대폰 폭.
// 실행(game/에서): node tests/event-tool-life.mjs [이미 만든 html]
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const url = pathToFileURL(resolve(process.argv[2] ?? '../play/events.html')).href, L = JSON.parse(readFileSync(new URL('../tools/event-tool/dash-108.json', import.meta.url))), one = (x) => String(Math.round(x * 10) / 10);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const errors = [];
  const open = async (width, height) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage();
    p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    await p.route('https://api.github.com/**', (r) => r.abort()); await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await p.getByRole('button', { name: '생활 콘텐츠', exact: true }).click(); await p.locator('.lf-heat').waitFor();
    return { c, p, by: (name) => p.getByRole('button', { name, exact: true }), sec: (name) => p.getByRole('region', { name, exact: true }), clip: () => p.evaluate(() => navigator.clipboard.readText()) };
  };
  const { c, p, by, sec, clip } = await open(1440, 900);

  // 첫 화면: 판 수와 잰 버전, 8주 → 9주가 자료와 같다
  const [a, b] = L.all.cut['8-9'].all, head = await p.locator('.lf-head').innerText();
  assert.ok(head.includes(`${L.v.runs.toLocaleString('en-US')}판`) && head.includes(L.v.sha.slice(0, 8)) && /지금 자료와 같음|이전 버전 결과/.test(head), head);
  assert.ok((await p.locator('.lf-cards').innerText()).includes(`${one(a)} → ${one(b)}`));
  assert.equal(await p.locator('.lf-weeks button').count(), 108);
  for (const name of ['주차마다의 밀도', '무료가 끝난 뒤 달라지는 것', '새로 써야 할 양', '한 번도 안 나온 까닭', '언제 떨어지나', '가진 원고 가운데 나온 것', '선택 부담', '반복과 새로움']) assert.equal(await sec(name).count(), 1, name);

  // 방식을 고르면 표와 P10이 그 방식 것으로 바뀐다
  const way = Object.keys(L.ways)[0], W = L.ways[way].weeks; await p.getByLabel('플레이 방식').selectOption(way);
  const row = sec('주차마다의 밀도').locator('tbody tr').first(); assert.equal(await row.locator('td').nth(1).innerText(), one(Math.round((W[0].m + W[1].m) * 50) / 100)); assert.notEqual(await row.locator('td').nth(-3).innerText(), '–');
  // 못 잰 주는 0이 아니라 미측정
  const none = W.findIndex((x) => !x.n); if (none >= 0) { await p.locator('.lf-weeks button').nth(none).click(); assert.match(await p.locator('.ds-pane').innerText(), /미측정/); await by('닫기').click(); }

  // 부족한 주 → 후보 원고 → 이벤트를 열고 돌아와도 보던 자리 그대로
  await p.locator('.lf-weeks button').nth(9).click(); const pane = p.locator('.ds-pane'); assert.match(await pane.innerText(), /^[^\n]*\n10주/);
  await by('지시문 복사').click(); assert.match(await clip(), /있는 원고 다시 쓰기[\s\S]*10주[\s\S]*run\.mjs/);
  await pane.locator('.ds-list .ds-go').first().click(); await p.waitForFunction(() => TOOL.ui.page !== '대시보드'); await p.goBack(); await p.locator('.lf-heat').waitFor();
  assert.equal(await p.getByLabel('플레이 방식').inputValue(), way); assert.match(await pane.innerText(), /10주/); await by('닫기').click(); assert.equal(await pane.count(), 0);

  // 새로 쓸 양: 목표를 바꾸면 달라지고, 줄을 누르면 집필 지시문을 복사한다
  const need = sec('새로 써야 할 양'), first = await need.locator('header').innerText(); await by('1~2주와 같게').click(); assert.notEqual(await need.locator('header').innerText(), first);
  await need.locator('tbody button').first().click(); await by('집필 지시문 복사').click(); assert.match(await clip(), /새 원고 쓰기[\s\S]*목표\(1~2주와 같게\)[\s\S]*03-scenario/);
  const box = async (name) => by(name).boundingBox(), main = await box('집필 지시문 복사'), next = await box('있는 원고 쓰기 지시문'); assert.ok(next.y >= main.y + main.height, '단추가 겹침'); await p.keyboard.press('Escape'); assert.equal(await pane.count(), 0);

  // 안 나온 까닭: 적힌 수와 목록이 같다
  const why = sec('한 번도 안 나온 까닭').locator('.ds-go').first(), n = Number((await why.locator('span').innerText()).replace(/\D/g, '')); await why.click(); assert.ok((await pane.innerText()).includes(`원고 ${n.toLocaleString('en-US')}편`)); await c.close();

  // 휴대폰 폭: 화면 밖으로 넘치지 않고 창이 화면을 채운다
  const m = await open(390, 844); assert.equal(await m.p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await m.p.locator('.lf-weeks button').nth(8).click(); const w = await m.p.locator('.ds-pane').boundingBox(); assert.equal(Math.round(w.width), 390); await m.by('지시문 복사').click(); assert.match(await m.clip(), /9주/); await m.c.close();
  assert.deepEqual(errors, []); console.log('생활 콘텐츠 화면 검사 통과');
} finally { await browser.close(); }
