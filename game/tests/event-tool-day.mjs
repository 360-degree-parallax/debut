// 이벤트 툴의 「타임라인」: 눈금 다섯 가지 · 끌기 · 글쇠 · 새 이벤트 · 못 옮기는 것 · 기간 · 겹침 · 속도 · 가로 크기 · 발생 기준 · 묶음 · 갈림 · 예상 순서 · 터치.
// 실행(game/에서): node tests/event-tool-day.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html`;

// 시험용 내 변경: 1363×800 2주 화(8)에 기간 하나, 같은 방에 답할 LINK 둘, 늦은 밤 하나
const link = (title, more = {}) => ({ title, kind: 'LINK', room: 'T01', who: [], cmds: [], ...more });
const ask = [{ c: 'ask', opts: [{ id: 'a', label: '네', list: [] }, { id: 'b', label: '아니요', list: [] }] }];
const row = (day, spot, time, more = {}) => ({ day, spot, time, order: 10, map: 'LINK', lane: '2주', ...more });
const SEED = {
  events: { 'e.period': link('기간 시험'), 'e.one': link('첫 답 연락', { cmds: ask }), 'e.two': link('둘째 답 연락', { cmds: ask }), 'e.late': link('늦은 연락') },
  days: { 'e.period': row(8, 'noon', '12:00', { until: 10 }), 'e.one': row(8, 'noon', '13:00'), 'e.two': row(8, 'noon', '13:30'), 'e.late': row(8, 'night', '23:00') },
};

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (width, height, seed, more = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: process.env.SHOT ? 2 : 1, reducedMotion: 'reduce', ...more });
    if (seed) await c.addInitScript((s) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', s); }, JSON.stringify(seed));
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()} ${m.location().url}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await toDay(p, 8);
    return { c, p };
  };
  // 시간축 시험: 보기 설정의 「시간축」으로 놓고 본다. 처음 값인 「표」는 event-tool-day-table.mjs가 본다
  const toDay = (p, day) => p.evaluate((d) => { Object.assign(TOOL.ui, { day: d, week: Math.floor(d / 7) + 1 }); const v = TOOL.ui.scroll.day ??= {}; v.mode = 'axis'; v.zoom ??= 60; /* 처음 값 「하루 맞춤」은 day-table 시험이 본다 */ TOOL.setView('day'); }, day);
  const shot = (p, name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/${name}.png` });

  const { c, p } = await open(1363, 800, SEED);
  const mine = () => p.evaluate(() => TOOL.mine);
  const rowAt = async (id) => (await mine()).days[id];
  const card = (title) => p.locator('.dcard').filter({ has: p.locator(`.tt:text-is("${title}")`) });
  /** 지금 시간축: 1분의 폭, 가운데 시각 */
  const axis = () => p.evaluate(() => {
    const sc = document.querySelector('.dsc'), t = sc.querySelector('.ruler .track').getBoundingClientRect(), s = sc.getBoundingClientRect(), stick = sc.querySelector('.ruler .none').getBoundingClientRect().right - s.left;
    const px = t.width / 1440;
    return { px, center: (s.left + stick + (sc.clientWidth - stick) / 2 - t.left) / px, left: (s.left + stick - t.left) / px, right: (s.left + sc.clientWidth - t.left) / px };
  });
  const clickTrack = async (ch, minute) => {
    const track = p.locator(`.drow[data-ch="${ch}"] .track`), { px } = await axis(), box = await track.boundingBox();
    await track.click({ position: { x: minute * px + 2, y: box.height - 3 } });
  };
  const drag = async (title, dx, dy = 0, before) => {
    // 끄는 자리가 가장자리면 저절로 밀려서 먼저 가운데로 데려온다
    await card(title).evaluate((el) => { el.closest('.dsc').scrollLeft = el.offsetLeft - 120; });
    await p.waitForTimeout(50);
    const b = await card(title).boundingBox(), x = b.x + 20, y = b.y + b.height - 8;
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 3 }); await p.mouse.move(x + dx, y + dy, { steps: 3 });
    await before?.(); await p.mouse.up(); await p.waitForTimeout(80);
  };

  // ── 처음 화면: 일곱 줄, 07~22시
  assert.deepEqual(await p.locator('.drow .lab b').allTextContents(), ['STORY·WORK', 'PULSE', 'LINK', 'POST', '돌발', '서브']);
  let a = await axis();
  assert.ok(Math.abs(a.left - 420) < 2 && a.right >= 1319, `처음 보이는 시각 ${a.left}~${a.right}`);
  // 늦은 밤 알림, 겹침 까닭, 기간
  assert.equal(await p.locator('.pill').textContent(), '늦은 밤에 1개 보기');
  assert.match(await card('둘째 답 연락').getAttribute('class'), /clash/);
  await card('둘째 답 연락').click({ position: { x: 20, y: 40 } });
  assert.match(await p.locator('.dnote').textContent(), /같은 방에 답할 LINK가 둘/);
  await shot(p, 'clash-1363x800');
  await p.locator('.pane [aria-label="닫기"]').first().click();
  for (const [day, has] of [[7, false], [8, true], [9, true], [10, true], [11, false]]) {
    await toDay(p, day);
    const chip = p.locator('.drow[data-ch="LINK"] .chip').filter({ hasText: '기간' });
    let found = false;
    if (await chip.count()) { await chip.click(); found = !!(await p.locator('.dpop .prow').filter({ hasText: '기간 시험' }).count()); await p.locator('.dph .ib').click(); }
    assert.equal(found, has, `기간 ${day}`);
  }
  await toDay(p, 8);

  // ── 빈 칸을 눌러 새 이벤트 · 되돌리기 한 번
  const ids = async () => Object.keys((await mine()).events);
  const had = await ids();
  await clickTrack('LINK', 540); // 집필 화면이 열린다. 한 글자라도 써야 생긴다
  assert.equal((await ids()).length, had.length);
  await p.keyboard.type('지금 와?'); await p.locator('.writer').getByRole('button', { name: '다 썼어요' }).click();
  const id = (await ids()).find((x) => !had.includes(x));
  assert.equal((await mine()).events[id].kind, 'LINK');
  assert.deepEqual([(await rowAt(id)).day, (await rowAt(id)).time, (await rowAt(id)).spot], [8, '09:00', 'morning']);
  await p.evaluate(() => TOOL.undo()); assert.equal((await mine()).events[id], undefined);
  await p.evaluate(() => TOOL.redo());
  await clickTrack('돌발', 600); assert.match(await p.locator('.toast').textContent(), /돌발은/); assert.equal((await ids()).length, had.length + 1);

  // ── 글쇠: 1분 단위, Esc 취소, 여러 번 눌러도 되돌리기 한 번
  const fresh = card('새 이벤트');
  await fresh.focus(); for (let i = 0; i < 7; i++) await p.keyboard.press('Shift+ArrowRight');
  assert.match(await p.locator('.dghost').textContent(), /09:07/);
  assert.equal((await rowAt(id)).time, '09:00');
  await p.keyboard.press('Enter'); assert.equal((await rowAt(id)).time, '09:07');
  await p.evaluate(() => TOOL.undo()); assert.equal((await rowAt(id)).time, '09:00');
  await p.evaluate(() => TOOL.redo()); assert.equal((await rowAt(id)).time, '09:07');
  await fresh.focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape');
  assert.equal(await p.locator('.dghost').count(), 0); assert.equal((await rowAt(id)).time, '09:07');

  // ── 눈금 네 가지: 09:07은 그대로, 가운데 시각도 그대로
  const center = (await axis()).center;
  for (const z of ['30분', '15분', '5분', '1시간']) {
    await p.locator('.zseg').getByRole('button', { name: z, exact: true }).click();
    assert.match(await fresh.textContent(), /09:07/, z);
    assert.equal((await rowAt(id)).time, '09:07', z);
    a = await axis(); assert.ok(Math.abs(a.center - center) < 3, `${z} 가운데 ${a.center} ≠ ${center}`);
    if (z === '5분') await shot(p, 'zoom5-1363x800');
  }

  // ── 끌기: 5분 간격, 제자리면 09:07 그대로
  a = await axis();
  await drag('새 이벤트', 8, 0); await drag('새 이벤트', 1, 0); // 조금 움직인 것은 5분 눈금으로, 거의 제자리는 그대로
  await p.evaluate(() => TOOL.undo()); assert.equal((await rowAt(id)).time, '09:07');
  await drag('새 이벤트', 60 * a.px, 0, async () => assert.match(await p.locator('.dghost').textContent(), /10:05 · 10:05이 지나면 도착해요/));
  assert.equal((await rowAt(id)).time, '10:05');
  await drag('새 이벤트', 0, 120, async () => assert.match(await p.locator('.dghost').textContent(), /채널/));
  assert.match(await p.locator('.toast').textContent(), /채널/); assert.equal((await rowAt(id)).time, '10:05');

  // ── 장면: 시간대가 분을 따라가고, 언제 나오는지를 미리보기가 말한다
  const before = await ids();
  await clickTrack('본편', 840);
  await p.keyboard.type('연습실 문이 열렸다.'); await p.locator('.writer').getByRole('button', { name: '다 썼어요' }).click();
  const scene = (await ids()).find((x) => !before.includes(x));
  assert.deepEqual([(await rowAt(scene)).time, (await rowAt(scene)).spot], ['14:00', 'noon']);
  a = await axis();
  await p.evaluate((x) => { document.querySelector('.dsc').scrollLeft = x; }, 720 * a.px); // 끄는 자리가 가장자리면 저절로 밀려서
  const sceneCard = p.locator(`.dcard[data-id="${scene}"]`), box = await sceneCard.boundingBox();
  await p.mouse.move(box.x + 20, box.y + 40); await p.mouse.down(); await p.mouse.move(box.x + 20 + 180 * a.px, box.y + 40, { steps: 6 });
  assert.match(await p.locator('.dghost').textContent(), /17:00 · 연습 끝에 나와요/);
  await shot(p, 'drag-1363x800');
  await p.mouse.up(); await p.waitForTimeout(80);
  assert.deepEqual([(await rowAt(scene)).time, (await rowAt(scene)).spot], ['17:00', 'end']);
  await p.evaluate(() => TOOL.undo());
  assert.deepEqual([(await rowAt(scene)).time, (await rowAt(scene)).spot], ['14:00', 'noon']);
  assert.deepEqual([(await rowAt('e.period')).day, (await rowAt('e.period')).until, (await rowAt('e.period')).time], [8, 10, '12:00']);

  // ── 고정형 · 종속형은 끌기 · 글쇠로 못 옮긴다
  for (const [type, tip] of [['fixed', '게임에서 정한 일정이라 옮길 수 없어요.'], ['chain', '앞 이벤트를 옮기면 함께 이동해요.']]) {
    const found = await p.evaluate(async (t) => {
      for (let d = 0; d < 400; d++) {
        Object.assign(TOOL.ui, { day: d, week: Math.floor(d / 7) + 1 }); TOOL.setView('day');
        const el = document.querySelector(`.dcard .place.p-${t}`)?.closest('.dcard');
        if (el) return { day: d, id: el.dataset.id };
      }
      return null;
    }, type);
    if (!found) { console.log(`시간축에 ${type} 카드가 있는 날이 없어 건너뜀`); continue; }
    const el = p.locator(`.dcard[data-id="${found.id}"]`), was = JSON.stringify(await mine());
    await el.scrollIntoViewIfNeeded(); await el.focus(); await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('.toast').textContent(), tip);
    const b = await el.boundingBox(); await p.mouse.move(b.x + 20, b.y + 40); await p.mouse.down(); await p.mouse.move(b.x + 120, b.y + 40, { steps: 4 }); await p.mouse.up();
    assert.equal(JSON.stringify(await mine()), was, type);
  }

  // ── 날 · 시각 바로 가기
  await toDay(p, 8);
  await p.getByRole('button', { name: '다음 날' }).click(); assert.match(await p.locator('.dj > .week').textContent(), /2주 수/);
  await p.getByRole('button', { name: '전날' }).click(); assert.match(await p.locator('.dj > .week').textContent(), /2주 화/);
  await p.locator('.dj > .week').click(); await p.getByLabel('주차', { exact: true }).fill('5'); await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => TOOL.ui.day), 29);
  await p.locator('.djump .wd button').nth(3).click(); assert.equal(await p.evaluate(() => TOOL.ui.day), 31);
  await p.getByLabel('시각으로 가기').fill('21:00');
  a = await axis(); assert.ok(Math.abs(a.center - 1260) < 3 || a.right > 1438, `시각으로 가기 ${a.center}`);

  // ── 속도: 날 바꾸기 300ms, 고르기 100ms
  await toDay(p, 1);
  const speed = await p.evaluate(async () => {
    const frame = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
    const time = async (fn) => { const t = performance.now(); fn(); document.body.offsetHeight; await frame(); return performance.now() - t; };
    const days = [], picks = [];
    for (let i = 0; i < 14; i++) {
      days.push(await time(() => document.querySelector('[aria-label="다음 날"]').click()));
      const el = document.querySelector('.dcard');
      if (el) picks.push(await time(() => el.click()));
    }
    return { day: Math.round(Math.max(...days)), pick: Math.round(Math.max(...picks)) };
  });
  console.log(`날 바꾸기 최대 ${speed.day}ms · 고르기 최대 ${speed.pick}ms`);
  assert.ok(speed.day < 300 && speed.pick < 100, JSON.stringify(speed));
  await c.close();

  // ── 타임라인 더한 것: 발생 기준 · 하루 맞춤 · 있는 구간만 · 채널 · 묶음 · 갈림 · 예상 순서 · 끌던 중 Esc · 길게 눌러 끌기
  {
    const many = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`e.m${i}`, link(`겹친 연락 ${i + 1}`, { room: 'T02' })]));
    const seed = { events: { ...SEED.events, ...many }, days: { ...SEED.days, ...Object.fromEntries(Object.keys(many).map((k) => [k, row(8, 'night', '20:00')])) } };
    const { c, p } = await open(1363, 800, seed);
    const card = (title) => p.locator('.dcard').filter({ has: p.locator(`.tt:text-is("${title}")`) });
    const names = () => p.locator('.drow[data-ch] .lab b').allTextContents();
    const height = (ch) => p.locator(`.drow[data-ch="${ch}"]`).evaluate((e) => e.offsetHeight);
    const menu = () => p.getByRole('button', { name: '보기 설정' }).click();
    const zoom = (z) => p.locator('.zseg').getByRole('button', { name: z, exact: true }).click();
    // 연락은 그 시각에 시작(점)
    assert.match(await card('첫 답 연락').getAttribute('class'), /exact/);
    // 겹침 줄의 조사
    await card('둘째 답 연락').click({ position: { x: 20, y: 40 } });
    assert.match(await p.locator('.dnote').textContent(), /「둘째 답 연락」이 이어질 수/);
    await p.locator('.pane [aria-label="닫기"]').first().click();
    // 너무 많이 겹치면 묶고 펼친다
    const more = p.locator('.drow[data-ch="LINK"] .more');
    assert.match(await more.first().textContent(), /\d+개 더/);
    const folded = await p.locator('.drow[data-ch="LINK"] .dcard').count(), low = await height('LINK');
    await shot(p, 'bundle-1363x800');
    await more.first().click();
    assert.ok(await p.locator('.drow[data-ch="LINK"] .dcard').count() > folded); assert.ok(await height('LINK') > low);
    await p.locator('.fold').click(); assert.equal(await height('LINK'), low);
    // 빈 채널은 낮은 줄. 숨기기 · 차례 바꾸기
    assert.equal(await height('돌발'), 44);
    await menu(); await p.getByLabel('빈 채널 숨기기').check(); assert.ok(!(await names()).includes('돌발'));
    await p.getByLabel('빈 채널 숨기기').uncheck();
    await p.getByRole('button', { name: 'LINK 위로' }).click();
    assert.deepEqual((await names()).slice(0, 3), ['STORY·WORK', 'LINK', 'PULSE']);
    await shot(p, 'menu-1363x800');
    await p.getByRole('button', { name: '처음 차례' }).click(); assert.deepEqual((await names()).slice(1, 3), ['PULSE', 'LINK']);
    await p.locator('.dmenu').getByRole('button', { name: '닫기' }).click();
    // 하루 맞춤: 00~24시가 한 화면
    await zoom('하루 맞춤');
    assert.ok(await p.locator('.dsc').evaluate((s) => s.scrollWidth <= s.clientWidth + 1), '하루 맞춤은 옆으로 안 밀림');
    await shot(p, 'fit-1363x800');
    await zoom('1시간');
    // 있는 구간만: 빈 시간은 접히고, 끌기는 그대로 5분
    const width = () => p.locator('.ruler .track').evaluate((e) => e.offsetWidth);
    const full = await width();
    await menu(); await p.getByLabel('이벤트가 있는 구간만').check(); await p.locator('.dmenu').getByRole('button', { name: '닫기' }).click();
    assert.ok(await width() < full * 0.8 && await p.locator('.gap').count() > 0);
    await shot(p, 'busy-1363x800');
    const hourPx = await p.locator('.ruler .track span').evaluateAll((l) => { const at = (t) => l.find((e) => e.textContent === t)?.offsetLeft; return at('14:00') - at('13:00'); });
    const grab = async (title) => {
      await card(title).evaluate((el) => { el.closest('.dsc').scrollLeft = el.offsetLeft - 200; });
      await p.waitForTimeout(50);
      const b = await card(title).boundingBox();
      return { x: b.x + 30, y: b.y + b.height - 8 };
    };
    const time = async (id) => (await p.evaluate(() => TOOL.mine)).days[id].time;
    let g = await grab('첫 답 연락');
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + hourPx / 2, g.y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(80);
    assert.equal(await time('e.one'), '13:30');
    await p.evaluate(() => TOOL.undo());
    // 끌던 중 Esc: 그대로, 새 이벤트도 안 생김
    const was = JSON.stringify(await p.evaluate(() => TOOL.mine));
    g = await grab('첫 답 연락');
    await p.mouse.move(g.x, g.y); await p.mouse.down(); await p.mouse.move(g.x + 120, g.y, { steps: 5 });
    assert.equal(await p.locator('.dghost').count(), 1);
    await p.keyboard.press('Escape'); assert.equal(await p.locator('.dghost').count(), 0);
    await p.mouse.up(); await p.waitForTimeout(80);
    assert.equal(JSON.stringify(await p.evaluate(() => TOOL.mine)), was);
    await menu(); await p.getByLabel('이벤트가 있는 구간만').uncheck(); await p.locator('.dmenu').getByRole('button', { name: '닫기' }).click();
    // 장면: 표시 시각. 같은 시간대 안에서 바꾸면 나오는 때는 그대로라고 알린다
    const had = await p.evaluate(() => Object.keys(TOOL.mine.events));
    const box = await p.locator('.drow[data-ch="본편"] .track').boundingBox(), ruler = await p.locator('.ruler .track').boundingBox();
    await p.mouse.click(ruler.x + ruler.width * (960 / 1440) + 4, box.y + box.height - 3);
    await p.keyboard.type('불이 꺼졌다.'); await p.locator('.writer').getByRole('button', { name: '다 썼어요' }).click();
    const scene = (await p.evaluate(() => Object.keys(TOOL.mine.events))).find((x) => !had.includes(x));
    const sc = p.locator(`.dcard[data-id="${scene}"]`);
    assert.match(await sc.textContent(), /16:00 표시/);
    assert.ok(await p.locator('.dwin').count() > 0, '장면이 나올 수 있는 시간대 띠');
    await sc.focus(); await p.keyboard.press('ArrowRight');
    assert.match(await p.locator('.dghost').textContent(), /나오는 때는 그대로/);
    await p.keyboard.press('Enter'); assert.match(await p.locator('.toast').textContent(), /표시 시각만 바뀌었어요/);
    await p.locator('.pane [aria-label="닫기"]').first().click();
    // 갈림: 「매니저님 뒤요」 두 장면
    assert.equal(await p.locator('.dcard .clashtag.fork').count(), 2);
    // 예상 순서
    await p.getByRole('button', { name: '예상 플레이 순서' }).click();
    const panel = p.locator('.dorder');
    assert.match(await panel.textContent(), /예상이에요/);
    assert.match(await panel.textContent(), /갈림/);
    const times = (await p.locator('.olist > .orow .otime').allTextContents()).filter((t) => t !== '?');
    assert.deepEqual(times, [...times].sort());
    await shot(p, 'order-1363x800');
    await panel.locator('.orow').filter({ hasText: '첫 답 연락' }).click();
    assert.equal(await p.evaluate(() => TOOL.ui.sel), 'e.one');
    await p.locator('.pane [aria-label="닫기"]').first().click();
    await panel.getByRole('button', { name: '예상 순서 접기' }).click(); assert.equal(await p.locator('.dorder').count(), 0);
    // 앞 이벤트 선: 있는 날이 있으면 그려진다
    const wired = await p.evaluate(async () => {
      for (let d = 0; d < 400; d++) { Object.assign(TOOL.ui, { day: d, week: Math.floor(d / 7) + 1 }); TOOL.setView('day'); if (document.querySelector('.wires path')) return d; }
      return null;
    });
    if (wired === null) console.log('앞 이벤트 선이 그려지는 날이 없어 건너뜀'); else { console.log(`앞 이벤트 선: ${wired}일째`); await shot(p, 'wire-1363x800'); }
    await c.close();
  }
  // 터치: 그냥 밀면 화면만 밀리고, 길게 눌러 끌면 옮긴다
  {
    const { c, p } = await open(1024, 768, SEED, { hasTouch: true });
    const cdp = await c.newCDPSession(p);
    // 누른 시간은 컴퓨터가 바빠도 같게: 사건의 시각을 적어 보낸다
    const touch = (type, x, y, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], ...(at && { timestamp: at / 1000 }) });
    const el = p.locator('.dcard').filter({ has: p.locator('.tt:text-is("첫 답 연락")') });
    const time = async () => (await p.evaluate(() => TOOL.mine)).days['e.one'].time;
    const swipe = async (hold) => {
      await el.evaluate((e) => { e.closest('.dsc').scrollLeft = e.offsetLeft - 200; });
      await p.waitForTimeout(100);
      const b = await el.boundingBox(), x = b.x + 30, y = b.y + b.height - 8;
      const t0 = Date.now(), held = Math.max(hold, 20);
      await touch('touchStart', x, y, t0); await p.waitForTimeout(hold);
      for (let i = 1; i <= 8; i++) await touch('touchMove', x + 15 * i, y, t0 + held + i);
      await touch('touchEnd'); await p.waitForTimeout(150);
    };
    await swipe(0); assert.equal(await time(), '13:00', '짧게 밀면 안 옮김');
    await swipe(500); assert.ok(await time() > '14:00', `길게 눌러 끌기 ${await time()}`);
    await c.close();
  }

  // ── 가로 여섯 크기(568×320 폰은 안쪽 720×406)와 PC 크기: 화면 밖으로 넘치지 않고 누르는 자리가 44px
  for (const [width, height] of [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
    const { c, p } = await open(width, height, SEED, { hasTouch: width < 1000, isMobile: width < 1000 });
    const bad = await p.evaluate(() => {
      const out = [], seen = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
      if (document.documentElement.scrollWidth > innerWidth) out.push('page ' + document.documentElement.scrollWidth);
      for (const e of document.querySelectorAll('.viewbar button,.viewbar select,.viewbar .mid,.viewbar .end')) {
        const r = e.getBoundingClientRect();
        if (seen(e) && (r.left < -0.5 || r.right > innerWidth + 0.5)) out.push(`밖 ${e.className} ${e.textContent} ${Math.round(r.right)}`);
      }
      for (const e of document.querySelectorAll('.viewbar button,.viewbar select,.dayv .chip,.dayv .pill,.dayv .dcard')) {
        const r = e.getBoundingClientRect();
        if (seen(e) && (r.height < 43.5 || r.width < 27)) out.push(`작음 ${e.className} ${e.textContent} ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
      return out;
    });
    assert.deepEqual(bad, [], `${width}×${height}`);
    await shot(p, `day-${width}x${height}`);
    if (width === 720) {
      // 터치: 길게 누르지 않고 민 것은 옮기지 않는다
      await p.locator('.drow[data-ch="LINK"] .chip').first().tap(); await shot(p, 'chips-720x406');
      assert.ok(await p.locator('.dpop .prow').count());
      await p.locator('.dph .ib').tap();
      await p.locator('.dj > .week').tap(); await shot(p, 'jump-720x406');
      const box = await p.locator('.djump').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height, '바로 가기 칸이 화면 안');
    }
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('event-tool-day: 통과');
} finally {
  await browser?.close(); server.close();
}
