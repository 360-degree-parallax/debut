// 약속 · 비밀 · 지난 일 LINK: 밤에 온 연락 → 답 → 만난 뒤 지문까지. 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/together-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · SAVES=폴더 를 주면 직접 해 볼 저장 파일을 남김)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'together');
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
    const save = await import('/src/core/save.ts');
    const { pulseLinkLife } = await import('/src/core/link-life.ts');
    const { lifeNight, chooseLife } = await import('/src/core/life/index.ts');
    const { book } = await import('/src/core/life/shared.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    // 여기서는 LINK만 봄. 저절로 생기는 저녁 만남(DEC-488)은 이미 지난 밤으로 둠
    const serialize = (s) => { book(s).numbers.dropDay = s.day; return save.serialize(s); };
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
    const out = {};
    { const s = night(28); book(s).numbers.dueT01 = 29; out.due = send(s, 'T01', 'ask:due'); }
    { const s = night(28); chooseLife(s, 'T20', 'promise', R); chooseLife(s, 'T20', 'keep', R); s.day = 34; s.checkpoint.day = 60; for (const m of s.members) m.state.stamina = 80; book(s).memos = []; s.chat.life.pushDay = undefined; out.boss = send(s, 'ceo', 'ask:boss'); }
    { const s = night(28); s.checkpoint.day = 200; const b = book(s); b.numbers.dueT02 = 30; s.day = 30; lifeNight(s, R); s.day = 34; for (const m of s.members) m.state.stamina = 80; out.broken = send(s, 'T02', 'memo:quiet'); }
    { const s = night(28); s.checkpoint.day = 200; for (const m of s.members) { m.state.stamina = 80; s.rel.mgr[m.id].rapport = m.id === 'T03' ? 60 : 0; } out.meet = send(s, 'T03', 'meet:away'); }
    { const s = night(28); s.checkpoint.day = 200; for (const m of s.members) m.state.stamina = 80; out.visit = serialize(s); }
    { const s = night(28); s.checkpoint.day = 200; for (const m of s.members) m.state.stamina = 80; book(s).text.visitDaysT01 = '24,25'; out.often = serialize(s); }
    return out;
  });
  await make.close();
  if (process.env.SAVES) { mkdirSync(process.env.SAVES, { recursive: true }); for (const [id, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, `together-${id}.json`), v); }
  const SIZES = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  // 글이 잘리거나 화면 밖으로 나가지 않고, 누르는 것은 44px(게임 안 좌표) 이상이고, 서로 겹치지 않음
  const measure = (p, sel) => p.evaluate((sel) => {
    const root = document.querySelector(sel); if (!root) return ['없음 ' + sel];
    const out = [], box = (e) => e.getBoundingClientRect(), k = box(root).width / root.offsetWidth || 1;
    const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 24);
    const buttons = [...root.querySelectorAll('button')].filter((e) => e.offsetParent && !e.closest('details:not([open])') && !/메시지에 반응/.test(e.getAttribute('aria-label') ?? ''));
    for (const e of buttons) {
      const r = box(e);
      if (r.width / k < 43.5 || r.height / k < 43.5) out.push(`작음 ${name(e)} ${(r.width / k).toFixed(0)}×${(r.height / k).toFixed(0)}`);
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('밖 ' + name(e));
      for (const f of buttons) if (e !== f && !e.matches('.md-visit') && !f.matches('.md-visit') && !e.contains(f) && !f.contains(e) && e.compareDocumentPosition(f) & 4) {
        const q = box(f); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`겹침 ${name(e)} / ${name(f)}`);
      }
    }
    for (const e of root.querySelectorAll('p,b,small,span,h2,li')) {
      if (!e.offsetParent || !e.textContent.trim() || e.closest('.ex-sr') || /^((오늘|어제)? ?\d+:\d+|입력 중…)$/.test(e.textContent.trim())) continue; // 시각과 입력 중 표시는 LINK 방의 원래 크기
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
    const shot = async (name, sel) => {
      await p.evaluate(() => document.fonts.ready.then(() => true)); await page.waitForTimeout(300);
      if (dir) await page.screenshot({ path: join(dir, `${name}-${tag}.png`), animations: 'disabled' });
      if (sel) for (const x of await measure(p, sel)) problems.push(`${tag} ${name}: ${x}`);
    };
    try { await flow({ open, shot }); await meetFlow({ open, shot }); } catch (e) { if (dir && page) await page.screenshot({ path: join(dir, `fail-${tag}.png`) }); throw e; }
    for (const e of errors) problems.push(`${tag} 오류 ${e}`);
    await ctx?.close();
  };
  const flow = async ({ open, shot }) => {
    for (const [key, room, pick, want] of [['due', '승재', '지금 갈게.', 'keep'], ['boss', '대표', '본인이 말씀드릴 때까지 기다려 주세요.', 'hold'], ['broken', '태건', '', 'yes']]) {
      const p = await open(key), saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
      const t0 = (await saved()).chat.threads.at(-1);
      await p.locator('.mtabs button', { hasText: 'LINK' }).first().click();
      await p.locator('.lkx').first().waitFor();
      await p.locator('.lkx button', { hasText: room }).first().click();
      const opts = p.locator('.lkx-answer-row .lk-chip').filter({ visible: true });
      await opts.first().waitFor();
      const widths = await opts.evaluateAll((xs) => xs.map((x) => Math.round(x.getBoundingClientRect().width)));
      assert.ok(Math.max(...widths) - Math.min(...widths) <= 1, '선택지 길이가 다름 ' + widths); await shot(key + '-1', '.lkx');
      await (pick ? opts.filter({ hasText: pick }) : opts).first().click();
      await p.waitForFunction((id) => JSON.parse(localStorage.getItem('debut-save')).chat.threads.find((t) => t.id === id)?.status === 'done', t0.id);
      const t = (await saved()).chat.threads.find((x) => x.id === t0.id);
      assert.ok(t.chosen[0].endsWith(want), t.chosen[0]);
      if (key === 'due') await p.locator('.chat-note.met').first().waitFor();
      await p.waitForFunction(() => !/입력 중/.test(document.querySelector('.lkx').textContent), null, { timeout: 30000 }); await shot(key + '-2', '.lkx');
    }
  };
  // 3단계: 먼저 청한 만남에 답하기 → 저녁에 찾아가기 → 그 자리의 두 말 → 자주 만난 뒤
  const meetFlow = async ({ open, shot }) => {
    const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
    const enter = async (p, name) => {
      await p.locator('.mtabs button', { hasText: 'LINK' }).first().click();
      await p.locator('.lkx button', { hasText: name }).first().click();
      await p.locator('.lkx-room').first().waitFor();
    };
    const calm = (p) => p.waitForFunction(() => !/입력 중/.test(document.querySelector('.lkx').textContent), null, { timeout: 30000 });
    let p = await open('meet'); await enter(p, '도하');
    const opts = p.locator('.lkx-answer-row .lk-chip').filter({ visible: true });
    await opts.nth(2).waitFor(); await shot('meet-1', '.lkx');
    await opts.first().click(); await p.locator('.chat-note.met').first().waitFor(); await calm(p); await shot('meet-2', '.lkx');
    let s = await saved(p); assert.equal(s.teamOps.personal, s.day); assert.equal(s.teamOps.invite, undefined);
    p = await open('visit'); await enter(p, '승재');
    await p.locator('[data-lk-first]').click(); const go = p.locator('[data-visit]'); await go.waitFor(); await shot('visit-1', '.fp');
    await go.click(); const two = p.locator('.lkx-answer-row .lk-chip').filter({ visible: true });
    await two.nth(1).waitFor(); await calm(p); await shot('visit-2', '.lkx');
    await two.nth(1).click(); await p.waitForFunction(() => JSON.parse(localStorage.getItem('debut-save')).teamOps.text.placeNext); await calm(p); await shot('visit-3', '.lkx');
    s = await saved(p); assert.equal(s.processed.filter((x) => x === 'life/meet/' + s.day).length, 1);
    p = await open('often'); await enter(p, '승재'); await p.locator('[data-lk-first]').click(); await p.locator('[data-visit]').waitFor(); await shot('visit-often', '.fp');
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('약속과 비밀 화면 통과');
} finally { await browser?.close(); await server.close(); }
