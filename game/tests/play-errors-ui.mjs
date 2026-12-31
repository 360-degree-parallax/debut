// 직접 플레이에서 나온 화면 오류(2026-12-25, QA.md)가 다시 생기지 않는지: 사건 톡 밀림 · 연타 답 · 금요일 마감 두 번 묻기 · 메일 요일 · 월요일 고르던 것 새로고침 ·
// 아침 「전체 활동」 다녀오기 · HOME 말풍선 겹침 · HOME에서 연 검수 · 고르기 화면 값.
// 실행(game/에서): node tests/play-errors-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=568x320,844x390 이면 그 크기만)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'play-errors');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, enterMain, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { draft } = await import('/src/core/studio.ts');
    const { weekendInvite, answerWeekend } = await import('/src/core/weekend.ts');
    const { pendingLife } = await import('/src/core/life-night.ts');
    const { syncLights } = await import('/src/core/first-week-lights.ts');
    const { bondView } = await import('/src/core/bond-scenes.ts');
    const { pendingActivity, markSeen } = await import('/src/core/activity.ts');
    const { chatPulse } = await import('/src/core/chat.ts');
    const { confirmMorning, morningOpen, visitRooms } = await import('/src/core/morning-detail.ts');
    const { weeklyAudience } = await import('/src/core/weekly-audience.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { forceIncident } = await import('/src/core/incidents.ts');
    const { ensureFeed } = await import('/src/core/feed.ts');
    const { weekReactionReady } = await import('/src/ui/pulse/WeekReaction.tsx');
    const { endDayItems } = await import('/src/core/end-day.ts');
    const { storyWait } = await import('/src/core/story-wait.ts');
    const { threadOptions } = await import('/src/core/chat.ts');
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
      for (let i = 0, a; i < 6 && (a = pendingActivity(s)); i++) markSeen(s, a.kind);
      for (let i = 0, l; i < 6 && (l = pendingLife(s)); i++) {
        if (l.kind === 'bond') { const v = bondView(s); if (!v.done) act.life.bondPick(s, v.choices[0].id); act.life.bondClose(s); }
        else if (l.kind === 'seen') { act.life.seenPick(s, 0); act.life.seenClose(s); } // 직접 본 장면도 읽고 닫음
        else if (l.kind !== 'exit') act.life.seen(s, l);
      }
      if (weekendInvite(s, R)) answerWeekend(s, R, s.day, false);
    };
    const at = (day, phase = 'morning') => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = day; s.hand = null; s.minute = phase === 'night' ? 1260 : R.dayStartMinute; s.phase = phase; s.mode = 'active'; s.queue = []; s.running = null;
      s.firstWeek08 = { personal: [], free: true }; s.calendar = { comebacks: [], day0Weekday: 0 };
      for (const m of s.members) m.state.stamina = 90;
      ensureHand(s, R); quiet(s); return s;
    };
    const monday = (ids) => { const s = at(21); prepareMissions(s, R); prepareThemes(s, R, F); if (ids) s.studio.mission.cards = ids.map((id) => ({ id, why: 'plain', title: themeTitle(id) })); return s; };
    const out = {};
    out.monday = serialize(monday(['group-video', 'song', 'rest']));
    const m = monday(['joint']); m.company.balance = 5_000_000;
    const e = startTheme(m, R, F, 'joint', true); if (e) throw new Error(e);
    if (m.studio.mission.intro) finishIntro(m.studio);
    if (!goTheme(m, R)) throw new Error('확정 안 됨');
    out.morning = serialize(m);
    const sick = structuredClone(m); sick.incidents = []; forceIncident(sick, 'sick', ['T02']); out.sick = serialize(sick);
    // 바로 답해야 하는 기사
    const press = structuredClone(m); press.incidents = []; forceIncident(press, 'opinion_drop', ['T01']); out.press = serialize(press);
    // 확정하기 전 월요일에 온 메일
    const mail = monday(); mail.incidents = [];
    const id = ['budget_cut', 'studio_cut', 'cost_cut'].concat(Object.keys({})).find((x) => { try { return !!forceIncident(mail, x); } catch { return false; } });
    if (!id) mail.inbox.push({ id: 'test-mail', day: 21, minute: 480, from: 'system', channel: 'system', text: '연습실 대여 시간을 확인해 주세요.', read: false });
    out.mail = serialize(mail);
    // 금요일 밤: 답할 톡이 남아 있고, 읽을 팬 반응이 있는 날
    const f = structuredClone(m);
    for (let i = 0; i < 80 && !(f.day === 25 && f.phase === 'night'); i++) {
      quiet(f);
      if (f.phase === 'night') { act.endDay(f); continue; }
      if (morningOpen(f, R)) { const e = confirmMorning(f, R, visitRooms(f, draft(f, R), R).length ? 0 : undefined); if (e) throw new Error(e); }
      act.week.run(f, () => true, { morning: true });
    }
    if (f.day !== 25 || f.phase !== 'night') throw new Error('금요일 밤에 못 감 ' + [f.day, f.phase, needsChoice(f, R)]);
    quiet(f); for (let i = 0, t; i < 6 && (t = storyWait(f)); i++) act.chat.reply(f, t.id, threadOptions(f, t)[0].id); // 이야기 LINK는 답해야 하루가 끝남
    if (storyWait(f)) throw new Error('이야기 LINK가 남음');
    ensureFeed(f, R).tasks = []; f.fridayBye = { week: 3, day: 25, at: 0, byes: [], first: 9, used: [], stories: [], done: true };
    if (!endDayItems(f, true).length) { chatPulse(f, R); f.chat ??= { threads: [], closed: {} }; const t = f.chat.threads.find((x) => x.kind !== 'group' && x.kind !== 'call'); if (t) { t.status = 'wait'; } }
    out.friday = serialize(f); out.fridayInfo = [weekReactionReady(f), weeklyAudience(f, R).row.readable, weeklyAudience(f, R).count, endDayItems(f, true).map((x) => x.title), (f.chat?.threads ?? []).map((t) => t.kind + t.status)];
    const r = structuredClone(f); r.feed.tasks = [{ uid: 'draft:play:T01', item: 40, member: 'T01', kind: 'draft', status: 'open', chosen: null, day: 25 }]; out.review = serialize(r);
    // 첫 주 HOME: 두 줄짜리 말풍선(네 사람 모두 같은 길이의 말)
    const h = newStoryGame(3);
    act.nameCompany(h, '일신기획'); act.prologue(h, '매니저', 'f', 'nerve'); act.t4.done(h, true); act.t4.nameGroup(h, 'OVERTIME'); act.t4.done(h, true); enterMain(h);
    h.day = 1; if (h.hand) h.hand.day = 1; syncLights(h, R); chatPulse(h, R);
    h.chat.threads = []; for (const x of h.members) h.chat.profiles[x.id] = { ...h.chat.profiles[x.id], status: '매니저님, 저 오늘 몸이 좀 안 좋아요. 연습 빠져도 될까요?' };
    out.home = serialize(h);
    return out;
  });
  if (process.env.INFO) console.log(JSON.stringify(saves.fridayInfo));
  await make.close();
  const SIZES = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  const size = async ([w, h]) => {
    const tag = `${w}x${h}`, errors = [];
    let ctx, page, p;
    const frame = async () => {
      await page.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn, .arc, .gw'), null, { timeout: 60000 });
      return p = await page.locator('iframe[title=DEBUT]').count() ? page.frames().find((f) => f.url().includes('gameViewport')) : page.mainFrame();
    };
    const open = async (key) => {
      await ctx?.close();
      ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: dir ? 2 : 1, ...(w < 1200 ? { hasTouch: true, isMobile: true } : {}) });
      await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, saves[key]);
      page = await ctx.newPage(); page.setDefaultTimeout(20000);
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '?freeze', { timeout: 90000 });
      return frame();
    };
    const shot = async (name) => { if (!dir) return; await p.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(300); await page.screenshot({ path: join(dir, `${name}-${tag}.png`), animations: 'disabled' }); };
    const flow = async () => {
      // 1 · 9 사건 톡: LINK 방 목록이 아래에 붙지 않고, 화면이 바뀐 직후의 누름은 답이 되지 않는다
      p = await open('sick'); await p.locator('.inc-talk .opt').first().waitFor();
      await p.evaluate(() => { const real = performance.now; performance.now = () => 0; document.querySelector('.inc-talk .opt').click(); performance.now = real; }); // 막 뜬 순간의 누름
      assert.equal(await p.locator('[data-inc-place]').getAttribute('data-inc-done'), 'open', '뜨자마자 누른 것이 답이 됨');
      const talk = await p.locator('main.tabbed').evaluate((e) => { e.scrollTop = 500; return [e.scrollTop, [...e.querySelectorAll('.pane-chat')].filter((x) => x.offsetParent).length]; });
      assert.deepEqual(talk, [0, 1], '사건 톡이 밀림'); await shot('01-talk');
      await page.waitForTimeout(450); await p.locator('.inc-talk .opt').first().click(); await p.locator('[data-inc-done]:not([data-inc-done=open])').waitFor(); await shot('02-talk-done');
      // 12 · 22 PULSE: 빈 트렌드 칸이 없고, 세로가 넉넉한 화면에서는 글 목록이 아래까지 간다
      p = await open('friday'); await p.locator('.df-go').waitFor(); await p.locator('.mtabs button', { hasText: 'PULSE' }).click(); await p.locator('.pa-home .pa-post').first().waitFor(); await shot('05-pulse');
      const pulse = await p.evaluate(() => { const e = document.querySelector('.pa-home .pa-list'), r = e.getBoundingClientRect(), n = document.querySelector('.mtabs').getBoundingClientRect(); return { empty: [...document.querySelectorAll('.pa-trends li')].some((x) => !x.textContent.trim()) || !!document.querySelector('.pa-trends') && !document.querySelector('.pa-trends li'), gap: (n.top - r.bottom) / n.top, more: e.scrollHeight > e.clientHeight + 4 }; });
      assert.equal(pulse.empty, false, '빈 트렌드 칸'); assert.ok(!pulse.more || pulse.gap < .12, 'PULSE 목록 아래가 빔 ' + pulse.gap);
      // 24 기사에 답한 뒤에는 「다음」으로 나간다
      p = await open('press'); await p.locator('.pp-urgent .pu-choice').first().waitFor({ timeout: 60000 });
      await p.locator('.pu-choice[data-opt=wait]').click(); const next = p.locator('.pp-next'); await next.waitFor(); await page.waitForTimeout(900); await shot('06-press-done');
      const seat = await p.evaluate(() => { const b = document.querySelector('.pp-next').getBoundingClientRect(), n = document.querySelector('.mtabs')?.getBoundingClientRect().top ?? innerHeight, k = document.querySelector('.pu-kept-row').getBoundingClientRect(); return [b.height >= 43.5, b.bottom <= n + 1, b.top >= k.bottom - 1]; });
      assert.deepEqual(seat, [true, true, true], '「다음」 자리'); await next.click(); await p.locator('.pp-urgent').waitFor({ state: 'detached' });
      // 2 금요일: 남은 답이 있어도 한 번에 마치고, 팬 반응이 이어진다
      p = await open('friday'); await skipEvening(p); await p.locator('.df-go').click();
      await shot('03-night');
      await p.locator('[data-week-reaction-next]').waitFor(); await shot('04-reaction'); await p.locator('[data-week-reaction-next]').click();
      await p.locator('.wrx').waitFor({ state: 'detached' });
      // 3 메일의 요일
      p = await open('mail'); await p.locator('.mtabs button', { hasText: 'POST' }).click(); await p.locator('.pane-mail,.po-list').first().waitFor();
      const text = await p.locator('main.tabbed').innerText(); for (const [, n, d] of text.matchAll(/DAY (\d+) \((.)\)/g)) assert.equal(d, '월화수목금토일'[(n - 1) % 7], `DAY ${n} (${d})`);
      await shot('05-mail');
      // 5 · 8 · 16 월요일: 고른 것은 새로고침해도 그대로, 요일 칸과 고르기 화면의 값이 같다
      p = await open('monday'); const only = async (id) => { const t = (g) => p.locator(`.gw-tile[data-goal=${g}]`), on = (await p.locator('.gw-text').getAttribute('data-on')).split(','); for (const g of on.slice(1)) if (g !== id) await t(g).click(); if (on.includes(id)) { if (on.length > 1 && on[0] !== id) await t(on[0]).click(); return; } await t(id).click(); await t(on[0]).click(); };
      await only('rest');
      await p.locator('[data-day="1"] button').click(); await p.locator('[data-day-act][aria-pressed=false]').first().click(); await p.locator('[data-day-done]').click();
      const acts = () => p.locator('[data-day]').evaluateAll((x) => x.map((e) => e.dataset.act).join()), was = await acts();
      assert.match(await p.locator('.gw-text [data-fact=stamina]').innerText(), /\d+ → \d+/); await shot('06-week');
      await p.locator('[data-pick-go]').click(); await p.locator('[data-lead=T20]').click(); await shot('06b-lead');
      await page.reload(); await frame(); await p.locator('.gw[data-page=lead]').waitFor();
      assert.equal(await p.locator('[data-lead=T20]').getAttribute('aria-pressed'), 'true');
      await p.locator('.gw-back').click(); assert.equal(await acts(), was, '새로고침하면 바꾼 요일이 사라짐');
      await only('song'); await only('rest'); assert.equal(await acts(), was, '다른 카드에 다녀오면 바꾼 요일이 사라짐');
      const cell = await p.locator('[data-day="3"] button').getAttribute('aria-label'); assert.match(cell, /(멘탈|체력|의욕|지출)\s*[+−]/); await p.locator('[data-day="3"] button').click();
      while (!await p.locator('[data-day-all]').count()) await p.locator('[data-day-next]').click(); await p.locator('[data-day-all]').click(); await p.locator('.wkd-stats').waitFor(); const stats = await p.locator('.wkd-stats').innerText();
      for (const [, label, v] of cell.matchAll(/(멘탈|체력|의욕|지출)\s*([+−][\d,]+(?:만원)?)/g)) assert.ok(stats.includes(label) && stats.includes(v), `${label} ${v} 없음: ${stats}`);
      await shot('07-week-all');
      for (const tab of ['혼자', '둘이']) {
        await p.locator('.wkd-tabs button', { hasText: tab }).click(); await p.locator('.wl-bottom').waitFor(); await shot('08-week-all-' + (tab === '혼자' ? 'solo' : 'duo'));
        const cut = await p.locator('.wl-pick').evaluate((e) => [...e.querySelectorAll('.wl-panel')].filter((x) => [...x.querySelectorAll('strong,small,b,em')].some((t) => t.offsetParent && t.getBoundingClientRect().right > x.getBoundingClientRect().right + 1)).map((x) => x.textContent));
        assert.deepEqual(cut, [], '짝 칸 밖으로 잘림');
      }
      // 18 아침 → 전체 활동 → 뒤로: 카드가 그대로 선다
      p = await open('morning'); await p.locator('[data-morning]').waitFor();
      const cards = () => p.locator('[data-morning]').evaluate((e) => [...e.querySelectorAll('.md-half button,.md-act')].map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }).join('|'));
      const before = await cards(); await p.locator('[data-swap-open]').first().click(); await p.locator('[data-swap-all]').click(); await p.locator('.wkd-pick').waitFor();
      await p.locator('.wb-back').click(); await p.locator('[data-morning-start]').waitFor(); assert.equal(await cards(), before, '다녀오면 아침 카드 자리가 무너짐'); await shot('09-morning-back');
      // 10 · 20 꼭 해야 하는 검수가 맨 위, 거기서 연 검수는 화면 전체
      p = await open('review'); assert.match(await p.locator('.df-go').innerText(), /게시물 검수하기/); const must = p.locator('.nm-item').first(); assert.match(await must.innerText(), /검수해야/); await shot('10-end-must'); await must.click(); await p.locator('.wr.rc').waitFor();
      const full = await p.locator('.wr.rc').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left <= 1, r.top <= 1, r.right >= innerWidth - 1, r.bottom >= innerHeight - 1]; }); await shot('10-review'); assert.deepEqual(full, [true, true, true, true], '검수가 화면을 다 쓰지 않음');
      // 15 HOME 말풍선은 일정 글과 겹치지 않는다
      p = await open('home'); await p.locator('.sun-home .sun-bubble').waitFor(); assert.equal(await p.locator('.vn').count(), 0); await shot('11-home');
      const over = await p.evaluate(() => { const b = document.querySelector('.sun-bubble'); const r = b.getBoundingClientRect(); return [...document.querySelectorAll('.sun-home :is(time,b,span,strong,h1,h2,li,p,button)')].filter((e) => { if (!e.textContent.trim() || e.contains(b) || b.contains(e) || e.closest('.sr,[aria-hidden=true]')) return false; const q = e.getBoundingClientRect(); return q.width && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2; }).map((e) => e.textContent).join(); });
      assert.equal(over, '', '말풍선이 겹침');
    };
    try { await flow(); } catch (e) { if (dir && page) await page.screenshot({ path: join(dir, `fail-${tag}.png`) }); e.message = tag + ' ' + e.message; throw e; }
    assert.deepEqual(errors, [], tag); await ctx?.close();
  };
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async (x) => { await size(x); console.log(x.join('×')); }));
  console.log('직접 플레이 오류 재발 검사 통과');
} finally { await browser?.close(); await server.close(); }
