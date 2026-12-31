// 녹음 · 안무를 마친 밤: 장면 → 답 → 대답 중 새로 고침 → 닫기. 체력 · 의욕 · 돈이 그대로인지. 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/album-take-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · SAVES=폴더 를 주면 직접 해 볼 저장 파일을 남김)
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'take');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 컴백 회의를 거쳐 준비 주의 날짜로 맞추고, 녹음 · 안무는 실제 업무 처리(completeOrder)로 끝낸다
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureActivity, prepTaskOn } = await import('/src/core/activity.ts');
    const { setAim } = await import('/src/core/album-aim.ts');
    const { closeMeeting, decideConcept, meetingBudget, openConceptMeeting, pickCenter, pickTitle } = await import('/src/core/concept.ts');
    const { completeOrder } = await import('/src/core/day.ts');
    const { modeOn } = await import('/src/core/calendar.ts');
    const { draft } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { registerRelease } = await import('/src/core/album-shelf.ts');
    const { pickTake, endTake } = await import('/src/core/album-take.ts');
    const { blankRole, ensureTeam, PART_AXES } = await import('/src/core/team.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { book } = await import('/src/core/life/shared.ts');
    const C = 217, out = {};
    // 그날 밤의 다른 이야기를 끝까지 읽는다. 답을 골라야 끝나는 장면은 첫 답으로
    const readNight = (s) => {
      for (let i = 0; i < 200; i++) { const x = tutPick(s, R, 'night'); if (!x) return; if (x.fresh) act.tut.start(s, x.id); else if (x.choice && !x.choice.picked) act.tut.choose(s, x.id, x.choice.options[0].id); else act.tut.done(s, x.id); }
      throw new Error('밤 이야기가 끝나지 않음 ' + tutPick(s, R, 'night')?.id);
    };
    const make = (kind, pair, center) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.hand = null; s.queue = []; s.running = null; s.firstWeek08 = { personal: [], free: true }; s.checkpoint.done = true;
      s.calendar = { comebacks: [C], day0Weekday: 0 }; s.company.debutDay = 83; s.company.balance = 3e7; s.day = C - 42; s.mode = modeOn(s.day, s.calendar, R); s.studio = draft(s, R); { const t = ensureTeam(s); s.members.forEach((m, i) => { t.roles[m.id] = { ...blankRole(), center: !i, leader: i === 1 }; for (const ax of PART_AXES) t.roles[m.id].parts[ax] = m.id === 'T20' ? '메인' : m.id === 'T02' ? '리드' : '서브'; }); t.set = true; }
      openConceptMeeting(s, R); setAim(s, { kind: 'pair', who: pair }, R); pickCenter(s, center, null, R); decideConcept(s, 'ceo', null, R); meetingBudget(s, 'basic', R); pickTitle(s, 'mass', R); closeMeeting(s); if (s.team.meeting && s.team.meeting.step !== 'done') throw new Error('회의가 끝나지 않음'); ensureActivity(s, R, F);
      const task = 'act_prep_' + kind; while (prepTaskOn(s, R, s.day) !== task) if (++s.day >= C) throw new Error('잡힌 날이 없음 ' + task);
      s.minute = 18 * 60; completeOrder(s, { uid: 'x', task, approach: 'go', members: [], minutes: 240 }, R);
      s.phase = 'night'; s.minute = 21 * 60; s.incidents = []; ensureChat(s).threads = [];
      readNight(s);
      return s;
    };
    out.rec = serialize(make('record', ['T20', 'T02'], 'T01'));
    out.dance = serialize(make('dance', ['T20', 'T02'], 'T01'));
    { const s = make('record', ['T20', 'T02'], 'T01'); pickTake(s, R, 'join'); endTake(s); s.day = s.teasers[C].items.find((x) => x.step === 'teaser').day - 2; readNight(s); book(s).numbers.dropDay = s.day; out.done = serialize(s); s.day = C; registerRelease(s, 1, C, R); readNight(s); book(s).numbers.dropDay = s.day; out.shelf = serialize(s); }
    return out;
  });
  await make.close();
  if (process.env.SAVES) { mkdirSync(process.env.SAVES, { recursive: true }); for (const [id, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, `take-${id}.json`), v); }
  const SIZES = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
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
      if (!e.offsetParent || !e.textContent.trim() || e.clientWidth <= 1 || e.closest('.ex-sr, .sl-controls, .vn-next')) continue; // 읽어 주기용 숨은 글 · 모든 이야기 화면이 같이 쓰는 단추 줄은 뺀다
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
    for (const [key, place, pick, name] of [['rec', '녹음실', 'join', '숨소리'], ['dance', '연습실', 'four', '넷']]) {
      let p = await open(key), box = p.locator('.meet-vn[data-meet-kind=take]');
      const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
      const last = async () => { for (let i = 0; i < 30 && !await box.locator('.vn-choices').count(); i++) await box.locator('.vn-skip, .vn-stage').first().click({ position: { x: 20, y: 20 } }).catch(() => {}); await box.locator('.vn-choices').waitFor(); };
      await box.waitFor(); assert.equal(await box.getAttribute('data-place'), place); await shot(key + '-1-first', '.meet-vn'); const was = await saved();
      await last(); assert.equal(await box.locator('[data-meet-pick]').count(), 3); await shot(key + '-2-ask', '.meet-vn');
      await box.locator(`[data-meet-pick=${pick}]`).click(); await last(); await shot(key + '-3-reply', '.meet-vn');
      await p.page().reload(); await p.page().waitForTimeout(500);
      p = await p.page().locator('iframe[title=DEBUT]').count() ? p.page().frames().find((f) => f.url().includes('gameViewport')) : p.page().mainFrame(); box = p.locator('.meet-vn[data-meet-kind=take]');
      await box.waitFor(); await last(); await box.locator('[data-meet-end]').click(); await box.waitFor({ state: 'detached' });
      const now = await saved(), take = now.producing[217].takes[key];
      assert.deepEqual([take.pick, take.read, now.company.balance, now.members.map((m) => m.state)], [pick, true, was.company.balance, was.members.map((m) => m.state)], name);
    }
    { // 티저 고르기와 음반 기록에서 다시 보인다. 발매 날에는 게임이 티저를 실제로 내보낸다
      let p = await open('done'); await p.locator('[data-night-item=scene]').click(); const row = p.locator('.aa-home [data-take=rec]'); await row.waitFor();
      assert.match(await row.innerText(), /진태건이 안준희의 숨소리부터/); await shot('teaser', '.aa-home');
      p = await open('shelf'); await p.locator('.mtabs button', { hasText: 'TEAM' }).click(); await p.locator('.pane-me [role=tab]', { hasText: '지나온 길' }).click(); await p.locator('[data-team-works]').click(); await p.getByText('눌러서 판 보러 가기').click(); await p.locator('[data-rk-open=tracks]').click();
      const line = p.locator('[data-rk-take=rec]'); await line.scrollIntoViewIfNeeded(); assert.match(await line.innerText(), /^녹음　진태건이 안준희의 숨소리부터 겹쳐 들어가요\s+영상 티저로 나감$/); await shot('shelf');
    }
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('녹음 · 안무 채택 화면 통과');
} finally { await browser?.close(); await server.close(); }
