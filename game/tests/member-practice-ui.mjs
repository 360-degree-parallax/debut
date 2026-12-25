// 기획 #372: 월요일 주간표에 뜬 준희의 한마디 → 편성기 → 확정 → 그날 밤. 가로 여섯 크기에서 줄이 잘리거나 이름표 · 머리 줄 · 요일 칸을 가리지 않는지.
// 실행(game/에서): node tests/member-practice-ui.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: 5255 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'member-practice');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const save = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { draft } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
    const { practiceMonday, offerLine } = await import('/src/core/member-practice.ts');
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = 35; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
    s.calendar = { comebacks: [], day0Weekday: 0 };
    s.firstWeek08 = { personal: [], free: true };
    ensureHand(s, R);
    prepareMissions(s, R);
    if (s.studio?.mission?.slate) { chooseMission(s, s.studio.mission.slate.ids[0], R); s.studio.mission.intro = null; }
    s.incidents = [];
    for (let i = 0; i < 40; i++) { const t = tutPick(s, R, 'morning'); if (!t) break; act.tut.done(s, t.id); }
    if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
    s.memberPractice = { log: [29, 31].map((day) => ({ id: 'e' + day, day, who: 'T20', focus: 'vocal', way: 'solo' })), asked: {}, last: {} };
    practiceMonday(s, R);
    if (!offerLine(s, draft(s, R), R)) throw new Error('월요일 제안이 안 열림');
    return serialize(s);
  });
  await make.close();
  const SIZES = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]];
  const check = async ([width, height]) => {
    const at = `${width}x${height}`;
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(height <= 430 ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, save);
    const p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base + '?freeze', { timeout: 90000 });
    await p.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn'), null, { timeout: 60000 });
    const g = await p.locator('iframe[title=DEBUT]').count() ? p.frames().find((f) => f.url().includes('gameViewport')) : p.mainFrame();
    const state = () => g.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return x.state ?? x; });
    const shot = async (name) => { if (dir) { await g.evaluate(() => document.fonts.ready.then(() => true)); await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); } };
    const week = g.locator('.wkd.wb-overview');
    await g.locator('[data-home-weekly]:visible, .df-monday .df-manual:visible, .wkd.wb-overview:visible').first().waitFor();
    if (!await week.count()) await g.locator('[data-home-weekly]:visible, .df-monday .df-manual:visible').first().click();
    const line = g.locator('[data-practice=T20]');
    await line.waitFor();
    assert.match(await line.innerText(), /준희/, at);
    assert.equal(await line.locator('button').count(), 3, at);
    const bad = await g.evaluate(() => {
      const out = [], box = (e) => e.getBoundingClientRect(), root = document.querySelector('.mp-line'), r = box(root), text = root.querySelector('p');
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      if (r.left < 0 || r.right > innerWidth + 1) out.push('줄이 화면 밖');
      if (box(text).height > r.height || text.scrollWidth > text.clientWidth + 1) out.push('말이 넘침 ' + Math.round(box(text).height));
      for (const b of root.querySelectorAll('button')) {
        const x = box(b);
        if (x.height < 43.5 || x.width < 43.5) out.push('작은 단추 ' + b.textContent);
        if (x.right > r.right + 1 || b.scrollWidth > b.clientWidth + 1) out.push('잘린 단추 ' + b.textContent);
      }
      for (const [name, sel] of [['머리 줄', '.wkd-head'], ['요일 칸', '.wkd-card'], ['이름표', '.wb-overview .wl-tag'], ['확정', '.wkd-go']])
        for (const e of document.querySelectorAll(sel)) if (over(r, box(e))) out.push(name + '을(를) 가림');
      return out;
    });
    await shot('1-월요일');
    assert.deepEqual(bad, [], at);
    // 열기만 하고 돌아오면 아무것도 남지 않음
    await line.locator('[data-way=pair]').click();
    await g.locator('.wkd.wb-pick').waitFor();
    assert.match(await g.locator('.wl-pair').filter({ hasText: '준희' }).innerText(), /보컬/, at + ' 준희 짝은 보컬');
    await shot('2-둘이');
    await g.locator('.wb-pick .wb-back').click();
    await line.waitFor();
    assert.equal((await state()).memberPractice.offer.choice, undefined, at);
    // 혼자 다듬기를 넣으면 줄이 사라짐
    await line.locator('[data-way=solo]').click();
    await g.locator('.wl-pick.is-mode0 .wl-tag').first().waitFor(); // .wl-pick 자체는 자리만 잡는 높이 0 상자
    await g.locator('.wkd-put .wb-cta').click();
    await week.waitFor();
    assert.equal(await line.count(), 0, at + ' 넣은 뒤에는 숨음');
    const s = await state();
    assert.equal(s.memberPractice.offer.choice, 'solo', at);
    assert.ok(JSON.stringify(s.studio.jobs).includes('"T20"'), at);
    await shot('3-넣은뒤');
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '제안 줄 · 둘이/혼자 편성기 · 넣은 뒤 숨김 통과');
  };
  for (let i = 0; i < SIZES.length; i += 2) await Promise.all(SIZES.slice(i, i + 2).map(check));
} finally {
  await browser?.close();
  await server.close();
}
