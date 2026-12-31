// DEC-338 주간 운영: 월요일 카드 고르기 → 주간 일정 → 시작 → 아침 바꾸기 → 밤 반응 두 답 → 다음 날 아침 → 금요일 결과 → 지나온 길을 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/week-theme-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406,844x390 이면 그 크기만, ONLY=monday면 월요일 두 화면만, ONLY=lesson이면 밤 레슨 답만, ONLY=joint면 밤 합동 연습 답만. 전체는 셋으로 나눠 동시에 돌리면 빠름)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { skipEvening } from './skip-evening.mjs';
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
    const { untilContact } = await import('/tests/contact-turn.ts');
    const { threadOptions } = await import('/src/core/chat.ts');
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
      // 수신 중에는 tutPick이 비므로 먼저 전화를 닫고 아침 장면을 처리한다.
      if (s.chat?.call) act.chat.decline(s);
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
      quiet(s); eveNight(s, R);
      const id = s.studio?.eve?.chat;
      untilContact(s, id);
      const t = id && s.chat.threads.find(x => x.id === id);
      while (t?.vars?.page && t.status === 'wait') {
        const option = threadOptions(s,t)[0];
        if (!option || !act.chat.reply(s,t.id,option.id)) throw new Error('편성 전 답장 실패 ' + t.vars.page);
      }
      return s;
    };
    // 아침에 먼저 열리는 이야기 장면은 읽은 것으로 둠. 여기서는 그 뒤의 아침 화면을 봄
    const next = (s) => { act.endDay(s); quiet(s); for (let i = 0; i < 40; i++) { const x = tutPick(s, R, 'morning'); if (!x) break; act.tut.done(s, x.id); } return s; };
    const out = {};
    out.week2 = serialize(monday(7));
    out.monday = serialize(monday(21));
    const g = monday(21); g.studio.mission.cards = ['group-video', 'song', 'rest'].map((id) => ({ id, why: 'plain', title: themeTitle(id) })); out.goals = serialize(g);
    const s = begin(monday(21), 'joint'); s.company.balance = 5_000_000;
    out.morning = serialize(s);
    const l = structuredClone(s); const e = swapToday(l, R, 'lesson'); if (e) throw new Error(e);
    out.lesson = serialize(l);
    next(night(s)); out.rooms = serialize(s);
    const ln = structuredClone(s); const e2 = swapToday(ln, R, 'lesson'); if (e2) throw new Error(e2);
    out.lessonNight = serialize(night(ln));
    const jn = structuredClone(s); const e3 = swapToday(jn, R, 'joint'); if (e3) throw new Error(e3);
    out.jointNight = serialize(night(jn));
    night(s); out.night = serialize(s);
    for (const to of ['joint', 'duo']) {
      const x = structuredClone(s); const e = answerEve(x, R, F, to); if (e) throw new Error(e);
      out['next-' + to] = serialize(next(x));
      if (to === 'joint') { next(night(x)); next(night(x)); night(x); out.friday = serialize(x);
        startBye(x, R); x.fridayBye.at = byeScenes(x.fridayBye).findIndex((v) => v.kind === 'lights'); out.lights = serialize(x); act.endDay(x);
        // 주말 자동 장면과 월말 평가를 분리하고 실제 마감 기록을 다음 월요일 TEAM에서 확인한다.
        const road = monday(28);
        road.goalLog = x.goalLog;
        out.road = serialize(road); }
    }
    return out;
  });
  await make.close();
  const SIZES = [[568, 320], [667, 375], [720, 406], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  // 글이 잘리거나 화면 밖으로 나가지 않고, 누르는 것은 44px(게임 안 좌표) 이상이고, 서로 겹치지 않음
  const measure = (p, sel) => p.evaluate((sel) => {
    const root = document.querySelector(sel); if (!root) return ['없음 ' + sel];
    const out = [], box = (e) => e.getBoundingClientRect(), k = box(root).width / root.offsetWidth || 1;
    // 옆으로 넘기는 줄의 칸은 줄 안에 실제로 보이는 부분만
    const seen = (e) => { const r = box(e), c = e.closest('.gw-slide'), v = c && box(c); return v ? { left: Math.max(r.left, v.left), right: Math.min(r.right, v.right), top: r.top, bottom: r.bottom } : r; };
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24);
    const buttons = [...root.querySelectorAll('button')].filter((e) => e.offsetParent && !e.closest('details:not([open])'));
    for (const e of buttons) {
      const r = box(e);
      if (r.width / k < 43.5 || r.height / k < 43.5) out.push(`작음 ${name(e)} ${(r.width / k).toFixed(0)}×${(r.height / k).toFixed(0)}`);
      if (e.closest('.gw-slide')) { if (r.top < -1 || r.bottom > innerHeight + 1) out.push('밖 ' + name(e)); } // 옆으로 넘기는 칸은 아래에서 하나씩 넘겨 확인
      else if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('밖 ' + name(e));
      for (const f of buttons) if (e !== f && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4 && !(e.closest('.gw-bar') && f.closest('.gw-bar')) && !e.matches('.gw-lead') && !f.matches('.gw-lead')) { // 막대 칸은 비스듬히 맞닿아 네모끼리만 겹침(아래에서 따로 봄)
        const o = seen(e), q = seen(f); if (Math.min(o.right, q.right) - Math.max(o.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`겹침 ${name(e)} / ${name(f)}`);
      }
    }
    // 집중할 멤버의 칸은 화면을 끝까지 채우는 비스듬한 바탕이라 네모로 재지 않는다. 대신 칸의 글이 제 칸 안에 보이고 다른 글 · 단추와 떨어졌는지, 위에 놓인 단추가 눌리는지 본다
    const leads = [...root.querySelectorAll('.gw-lead')];
    if (leads.length) {
      const over = [...buttons.filter((e) => !e.matches('.gw-lead')), root.querySelector('.gw-head h2')], hit = (x, y) => document.elementFromPoint(x, y)?.closest('button');
      for (const e of over) if (e.matches('button')) { const r = box(e); for (const x of [r.left + 6, r.right - 6]) if (hit(x, r.top + r.height / 2) !== e) out.push('단추가 덮임 ' + name(e)); }
      for (const l of leads) for (const t of l.querySelectorAll('.gw-lead-text>*')) {
        const g = document.createRange(); g.selectNodeContents(t); const a = g.getBoundingClientRect();
        if (!l.disabled) for (const [x, y] of [[a.left, a.top + 2], [a.right, a.top + 2], [a.left, a.bottom - 2], [a.right, a.bottom - 2]]) if (hit(x, y) !== l) out.push('칸 글이 제 칸을 벗어남 ' + name(t));
        for (const e of over) { const b = box(e); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`칸 글과 겹침 ${name(t)} / ${name(e)}`); }
      }
    }
    const slide = root.querySelector('.gw-slide'), was = slide?.scrollLeft;
    for (const e of root.querySelectorAll('.gw-bar button')) { if (slide?.contains(e)) slide.scrollLeft = e.offsetLeft - (slide.clientWidth - e.offsetWidth) / 2; const r = box(e), hit = (x) => document.elementFromPoint(x, r.top + r.height / 2)?.closest('button'); if (hit(r.left + 12 * k) !== e || hit(r.right - 12 * k) !== e) out.push('막대 칸이 덮임 ' + name(e)); }
    if (slide) slide.scrollLeft = was;
    for (const n of root.querySelectorAll('.gw-nums span,.gw-head p,.gw-head h2:not(.gw-hide),.gw-text>*,.gw-bar p')) for (const e of buttons) { if (e.matches('.gw-lead')) continue; const a = box(n), b = seen(e); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`글 위 단추 ${name(n)} / ${name(e)}`); }
    for (const e of root.querySelectorAll('p,b,small,span,h2,li')) {
      if (!e.offsetParent || !e.textContent.trim()) continue;
      const c = getComputedStyle(e);
      if (c.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push('잘림 ' + name(e));
      const card = e.closest('.gw-tile,.ms-card,.gw-day,.dsw-card,.dsw-week li'); if (card && card !== e) { const a = box(e), b = box(card); if (a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.right > b.right + 1) out.push('칸 밖 ' + name(e)); }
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
    const save = () => p.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return (x.studio ?? x.state?.studio); });
    // 밤에 온 물음은 LINK 방에서 읽고 답한다(따로 뜨는 창 없음). 레슨을 약속하는 답에는 드는 돈이 작게 붙는다
    const say = (to) => p.locator(`.lkx-room [data-chip="eve:${to}"]`);
    const ask = async (to) => {
      await p.locator('.lkx-room').waitFor(); assert.equal(await p.locator('.ev-sheet').count(), 0, '따로 뜨는 창이 열림');
      for (let i = 0; i < 12 && !await say(to).count(); i++) { await p.locator('.chat-log[data-step=manual]').click({ position: { x: 20, y: 8 }, timeout: 800 }).catch(() => {}); await p.waitForTimeout(120); }
      await say(to).waitFor();
    };
    const done = async () => {
      const line = p.locator('.lkx-room .chat-result').last(); await line.waitFor(); assert.match(await line.innerText(), /바꿨어요|넣었어요/);
      assert.ok(await line.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)) >= 13.4); assert.equal(await p.locator('[data-chip^="eve:"]').count(), 0, '두 번 답할 수 있음');
    };
    // 밤 목록은 두 줄씩이라 「그 밖」을 눌러 넘겨 저녁 이야기 줄을 찾는다(DEC-378)
    const eveRow = async () => {
      await skipEvening(p); await p.locator('.nm-todo').waitFor(); const eve = p.locator('[data-chip=eve]');
      for (let i = 0; i < 6 && !await eve.count(); i++) await p.locator('[data-chip-more]').click();
      await eve.waitFor(); return eve;
    };
    const lessonNight = async () => {
      p = await open('lessonNight'); await (await eveRow()).click(); await ask('lesson');
      assert.match(await say('lesson').locator('.lk-cost').innerText(), /^[−-]\d+만원$/); assert.equal(await say('none').locator('.lk-cost').count(), 0);
      await shot('09b-night-lesson', '.lkx-answers');
      // LINK 탭으로 들어가도 같은 물음에 같은 답이 있다
      const who = (await save()).eve.who; p = await open('lessonNight'); await p.locator('.mtabs button', { hasText: 'LINK' }).click(); await p.locator(`[data-room="${who}"]`).first().click();
      await ask('lesson'); await shot('09c-night-lesson-link', '.lkx-answers'); await say('lesson').click();
      await done(); await shot('09d-night-lesson-done');
    };
    // 넷이 연습한 밤의 물음도 숙소 창 없이 그 멤버의 LINK에서 답한다
    const jointNight = async () => {
      p = await open('jointNight'); assert.equal((await save()).eve.act, 'joint');
      await (await eveRow()).click(); await ask('duo');
      // 다른 톡이 시작되는 자리에는 「오늘 21:00」처럼 날과 시각이 보인다
      const marks = await p.locator('.lkx-room .chat-log .chat-date').allInnerTexts();
      assert.ok(await p.locator('.lkx-room .chat-date.mid').count(), '톡 사이 시각이 없음');
      for (const m of marks) assert.match(m, /^(오늘|어제|DAY \d+) \d{1,2}:\d\d$/);
      assert.equal(marks.at(-1), '오늘 21:00'); assert.equal(new Set(marks).size, marks.length, '같은 시각이 두 번 ' + marks);
      const [wide, tall] = await p.locator('.lkx-room .chat-date>span').last().evaluate((e) => [e.offsetWidth, e.offsetHeight]);
      assert.ok(wide < 110 && tall < 32, `시각 칸이 벌어짐 ${wide}×${tall}`);
      await shot('09e-night-joint', '.lkx-answers'); await say('duo').click(); await done(); await shot('09f-night-joint-done');
    };
    if (process.env.ONLY === 'lesson') return lessonNight();
    if (process.env.ONLY === 'joint') return jointNight();
    // ① 목표 고르기: 모두 옆에 펴 두고 둘까지 켠다. 하나는 늘 켜져 있다
    p = await open('week2'); await p.locator('.gw').waitFor();
    assert.equal(await p.locator('.gw').getAttribute('data-goals'), '4'); assert.equal(await p.locator('.gw-tile').count(), 4);
    await shot('01-week2', '.gw');
    p = await open('monday'); await p.locator('.gw').waitFor(); await shot('02-monday', '.gw');
    p = await open('goals'); await p.locator('.gw').waitFor();
    const on = () => p.locator('[data-on]').getAttribute('data-on');
    assert.equal(await on(), 'group-video'); await shot('03a-goals', '.gw');
    const goal = (id) => p.locator(`.gw-tile[data-goal=${id}]`).click(), told = () => p.locator('.gw-text [role=alert]');
    await goal('group-video'); assert.equal(await on(), 'group-video', '하나 남은 목표가 꺼짐'); assert.equal(await told().count(), 1);
    await goal('song'); assert.equal(await on(), 'group-video,song'); assert.equal(await told().count(), 0); assert.equal(await p.locator('.gw-tile[aria-pressed=true]').count(), 2);
    assert.equal((await p.locator('[data-peak]').evaluateAll((x) => x.map((e) => e.dataset.peak).join())).split(',').sort().join(), 'group-video,song'); assert.equal(await p.locator('[data-missed]').count(), 0); await shot('03a2-goals-two', '.gw');
    await goal('rest'); assert.equal(await on(), 'group-video,song', '세 개가 켜짐'); assert.match(await told().innerText(), /2개까지/);
    await goal('song'); await goal('rest'); await goal('group-video'); assert.equal(await on(), 'rest');
    assert.deepEqual(await p.locator('.gw-tile').evaluateAll((x) => x.map((e) => e.dataset.goal)).then((x) => x.sort()), ['group-video', 'rest', 'song']);
    assert.match(await p.locator('.gw-text [data-fact=money]').innerText(), /지출 −60만원/); await shot('03b-goals-rest', '.gw');
    // 아래 한 줄이 월~금. ② 다음 화면에서 집중할 사람을 화면 가득 고른다. 다시 누르거나 「넷이 고르게」면 고르게
    const acts = () => p.locator('[data-day]').evaluateAll((x) => x.map((e) => e.dataset.act).join());
    const nums = () => p.locator('.gw-text :is([data-fact],[data-skill])').allInnerTexts(), wide = () => p.locator('[data-lead]').evaluateAll((x) => x.map((e) => Math.round(e.getBoundingClientRect().width)));
    assert.equal(await acts(), 'practice,joint,dorm,trip,free'); assert.equal(await p.locator('[data-peak]').getAttribute('data-day'), '3');
    const even = await nums(); await shot('03c-week-rest', '.gw');
    const toLead = async () => { await p.locator('[data-pick-go]').click(); await p.locator('.gw[data-page=lead]').waitFor(); }, leads = () => p.locator('[data-lead][aria-pressed=true]').evaluateAll((x) => x.map((e) => e.dataset.lead).join());
    await toLead(); const size0 = await wide(); assert.equal(size0.length, 4); assert.equal(await p.locator('[data-lead] [data-fact]').count(), 4); assert.ok(Math.max(...size0) - Math.min(...size0) < 40, '고르게인데 칸 폭이 다름'); assert.equal(await p.locator('[data-lead-even]').getAttribute('aria-pressed'), 'true');
    const gain = (id) => p.locator(`[data-lead=${id}] [data-fact] :is(s,em)`).allInnerTexts().then((x) => x.map((t) => Number(t.replace(/\D/g, '')))), all = await gain('T02'); await shot('03c2-lead-even', '.gw');
    await p.locator('[data-lead=T02]').click(); assert.equal(await leads(), 'T02'); await new Promise((r) => setTimeout(r, 300)); const size1 = await wide(), picked = await gain('T02'); assert.ok(size1[1] > size0[1] * 1.3 && size1[1] > Math.max(size1[0], size1[2], size1[3]) * 1.3, '고른 칸이 넓어지지 않음'); assert.ok(picked.length === 2 && picked[0] < picked[1] && picked[1] === all[0], '집중 앞뒤 ' + picked); await shot('03d-week-lead', '.gw');
    await p.locator('[data-lead=T02]').click(); assert.equal(await leads(), ''); await p.locator('[data-lead=T01]').click(); await p.locator('[data-lead-even]').click(); assert.equal(await leads(), '');
    await p.locator('.gw-back').click(); assert.deepEqual(await nums(), even);
    // 요일을 누르면 그날 넣을 수 있는 활동을 모두(DEC-394) 다섯 장씩 편다. 고르는 동안 왼쪽 결과가 바뀌고, 「취소」면 처음으로
    const first = 'practice,joint,dorm,trip,free', openDay = (d) => p.locator(`[data-day="${d}"] button`).click(), shut = async (how) => { await p.locator(`[data-day-${how}]`).click(); await p.locator('[data-day-act]').first().waitFor({ state: 'detached' }); };
    const cards = () => p.locator('[data-day-act]').evaluateAll((x) => x.map((e) => e.dataset.dayAct)), tabs = p.locator('[data-cat]');
    const count = async (c) => Number((await p.locator(`[data-cat="${c}"] i`).textContent()));
    await openDay(1); const total = await count(-1), seenActs = [];
    assert.equal(await p.locator('[data-day-act][aria-pressed=true]').getAttribute('data-day-act'), 'joint'); await shot('03e-week-day', '.gw');
    for (let i = 0; i < Math.ceil((total + 1) / 5); i++) { if (i) { await p.locator('[data-day-next]').click(); await shot('03e' + (i + 1) + '-week-day', '.gw'); } seenActs.push(...await cards()); }
    assert.equal(new Set(seenActs).size, total, '끝까지 넘겨도 못 본 활동이 있음'); assert.equal(seenActs.length, total); assert.ok(total >= 10, '바로 고르는 활동 ' + total);
    assert.equal(await p.locator('[data-day-all]').count(), 1); // 「자세히 고르기」는 맨 끝에
    // 분류: 수가 적힌 만큼, 모두 합치면 전체. 올릴 것: 큰 숫자가 그것이고 많이 오르는 순서
    let sum = 0;
    for (const c of (await tabs.evaluateAll((x) => x.map((e) => e.dataset.cat))).slice(1)) { await p.locator(`[data-cat="${c}"]`).click(); const n = await count(c); sum += n; assert.equal(await p.locator('[data-day-act]').count(), Math.min(5, n)); await shot('03f' + c + '-week-day-cat', '.gw'); }
    assert.equal(sum, total); await p.locator('[data-cat="-1"]').click();
    for (const key of await p.locator('[data-up]').evaluateAll((x) => x.map((e) => e.dataset.up))) {
      await p.locator(`[data-up="${key}"]`).click(); const heads = await p.locator('[data-day-act] .is-head').evaluateAll((x) => x.map((e) => [e.dataset.fact, Number(e.querySelector('em').textContent.replace(/\D/g, ''))]));
      assert.ok(heads.length && heads.every(([k]) => k === key), key + ' 말고 다른 값이 큼'); assert.deepEqual(heads.map((x) => x[1]), heads.map((x) => x[1]).sort((a, b) => b - a)); await shot('03f-up-' + key, '.gw');
      await p.locator(`[data-up="${key}"]`).click(); assert.equal(await p.locator('[data-up][aria-pressed=true]').count(), 0);
    }
    const before = await nums(); await p.locator('[data-day-act][aria-pressed=false]').first().click(); assert.notEqual(await acts(), first); assert.notDeepEqual(await nums(), before, '골라도 한 주 결과가 그대로'); await shot('03f-week-day-on', '.gw');
    await shut('cancel'); assert.equal(await acts(), first, '취소해도 바뀐 채로 남음'); assert.deepEqual(await nums(), even);
    // 뒤로 가기도 취소와 같다. 「이 활동으로」면 남고, 원래 활동을 다시 고르면 처음과 같다
    await openDay(1); await p.locator('[data-day-act][aria-pressed=false]').first().click(); const to = (await acts()).split(',')[1]; await shut('done'); assert.equal((await acts()).split(',')[1], to);
    // 카드에 적힌 값과 요일 칸이 읽어 주는 값이 같다
    const cell = (await p.locator('[data-day="1"] button').getAttribute('aria-label')).match(/\S+ [+−][\d,]+/g).map((x) => x.replace(/\s/g, '')); await openDay(1); const same = (await p.locator('[data-day-act][aria-pressed=true] [data-fact]').allInnerTexts()).map((x) => x.replace(/\s/g, ''));
    assert.ok(cell.length && cell.every((x) => same.includes(x)), cell + ' / ' + same); await p.locator('[data-day-act=joint]').click(); await shut('done'); assert.equal(await acts(), first);
    // 자세히 고르기: 다녀오기만 하면 그대로
    await openDay(1); while (!await p.locator('[data-day-all]').count()) await p.locator('[data-day-next]').click();
    await p.locator('[data-day-all]').click(); await p.locator('.wkd-pick').waitFor(); assert.equal(await p.locator('.wkd-span').count(), 0); await shot('03g-week-all'); await p.locator('.wb-back').click();
    // 윗줄에서 다른 요일로 옮기면 고른 것은 남는다
    await p.locator('[data-day="3"] button').click(); assert.equal(await p.locator('[data-day-act][aria-pressed=true]').getAttribute('data-day-act'), 'trip'); await p.locator('[data-day-act][aria-pressed=false]').first().click();
    assert.equal(await p.locator('[data-missed]').count(), 1); await shot('03h-week-missed', '.gw'); await shut('done'); assert.equal(await p.locator('[data-missed]').count(), 1); await shot('03h-week-missed-shut', '.gw');
    for (const d of [0, 4]) { await openDay(d); await shot('03h' + d + '-week-edge', '.gw'); await shut('cancel'); }
    await goal('group-video'); await shot('03i-video-rest', '.gw'); await goal('rest'); await shot('03i2-video', '.gw');
    await goal('song'); await goal('group-video'); assert.equal(await on(), 'song'); await shot('03j-song', '.gw');
    await goal('group-video'); assert.equal(await on(), 'group-video,song'); const last = await acts();
    await toLead(); await p.locator('[data-lead=T02]').click(); await shot('03l-video-lead', '.gw');
    await p.locator('[data-start]').click(); await p.locator('.gw').waitFor({ state: 'detached' });
    const st = await save(); assert.equal(st.lead, 'T02'); assert.equal(st.mission.selected, 'group-video'); assert.equal(st.mission.also, 'song'); assert.ok(st.plan); assert.match(last, /live$/);
    if (process.env.ONLY === 'monday') return;
    p = await open('morning'); await p.locator('[data-morning]').waitFor(); await shot('04-morning', '[data-morning]');
    await p.locator('[data-swap-open]').first().click(); await p.locator('[data-swap-page]').waitFor(); await shot('05-morning-swap', '[data-swap-page]');
    const n = await p.locator('.sw-opt').count(); assert.ok(n >= 2 && n <= 3);
    await p.locator('[data-swap-all]').click(); await p.locator('.wkd-pick').waitFor(); await shot('06-morning-all');
    p = await open('lesson'); await p.locator('[data-swap-open]').first().click(); await p.locator('[data-pupil]').first().waitFor(); await shot('07-morning-lesson', '[data-swap-page]');
    const other = p.locator('[data-pupil][aria-checked=false]').first(), who = await other.getAttribute('data-pupil');
    await other.click(); assert.equal(await p.locator('[data-pupil][aria-checked=true]').getAttribute('data-pupil'), who);
    p = await open('rooms'); await p.locator('[data-morning]').waitFor(); await shot('08-morning-rooms', '[data-morning]');
    { // 저녁은 오후로 넘긴 뒤에만 보임. 넘기기 전에는 「›」만
      const eve = p.locator('[data-morning] .dd-name', { hasText: '저녁' }), faded = () => eve.locator('b').evaluate((e) => +getComputedStyle(e).opacity);
      assert.equal(await faded(), 0); assert.ok(!await p.locator('[data-half=eve] .md-act').isVisible());
      await eve.click(); await p.locator('[data-morning][data-dial="1"]').waitFor(); await p.locator('[data-half=eve] .md-act').waitFor();
      await p.waitForFunction(() => { const e = [...document.querySelectorAll('[data-morning] .dd-name')].find((x) => /저녁/.test(x.textContent)); return e && getComputedStyle(e.querySelector('b')).opacity === '1'; });
      await shot('08-morning-evening', '[data-morning]'); }
    await lessonNight();
    await jointNight();
    p = await open('night'); await skipEvening(p); await p.locator('.nm-todo').waitFor(); await shot('09-night');
    await (await eveRow()).click(); await ask('joint'); await shot('10-night-ask', '.lkx-answers');
    for (const to of ['joint', 'duo']) {
      if (to === 'duo') { p = await open('night'); await (await eveRow()).click(); await ask('duo'); }
      assert.equal(await p.locator('.df-talk').count(), 0, '밤에 옆 대화창이 뜸'); await say(to).click(); await done(); await shot('11-night-' + to);
      // DEC-425: LINK 방에서 뒤로 가면 방 목록이 아니라 밤 HOME
      await p.locator('.lkx-room .lkx-back').first().click(); await p.locator('.nm-todo').waitFor();
    }
    for (const to of ['joint', 'duo']) { p = await open('next-' + to);
      // 새 위기 신호는 전날 답변보다 먼저 나온다. 한 사람씩 확인하고 원래 메모로 돌아간다.
      await p.locator('.vn-skip:visible, .md-line[data-exit-sign], .md-line[data-note]').first().waitFor();
      if (await p.locator('.vn-skip:visible').count()) await p.locator('.vn-skip:visible').first().click();
      await p.locator('.md-line[data-exit-sign], .md-line[data-note]').first().waitFor();
      for (let n=0; n<4 && await p.locator('[data-exit-sign]').isVisible(); n++) {
        await p.locator('[data-exit-sign]').click();
        await p.locator('.xw-back').click();
      }
      await p.locator('.md-line[data-note]').waitFor(); await shot('12-next-' + to, '[data-morning]'); }
    p = await open('friday'); await skipEvening(p); await p.locator('.df-go').waitFor(); await shot('13-friday');
    p = await open('lights'); await p.locator('[data-week-result]').waitFor();
    assert.match(await p.locator('[data-week-result]').innerText(), /둘의 합\s*달성/); await shot('14-friday-result', '.fb');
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
