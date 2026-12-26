// 기획 #374: 둘이 정한 연습. 월요일 제안 줄 → 편성기 / 아침의 두 단추와 두 방 / 본 날 밤의 한 장면 / 다음 주 불러오기를 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/pair-practice-ui.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: 5256 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'pair-practice');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { draft, pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { assignBlock } = await import('/src/core/week-blocks.ts');
    const { confirmWeek } = await import('/src/core/week-plan.ts');
    const { confirmMorning, visitRooms } = await import('/src/core/morning-detail.ts');
    const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
    const { pairMonday, pairLine, pairNight, pairMorning, choosePair, setPairWay } = await import('/src/core/pair-practice.ts');
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false); // 하루 중간에 멈춰 묻는 일은 넘기기
    };
    const mission = (s) => { prepareMissions(s, R); if (s.studio?.mission?.slate) { chooseMission(s, s.studio.mission.slate.ids[0], R); s.studio.mission.intro = null; } };
    const s = newStoryGame(3), out = {};
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = 35; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
    s.calendar = { comebacks: [], day0Weekday: 0 };
    s.firstWeek08 = { personal: [], free: true };
    ensureHand(s, R); mission(s); quiet(s);
    const both = (day) => [['T01', 'T20'], ['T20', 'T01']].map(([who, pal]) => ({ id: day + who, day, who, focus: 'dance', way: 'duo', with: pal }));
    s.memberPractice = { log: [...both(24), ...both(31)], asked: {}, last: {} };
    pairMonday(s, R);
    const line = pairLine(s, draft(s, R), R);
    if (!line?.to) throw new Error('둘의 제안이 안 열림');
    out.monday = serialize(s);
    s.studio = assignBlock(s, draft(s, R), R, line.to.block, 'duo', undefined, line.to.plan).next;
    choosePair(s, s.studio);
    if (!confirmWeek(s, draft(s, R), R, { daily: true })) throw new Error('확정 안 됨');
    if (!pairMorning(s, R)) throw new Error('아침 고르기가 안 열림');
    out.morning = serialize(s);
    // 짚어 준 판의 다음 주: 준희의 메모가 종목 옆에 붙음
    const finish = (s, how) => {
      if (setPairWay(s, R, how)) throw new Error('아침 고르기 실패');
      const rooms = visitRooms(s, draft(s, R), R), at = rooms.findIndex((r) => r.ids.includes('T01'));
      if (confirmMorning(s, R, at)) throw new Error('방에 못 감');
      for (let i = 0; i < 10 && s.phase !== 'night'; i++) { quiet(s); act.week.run(s, () => true, { morning: true }); }
      quiet(s); pairNight(s, R);
    };
    const nextWeek = (s) => { s.day = 42; s.phase = 'morning'; s.studio = null; s.hand = null; s.minute = R.dayStartMinute; ensureHand(s, R); mission(s); quiet(s); pairMonday(s, R); };
    const c = structuredClone(s);
    finish(c, 'check'); nextWeek(c);
    if (c.memberPractice.pairs.memo?.who !== 'T20') throw new Error('메모가 안 이어짐');
    const { planWith } = await import('/src/core/duo-practice.ts');
    c.studio = assignBlock(c, draft(c, R), R, 0, 'duo', undefined, planWith(c, R, 'T20', 'dance', 'T03')).next;
    if (!confirmWeek(c, draft(c, R), R, { daily: true })) throw new Error('다음 주 확정 안 됨');
    out.memo = serialize(c);
    finish(s, 'own');
    out.night = serialize(s);
    nextWeek(s);
    if (pairLine(s, draft(s, R), R)?.kind !== 'load') throw new Error('불러오기 줄이 안 열림');
    out.load = serialize(s);
    return out;
  });
  await make.close();
  const SIZES = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]];
  // 상자가 화면 안에 있고, 단추는 44px(게임 안 좌표)이고, 글이 잘리거나 다른 것을 가리지 않음
  const measure = (g, sel, others) => g.evaluate(([sel, others]) => {
    const out = [], box = (e) => e.getBoundingClientRect(), root = document.querySelector(sel), r = box(root);
    const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    if (r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('화면 밖');
    const p = root.querySelector('p');
    if (p && (box(p).height > r.height || p.scrollWidth > p.clientWidth + 1)) out.push('말이 넘침');
    for (const b of root.querySelectorAll('button')) {
      const x = box(b);
      if (x.height < 43.5 || x.width < 43.5) out.push('작은 단추 ' + b.textContent);
      if (x.right > r.right + 1 || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) out.push('잘린 단추 ' + b.textContent);
    }
    for (const [name, s] of others) for (const e of document.querySelectorAll(s)) if (over(r, box(e))) out.push(name + ' 가림');
    return out;
  }, [sel, others]);
  const STRIP = [['머리 줄', '.wkd-head'], ['요일 칸', '.wkd-card'], ['이름표', '.wb-overview .wl-tag'], ['확정', '.wkd-go']];
  const check = async ([width, height]) => {
    const at = `${width}x${height}`;
    const open = async (save) => {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(height <= 430 ? { hasTouch: true, isMobile: true } : {}) });
      await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, save);
      const p = await ctx.newPage(), errors = [];
      p.setDefaultTimeout(20000);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(base + '?freeze', { timeout: 90000 });
      await p.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn, .arc'), null, { timeout: 60000 });
      const g = await p.locator('iframe[title=DEBUT]').count() ? p.frames().find((f) => f.url().includes('gameViewport')) : p.mainFrame();
      const state = () => g.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return x.state ?? x; });
      const shot = async (name) => { if (dir) { await g.evaluate(() => document.fonts.ready.then(() => true)); await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); } };
      return { g, state, shot, end: async () => { assert.deepEqual(errors, [], at); await ctx.close(); } };
    };
    const toWeek = async (g) => {
      await g.locator('[data-home-weekly]:visible, .df-monday .df-manual:visible, .wkd.wb-overview:visible').first().waitFor();
      if (!await g.locator('.wkd.wb-overview').count()) await g.locator('[data-home-weekly]:visible, .df-monday .df-manual:visible').first().click();
    };
    { // 월요일 제안: 열기만 하면 남지 않고, 넣으면 줄이 사라짐
      const { g, state, shot, end } = await open(saves.monday);
      await toWeek(g);
      const line = g.locator('[data-pair-line=offer]');
      await line.waitFor();
      assert.match(await line.innerText(), /승재 · 준희\s*댄스/, at);
      await shot('1-월요일');
      assert.deepEqual(await measure(g, '.mp-line', STRIP), [], at);
      await line.locator('[data-way=see]').click();
      await g.locator('.wkd.wb-pick').waitFor();
      await shot('2-둘이');
      await g.locator('.wb-pick .wb-back').click();
      await line.waitFor();
      assert.equal((await state()).memberPractice.pairs.offer.choice, undefined, at);
      await line.locator('[data-way=see]').click();
      await g.locator('.wkd-put .wb-cta').click();
      await g.locator('.wkd.wb-overview').waitFor();
      assert.equal(await line.count(), 0, at + ' 넣은 뒤에는 숨음');
      assert.equal((await state()).memberPractice.pairs.offer.choice, 'see', at);
      await end();
    }
    { // 아침(DEC-338 포토카드): 오전 · 오후마다 두 짝의 카드, 둘이 정한 짝이 먼저 골라져 있고 두 단추가 붙음. 바꿔도 하루는 시작되지 않음
      const { g, state, shot, end } = await open(saves.morning);
      await g.locator('[data-morning=cards] [data-card]').first().waitFor();
      assert.equal(await g.locator('[data-half=am] [data-card]').count(), 2, at);
      assert.equal(await g.locator('[data-half=pm] [data-card]').count(), 2, at);
      assert.deepEqual(await g.locator('[data-card][aria-checked=true]').evaluateAll((x) => x.map((e) => e.dataset.card.split('|').sort().join())), ['T01,T20', 'T01,T20'], at);
      const way = g.locator('.md-way');
      assert.equal(await way.locator('[data-pair-way=own]').getAttribute('aria-checked'), 'true', at);
      await shot('3-아침');
      const others = [['카드', '.md-card'], ['말풍선', '.md-bub'], ['오전 · 오후 이름', '.md-act'], ['하루 시작', '.md-go'], ['한 줄', '.md-line'], ['요일', '.md-week li'], ['위 단추', '.md-top > *']];
      assert.deepEqual(await measure(g, '.md-way', others), [], at);
      await way.locator('[data-pair-way=check]').click();
      await way.locator('[data-pair-way=check][aria-checked=true]').waitFor();
      assert.match(await way.innerText(), /두 번째 발 바꾸기/, at);
      assert.deepEqual(await measure(g, '.md-way', others), [], at);
      await shot('4-짚어주기');
      const s = await state();
      assert.equal(s.memberPractice.pairs.offer.how, 'check', at);
      assert.equal(s.phase, 'morning', at);
      await end();
    }
    { // 곁에서 본 날 밤
      const { g, shot, end } = await open(saves.night);
      await g.locator('.df-day').waitFor();
      const scene = g.getByRole('button', { name: /승재 · 준희 댄스/ });
      for (let i = 0; i < 5 && !await scene.count(); i++) await g.locator('[data-chip-more]').click();
      await scene.first().click();
      assert.match(await g.locator('.df-extra-body').innerText(), /형, 뒤에서 보니까 어디가 제일 걸려요\?/, at);
      await shot('5-밤');
      await end();
    }
    { // 다음 주 불러오기
      const { g, shot, end } = await open(saves.load);
      await toWeek(g);
      const line = g.locator('[data-pair-line=load]');
      await line.waitFor();
      assert.match(await line.innerText(), /승재 · 준희 댄스 넣기/, at);
      await shot('6-다음주');
      assert.deepEqual(await measure(g, '.mp-line', STRIP), [], at);
      await end();
    }
    { // 짚어 준 곳은 다음 주 아침, 그 멤버가 같은 종목을 하는 카드에
      const { g, shot, end } = await open(saves.memo);
      // 메모는 고른 카드에만 붙는다: 준희가 나오는 카드를 고르면 보임
      const mine = g.locator('[data-half=am] [data-card*=T20]');
      await mine.first().waitFor();
      if (await mine.first().getAttribute('aria-checked') !== 'true') await mine.first().click();
      const memo = g.locator('[data-half=am] [data-card][aria-checked=true] [data-memo]');
      await memo.first().waitFor();
      assert.deepEqual((await memo.allInnerTexts()).map((t) => t.trim()), ['두 번째 발 바꾸기'], at);
      await shot('7-메모');
      const cut = await memo.first().evaluate((e) => { const r = e.getBoundingClientRect(), p = e.closest('.md-card').getBoundingClientRect(), n = e.nextElementSibling.getBoundingClientRect(); return r.right > p.right || r.left < p.left || r.bottom > n.top + 1 || e.scrollWidth > e.clientWidth + 1; });
      assert.equal(cut, false, at + ' 메모가 잘리거나 이름과 겹침');
      await end();
    }
    console.log(at, '월요일 제안 · 아침 두 단추 · 밤 장면 · 다음 주 불러오기 통과');
  };
  for (let i = 0; i < SIZES.length; i += 2) await Promise.all(SIZES.slice(i, i + 2).map(check));
} finally {
  await browser?.close();
  await server.close();
}
