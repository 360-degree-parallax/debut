// DEC-338 주간 운영: 월요일 목표 카드 → 시작 → 아침 바꾸기 → 밤 반응 두 답 → 다음 날 아침 → 금요일 결과 → 지나온 길을 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/week-theme-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406,844x390 이면 그 크기만. 전체는 셋으로 나눠 동시에 돌리면 빠름)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'week-theme');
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
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
      for (let i = 0, a; i < 6 && (a = pendingActivity(s)); i++) markSeen(s, a.kind);
      for (let i = 0, l; i < 6 && (l = pendingLife(s)); i++) {
        if (l.kind === 'bond') { const v = bondView(s); if (!v.done) act.life.bondPick(s, v.choices[0].id); act.life.bondClose(s); }
        else if (l.kind !== 'exit') act.life.seen(s, l);
      }
      if (weekendInvite(s, R)) answerWeekend(s, R, s.day, false);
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
      s.studio.mission.cards = [{ id, why: 'plain', title: themeTitle(s, id) }];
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
    const out = {};
    out.week2 = serialize(monday(7));
    out.monday = serialize(monday(21));
    const g = monday(21); g.studio.mission.cards = ['group-video', 'song', 'rest'].map((id) => ({ id, why: 'plain', title: themeTitle(g, id) })); out.goals = serialize(g);
    const s = begin(monday(21), 'joint'); s.company.balance = 5_000_000;
    out.morning = serialize(s);
    const l = structuredClone(s); const e = swapToday(l, R, 'lesson'); if (e) throw new Error(e);
    out.lesson = serialize(l);
    next(night(s)); out.rooms = serialize(s);
    night(s); out.night = serialize(s);
    for (const to of ['joint', 'duo']) {
      const x = structuredClone(s); const e = answerEve(x, R, F, to); if (e) throw new Error(e);
      out['next-' + to] = serialize(next(x));
      if (to === 'joint') { next(night(x)); next(night(x)); night(x); out.friday = serialize(x);
        startBye(x, R); x.fridayBye.at = byeScenes(x.fridayBye).findIndex((v) => v.kind === 'lights'); out.lights = serialize(x); act.endDay(x); out.road = serialize(x); }
    }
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
      for (const f of buttons) if (e !== f && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4) {
        const q = box(f); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`겹침 ${name(e)} / ${name(f)}`);
      }
    }
    for (const n of root.querySelectorAll('.gm-nums p,.gm-head p,.gm-head h2')) for (const e of buttons) { const a = box(n), b = box(e); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`글 위 단추 ${name(n)} / ${name(e)}`); }
    for (const e of root.querySelectorAll('p,b,small,span,h2,li')) {
      if (!e.offsetParent || !e.textContent.trim()) continue;
      const c = getComputedStyle(e);
      if (c.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push('잘림 ' + name(e));
      const card = e.closest('.gm-card,.ms-card,.gm-plan li'); if (card && card !== e) { const a = box(e), b = box(card); if (a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.right > b.right + 1) out.push('칸 밖 ' + name(e)); }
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
      await page.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn, .arc, .gm'), null, { timeout: 60000 });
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
    p = await open('week2'); await p.locator('.gm').waitFor();
    assert.equal(await p.locator('.gm').getAttribute('data-goals'), '4');
    await shot('01-week2', '.gm'); await p.locator('[data-more]').click(); await shot('01b-week2-more', '.gm');
    assert.equal(await p.locator('.gm-card').count(), 1);
    p = await open('monday'); await p.locator('.gm').waitFor();
    const read = () => p.locator('.gm-plan li').evaluateAll((x) => x.map((e) => e.dataset.act).join());
    const a = await read(); await shot('02-monday-a', '.gm');
    await p.locator('.gm-card').nth(1).click(); const b = await read(); await shot('03-monday-b', '.gm');
    assert.notEqual(a, b, '목표를 바꿔도 일정이 같음');
    assert.ok(await p.locator('.gm-plan li.is-new').count(), '바뀐 칸 표시 없음');
    // 능력치 숫자와 집중해서 키울 사람은 월요일에 정한다. 고른 사람이 바뀌면 수도 바뀌고, 그대로 확정된다
    p = await open('goals'); await p.locator('.gm').waitFor();
    assert.equal(await p.locator('.gm-card em').count(), 3); assert.equal(await p.locator('.gm-plan li.is-peak').count(), 1);
    const nums = () => p.locator('.gm-nums b').allInnerTexts(), even = await nums(); assert.ok(even.length >= 2); await shot('03b-goals', '.gm');
    await p.locator('[data-lead-open]').click(); assert.equal(await p.locator('[data-lead]').count(), 5); await shot('03c-lead', '.gm');
    await p.locator('[data-lead=T02]').click(); assert.notDeepEqual(await nums(), even, '집중할 사람을 골라도 수가 같음'); await shot('03d-lead-on', '.gm');
    for (const n of [1, 2]) { await p.locator('.gm-card').nth(n).click(); await shot('03e-goal-' + n, '.gm'); }
    await p.locator('.gm-card').first().click(); await p.locator('[data-start]').click(); await p.locator('.gm').waitFor({ state: 'detached' });
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')).studio?.lead ?? JSON.parse(localStorage.getItem('debut-save')).state?.studio?.lead), 'T02');
    p = await open('morning'); await p.locator('[data-morning]').waitFor(); await shot('04-morning', '[data-morning]');
    await p.locator('[data-swap-open]').first().click(); await p.locator('.ms-sheet').waitFor(); await shot('05-morning-swap', '.ms-sheet');
    const n = await p.locator('.ms-card').count(); assert.ok(n >= 2 && n <= 3);
    await p.locator('[data-swap-all]').click(); await p.locator('.wkd-pick').waitFor(); await shot('06-morning-all');
    p = await open('lesson'); await p.locator('[data-swap-open]').first().click(); await p.locator('[data-pupil]').first().waitFor(); await shot('07-morning-lesson', '.ms-sheet');
    const other = p.locator('[data-pupil][aria-checked=false]').first(), who = await other.getAttribute('data-pupil');
    await other.click(); assert.equal(await p.locator('[data-pupil][aria-checked=true]').getAttribute('data-pupil'), who);
    p = await open('rooms'); await p.locator('[data-morning]').waitFor(); await shot('08-morning-rooms', '[data-morning]');
    p = await open('night'); await p.locator('[data-chip=eve]').waitFor(); await shot('09-night');
    await p.locator('[data-chip=eve]').click(); await p.locator('.ev-sheet').waitFor(); await shot('10-night-ask', '.ev-sheet');
    for (const to of ['joint', 'duo']) {
      if (to === 'duo') { p = await open('night'); await p.locator('[data-chip=eve]').click(); }
      await p.locator(`[data-eve=${to}]`).click(); await p.locator('[data-eve-to]').waitFor(); await shot('11-night-' + to, '.ev-sheet');
      assert.equal(await p.locator('[data-eve]').count(), 0, '두 번 답할 수 있음');
    }
    for (const to of ['joint', 'duo']) { p = await open('next-' + to); await p.locator('.md-line[data-note]').waitFor(); await shot('12-next-' + to, '[data-morning]'); }
    p = await open('friday'); await p.locator('.df-go').waitFor(); await shot('13-friday');
    p = await open('lights'); await p.locator('[data-week-result]').waitFor();
    assert.match(await p.locator('[data-week-result]').innerText(), /둘의 박자 맞추기\s*달성/); await shot('14-friday-result', '.fb');
    p = await open('road');
    await p.locator('body').evaluate((b) => b.querySelectorAll('dialog[open]').forEach((d) => { d.close(); d.remove(); }));
    await p.locator('.mtabs button', { hasText: 'TEAM' }).click();
    await p.locator('.pane-me .nb-tabs').getByRole('tab', { name: '지나온 길' }).click();
    const tile = p.locator('[data-road="goal:3"]'); await tile.waitFor(); assert.equal(await tile.count(), 1); await shot('15-road');
    await tile.click(); await shot('16-road-open');
  };
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async (x) => { await size(x); console.log(x.join('×')); }));
  assert.deepEqual(problems, []);
  console.log('주간 운영 화면 통과');
} finally { await browser?.close(); await server.close(); }
