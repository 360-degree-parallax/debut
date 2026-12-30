// 이탈 신호 알림(#457): 평일 아침 위쪽 한 줄 → 「요즘 ○○」 → 챙기기 → 아침. 한 명 · 두 명 · 없음 · 바꿀 수 없는 날을 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/exit-watch-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406,844x390 이면 그 크기만)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'exit-watch');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 날짜와 신호가 나올 상태만 맞추고, 신호와 주간 일정은 실제 규칙으로 만든다
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { exitNight } = await import('/src/core/exit.ts');
    const { pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { finishIntro, prepareMissions } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec, swapToday } = await import('/src/core/today-swap.ts');
    const { pendingActivity, markSeen } = await import('/src/core/activity.ts');
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
      for (let i = 0, a; i < 6 && (a = pendingActivity(s)); i++) markSeen(s, a.kind);
    };
    const week = (who, count) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = 21; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
      s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true };
      for (const m of s.members) m.state.stamina = 90;
      // 신호: 마지막 신호가 어젯밤 나온 상태
      for (const id of who) { s.members.find((m) => m.id === id).state.motivation = 28; s.rel.mgr[id].rapport = 30; }
      let nights = 0; { const t = structuredClone(s); while (who.length && (t.life?.signals[who[0]] ?? 0) < count) { exitNight(t, R); t.day++; nights++; } }
      for (let i = nights; i > 0; i--) { s.day = 21 - i; exitNight(s, R); } s.day = 21;
      for (const id of who) if (s.life.signals[id] !== count) throw new Error('신호 ' + id + ' ' + s.life.signals[id]);
      ensureHand(s, R); quiet(s); prepareMissions(s, R); prepareThemes(s, R, F);
      s.studio.mission.cards = [{ id: 'joint', why: 'plain', title: themeTitle('joint') }];
      const e = startTheme(s, R, F, 'joint', true); if (e) throw new Error(e);
      if (s.studio.mission.intro) finishIntro(s.studio);
      if (!goTheme(s, R)) throw new Error('확정 안 됨');
      rememberRec(s, R);
      const x = swapToday(s, R, 'choreo', undefined, undefined, { half: 'pm' }); if (x) throw new Error(x);
      quiet(s); return s;
    };
    const one = week(['T02'], 2), fixed = structuredClone(one);
    fixed.studio.jobs = fixed.studio.jobs.map((j) => ({ ...j, card: 'probe' }));
    return { none: serialize(week([], 0)), one: serialize(one), two: serialize(week(['T01', 'T20'], 1)), three: serialize(week(['T03', 'T02'], 3)), fixed: serialize(fixed) };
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
    let p = await open('none'); await p.locator('[data-morning-start]').waitFor();
    assert.equal(await p.locator('[data-exit-sign]').count(), 0, '아무 일 없는 날에 알림이 보임');
    // 한 명: 줄 → 화면 → 돌아오면 줄은 사라지고 고른 카드는 그대로
    p = await open('one'); const sign = p.locator('[data-exit-sign]'), page = p.locator('[data-exit-watch]');
    await sign.waitFor(); assert.match(await sign.innerText(), /태건이 오늘 개인 연습에 빠졌어요/);
    const card = () => p.locator('[data-half=am] [data-card]'), on = () => p.locator('[data-half=am] [data-card][aria-checked=true]').getAttribute('data-card');
    await card().nth(1).click(); const kept = await on();
    await shot('01-line', '[data-morning]');
    const over = await p.evaluate(() => { const a = document.querySelector('[data-exit-sign]').getBoundingClientRect(); return [...document.querySelectorAll('.md-week li,.md-top>*,.md-bub,.md-card')].filter((e) => { const b = e.getBoundingClientRect(); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }).map((e) => e.textContent.trim().slice(0, 20)); });
    assert.deepEqual(over, [], '알림 줄이 다른 것과 겹침');
    await sign.click(); await page.waitFor(); await shot('02-one', '[data-exit-watch]');
    assert.deepEqual(await page.locator('[data-sign]').evaluateAll((l) => l.map((e) => e.dataset.sign)), ['chat', 'practice']);
    assert.doesNotMatch(await page.innerText(), /확률|%|떠나|탈퇴|D-/, '숨긴 정보가 보임');
    const inside = await page.evaluate((e) => { const plan = e.querySelector('.xw-plan').getBoundingClientRect(), last = [...e.querySelectorAll('li')].at(-1).getBoundingClientRect(); return plan.top - last.bottom; });
    assert.ok(inside > -12, '있었던 일과 오늘 일정이 겹침 ' + inside);
    await page.locator('[data-exit-keep]').click(); await p.locator('[data-morning-start]').waitFor();
    assert.equal(await sign.count(), 0, '본 알림이 다시 보임'); assert.equal(await on(), kept, '고른 카드가 풀림');
    // 챙기기: 그 멤버가 골라진 채로 열리고, 넣으면 아침으로
    p = await open('one'); await p.locator('[data-exit-sign]').click(); await p.locator('[data-exit-care]').click();
    await p.locator('.wkc-who').waitFor(); await shot('03-care');
    assert.equal(await p.locator('.wkc-who [aria-pressed=true]').count(), 1); assert.match(await p.locator('.wkc-who [aria-pressed=true]').innerText(), /태건/);
    await p.locator('.wb-back').click(); await p.locator('[data-exit-watch]').waitFor();
    assert.match(await p.locator('.xw-plan').innerText(), /안무 합 맞추기/, '돌아왔을 뿐인데 일정이 바뀜');
    await p.locator('[data-exit-care]').click(); await p.locator('button', { hasText: '월요일 오후에 넣기' }).click();
    await p.locator('[data-morning-start]').waitFor(); assert.match(await p.locator('[data-half=pm] .md-act').innerText(), /면담/); await shot('04-done', '[data-morning]');
    // 두 명: 각각 보고, 한 명을 덜 봤으면 그 멤버만 다시 알림
    p = await open('two'); await p.locator('[data-exit-sign]').waitFor(); assert.match(await p.locator('[data-exit-sign]').innerText(), /승재 · 준희가 평소와 달라요/); await shot('05-two-line', '[data-morning]');
    await p.locator('[data-exit-sign]').click(); await p.locator('[data-exit-watch=T01]').waitFor(); await shot('06-two', '[data-exit-watch]');
    await p.locator('[data-exit-keep]').click(); assert.equal(await p.locator('[data-exit-sign]').getAttribute('data-exit-sign'), 'T20');
    await p.locator('[data-exit-sign]').click(); await p.locator('[data-exit-watch=T20]').waitFor(); await shot('07-two-next', '[data-exit-watch]');
    await p.locator('.xw-people [data-who=T01]').click(); await p.locator('[data-exit-watch=T01]').waitFor(); await p.locator('.xw-back').click(); await p.locator('[data-morning-start]').waitFor(); assert.equal(await p.locator('[data-exit-sign]').count(), 0);
    // 신호 셋이 다 나온 멤버 둘: 가장 긴 화면
    p = await open('three'); await p.locator('[data-exit-sign]').click(); await p.locator('[data-sign=buzz]').waitFor(); await shot('08-three', '[data-exit-watch]');
    const gap = await p.evaluate(() => document.querySelector('.xw-plan').getBoundingClientRect().top - [...document.querySelectorAll('.xw li')].at(-1).getBoundingClientRect().bottom);
    assert.ok(gap > -12, '세 가지 일과 오늘 일정이 겹침 ' + gap);
    // 바꿀 수 없는 날: 챙기기 단추 대신 안내
    p = await open('fixed'); await p.locator('[data-exit-sign]').click(); await p.locator('[data-exit-watch]').waitFor(); assert.equal(await p.locator('[data-exit-care]').count(), 0); await shot('09-fixed', '[data-exit-watch]');
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('이탈 신호 알림 화면 통과');
} finally { await browser?.close(); await server.close(); }
