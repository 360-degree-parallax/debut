// 연습 중 LINK(사용자 2026-12-27): 화면 시계가 그 시각이 되면 알림 → 누르면 연습이 멈추고 대화 → 답하거나 닫으면 이어짐. 가로 여섯 크기.
// 실행(game/에서): node tests/live-link-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · DPR=2)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'live-link');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const save = await make.evaluate(async () => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec, swapToday } = await import('/src/core/today-swap.ts');
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
    };
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = 21; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
    s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true };
    for (const m of s.members) m.state.stamina = 90;
    ensureHand(s, R); quiet(s); prepareMissions(s, R); prepareThemes(s, R, F);
    s.studio.mission.cards = [{ id: 'joint', why: 'plain', title: themeTitle('joint') }];
    const e = startTheme(s, R, F, 'joint', true); if (e) throw new Error(e);
    if (s.studio.mission.intro) finishIntro(s.studio);
    if (!goTheme(s, R)) throw new Error('확정 안 됨');
    rememberRec(s, R); s.company.balance = 5_000_000;
    // 오늘 09:30 태건(답할 것) · 10:30 준희(읽을 것). 도하 방은 이날의 이야기 LINK가 답을 기다려 안부가 미뤄짐. 고르는 규칙과는 무관하게 화면만 본다
    const x = structuredClone(s), at = (h, m) => x.day * 1440 + h * 60 + m;
    const thread = (id, room, when, text, wait) => ({ id, tpl: wait ? 'pr_combi_duet' : 'lf_lunch', room, at: when, kind: 'member', members: [room],
      lines: [{ at: when, from: room, text }], turn: wait ? 0 : -1, status: wait ? 'wait' : 'read', read: false, chosen: [], vars: { 상대: '표승재' } });
    const { ensureChat } = await import('/src/core/chat.ts');
    const ch = ensureChat(x);
    ch.threads = [thread('live-a', 'T02', at(9, 30), '매니저님, 후렴 화음 한 번만 들어 주실 수 있어요?', true), thread('live-b', 'T20', at(10, 30), '점심 먹고 연습실에 다시 갈게요.', false)];
    ch.day = x.day; ch.draws = ['morning', 'night']; ch.junkPlan = []; ch.call = null;
    x.incidents = []; x.inbox = x.inbox.map((m) => ({ ...m, read: true })); x.hand = null;
    ch.delivery = { day: x.day, active: 'link:live-a', wait: [], last: at(8, 0), slots: { 'link:live-b': at(10, 30) } };
    return serialize(x);
  });
  await make.close();

  // 폰은 게임 안쪽 크기로(568×320 폰 = 720×406)
  const sizes = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  const open = async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DPR) || 1 }), errors = [];
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/__seed__', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>seed</title>' }));
    await page.goto(base + '__seed__');
    await page.evaluate((x) => { localStorage.clear(); localStorage.setItem('debut-save', x); }, save);
    await page.goto(base + '?dev&layoutProbe&freeze&live');
    await page.locator('.md').waitFor();
    await page.getByRole('button', { name: '하루 시작' }).first().click();
    await page.locator('.plive').waitFor();
    return { page, errors };
  };
  /** 알림 · 표시가 화면 안이고 44px 이상이며 제목 · 조작 줄 · 능력치 · 기록을 가리지 않음 */
  const clear = (page, sel) => page.evaluate((sel) => {
    const bad = [], box = (e) => e.getBoundingClientRect(), a = box(document.querySelector(sel));
    if (a.height < 43.5 || a.width < 43.5) bad.push('작음');
    if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) bad.push('화면 밖');
    for (const e of document.querySelectorAll('.plive-title,.plive-bar>*,.plive-pin,.plive-row,.plive-noon')) {
      const b = box(e); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('겹침 ' + e.className);
    }
    return bad;
  }, sel);
  const now = (page) => page.evaluate(() => [Number(document.querySelector('.plive').dataset.clock), document.querySelector('.plive-bar i').style.getPropertyValue('--v')]);
  const stored = (page) => page.evaluate(() => { const j = JSON.parse(localStorage.getItem('debut-save')), s = j.state ?? j; return { a: s.chat.threads.find((t) => t.id === 'live-a'), live: s.chat.live, receipts: JSON.stringify(s.studio.receipts) }; });
  await Promise.all(sizes.map(async ([w, h]) => {
    const tag = `${w}x${h}`, shot = async (page, name) => { if (dir) await page.screenshot({ path: join(dir, `${tag}-${name}.png`) }); };
    const { page, errors } = await open(w, h);
    const toast = page.locator('.plive button.df-toast[data-room="T02"]:not(.plive-unread)');
    await toast.waitFor({ timeout: 60000 });
    assert.ok((await now(page))[0] >= 570, tag + ' 시각 전에 알림');
    assert.match(await toast.textContent(), /태건.*후렴 화음.*09:30/, tag);
    assert.equal(await page.locator('.plive button.df-toast').count(), 1, tag);
    await page.waitForTimeout(400);
    assert.deepEqual(await clear(page, '.plive button.df-toast'), [], tag + ' 알림 자리');
    await shot(page, '1-toast');
    const was = await stored(page);
    await toast.click();
    const talk = page.locator('.plive .df-talk'); await talk.waitFor();
    const at = await now(page); await page.waitForTimeout(2000);
    assert.deepEqual(await now(page), at, tag + ' 대화 중에는 시계가 멈춤');
    assert.equal(await talk.getByText('점심 먹고').count(), 0, tag);
    const chips = talk.locator('button.chat-opt'); await chips.first().waitFor();
    for (const c of await chips.all()) { const r = await c.boundingBox(); assert.ok(r.height >= 43.5 && r.x >= 0 && r.x + r.width <= w + 1 && r.y + r.height <= h + 1, tag + ' 답 단추 ' + JSON.stringify(r)); assert.ok(await c.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), tag + ' 답이 잘림'); }
    const later = await talk.locator('.df-later').boundingBox(); assert.ok(later.height >= 43.5 && later.y + later.height <= h + 1, tag + ' 닫기');
    await shot(page, '2-talk');
    await chips.first().click();
    await page.waitForTimeout(3000);
    const done = await stored(page);
    assert.equal(done.a.chosen.length, 1, tag); assert.equal(done.receipts, was.receipts, tag + ' 연습 결과');
    const min = at[0];
    assert.ok(done.a.lines[1].at % 1440 >= min && done.a.lines[1].at % 1440 < min + 30, tag + ' 답이 화면 시각에 찍힘 ' + done.a.lines[1].at % 1440);
    await shot(page, '3-answered');
    await talk.locator('.df-later').click();
    await talk.waitFor({ state: 'detached' });
    await page.waitForTimeout(600);
    // 먼저 온 이야기 LINK의 알림 다음에 울려 오전 끝에 걸렸으면, 실제처럼 눌러서 이어 감
    if (await page.locator('.plive.at-noon').count()) { await page.locator('.plive-noon').click(); await page.waitForTimeout(900); }
    assert.notDeepEqual(await now(page), at, tag + ' 닫으면 이어짐');
    await shot(page, '4-resumed');
    // 다른 방: 누르지 않으면 접혀서 안 읽은 수만 남고 연습은 계속
    const next = page.locator('.plive button.df-toast[data-room="T20"]:not(.plive-unread)');
    for (let i = 0; i < 120 && !await next.count(); i++) { if (await page.locator('.plive.at-noon').count()) await page.locator('.plive-noon').click(); await page.waitForTimeout(250); }
    await next.waitFor({ timeout: 2000 });
    if (await page.locator('.plive.at-noon').count()) await page.locator('.plive-noon').click(); // 오전 끝에는 멈춤 단추가 없음
    await page.locator('.plive-bar button').first().click(); // 멈춤(알림은 그대로 접힘)
    const chip = page.locator('.plive .plive-unread'); await chip.waitFor({ timeout: 15000 });
    // 그날 게임이 따로 뽑은 연락이 섞일 수 있어 수는 「줄어드는가」로 본다
    const count = async () => (await chip.count()) ? Number((await chip.textContent()).replace(/\D/g, '')) : 0, before = await count();
    assert.ok(before >= 1, tag);
    await page.waitForTimeout(400);
    assert.deepEqual(await clear(page, '.plive .plive-unread'), [], tag + ' 표시 자리');
    await shot(page, '5-chip');
    await chip.click(); await talk.waitFor(); await page.waitForTimeout(800);
    await talk.locator('.df-later').click();
    await page.waitForTimeout(300);
    assert.ok(await count() < before, tag + ' 읽으면 표시가 줄어듦');
    const rang = (await stored(page)).live.rang;
    assert.equal(new Set(rang).size, rang.length, tag + ' 알림은 한 번씩');
    assert.ok(rang.includes('live-a') && rang.length >= 2, tag + ' ' + rang);
    assert.deepEqual(errors, [], tag);
    console.log(tag, '알림 · 대화 · 답 · 이어짐 · 표시');
    await page.close();
  }));
  // 건너뛰면 LINK에 안 읽은 채로, 새로 고쳐도 다시 울리지 않음
  {
    const { page } = await open(...sizes[0]);
    await page.locator('[data-live-skip]').click();
    for (let i = 0; i < 12 && !await page.locator('nav.mtabs').isVisible(); i++) {
      for (const sel of ['.vn-skip', '.fw-acts .choice', '.vn-end']) { const b = page.locator(sel).first(); if (await b.isVisible() && await b.isEnabled()) { await b.click(); break; } }
      await page.waitForTimeout(300);
    }
    await page.locator('nav.mtabs').waitFor();
    assert.equal(await page.locator('.plive').count(), 0);
    const s = await stored(page);
    assert.equal(s.a.read, false); assert.equal(s.a.at % 1440, 570);
    // 새로 고치면 라이브 없이 밤. 알림은 다시 뜨지 않음
    await page.evaluate(() => sessionStorage.setItem('x', localStorage.getItem('debut-save')));
    await page.goto(base + '__seed__'); await page.evaluate(() => localStorage.setItem('debut-save', sessionStorage.getItem('x')));
    await page.goto(base + '?dev&layoutProbe&freeze&live'); await page.locator('nav.mtabs, .vn').first().waitFor();
    assert.equal(await page.locator('.df-toast.plive-unread, .plive').count(), 0);
    assert.equal((await stored(page)).a.read, false);
    await page.close();
  }
} finally { await browser?.close(); await server.close(); }
