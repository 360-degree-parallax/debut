// DEC-338 아침 포토카드: 혼자 · 둘이 · 넷이 · 레슨 · 쉬는 날 · 회사 일정의 카드, 고르기 → 저장 → 바꾸기 → 하루 시작을 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/morning-card-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406,844x390 이면 그 크기만. 전체는 셋으로 나눠 동시에 돌리면 빠름)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'morning-card');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 날짜 · 체력만 맞추고, 그 뒤 진행은 모두 실제 명령으로 한다
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { draft, pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { confirmMorning, morningOpen, visitRooms } = await import('/src/core/morning-detail.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec, swapToday } = await import('/src/core/today-swap.ts');
    const { answerEve, eveNight } = await import('/src/core/evening.ts');
    const { weekendInvite, answerWeekend } = await import('/src/core/weekend.ts');
    const { pendingLife } = await import('/src/core/life-night.ts');
    const { bondView } = await import('/src/core/bond-scenes.ts');
    const { pendingActivity, markSeen } = await import('/src/core/activity.ts');
    const { startBye, byeScenes } = await import('/src/core/friday-bye.ts');
    const quiet = (s, keep) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
      for (let i = 0, a; i < 6 && (a = pendingActivity(s)); i++) markSeen(s, a.kind);
      for (let i = 0, l; i < 6 && (l = pendingLife(s)); i++) {
        if (l.kind === 'bond') { const v = bondView(s); if (!v.done) act.life.bondPick(s, v.choices[0].id); act.life.bondClose(s); }
        else if (l.kind !== 'exit') act.life.seen(s, l);
      }
      if (!keep && weekendInvite(s, R)) answerWeekend(s, R, s.day, false);
    };
    const monday = (day) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
      s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true };
      for (const m of s.members) m.state.stamina = 90;
      ensureHand(s, R); quiet(s); prepareMissions(s, R); prepareThemes(s, R, F);
      return s;
    };
    const begin = (s, id) => {
      s.studio.mission.cards = [{ id, why: 'plain', title: themeTitle(id) }];
      const e = startTheme(s, R, F, id, true); if (e) throw new Error(id + ' ' + e);
      if (s.studio.mission.intro) finishIntro(s.studio);
      if (!goTheme(s, R)) throw new Error('확정 안 됨 ' + id);
      rememberRec(s, R); return s;
    };
    const night = (s) => {
      for (let i = 0; i < 12 && s.phase !== 'night'; i++) {
        quiet(s);
        if (morningOpen(s, R)) { const e = confirmMorning(s, R, visitRooms(s, draft(s, R), R).length ? 0 : undefined); if (e) throw new Error(e); }
        act.week.run(s, () => true, { morning: true });
      }
      if (s.phase !== 'night') throw new Error('밤이 안 옴 ' + s.day);
      quiet(s); eveNight(s, R); return s;
    };
    const next = (s) => { act.endDay(s); quiet(s); return s; };
    const out = {}, put = (s, id, opts = {}) => { const x = structuredClone(s), e = swapToday(x, R, id, undefined, undefined, opts); if (e) throw new Error(id + ' ' + e); quiet(x); return x; };
    const s = begin(monday(21), 'joint'); s.company.balance = 5_000_000;
    s.rel.mgr.T02.rapport = 58; s.rel.mgr.T03.chemi = 44; s.rel.mgr.T20.chemi = 61; s.duoSync = { 'T01|T02': { n: 2, day: 15 }, 'T01|T03': { n: 4, day: 16 }, 'T01|T20': { n: 1, day: 16 }, 'T02|T03': { n: 3, day: 17 } };
    out.solo = serialize(s);
    out.mix = serialize(put(s, 'choreo', { half: 'pm' }));
    out.lesson = serialize(put(s, 'lesson', { half: 'am' }));
    out.rest = serialize(put(s, 'free', { half: 'pm' }));
    out.duo = serialize(put(s, 'duo'));
    out.camera = serialize(put(s, 'camera'));
    out.dorm = serialize(put(s, 'dorm'));
    const n = put(s, 'choreo', { half: 'pm' }); night(n); out.night = serialize(n);
    // 금요일 아침: 주말 약속 제안에 아직 답하지 않음. bare = 그날 일정을 비워 둔 금요일(옛 HOME)
    const f = structuredClone(s); for (let i = 0; i < 4; i++) { night(f); act.endDay(f); quiet(f, i === 3); }
    if (f.day !== 25 || !weekendInvite(f, R)) throw new Error('금요일 약속 없음 ' + f.day);
    out.friday = serialize(f);
    const b = structuredClone(f); b.studio.jobs = []; for (const k of ['plan', 'actual']) for (const x of [b.studio[k], b.studio[k]?.days]) if (x && 4 in x) x[4] = [];
    out.bare = serialize(b);
    return out;
  });
  await make.close();
  const SIZES = [[568, 320], [667, 375], [720, 406], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  // 글이 잘리거나 화면 밖으로 나가지 않고, 누르는 것은 44px(게임 안 좌표) 이상이고, 서로 겹치지 않음
  const measure = (p, sel) => p.evaluate((sel) => {
    const root = document.querySelector(sel); if (!root) return ['없음 ' + sel];
    const out = [], box = (e) => e.getBoundingClientRect(), k = box(root).width / root.offsetWidth || 1;
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24);
    const buttons = [...root.querySelectorAll('button')].filter((e) => e.offsetParent && !e.closest('details:not([open])'));
    for (const e of buttons) {
      const r = box(e);
      if (r.width / k < 43.5 || r.height / k < 43.5) out.push(`작음 ${name(e)} ${(r.width / k).toFixed(0)}×${(r.height / k).toFixed(0)}`);
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('밖 ' + name(e));
      for (const f of buttons) if (e !== f && !e.matches('.md-visit') && !f.matches('.md-visit') && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4) {
        const q = box(f); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`겹침 ${name(e)} / ${name(f)}`);
      }
    }
    for (const e of root.querySelectorAll('p,b,small,span,h2,li')) {
      if (!e.offsetParent || !e.textContent.trim()) continue;
      const c = getComputedStyle(e);
      if (c.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push('잘림 ' + name(e));
      const card = e.closest('.sw-opt'); if (card && card !== e) { const a = box(e), b = box(card); if (a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.right > b.right + 1) out.push('칸 밖 ' + name(e)); }
      if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(c.fontSize) < 13.4) out.push('작은 글 ' + name(e) + ' ' + c.fontSize);
    }
    return [...new Set(out)];
  }, sel);
  const problems = [];
  const size = async ([w, h]) => {
    const tag = `${w}x${h}`;
    const errors = [];
    let ctx, page, p;
    const open = async (key) => {
      await ctx?.close();
      ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: dir ? 2 : 1, ...(h <= 430 ? { hasTouch: true, isMobile: true } : {}) });
      await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, saves[key]);
      page = await ctx.newPage(); page.setDefaultTimeout(20000);
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '?freeze', { timeout: 90000 });
      await page.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn, .arc, .gw'), null, { timeout: 60000 });
      return p = await page.locator('iframe[title=DEBUT]').count() ? page.frames().find((f) => f.url().includes('gameViewport')) : page.mainFrame();
    };
    const shot = async (name, sel) => {
      await p.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(300);
      if (dir) await page.screenshot({ path: join(dir, `${name}-${tag}.png`), animations: 'disabled' });
      if (sel) for (const x of await measure(p, sel)) problems.push(`${tag} ${name}: ${x}`);
    };
    try { await flow({ open, shot }); } catch (e) { if (dir && page) await page.screenshot({ path: join(dir, `fail-${tag}.png`) }); throw e; }
    for (const e of errors) problems.push(`${tag} 오류 ${e}`);
    await ctx?.close();
  };
  const flow = async ({ open, shot }) => {
    let p;
    const heads = () => p.evaluate(() => { // 말풍선 · 글이 얼굴 위로 올라가지 않음(고른 카드의 머리 자리)
      const out = [], r = (e) => e.getBoundingClientRect();
      for (const b of document.querySelectorAll('.md-bub')) for (const c of document.querySelectorAll('.md-card.is-on')) { const x = r(b), y = r(c); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2) out.push('말풍선이 카드 위 ' + b.textContent); }
      for (const l of document.querySelectorAll('.md-label')) { const c = r(l.closest('.md-card')); for (const e of l.querySelectorAll('small,b,.md-rel')) { const x = document.createRange(); x.selectNodeContents(e); const q = x.getBoundingClientRect(); if (q.right > c.right + .5 || q.left < c.left - .5) out.push('카드 밖 글 ' + e.textContent); } }
      return out;
    });
    const see = async (key, n) => { p = await open(key); await p.locator('[data-morning=cards] .md-card').first().waitFor(); await shot(n, '[data-morning]'); assert.deepEqual(await heads(), [], key); };
    const on = (half) => p.locator(`[data-half=${half}] [data-card][aria-checked=true]`);
    await see('mix', '01-mix');
    for (const h of ['am', 'pm']) { assert.equal(await p.locator(`[data-half=${h}] [data-card]`).count(), 3); assert.equal(await on(h).count(), 1); }
    assert.equal(await p.locator('.md-label', { hasText: /[+−]\s?\d/ }).count(), 0, '능력치 숫자가 보임');
    for (const i of [1, 2]) {
      for (const h of ['am', 'pm']) { const c = p.locator(`[data-half=${h}] [data-card]`).nth(i), id = await c.getAttribute('data-card'); await c.click(); assert.equal(await on(h).getAttribute('data-card'), id); }
      await shot('02-mix-' + i, '[data-morning]'); assert.deepEqual(await heads(), []);
    }
    const kept = await on('am').getAttribute('data-card');
    await p.locator('.mtabs button', { hasText: 'TEAM' }).click(); await p.locator('.mtabs button', { hasText: 'HOME' }).click();
    assert.equal(await on('am').getAttribute('data-card'), kept, '다른 화면에 다녀오면 고른 카드가 풀림');
    await p.locator('[data-swap-open=am]').click(); await p.locator('[data-swap-page]').waitFor(); await shot('03-swap', '[data-swap-page]');
    await p.locator('[data-focus-open]').click(); await p.locator('.md-four').waitFor(); await shot('04-focus', '.md-sheet');
    for (const [k, n] of [['solo', '05-solo'], ['lesson', '06-lesson'], ['duo', '07-duo'], ['rest', '08-rest'], ['camera', '09-camera'], ['dorm', '10-dorm']]) await see(k, n);
    // 금요일도 같은 아침 화면. 약속에 답하면 돌아와 하루를 시작할 수 있음
    await see('friday', '11-friday');
    assert.equal(await p.locator('[data-morning-start]').count(), 0);
    await p.locator('[data-morning-invite]').click(); await p.locator('[data-invite=yes]').click(); await p.locator('.ivt-theirs').waitFor(); await p.locator('.ivt-back').click();
    await p.locator('[data-morning-start]').waitFor(); assert.equal(await p.locator('[data-morning-invite]').count(), 0); await shot('12-friday-yes', '[data-morning]');
    // 확정한 주: 넣을 수 없는 제안을 HOME에 올리지 않음
    p = await open('bare'); await p.locator('[data-sun-go]').waitFor(); await shot('13-bare');
    if (await p.locator('[data-chip-more]').count()) { await p.locator('[data-chip-more]').click(); await p.locator('.sun-sheet.list').waitFor(); }
    assert.equal(await p.locator('[data-chip=card]').count(), 0, '넣을 수 없는 제안이 보임');
  };
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async (x) => { await size(x); console.log(x.join('×')); }));
  assert.deepEqual(problems, []);
  console.log('아침 포토카드 화면 통과');
} finally { await browser?.close(); await server.close(); }
