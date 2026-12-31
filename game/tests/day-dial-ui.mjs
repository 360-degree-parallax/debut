// 시계 판(DEC-486): 오전 · 오후 · 저녁을 돌려 보기 → 진행 → 저녁에 저절로 생기는 만남(DEC-488). 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/day-dial-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · SAVES=폴더 를 주면 직접 해 볼 저장 파일을 남김)
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { readMeet } from './skip-evening.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'day-dial');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 날짜만 밤으로 맞추고, 연락은 게임이 밤에 보내는 길(pulseLinkLife)로 만든다
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { pulseLinkLife } = await import('/src/core/link-life.ts');
    const { openDay } = await import('/src/core/day-flow.ts');
    const { book } = await import('/src/core/life/shared.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const night = (day) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = day; s.hand = null; s.phase = 'night'; s.minute = 21 * 60; s.mode = 'active'; s.queue = []; s.running = null; s.incidents = [];
      s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true }; ensureChat(s).threads = [];
      for (let i = 0; i < 40; i++) { const x = tutPick(s, R, 'night'); if (!x) break; act.tut.done(s, x.id); }
      pulseLinkLife(s, R, 'morning'); s.chat.life = { used: [], invitation: 'accepted' }; s.chat.threads = [];
      return s;
    };
    const send = (s, room, life) => {
      let t;
      for (let i = 0; i < 5 && !t; i++) { // 다른 연락이 먼저 온 밤이면 다음 날 밤
        if (i) { s.day++; s.chat.threads = []; s.chat.life.pushDay = undefined; }
        pulseLinkLife(s, R, 'night'); t = s.chat.threads.find((x) => x.room === room && x.life === life);
      }
      if (!t) throw new Error(`${life} 연락이 오지 않음: ${s.chat.threads.map((x) => x.life ?? x.tpl)}`);
      return serialize(s);
    };
    const out = {}, calm = (s) => { s.checkpoint.day = 200; for (const m of s.members) m.state.stamina = 80; return s; };
    const morning = (day) => { const s = calm(night(day)); s.phase = 'morning'; s.minute = R.dayStartMinute; for (let i = 0; i < 40; i++) { const x = tutPick(s, R, 'morning'); if (!x) break; act.tut.done(s, x.id); } return s; };
    const eve = (day) => { const s = calm(night(day)); openDay(s); return s; };
    { const s = morning(31); book(s).numbers.dueT01 = 31; s.homeFront = 'T02'; out.home = serialize(s); }
    { const s = morning(31); s.homeFront = 'T03'; for (const x of s.members) s.chat.profiles[x.id] = { ...s.chat.profiles[x.id], status: '매니저님, 저 오늘 몸이 좀 안 좋아요. 연습 빠져도 될까요?' }; out.open = serialize(s); }
    out.free = serialize(eve(31));
    { const s = eve(31); book(s).personal = 31; out.used = serialize(s); }
    // 진행 중: 확정한 주의 월요일을 시작해 오전 · 오후 한가운데까지
    const { F } = await import('/src/game.ts'), { ensureHand } = await import('/src/core/hand.ts'), { draft, launch } = await import('/src/core/studio.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts'), { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec, swapToday } = await import('/src/core/today-swap.ts'), { confirmMorning, visitRooms } = await import('/src/core/morning-detail.ts');
    const w = morning(21); ensureHand(w, R); prepareMissions(w, R); prepareThemes(w, R, F);
    w.studio.mission.cards = [{ id: 'joint', why: 'plain', title: themeTitle('joint') }];
    let e = startTheme(w, R, F, 'joint', true); if (e) throw new Error(e); if (w.studio.mission.intro) finishIntro(w.studio);
    if (!goTheme(w, R)) throw new Error('확정 안 됨'); rememberRec(w, R);
    e = swapToday(w, R, 'choreo', undefined, undefined, { half: 'pm' }); if (e) throw new Error(e);
    e = confirmMorning(w, R, visitRooms(w, draft(w, R), R).length ? 0 : undefined); if (e) throw new Error(e);
    { const c = structuredClone(w); c.studio.jobs = [...c.studio.jobs, { task: 'slot_snack', approach: 'standard', members: [], half: 'eve' }]; out.card = serialize(c); }
    w.incidents = []; if (!launch(w, draft(w, R), R, true)) throw new Error('시작 안 됨'); act.start(w);
    for (const half of ['am', 'pm']) {
      for (let i = 0; i < 60 && (w.running?.order.slot !== half || w.minute < w.running.startedAt + 60); i++) { w.incidents = []; w.checkIn = undefined; act.tick(w, 15); }
      if (w.running?.order.slot !== half) throw new Error('진행 안 됨 ' + half); w.studio.paused = true; out['run-' + half] = serialize(w); w.studio.paused = false;
    }
    return out;
  });
  await make.close();
  if (process.env.SAVES) { mkdirSync(process.env.SAVES, { recursive: true }); for (const [id, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, `day-dial-${id}.json`), v); }
  const SIZES = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  // 글이 잘리거나 화면 밖으로 나가지 않고, 누르는 것은 44px(게임 안 좌표) 이상이고, 서로 겹치지 않음
  const measure = (p, sel) => p.evaluate((sel) => {
    const root = document.querySelector(sel); if (!root) return ['없음 ' + sel];
    const out = [], box = (e) => e.getBoundingClientRect(), k = box(root).width / root.offsetWidth || 1;
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24);
    const buttons = [...root.querySelectorAll('button')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && !e.closest('details:not([open])') && !/메시지에 반응/.test(e.getAttribute('aria-label') ?? ''));
    for (const e of buttons) {
      const r = box(e);
      if (r.width / k < 43.5 || r.height / k < 43.5) out.push(`작음 ${name(e)} ${(r.width / k).toFixed(0)}×${(r.height / k).toFixed(0)}`);
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('밖 ' + name(e));
      for (const f of buttons) if (e !== f && !e.matches('.md-visit') && !f.matches('.md-visit') && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4) {
        const q = box(f); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`겹침 ${name(e)} / ${name(f)}`);
      }
    }
    for (const e of root.querySelectorAll('p,b,small,span,h2,li')) {
      if (!e.offsetParent || e.clientWidth === 1 /* 화면 읽기용 숨은 글 */ || getComputedStyle(e).visibility === 'hidden' || !e.textContent.trim() || e.closest('.ex-sr') || /^((오늘|어제)? ?\d+:\d+|입력 중…)$/.test(e.textContent.trim())) continue; // 시각과 입력 중 표시는 LINK 방의 원래 크기
      const c = getComputedStyle(e);
      if (c.overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push('잘림 ' + name(e));
      const card = e.closest('.sw-opt'); if (card && card !== e) { const a = box(e), b = box(card); if (a.top < b.top - 1 || a.bottom > b.bottom + 1 || a.right > b.right + 1) out.push('칸 밖 ' + name(e)); }
      if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(c.fontSize) < 12.9) out.push('작은 글 ' + name(e) + ' ' + c.fontSize);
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
    const again = async () => { await page.reload(); await page.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn, .arc, .gw'), null, { timeout: 60000 }); return p = await page.locator('iframe[title=DEBUT]').count() ? page.frames().find((f) => f.url().includes('gameViewport')) : page.mainFrame(); };
    const shot = async (name, sel) => {
      await p.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(300);
      if (dir) await page.screenshot({ path: join(dir, `${name}-${tag}.png`), animations: 'disabled' });
      if (sel) for (const x of await measure(p, sel)) problems.push(`${tag} ${name}: ${x}`);
    };
    try { await flow({ open, again, shot }); } catch (e) { if (dir && page) await page.screenshot({ path: join(dir, `fail-${tag}.png`) }); throw e; }
    for (const e of errors) problems.push(`${tag} 오류 ${e}`);
    await ctx?.close();
  };
  const flow = async ({ open, again, shot }) => {
    const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
    const at = async (p, n) => { await p.locator(`.dd[data-dial="${n}"]`).waitFor(); };
    // 판 밖의 줄과 판 안의 글 · 경계선이 겹치지 않음
    const apart = async (p, tag) => {
      const bad = await p.evaluate(() => {
        const box = (e) => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        const seen = (s) => [...document.querySelectorAll(s)].filter((e) => { const c = getComputedStyle(e), r = box(e); return c.visibility !== 'hidden' && +c.opacity > .1 && r.width > 0 && r.left < innerWidth - 4; });
        const out = [], text = seen('.dd-seq,.arc-now'), acts = seen('.arc-news button,.sun-chips button,.sun-go,.sun-faces,.dd-name,.arc-orb');
        for (const a of text) { for (const b of acts) if (a !== b && hit(box(a), box(b))) out.push(a.className + ' × ' + b.className); for (const b of text) if (a !== b && a.compareDocumentPosition(b) & 4 && hit(box(a), box(b))) out.push(a.className + ' × ' + b.className); if (box(a).right > innerWidth + 1) out.push('밖 ' + a.className); }
        const head = document.querySelector('.sun-day'); for (const c of seen('.sun-top > *')) if (head && hit(box(head), box(c))) out.push('윗줄 겹침 ' + c.className); const chips = document.querySelector('.sun-chips'); for (const c of seen('.sun-chips button')) for (const e of seen('.dd-name,.arc-orb,.dd-seq,.sun-half,.sun-ask,.sun-bubble,.sun-top > *')) if (hit(box(c), box(e))) out.push('제안 줄 × ' + e.className); const dome = document.querySelector('.dd-rim'); for (const c of seen('.sun-chips button>span')) { const r = box(c), m = dome.getScreenCTM().inverse(); if ([r.left, r.right].some((x) => dome.isPointInFill(new DOMPoint(x, r.bottom).matrixTransform(m)))) out.push('제안 줄 글자가 판에 닿음'); }
        if (chips && chips.closest('.sun-top')) out.push('제안 줄이 윗줄에 끼어 있음');
        return out;
      });
      for (const x of bad) problems.push(tag + ': ' + x);
    };
    // HOME: 눌러서 · 밀어서 돌리고, 시간은 그대로
    let p = await open('home'); await at(p, 0); await shot('home-0', '.arc'); await apart(p, 'home-0');
    const before = await saved(p);
    await p.locator('.dd-name', { hasText: '오후' }).click(); await at(p, 1); await shot('home-1', '.arc'); await apart(p, 'home-1');
    assert.match(await p.locator('.dd-seq.eve').innerText(), /승재 만나기/);
    const drag = (dx) => p.evaluate((dx) => {
      const el = document.querySelector('.dd'), r = el.getBoundingClientRect(), y = r.top + r.height * .55, x = r.left + r.width * .6;
      const send = (type, at, target = el) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, clientX: at, clientY: y, button: 0 }));
      const cap = el.setPointerCapture; el.setPointerCapture = () => {};
      const t = document.elementFromPoint(x, y) ?? el; send('pointerdown', x, t); for (let i = 1; i <= 8; i++) send('pointermove', x + dx * r.width * i / 8); send('pointerup', x + dx * r.width); el.setPointerCapture = cap;
    }, dx);
    await drag(-.3); await at(p, 2); await shot('home-2', '.arc'); await apart(p, 'home-2');
    assert.equal(await p.locator('.sun-go').count(), 1);
    await drag(-.4); await at(p, 2); // 저녁 너머로는 돌지 않음
    await drag(.7); await at(p, 1); await drag(.3); await at(p, 0);
    const after = await saved(p); assert.equal(after.day, before.day); assert.equal(after.minute, before.minute); assert.equal(after.phase, 'morning');
    p = await open('open'); await at(p, 0); await p.locator('.sun-bubble').waitFor(); await shot('home-say', '.arc'); await apart(p, 'home-say'); await p.locator('[data-dial-to="1"]').first().click(); await at(p, 1);
    await p.locator('[data-dial-to="2"]').first().click(); await at(p, 2); await shot('home-open', '.arc'); await apart(p, 'home-open');
    // 답할 제안이 가장 길 때도 윗줄이 겹치지 않음. 오후 칸의 「주간표에서 고르기」는 누르면 바로 주간표
    p = await open('open'); await at(p, 0);
    await p.evaluate(() => { const top = document.querySelector('.arc-canvas'), c = document.querySelector('.sun-chips') ?? Object.assign(document.createElement('div'), { className: 'sun-chips' }); c.innerHTML = '<button type="button" data-chip="post"><span>오늘 제안 2건</span></button><button type="button" class="more" data-chip-more><span>+2</span></button>'; top.append(c); });
    await shot('home-due', '.arc'); await apart(p, 'home-due');
    assert.ok(await p.locator('.sun-chips [data-chip=post]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), '제안 줄이 잘리지 않음');
    await p.locator('.sun-chips [data-chip=post]>span').evaluate((e) => { e.textContent = '제안 3시간 · 보컬 ↑'; }); await shot('home-long', '.arc'); await apart(p, 'home-long');
    for (const n of [1, 2]) { await p.locator(`[data-dial-to="${n}"]`).first().click(); await at(p, n); await shot('home-due-' + n, '.arc'); await apart(p, 'home-due-' + n); }
    await p.locator('.dd-name', { hasText: '오전' }).count() && await p.locator('[data-dial-to="1"]').first().click(); await at(p, 1);
    await p.locator('.dd-seq.pm').click(); await p.locator('[data-home-detail]').waitFor();
    // 진행: 저절로만 돌아감
    for (const k of ['am', 'pm']) { p = await open('run-' + k); await p.locator('.arc-running .dd').waitFor(); assert.equal(await p.locator('[data-dial-to]').count(), 0); // 급한 톡이 온 때의 줄 자리(모양만 넣어 봄)
      await p.evaluate(() => { const e = document.querySelector('.arc-news') ?? document.querySelector('.arc-canvas').appendChild(Object.assign(document.createElement('div'), { className: 'arc-news' })); e.innerHTML = '<button type="button" class="arc-note k-talk" data-chip="talk">답할 일 · 승재에게 온 톡</button><button type="button" class="arc-note k-post" data-chip="post">제안 2건</button>'; });
      await shot('run-' + k, '.arc'); await apart(p, 'run-' + k); }
    // 저녁 일정(#525)을 잡은 날: 판의 저녁 칸에 그 일정이 보임
    p = await open('card'); await at(p, 0); await p.locator('[data-dial-to="1"]').first().click(); await at(p, 1); await p.locator('[data-dial-to="2"]').first().click(); await at(p, 2);
    assert.match(await p.locator('.arc').innerText(), /숙소 야식/); await shot('home-card', '.arc'); await apart(p, 'home-card');
    // 저녁 만남: 고르지 않아도 비주얼노벨로 열리고, 새로고침해도 이어지며, 한 번만 셈
    p = await open('free'); await p.locator('.meet-vn').waitFor(); await shot('meet', '.meet-vn');
    const who = await p.locator('.meet-vn').getAttribute('data-meet'); assert.equal(await p.locator('.eve-home').count(), 0);
    p = await again(); await p.locator('.meet-vn').waitFor(); assert.equal(await p.locator('.meet-vn').getAttribute('data-meet'), who);
    for (let i = 0; i < 60 && !await p.locator('[data-meet-pick]:visible').count(); i++) { await p.locator('.meet-vn .vn-next:visible').click({ force: true }); await p.waitForTimeout(40); }
    await shot('meet-pick', '.meet-vn'); assert.equal(await p.locator('[data-meet-pick]:visible').count(), 2);
    await p.locator('[data-meet-pick]').first().click();
    for (let i = 0; i < 60 && !await p.locator('[data-meet-end]:visible').count(); i++) { await p.locator('.meet-vn .vn-next:visible').click({ force: true }); await p.waitForTimeout(40); }
    await shot('meet-end', '.meet-vn'); await readMeet(p); await p.locator('.df-go:visible').first().waitFor();
    let s = await saved(p); assert.equal(s.phase, 'night'); assert.equal(s.teamOps.personal, s.day); assert.equal(s.processed.filter((x) => x === 'life/meet/' + s.day).length, 1);
    p = await open('used'); await p.locator('.df-go:visible').first().waitFor(); assert.equal(await p.locator('.meet-vn').count(), 0);
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('시계 판 화면 통과');
} finally { await browser?.close(); await server.close(); }
