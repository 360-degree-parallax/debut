// 주간표와 옮기기: 주 이동 · 거르기 · 끌기 · 작은 달력 · 여러 개 · 복제 · 되돌리기 · 기간과 분 지킴 · 글쇠 · 가로 여섯 크기.
// 실행(game/에서): node tests/event-tool-week.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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

// 2주(DAY 8~14)에 놓은 새 이벤트: 분이 있는 메인, 사흘짜리 기간, 답으로 이어지는 둘(A → B)
const row = (day, sub, more) => ({ day, spot: 'noon', map: '본편', lane: '2주', sub, order: 500, ...more });
const scene = (title, cmds = []) => ({ title, kind: '장면', who: [], cmds });
const SEED = {
  events: { 'e.m': scene('시험 메인'), 'e.p': scene('시험 기간'), 'e.a': scene('시험 앞', [{ c: 'ask', opts: [{ id: 'o1', label: '가요', go: 'e.b', list: [] }] }]), 'e.b': scene('시험 뒤') },
  days: { 'e.m': row(9, '화', { time: '12:07' }), 'e.p': row(8, '월', { until: 10, time: '11:11' }), 'e.a': row(11, '목', { time: '13:13' }) },
};

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const errors = [];
  const open = async (width, height) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    await c.addInitScript((seed) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', seed); }, JSON.stringify(SEED));
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await p.evaluate(() => { TOOL.ui.week = 2; TOOL.ui.day = 7; TOOL.setView('week'); });
    return { c, p };
  };
  const { c, p } = await open(1363, 800);
  const days = () => p.evaluate(() => TOOL.mine.days);
  const week = () => p.evaluate(() => TOOL.ui.week);
  const btn = (name) => p.getByRole('button', { name, exact: true });
  const card = (id) => p.locator(`.wkv .wk-card[data-id="${id}"]`);
  const col = (day) => p.locator(`.wk-col[data-drop-day="${day}"]`);
  // 요일 칸 안의 시간대 줄
  const slot = (day, key) => col(day).locator(`.wk-slot.s-${key}`);
  const toast = () => p.locator('.toast').textContent();
  const shot = (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/week-${name}.png` });
  const center = async (l) => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + Math.min(b.height / 2, 40)]; };
  const drag = async (from, to, drop = true) => {
    const [x, y] = await center(from), [a, b] = await center(to);
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 20, y + 4); await p.mouse.move(a, b, { steps: 4 });
    if (drop) await p.mouse.up();
  };

  // ── 주차 목록: 캘린더에서는 접힌 채 시작하고 주 화살표 옆에서 연다. 연 것은 새로 고쳐도 남는다
  assert.equal(await p.locator('.rail').isVisible(), false);
  await btn('주차 목록').click(); assert.equal(await p.locator('.rail').isVisible(), true);
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.equal(await p.locator('.rail').isVisible(), true, '접힘 상태 기억');
  await p.evaluate(() => { TOOL.ui.week = 2; TOOL.ui.day = 7; TOOL.setView('week'); });

  // ── 주 옮기기
  await btn('다음 주').click(); assert.equal(await week(), 3);
  await btn('4주 뒤로').click(); assert.equal(await week(), 7);
  await btn('4주 앞으로').click(); await btn('이전 주').click(); assert.equal(await week(), 2);
  await p.getByLabel('주차 바로 가기').fill('108'); await p.keyboard.press('Enter'); assert.equal(await week(), 108);
  assert.ok(await btn('다음 주').isDisabled()); assert.equal(await p.locator('.wk-dh').count(), 7);
  await p.getByLabel('주차 바로 가기').fill('2'); await p.keyboard.press('Enter'); assert.equal(await week(), 2);
  // 요일 머리 → 하루
  await p.locator('.wk-dh').nth(1).click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.day]), ['day', 8]);
  await p.evaluate(() => TOOL.setView('week'));

  // ── 카드 → 타임라인: 고른 날과 이벤트를 넘기고, 돌아오면 거르기 · 스크롤 · 고른 이벤트가 그대로
  {
    const tab = (v) => p.locator(`.vtabs button[data-v="${v}"]`), sc = p.locator('.wk-scroll');
    await p.evaluate(() => { TOOL.ui.f.ch = '본편'; TOOL.ui.day = 7; TOOL.setView('week'); });
    await card('e.a').click(); // 2주 금(DAY 12)
    const top = await sc.evaluate((e) => { e.scrollTop = 120; return e.scrollTop; }); // 카드가 낮아져 끝까지 밀어도 120보다 작을 수 있다
    assert.ok(top > 0, '밀 것이 있다');
    await p.waitForFunction((top) => TOOL.ui.scroll.week.all === top, top);
    await tab('day').click();
    assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.day, TOOL.ui.sel, TOOL.ui.f.ch]), ['day', 11, 'e.a', '본편']);
    assert.ok(await p.locator('.box [data-id="e.a"]').first().isVisible(), '타임라인에 고른 것이 보인다');
    await p.locator('.pane [aria-label="닫기"]').click();
    assert.equal(await p.evaluate(() => TOOL.ui.sel), null);
    await tab('week').click();
    assert.deepEqual(await p.evaluate(() => [TOOL.ui.week, TOOL.ui.sel, TOOL.ui.f.ch]), [2, 'e.a', '본편']);
    assert.equal(await sc.evaluate((e) => e.scrollTop), top, '보던 자리');
    assert.ok(await card('e.a').evaluate((e) => e.classList.contains('sel')));
    assert.ok(await p.locator('.pane .wk-detail').isVisible());
    await p.evaluate(() => { TOOL.ui.f.ch = ''; TOOL.ui.scroll.week = 0; TOOL.ui.sel = null; TOOL.setView('day'); TOOL.ui.day = 7; TOOL.setView('week'); });
    await p.locator('.pane [aria-label="닫기"]').click();
  }

  // ── 화면 구성: 시간대 줄 × 요일 · 배지 · 종속형은 앞 카드 안
  assert.deepEqual(await p.locator('.wk-axis>span[class^="s-"]').allTextContents(), ['아침', '연습 전', '점심', '연습 끝', '밤', '시각 없음']);
  assert.equal(await slot(9, 'noon').locator('.wk-card[data-id="e.m"]').count(), 1);
  // 빈 시간 칸마다 +(44px), 「시각 없음」에는 없다
  assert.ok((await slot(9, 'morning').locator('.wk-empty').boundingBox()).height >= 43.5);
  assert.equal(await p.locator('.wk-slot.s-none .wk-empty').count(), 0);
  assert.equal(await card('e.m').locator('.place').count(), 0, '카드에는 고정 · 종속만 상자로 적는다');
  assert.equal(await card('e.b').count(), 0);
  // 카드는 채널 그림 없이(색 줄과 글자) 두 줄, 못 옮기는 것은 자물쇠 하나(읽기 도구용 이름은 남긴다). 「메인」은 적지 않는다
  assert.equal(await p.locator('.wk-slot .wk-card .wk-ci').count(), 0);
  assert.ok(!(await card('e.m').locator('.wk-meta').textContent()).includes('메인')); // 제목 「시험 메인」은 빼고 배지 · 세부만 본다
  assert.ok((await card('e.m').boundingBox()).height <= 52);
  assert.equal(await p.locator('.wk-notyet').first().getAttribute('aria-label'), '아직 옮길 수 없음');
  await p.getByRole('button', { name: /^종속형 1/ }).first().click();
  assert.match(await p.locator('.wk-kid').textContent(), /시험 뒤.*종속형.*앞 이벤트: 시험 앞/);
  // 한 칸에 많으면 처음 몇 장만 두고 요일 머리에 「+n」. 누르면 그날이 모두 펼쳐지고 다시 누르면 접는다. 펼침은 기억한다
  let many = 0;
  for (let w = 2; w <= 12 && !many; w++) {
    await p.getByLabel('주차 바로 가기').fill(String(w)); await p.keyboard.press('Enter');
    many = await p.locator('.wk-plus').count() ? w : 0;
  }
  assert.ok(many, '「+n」이 있는 주');
  const cardsNow = () => p.locator('.wkv .wk-card').count(), folded = await cardsNow(), plus = p.locator('.wk-plus').first();
  const hidden = +(await plus.textContent()).slice(1);
  await plus.click();
  assert.equal(await cardsNow(), folded + hidden); assert.equal(await plus.getAttribute('aria-expanded'), 'true');
  await btn('다음 주').click(); await btn('이전 주').click();
  assert.equal(await plus.textContent(), '접기');
  await plus.click(); assert.equal(await cardsNow(), folded); assert.equal(await plus.textContent(), `+${hidden}`);
  await p.getByLabel('주차 바로 가기').fill('2'); await p.keyboard.press('Enter');
  await shot('open');

  // ── 거르기: 배치 유형과 갈래를 함께
  const filter = async (group, name) => { if (!await p.locator('.fpop').count()) await p.locator('.viewbar .fwrap button').first().click(); await p.getByRole('group', { name: group }).getByRole('button', { name, exact: true }).click(); };
  await filter('배치 유형', '독립형'); await filter('세부', '기간');
  assert.equal(await p.locator('.wkv .wk-card.how-main').count(), 0);
  assert.equal(await p.locator('.wk-band[data-id="e.p"]').count() + await p.locator('.wk-morel').count() > 0, true);
  await filter('배치 유형', '종속형'); await filter('세부', '전체');
  assert.equal(await card('e.m').count(), 0);
  await filter('배치 유형', '전체'); await filter('종류', 'LINK');
  const chls = await p.locator('.wkv .wk-card .wk-chl').allTextContents();
  assert.ok(chls.length > 0 && chls.every((t) => t === 'LINK'), chls.join());
  await filter('종류', '전체'); await p.keyboard.press('Escape');

  // ── 끌기: 날만 바뀌고 분 · 기간 길이 그대로, 되돌리기 한 번
  await drag(card('e.m'), slot(12, 'noon'), false);
  assert.match(await p.locator('.mv-ghost').textContent(), /2주 토|2주 금/);
  await p.keyboard.press('Escape'); await p.mouse.up();
  assert.equal(await p.locator('.mv-ghost').count(), 0); assert.equal((await days())['e.m'].day, 9);
  await drag(card('e.m'), slot(11, 'noon'), false);
  assert.match(await p.locator('.mv-ghost b').textContent(), /2주 금 · 12:07/);
  assert.ok(await slot(11, 'noon').evaluate((e) => e.classList.contains('mv-drop')));
  await shot('drag'); await p.mouse.up();
  assert.deepEqual([(await days())['e.m'].day, (await days())['e.m'].time, (await days())['e.m'].spot], [11, '12:07', 'noon']);
  await p.keyboard.press('Control+z'); assert.equal((await days())['e.m'].day, 9);
  // 다른 시간대 줄로 끌면 시간대도 바뀐다. 시각이 줄에 안 맞으면 그 줄의 기본 시각. 되돌리기 한 번
  await slot(9, 'night').scrollIntoViewIfNeeded(); // 놓을 줄이 표 아래에 있으면 먼저 보이게
  await drag(card('e.m'), slot(9, 'night'), false);
  assert.match(await p.locator('.mv-ghost b').textContent(), /2주 수 · 밤 19:00/);
  await p.mouse.up();
  assert.deepEqual([(await days())['e.m'].day, (await days())['e.m'].spot, (await days())['e.m'].time], [9, 'night', '19:00']);
  await p.keyboard.press('Control+z'); assert.deepEqual([(await days())['e.m'].spot, (await days())['e.m'].time], ['noon', '12:07']);
  // 표의 아래 가장자리에 머물면 표가 밀려 안 보이던 줄에도 놓는다
  {
    const sc = p.locator('.wk-scroll');
    await sc.evaluate((e) => { e.scrollTop = 0; });
    const from = await center(card('e.m')), box = await sc.boundingBox();
    await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move(from[0] + 20, from[1] + 4); await p.mouse.move(from[0], box.y + box.height - 10, { steps: 3 });
    await p.waitForFunction(() => { const e = document.querySelector('.wk-scroll'); return e.scrollTop > 0; });
    await p.keyboard.press('Escape'); await p.mouse.up();
    await sc.evaluate((e) => { e.scrollTop = 0; });
  }
  // 제 칸에 다시 놓으면 그대로
  const same = JSON.stringify(await days());
  await drag(card('e.m'), slot(9, 'noon')); assert.equal(JSON.stringify(await days()), same);
  // 못 놓는 줄은 흐리게(주말에는 연습 전 · 점심 · 연습 끝이 없다)
  await drag(card('e.m'), slot(11, 'noon'), false);
  assert.deepEqual(await col(12).locator('.wk-slot.mv-no').evaluateAll((l) => l.map((e) => e.className.match(/s-(\w+)/)[1])), ['start', 'noon', 'end']);
  assert.equal(await col(11).locator('.wk-slot.mv-no').count(), 0);
  await p.keyboard.press('Escape'); await p.mouse.up();
  // 기간 띠는 잡은 칸에서 두 칸
  await p.locator('.wk-morel').click();
  const band = p.locator('.wk-band[data-id="e.p"]'), bb = await band.boundingBox(), one = (await col(8).boundingBox()).width;
  await p.mouse.move(bb.x + 10, bb.y + 20); await p.mouse.down(); await p.mouse.move(bb.x + 10 + one * 2, bb.y + 300, { steps: 5 }); await p.mouse.up();
  let d = (await days())['e.p'];
  assert.deepEqual([d.day, d.until, d.time], [10, 12, '11:11'], '기간 길이와 분');
  await p.keyboard.press('Control+z');
  // 앞 이벤트를 옮기면 따라오는 수를 알리고, 종속형은 못 끈다
  await drag(card('e.a'), col(12), false);
  assert.match(await p.locator('.mv-ghost').textContent(), /따라오는 1개/);
  await p.keyboard.press('Escape'); await p.mouse.up();
  await p.getByRole('button', { name: /^종속형 1/ }).first().isVisible();
  await p.locator('.wk-kname[data-id="e.b"]').scrollIntoViewIfNeeded();
  await drag(p.locator('.wk-kname[data-id="e.b"]'), col(12));
  assert.match(await toast(), /앞 이벤트를 옮기면 함께 이동해요/); assert.equal((await days())['e.b'], undefined);

  // ── 여러 개 → 작은 달력
  await card('e.m').click(); await card('e.a').click({ modifiers: ['Control'] });
  assert.match(await p.locator('.wk-act b').textContent(), /2개 골랐어요/);
  await p.locator('.wk-act button', { hasText: '옮기기' }).click();
  const cal = p.locator('.mv-pop');
  await cal.getByRole('button', { name: '3주 수', exact: true }).click();
  await cal.getByRole('button', { name: '3주 수로 옮기기', exact: true }).click();
  d = await days();
  assert.deepEqual([d['e.m'].day, d['e.a'].day, d['e.m'].time, d['e.a'].time], [16, 18, '12:07', '13:13'], '간격과 분');
  await p.keyboard.press('Control+z'); d = await days();
  assert.deepEqual([d['e.m'].day, d['e.a'].day], [9, 11], '한 번에 되돌림');
  // 하나: 시각을 분 단위로
  await btn('취소').click(); await card('e.m').click();
  assert.equal(await p.locator('.pane').getByRole('button', { name: '다른 주로' }).count(), 0);
  await p.locator('.pane .wk-detail').getByRole('button', { name: '날짜 옮기기' }).click();
  await p.locator('.pane').getByRole('button', { name: '다른 주로' }).click();
  await cal.getByLabel('시각', { exact: true }).fill('09:07'); await cal.getByLabel('시각', { exact: true }).press('Enter');
  await cal.getByRole('button', { name: '4주 뒤로' }).click();
  await cal.getByRole('button', { name: '6주 월', exact: true }).click();
  await shot('calendar');
  await cal.getByRole('button', { name: '6주 월로 옮기기', exact: true }).click();
  d = (await days())['e.m']; assert.deepEqual([d.day, d.time], [35, '09:07']);
  await p.keyboard.press('Control+z');
  // 못 옮기는 것이 섞이면 까닭을 보이고 나머지만
  await card('e.m').click();
  await p.locator('.wkv .wk-card:has(.wk-notyet)').first().click({ modifiers: ['Control'] });
  await p.locator('.wk-act button', { hasText: '옮기기' }).click();
  await cal.getByRole('button', { name: '2주 금', exact: true }).click();
  assert.match(await cal.textContent(), /1개는 못 옮겨요/);
  assert.ok(await cal.locator('.mv-go').textContent().then((t) => t.startsWith('1개만')));
  await p.keyboard.press('Escape'); assert.equal(await cal.count(), 0);
  // 끌 때도 묻고 나머지만. 놓을 칸이 알림에 가리지 않게 표를 올려 둔다
  await p.locator('.wk-scroll').evaluate((e) => { e.scrollTop = 160; });
  await drag(card('e.m'), slot(11, 'noon'));
  await btn('1개만 옮기기').click();
  assert.equal((await days())['e.m'].day, 11); await p.keyboard.press('Control+z');

  // ── 복제: 툴에서 만든 것만
  const made = () => p.evaluate(() => Object.keys(TOOL.mine.events).length);
  await p.locator('.wk-act button', { hasText: '복제' }).click();
  assert.equal(await made(), 5); assert.match(await toast(), /1개를 복제했어요. 원래 있던 1개는 복제할 수 없어요/);
  await p.keyboard.press('Control+z'); assert.equal(await made(), 4);
  await btn('취소').click();
  await btn('보기 설정').click(); await btn('주차 복제').click();
  assert.match(await cal.textContent(), /툴에서 만든 3개를 복제해요.*복제할 수 없어요/);
  await cal.getByRole('button', { name: '4주 월', exact: true }).click();
  await cal.getByRole('button', { name: '4주차에 복제하기' }).click();
  assert.equal(await made(), 7);
  await p.keyboard.press('Control+z'); assert.equal(await made(), 4);

  // ── 요일 머리: 개수 · 예상 분량 · 막대, 권장 분량, 보기 밀도
  const head = p.locator('.wk-dh[data-drop-day="9"]');
  assert.match(await head.locator('small').first().textContent(), /^\d+개 · /);
  assert.equal(await head.locator('.wk-load').count(), 1);
  assert.match(await p.locator('.wk-band[data-id="e.p"] small').textContent(), /중 한 번/);
  await btn('보기 설정').click(); await btn('간략히').click();
  assert.equal(await card('e.m').locator('.wk-meta').count(), 0);
  await btn('자세히').click(); assert.match(await card('e.m').locator('.wk-info').textContent(), /예상 /);
  await btn('기본').click(); await btn('닫기').click();

  // ── 하나는 바로, 새 충돌 · 함께 이동 · 여럿이면 미리보기를 보이고 묻는다
  await drag(card('e.a'), slot(10, 'noon'));
  assert.match(await cal.textContent(), /2주 목 \d+개 → \d+개.*함께 이동 1개/);
  assert.match(await cal.locator('.mv-path b').textContent(), /2주 금 → 2주 목/);
  assert.match(await cal.locator('.mv-follow').textContent(), /함께 · 시험 뒤 2주 금 → 2주 목/);
  await shot('confirm');
  await btn('그만하기').click(); assert.equal((await days())['e.a'].day, 11);
  await drag(card('e.a'), slot(10, 'noon')); await btn('이동').click(); assert.equal((await days())['e.a'].day, 10);
  await p.keyboard.press('Control+z');

  // ── 왼쪽 주차 위에 놓으면 그 주 같은 요일
  await drag(card('e.m'), p.locator('[data-drop-week="3"]'));
  assert.equal((await days())['e.m'].day, 16); await p.keyboard.press('Control+z');

  // ── 누름 메뉴: 오른쪽 누름 · 글쇠 · 터치로 길게
  const menu = p.locator('.mv-menu');
  await card('e.m').click({ button: 'right' });
  assert.deepEqual(await menu.locator('button').allTextContents(), ['열기', '옮기기', '복제', '플로우에서 보기', '테스트 플레이']);
  await shot('menu');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
  assert.equal(await made(), 5); await p.keyboard.press('Control+z');
  await card('e.m').focus(); await p.keyboard.press('Shift+F10');
  if (await menu.count()) await p.keyboard.press('Escape');
  await card('e.m').dispatchEvent('contextmenu'); assert.equal(await menu.count(), 1);
  await p.keyboard.press('Escape'); assert.equal(await menu.count(), 0);
  const tb = await card('e.m').boundingBox(), touch = { pointerType: 'touch', pointerId: 7, button: 0, clientX: tb.x + 20, clientY: tb.y + 20, bubbles: true };
  await card('e.m').dispatchEvent('pointerdown', touch); await p.waitForTimeout(450); await card('e.m').dispatchEvent('pointerup', touch);
  assert.equal(await menu.count(), 1, '터치로 길게');
  await p.keyboard.press('Escape');
  // 바빠서 타이머보다 움직임(뗌)이 먼저 처리돼도, 길게 누른 뒤면 끌기(메뉴)이고 곧바로 밀면 밀기다
  const press = (hold, move) => card('e.m').evaluate((el, [hold, move]) => {
    const b = el.getBoundingClientRect(), at = (type, dx) => new PointerEvent(type, { pointerType: 'touch', pointerId: 9, button: 0, clientX: b.x + 20 + dx, clientY: b.y + 20, bubbles: true });
    el.dispatchEvent(at('pointerdown', 0));
    const t = performance.now(); while (performance.now() - t < hold);
    if (move) window.dispatchEvent(at('pointermove', move));
    const lifted = !!document.querySelector('.mv-ghost');
    if (move) window.dispatchEvent(at('pointercancel', move)); else window.dispatchEvent(at('pointerup', 0));
    return lifted;
  }, [hold, move]);
  assert.equal(await press(450, 40), true, '길게 누른 뒤 움직이면 끌기');
  assert.equal(await press(0, 40), false, '곧바로 밀면 밀기');
  await press(450, 0); assert.equal(await menu.count(), 1, '타이머 전에 뗌');
  await p.keyboard.press('Escape');

  // ── 보관함: 갈래 · 찾기 · 거르기 · 보이는 줄만 · 끌어 놓기
  const drawer = p.locator('.wk-drawer'), tab = (k) => drawer.locator(`[data-tab="${k}"]`), rows = drawer.locator('.wk-row');
  assert.deepEqual(await drawer.locator('[data-tab] .long').allTextContents(), ['일정 미배치', '조건부 이벤트', '이번 주 관련', '검수 필요', '선택한 이벤트']);
  assert.equal(await tab('unplaced').locator('b').textContent(), '0', '조건으로 나오는 것은 빠진 일정이 아니다');
  await tab('cond').click();
  const total = +(await tab('cond').locator('b').textContent()).replace(/,/g, '');
  assert.ok(total > 1000, String(total));
  assert.ok(await rows.count() < 60, '보이는 줄만');
  await drawer.getByLabel('배치 유형').selectOption('fixed'); const nFixed = await rows.count();
  await drawer.getByLabel('배치 유형').selectOption(''); await drawer.getByLabel('종류').selectOption('LINK');
  assert.match(await drawer.locator('.wk-n').textContent(), /개 보임/); assert.ok(nFixed >= 0);
  await drawer.getByLabel('종류').selectOption('');
  const h0 = (await drawer.boundingBox()).height;
  await drawer.locator('.wk-size').focus(); await p.keyboard.press('ArrowUp');
  assert.ok((await drawer.boundingBox()).height > h0, '높이 조절');
  await p.keyboard.press('ArrowDown');
  await shot('drawer');
  // 날을 정할 수 있는 조건부를 끌어 놓으면 규칙이 바뀐다고 알리고 묻는다
  const can = drawer.locator('.wk-row.can').first(), id = await can.getAttribute('data-id'), marks = () => p.evaluate(() => JSON.stringify(TOOL.mine.marks));
  const beforeDrop = await marks();
  await drag(can, p.locator('.wk-dh[data-drop-day="9"]'));
  assert.match(await cal.textContent(), /놓으면 2주 수/);
  await btn('이동').click(); assert.notEqual(await marks(), beforeDrop, id);
  await p.keyboard.press('Control+z'); assert.equal(await marks(), beforeDrop);
  // 며칠에 걸쳐 이어지는 것은 보관함에서 알린다(가짜 띠는 그리지 않는다)
  await drawer.getByLabel('보관함에서 찾기').fill('한 공기 더');
  if (await rows.count()) assert.match(await rows.first().textContent(), /며칠에 걸쳐 이어져요 · 8장면 중 4번 만나요 · 3일 이상/);
  await tab('week').click(); await drawer.getByLabel('보관함에서 찾기').fill('');
  await tab('cond').click();
  await drawer.getByRole('button', { name: '전체', exact: true }).click();
  assert.equal(await p.locator('.wk-main').isVisible(), false);
  await drawer.getByRole('button', { name: '원래 높이' }).click();
  await drawer.getByRole('button', { name: '보관함 접기' }).click();
  assert.equal(await rows.count(), 0);

  // ── 고정형
  let fixed = 0;
  for (let w = 1; w <= 20 && !fixed; w++) {
    await p.getByLabel('주차 바로 가기').fill(String(w)); await p.keyboard.press('Enter');
    fixed = await p.locator('.wk-slot .wk-card.fixed').count() ? w : 0;
  }
  assert.ok(fixed, '고정형 카드가 있는 주');
  const fx = p.locator('.wk-slot .wk-card.fixed').first();
  assert.equal(await fx.locator('.wk-meta svg').count() > 0, true, '자물쇠');
  assert.match(await fx.locator('.place').textContent(), /^고정/);
  // 고정형이 있는 날에는 「STORY 없음」을 붙이지 않는다
  assert.ok(!(await p.locator(`.wk-dh[data-drop-day="${await fx.evaluate((e) => e.closest('.wk-col').dataset.dropDay)}"]`).getAttribute('aria-label')).includes('STORY 없음'));
  const beforeFix = JSON.stringify(await days());
  await fx.scrollIntoViewIfNeeded(); // 「시각 없음」 줄은 표 아래에 있다
  await drag(fx, p.locator('.wk-col').nth(3));
  assert.match(await toast(), /게임에서 정한 일정이라 옮길 수 없어요/); assert.equal(JSON.stringify(await days()), beforeFix);

  // ── 글쇠
  await p.getByLabel('주차 바로 가기').fill('2'); await p.keyboard.press('Enter');
  await card('e.m').focus();
  await p.keyboard.press('ArrowRight');
  assert.ok(await p.evaluate(() => !!document.activeElement.closest('.wk-col[data-drop-day="10"]')));
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowDown');
  assert.ok(await p.evaluate(() => !!document.activeElement.closest('.wk-col[data-drop-day="9"]')));
  await card('e.m').focus(); await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => TOOL.ui.sel), 'e.m');

  // ── 속도: 주 바꾸기 300ms, 고르기 100ms
  const ms = await p.evaluate(() => {
    const time = (el) => { const t = performance.now(); el.click(); document.body.offsetHeight; return performance.now() - t; };
    const weeks = [], picks = [];
    for (let i = 0; i < 8; i++) weeks.push(time(document.querySelector('.viewbar [aria-label="다음 주"]')));
    for (let i = 0; i < 8; i++) weeks.push(time(document.querySelector('.viewbar [aria-label="이전 주"]')));
    for (const el of [...document.querySelectorAll('.wk-card')].slice(0, 6).map((e) => e.dataset.id)) picks.push(time(document.querySelector(`.wk-card[data-id="${el}"]`)));
    return { week: Math.round(Math.max(...weeks)), pick: Math.round(Math.max(...picks)) };
  });
  console.log(`가장 느린 주 바꾸기 ${ms.week}ms, 고르기 ${ms.pick}ms`);
  assert.ok(ms.week < 300 && ms.pick < 100, JSON.stringify(ms));
  await c.close();

  // ── 가로 여섯 크기(+ 568×320 폰의 안쪽 720×406)에서 가로 넘침 없음, 누르는 자리 44px
  for (const [w, h] of [[568, 320], [667, 375], [720, 406], [844, 390], [932, 430], [1024, 768], [1363, 800], [1920, 1080]]) {
    const { c, p } = await open(w, h);
    const over = await p.evaluate(() => {
      const box = document.querySelector('.wkv'), r = box.getBoundingClientRect();
      const out = [...box.querySelectorAll('button')].filter((e) => !e.closest('.wk-scroll, .wk-tabs, .wk-find, .wk-act') && e.offsetParent && e.getBoundingClientRect().right > r.right + 1).map((e) => e.className);
      const small = [...box.querySelectorAll('button')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.className);
      const sc = box.querySelector('.wk-scroll');
      return { page: document.documentElement.scrollWidth - innerWidth, box: box.scrollWidth - box.clientWidth, out, small, side: sc.scrollWidth - sc.clientWidth };
    });
    const { side, ...rest } = over;
    assert.deepEqual(rest, { page: 0, box: 0, out: [], small: [] }, `${w}x${h}`);
    // 일곱 요일이 다 들어가지 않는 폭에서만 표를 좌우로 민다
    assert.equal(side > 0, w < 836, `${w}x${h} 좌우 밀기 ${side}`);
    if (w >= 667) assert.ok((await p.locator('.wk-card[data-id="e.m"]').boundingBox()).height <= 52, `${w}x${h} 카드 두 줄`);
    // 아래 줄은 표를 덮지 않고, 보기 줄 단추는 서로 붙지 않는다
    const at = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect(), end = [...document.querySelectorAll('.viewbar .end > *')].map((e) => e.getBoundingClientRect());
      const low = innerHeight < 560;
      return { cover: low ? 0 : r('.wk-scroll').bottom - r('.wk-open').top, foot: (low ? r('.wk-drawer-btn') : r('.wk-open')).height, gap: Math.min(...end.slice(1).map((b, i) => b.left - end[i].right)), right: end.at(-1).right - innerWidth };
    });
    assert.ok(at.cover <= 0.5 && at.foot === 44 && at.gap >= 4 && at.right <= 0, `${w}x${h} ${JSON.stringify(at)}`);
    // 낮은 화면의 접힌 보관함은 요약 줄의 단추 하나, 기간은 「기간 n개」 한 줄
    if (h < 560) {
      assert.equal(await p.locator('.wk-drawer').count(), 0, `${w}x${h} 접힌 보관함`);
      assert.match(await p.locator('.wk-bar .wk-morel').textContent(), /^기간 \d+개$/, `${w}x${h} 기간 한 줄`);
      await p.locator('.wk-drawer-btn').click(); // 보던 갈래(조건부)로 열린다
    }
    if (h >= 560) await p.locator('[data-tab="cond"]').click();
    const box = await p.evaluate(() => { const r = document.querySelector('.wk-drawer').getBoundingClientRect(), row = document.querySelector('.wk-row')?.getBoundingClientRect(); return { page: document.documentElement.scrollWidth - innerWidth, bottom: r.bottom - innerHeight, row: row?.height ?? 0, list: document.querySelector('.wk-list').clientHeight }; });
    assert.ok(box.page === 0 && box.bottom <= 0.5 && box.row === 44 && box.list >= 44, `${w}x${h} 보관함 ${JSON.stringify(box)}`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/week-drawer-${w}x${h}.png` });
    await p.getByRole('button', { name: '보관함 접기' }).click();
    await p.locator('.wk-card[data-id="e.m"]').click(); // 좁으면 오른쪽 칸이 겹쳐 열린다
    await p.keyboard.press('Escape');
    await p.locator('.viewbar .wk-multi').click(); await p.locator('.wk-card[data-id="e.m"]').click(); await p.locator('.wk-card[data-id="e.a"]').click();
    await p.locator('.wk-act button', { hasText: '옮기기' }).click();
    const pop = await p.locator('.mv-pop').boundingBox();
    assert.ok(pop.x >= 0 && pop.x + pop.width <= w && pop.y >= 0 && pop.y + pop.height <= h, `${w}x${h} 달력 ${JSON.stringify(pop)}`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/week-size-${w}x${h}.png` });
    await c.close();
  }
  // ── 기간 띠에는 기본인 「독립형」 상자를 두지 않는다
  {
    const { c, p } = await open(1363, 800);
    assert.equal(await p.locator('.wk-band[data-id="e.p"] .place').count(), 0);
    await c.close();
  }
  // ── 카드 내용과 이번 주 합계를 자료와 대조(4주차)
  {
    const { c, p } = await open(1363, 800);
    await p.evaluate(() => { TOOL.ui.week = 4; TOOL.setView('day'); TOOL.setView('week'); });
    const doha = p.locator('.wk-card[data-id="TUT/d2.doha"]');
    // 기본은 두 줄(종류 · 시각 · 얼굴 / 제목), 수치 줄은 「자세히」에서
    assert.equal(await doha.locator('.wk-v').count(), 0);
    await p.getByRole('button', { name: '보기 설정', exact: true }).click(); await p.getByRole('button', { name: '자세히', exact: true }).click(); await p.getByRole('button', { name: '닫기', exact: true }).click();
    const text = await doha.textContent();
    for (const want of ['STORY', '15:10', '진짜 재하예요?', '답 3개 중 하나', '수치 4개 더']) assert.ok(text.includes(want), want + ' / ' + text);
    assert.ok(!text.includes('메인'), '카드에 메인은 적지 않는다');
    // 자료의 답 세 개: 신뢰 +2 / 호감 +2 / 호감 +1 · 경계 -1. 더하지 않고 폭으로
    assert.deepEqual(await doha.locator('.wk-v').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label'))), ['남도하 신뢰 0~+2', '남도하 호감 0~+2']);
    assert.equal(await doha.locator('.wk-face').count() >= 4, true, '얼굴');
    // 개수: 채널 · 유형
    const data = await p.evaluate(() => {
      const list = TOOL.entries().filter((e) => { const d = e.t.day, u = e.t.until ?? Infinity; return e.t.how !== 'none' && d !== null && u - d < 7 && d <= 27 && u >= 21; });
      const by = (k) => list.reduce((m, e) => ({ ...m, [k(e)]: (m[k(e)] ?? 0) + 1 }), {});
      const fx = list.flatMap((e) => e.v.pages.flatMap((p) => p.list.filter((c) => c.c === 'ask').flatMap((c) => c.opts.map((o) => [e.v.id, o.fx ?? []]))));
      return { n: list.length, ch: by((e) => e.ch), type: by((e) => e.place.type), fx };
    });
    // 위 한 줄은 종류 상자와 빈 날, 자세한 숫자는 「수치 보기」를 눌러서
    assert.equal(await p.locator('.wk-sumc').count(), 0); assert.ok((await p.locator('.wk-bar').boundingBox()).height <= 46.5);
    await p.getByRole('button', { name: '수치 보기', exact: true }).click();
    const sum = await p.locator('.wk-sum').textContent(), rail = await p.locator('[data-drop-week="4"] span').textContent();
    const tail = data.type.chain ?? 0;
    assert.equal(data.n, +rail); assert.ok(sum.includes(`이번 주 ${data.n - tail}개${tail ? ` · 종속형 ${tail}` : ''}`), sum);
    for (const [ch, n] of Object.entries(data.ch)) assert.ok(sum.includes(`${{ 본편: 'STORY', 활동: 'WORK' }[ch] ?? ch} ${n}`), ch);
    for (const [k, name] of [['free', '독립형'], ['fixed', '고정형']]) if (data.type[k]) assert.ok(sum.includes(`${name} ${data.type[k]}`), name);
    // 멤버별 한 이벤트에서 가장 크게: 글에서 따로 셈한다
    const NAMES = { 표승재: '승재', 진태건: '태건', 남도하: '도하', 안준희: '준희' }, SHORT = { 신뢰도: '신뢰', 호감도: '호감', 경계심: '경계', 의욕: '의욕' };
    const range = new Map();
    for (const [name] of Object.entries(NAMES)) for (const stat of Object.keys(SHORT)) {
      const per = new Map();
      for (const [id, fx] of data.fx) {
        const v = fx.reduce((n, f) => { const m = new RegExp(`(?:^| · )${name} ${stat} ([+−])([\\d.]+)`).exec(f); return n + (m ? (m[1] === '+' ? 1 : -1) * +m[2] : 0); }, 0);
        (per.get(id) ?? per.set(id, []).get(id)).push(v);
      }
      const min = Math.min(0, ...[...per.values()].map((l) => Math.min(...l))), max = Math.max(0, ...[...per.values()].map((l) => Math.max(...l)));
      if (min || max) range.set(`${name}|${stat}`, [min, max]);
    }
    assert.ok(range.size > 5, String(range.size));
    const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
    for (const [key, [min, max]] of range) {
      const [name, stat] = key.split('|'), mem = p.locator('.wk-sum .wk-mem', { hasText: NAMES[name] });
      assert.ok((await mem.textContent()).includes(`${SHORT[stat]} ${min === max ? signed(max) : `${signed(min)}~${signed(max)}`}`), `${key} ${min} ${max}`);
    }
    // 경계심이 내려가면 초록
    assert.ok(await p.locator('.wk-sum .wk-mem', { hasText: '도하' }).locator('.wk-v', { hasText: '경계' }).evaluate((e) => e.classList.contains('good')));
    // 오른쪽 칸: 언제 · 나오는 때 · 멤버 · 답마다 수치 · 단추
    await doha.click();
    const detail = p.locator('.pane .wk-detail');
    const d = await detail.textContent();
    for (const want of ['4주 목', '남도하', '답마다 수치', '남도하 경계심 −1', '날짜 옮기기', '전문 열기']) assert.ok(d.includes(want), want);
    assert.equal(await detail.locator('li').count(), 3);
    // 「나오는 때」는 조건이 있을 때만
    const conds = await p.evaluate(() => { const has = (e) => !!(e.v.cond || e.v.add); const c = TOOL.entries().find((e) => has(e) && e.t.day >= 21 && e.t.day <= 27 && e.place.type !== 'chain'); return { own: has(TOOL.entries().find((e) => e.v.id === 'TUT/d2.doha')), other: c?.v.id }; });
    assert.equal(d.includes('나오는 때'), conds.own);
    assert.ok(conds.other, '조건이 있는 4주 이벤트');
    await p.evaluate((id) => TOOL.openEvent(id), conds.other);
    assert.match(await detail.textContent(), /나오는 때/);
    await doha.click();
    await detail.getByRole('button', { name: '전문 열기' }).click();
    assert.ok(await p.locator('.pane details[data-key="body"]').evaluate((e) => e.open));
    assert.equal(await p.locator('.pane .seat').count(), 0);
    await detail.getByRole('button', { name: '날짜 옮기기' }).click();
    assert.equal(await p.locator('.pane .seat').count(), 1, '그 자리에 자리 바꾸기 칸');
    await p.locator('.pane .seat').getByRole('button', { name: '다른 주로' }).click();
    assert.equal(await p.locator('.mv-pop').count(), 1);
    await c.close();
  }
  for (const [w, h] of [[568, 320], [720, 406], [844, 390], [1024, 768], [1363, 800], [1920, 1080]]) {
    const { c, p } = await open(w, h);
    await p.evaluate(() => { TOOL.ui.week = 4; TOOL.setView('day'); TOOL.setView('week'); });
    const check = () => p.evaluate(() => {
      const root = document.querySelector('.wkv'), r = root.getBoundingClientRect();
      // 836px 아래에서는 일곱 요일 표를 좌우로 민다. 표 안의 것은 밀어서 닿는 끝까지, 합계는 늘 화면 안
      const sc = root.querySelector('.wk-scroll'), end = sc.getBoundingClientRect().left - sc.scrollLeft + sc.scrollWidth;
      const out = [...root.querySelectorAll('.wk-card, .wk-v, .wk-sum')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > (e.closest('.wk-grid') ? Math.max(r.right, end) : r.right) + 1).map((e) => e.className);
      const small = [...document.querySelectorAll('.wkv button, .wk-detail button')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.className);
      const spill = [...root.querySelectorAll('.wk-card')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.dataset.id);
      return { page: document.documentElement.scrollWidth - innerWidth, out, small, spill };
    });
    assert.deepEqual(await check(), { page: 0, out: [], small: [], spill: [] }, `4주 ${w}x${h}`);
    await p.locator('.wk-sumb').click();
    assert.deepEqual(await check(), { page: 0, out: [], small: [], spill: [] }, `4주 합계 ${w}x${h}`);
    await p.locator('.wk-sumb').click();
    await p.locator('.wk-card[data-id="TUT/d2.doha"]').click();
    assert.deepEqual((await check()).small, [], `상세 ${w}x${h}`);
    assert.ok(await p.locator('.pane .wk-detail').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `상세 넘침 ${w}x${h}`);
    await c.close();
  }
  // ── 종류 상자 거르기 · 빈 칸의 + · 등급 상자 저장. 보이는 이름만 STORY이고 저장 값은 '본편'
  {
    const { c, p } = await open(1363, 800);
    const kind = (ch) => p.locator(`.wk-kind[data-ch="${ch}"]`), chls = () => p.locator('.wkv .wk-card .wk-chl').allTextContents();
    const all = await p.locator('.wk-kind').allTextContents();
    assert.match(await kind('본편').textContent(), /^STORY \d+$/);
    await kind('본편').click();
    assert.equal(await p.evaluate(() => TOOL.ui.f.ch), '본편');
    assert.equal(await kind('본편').getAttribute('aria-pressed'), 'true');
    assert.ok((await chls()).every((t) => t === 'STORY'));
    assert.deepEqual(await p.locator('.wk-kind').allTextContents(), all, '거르는 중에도 상자와 개수가 남는다');
    await kind('본편').click();
    assert.equal(await p.evaluate(() => TOOL.ui.f.ch), ''); assert.equal(await kind('본편').getAttribute('aria-pressed'), 'false');
    // + 는 누른 요일 · 시간대로 새 이벤트
    assert.equal(await p.getByRole('button', { name: '토요일 점심에 새 이벤트' }).count(), 0, '주말에는 아침과 밤에만 놓는다');
    await p.getByRole('button', { name: '토요일 밤에 새 이벤트' }).click();
    await p.locator('.wr-title').fill('시험 새 것');
    const made = await p.evaluate(() => { const id = Object.keys(TOOL.mine.events).find((k) => TOOL.mine.events[k]?.title === '시험 새 것'); return [TOOL.mine.days[id]?.day, TOOL.mine.days[id]?.spot, TOOL.mine.days[id]?.map]; });
    assert.deepEqual(made, [12, 'night', '본편']);
    await c.close();
  }
  {
    const { c, p } = await open(1363, 800), id = 'DAILY/T02-41';
    await p.evaluate((id) => TOOL.openEvent(id), id);
    await p.getByRole('button', { name: '전문 열기' }).click(); await p.locator('.pane .open-edit').click();
    const row = p.locator('.gr').first(), saved = () => p.evaluate((id) => Object.entries(TOOL.mine.marks).find(([k]) => k.startsWith(id + '#'))?.[1].limits?.rapport, id);
    await row.locator('.gr-toggle').click(); await row.getByLabel('원래 조건 기준').selectOption('grade'); await row.locator('.gr-toggle').click();
    assert.equal(await row.locator('.gr-g').count(), 5);
    await row.getByRole('button', { name: 'A등급 이상' }).click();
    assert.equal(await row.getByRole('button', { name: 'A등급 이상' }).getAttribute('aria-pressed'), 'true');
    assert.equal((await saved())?.grade, undefined, '저장을 눌러야 적용');
    await row.getByRole('button', { name: '저장', exact: true }).click();
    assert.equal((await saved()).grade, 'A');
    await c.close();
  }
  // ── 알릴 것: 안내만 있으면 바로 옮기고 알림에, 원래 것이 밀리면 확인 창에
  for (const [id, note, ask] of [['JUNK/j_loan', '꼭 와요', false], ['TALK/cough', '원래 나올 다른 장면', true]]) {
    const { c, p } = await open(1363, 800);
    // 30주는 빈 주다. 이미 둔 것을 옮긴다(처음 놓을 때의 규칙 안내가 섞이지 않게)
    assert.deepEqual(await p.evaluate((id) => TOOL.moveEvents([id], { day: 204 }).done, id), [id]);
    await p.evaluate(() => { TOOL.ui.week = 30; TOOL.setView('day'); TOOL.setView('week'); });
    for (const more of await p.locator('.wk-col[data-drop-day="204"] .wk-plus').all()) await more.click(); // 접힌 날을 편다
    const a = await p.locator(`.wkv .wk-card[data-id="${id}"]`).boundingBox(), b = await p.locator('.wk-col[data-drop-day="205"]').boundingBox();
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2 + 20, a.y + 4);
    await p.mouse.move(b.x + b.width / 2, b.y + 40, { steps: 4 }); await p.mouse.up();
    if (ask) {
      assert.ok((await p.locator('.mv-pop').textContent()).includes(note), `${id} 확인 창`);
      await p.locator('.mv-pop').getByRole('button', { name: '이동', exact: true }).click();
    } else assert.equal(await p.locator('.mv-pop').count(), 0, `${id} 바로`);
    assert.ok((await p.locator('.toast').textContent()).includes(note), `${id} 알림`);
    assert.ok(await p.locator('.toast button', { hasText: '되돌리기' }).isVisible());
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('주간표 · 옮기기 시험 통과');
} finally {
  await browser?.close(); server.close();
}
