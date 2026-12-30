// 고민 상담: 신호를 다 지나친 다음 날 상담 → 답 → 계약 조건 → 풀지 못한 일로 남음 → 새로 고쳐도 네 명. 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/crisis-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · SAVES=폴더 를 주면 직접 해 볼 저장 파일을 남김)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'crisis');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 날짜와 그 멤버의 상태만 맞추고, 신호와 상담은 실제 밤 규칙(exitNight)으로 만든다
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { exitNight } = await import('/src/core/exit.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const out = {};
    for (const id of ['T02', 'T20']) {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
      s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true };
      s.members.find((m) => m.id === id).state.motivation = 20; s.rel.mgr[id].rapport = 20; s.company.balance = 9000000;
      const t = structuredClone(s); let n = 0; while (!t.life?.exit) { exitNight(t, R); t.day++; if (++n > 60) throw new Error('상담이 열리지 않음'); }
      for (s.day = 29 - n; s.day < 29; s.day++) exitNight(s, R);
      if (s.life?.exit?.member !== id) throw new Error('상담 멤버 ' + id);
      ensureHand(s, R); s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const x = tutPick(s, R, 'morning'); if (!x) break; act.tut.done(s, x.id); }
      out[id] = serialize(s);
    }
    return out;
  });
  await make.close();
  if (process.env.SAVES) { mkdirSync(process.env.SAVES, { recursive: true }); for (const [id, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, `crisis-${id}.json`), v); }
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
      if (!e.offsetParent || !e.textContent.trim() || e.closest('.ex-sr')) continue;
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
    for (const id of ['T02', 'T20']) {
      const p = await open(id), box = p.locator('.life-exit');
      const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
      await box.waitFor(); await shot(id + '-1-talk', '.life-exit');
      assert.equal(await p.locator('.ex-drop').count(), 0, '출입증을 돌려주는 장면이 나옴');
      const money = (await saved()).company.balance;
      await box.locator('.ex-row', { hasText: '다들 힘들어' }).click();
      const done = p.locator('.life-ok'), later = box.locator('.ex-row', { hasText: '오늘은 여기까지 듣자' });
      await done.or(later).first().waitFor();
      assert.equal(await later.count(), 1, '이 저장에서는 말로 풀리지 않아야 함');
      await shot(id + '-2-terms', '.life-exit'); await later.dblclick();
      await done.waitFor(); await shot(id + '-3-rift', '.life-exit');
      assert.doesNotMatch(await box.innerText(), /떠나|떠났|그만두|탈퇴|붙잡/);
      await done.click(); await box.waitFor({ state: 'detached' });
      // 새로 고쳐도 네 명 · 같은 돈 · 풀지 못한 일 하나
      const now = await saved();
      assert.deepEqual([now.members.length, now.life.left.length, now.life.refill, now.company.balance, now.life.rifts.length, now.life.exit], [4, 0, false, money, 1, null]);
    }
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('고민 상담 화면 통과');
} finally { await browser?.close(); await server.close(); }
