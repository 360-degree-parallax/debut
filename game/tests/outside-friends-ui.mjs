// 팀 밖 사람과의 만남: 첫 만남의 상반신 · 좋아한다는 말의 답 · 만나는 사람이 있을 때의 답 · 약속한 날 · LINK 목록과 방의 얼굴. 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/outside-friends-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만 · SAVES=폴더 를 주면 직접 해 볼 저장 파일을 남김)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'friends');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  // 시험용 저장. 앞의 일을 겪은 기록만 적고 그날 밤의 장면은 게임이 고르게 둔다
  const saves = await make.evaluate(async () => {
    const { act, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { debuted } = await import('/src/dev/saves.ts');
    const { deliverEvents } = await import('/src/core/event-run.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { shareLink, meet } = await import('/src/core/outside.ts');
    const { note } = await import('/src/core/story-mark.ts');
    const { DB, write } = await import('/src/core/stat.ts');
    const base = debuted(), out = {};
    /** 앞의 일(id=답)을 겪은 것으로 적고, 그날 밤을 연다 */
    const night = (week, done, lover = 0) => {
      const s = structuredClone(base); s.day = s.company.debutDay + (week - 13) * 7; s.phase = 'night'; s.minute = 21 * 60; s.incidents = []; s.queue = []; s.running = null; s.pendingWeekly = null; ensureChat(s).threads = [];
      const today = s.day; s.day -= 7 * (done.length + 1);
      for (const id of Object.keys(DB.events)) if (!DB.events[id].bond || !['T05', 'T10', 'T12'].includes(DB.events[id].bond.who)) note(s, R, id); // 갈림길 장면은 지나간 것으로
      for (const x of done) { s.day += 7; const [ev, ans] = x.split('='), who = DB.events[ev].bond.who; if (ans) note(s, R, ev, ans); note(s, R, ev); meet(s, who).last = s.day; shareLink(s, who); }
      s.day = today;
      if (lover) write(s, R, 'team', 'v.lover', lover);
      for (let i = 0; i < 90; i++) { const x = tutPick(s, R, 'night'); if (!x || x.id.startsWith('e.')) break; act.tut.done(s, x.id); }
      return s;
    };
    const kw = ['e.kw1=card', 'e.kw2=own', 'e.kw3a=yes'], ed = ['e.ed1=card', 'e.ed2=free', 'e.ed3a=read'], met = ['e.ed1=no'];
    out.first = serialize(night(18, met));
    { const s = night(22, [...kw, ...met]); deliverEvents(s, R); for (let i = 0, x; i < 20 && (x = tutPick(s, R, 'night')); i++) { act.tut.start(s, x.id); note(s, R, x.id); delete s.story.runs[x.id]; } out.link = serialize(s); }
    out.ask = serialize(night(26, [...kw, 'e.kw4=go', 'e.kw5=give']));
    out.two = serialize(night(30, [...kw, 'e.kw4=go', 'e.kw5=give', 'e.kw6=same', 'e.kw7=go', ...ed, 'e.ed4=best', 'e.ed5=pick'], 5));
    out.roof = serialize(night(72, ['e.kw1=no', 'e.ed1=no', 'e.sb1=date', 'e.se1=rest', 'e.se3a=write', 'e.se4=got', 'e.se5=with', 'e.se6=same'], 12));
    return out;
  });
  await make.close();
  if (process.env.SAVES) { mkdirSync(process.env.SAVES, { recursive: true }); for (const [id, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, `friends-${id}.json`), v); }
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
    /** 화면 아래 대사 자리를 누른다 */
    const next = async (p) => { const v = p.page().viewportSize(); await p.page().mouse.click(v.width * .4, v.height * .72); await p.waitForTimeout(40); };
    const reach = async (p, id) => {
      const box = p.locator('.vn').first(); await box.waitFor(); await p.waitForTimeout(200);
      for (let i = 0; i < 60 && !await p.locator('.vn-choices').count(); i++) await next(p);
      await p.locator('.vn-choices').waitFor(); await shot(id, '.vn');
    };
    let p = await open('first');
    // 말하는 사람이 새 상반신으로 선다
    for (let i = 0; i < 20 && !await p.locator('.sl-fig.front > .sl-bust').count(); i++) await next(p);
    assert.match(await p.locator('.sl-fig.front > .sl-bust').first().getAttribute('style'), /roster\/pixel\/guest\/T05\.webp/); await shot('1-first', '.vn');
    await reach(p, '2-ask');
    // 고른 답 뒤에는 상대의 변화가 이름과 함께, 매니저 능력치는 대사의 「나」 옆에 보인다
    await p.locator('.vn-choices button').first().click(); await p.locator('.vn-gauge').waitFor(); assert.deepEqual(await p.locator('.vn-gauge h3').allInnerTexts(), ['강우']); assert.match(await p.locator('.sl-name .vg-me').innerText(), /\S/); await shot('2-gauge', '.vn');
    p = await open('ask'); await reach(p, '3-love'); assert.equal(await p.locator('.vn-choices .choice, .vn-choices .opt').count(), 3);
    p = await open('two'); await reach(p, '4-two');
    const labels = (await p.locator('.vn-choices').innerText()).replace(/\s+/g, ' '); assert.match(labels, /그 사람이랑 먼저 이야기/); assert.doesNotMatch(labels, /저도 좋아해요/);
    p = await open('roof'); await reach(p, '5-roof');
    p = await open('link'); for (let i = 0; i < 60 && await p.locator('.vn').count(); i++) { const c = p.locator('.vn .vn-choices button'); if (await c.count()) await c.last().click({ timeout: 2000 }).catch(() => {}); else await next(p); } // 그날 밤의 다른 장면을 먼저 읽는다
    await p.locator('.mtabs button', { hasText: 'LINK' }).first().click(); const row = p.locator('[data-room=T05], [data-contact=T05]').first(); await row.waitFor();
    await shot('6-list'); await row.click(); await p.getByText('밥 먹을 때는 조용할 것 같은데').first().waitFor(); await shot('7-room');
    assert.equal(await p.locator('.lkx-side .lkx-gauges').count(), 0, '팀의 관계 수치는 쓰지 않는다'); assert.equal(await p.locator('.lkx-side small').innerText(), '아는 사람');
    await p.locator('.pane-chat button', { hasText: '네 저 근처예요' }).click({ timeout: 30000 }); await p.getByText('고깃집인데 괜찮으시죠').first().waitFor(); await shot('8-reply');
    assert.ok(await p.locator('img[src*="portrait/T05"]').count(), 'LINK 얼굴');
  };
  const sizes = [...SIZES]; // 세 크기씩 동시에
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = sizes.shift());) { await size(x); console.log(x.join('×')); } }));
  assert.deepEqual(problems, []);
  console.log('팀 밖 사람과의 만남 화면 통과');
} finally { await browser?.close(); await server.close(); }
