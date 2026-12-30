// 네 칸 주말(DEC-465 · DEC-467): 토 · 일에 갈 곳 고르기 → 일요일에 마주친 멤버 → 일요일 저녁 네 칸 → 월요일. 가로 여섯 크기에서 겹침 · 누르는 크기 · 글 크기를 본다.
// 실행(game/에서): node tests/weekend-four-ui.mjs   (LAYOUT_SHOTS=폴더 = 화면 남김 · SIZE=720x406 = 그 크기만 · SAVES=폴더 = 직접 해 볼 저장)
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const FREE = '.trip-board', next = '.wk-vn .vn-next:visible';
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'weekend-four');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { book } = await import('/src/core/life/shared.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const DAY = 33;
    const at = (day) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = day; s.hand = null; s.phase = 'morning'; s.minute = R.dayStartMinute; s.mode = 'active'; s.queue = []; s.running = null; s.incidents = [];
      s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true }; s.checkpoint.day = 300;
      ensureChat(s).life = { used: [], invitation: 'accepted' }; s.chat.threads = [];
      for (let i = 0; i < 40; i++) { const x = tutPick(s, R, 'morning'); if (!x) break; act.tut.done(s, x.id); }
      for (const m of s.members) { m.state.stamina = 70; m.state.mental = 70; m.state.motivation = 50; }
      return s;
    };
    const busy = at(DAY), booked = { card: { uid: 'x', task: 'train_team4', approach: null, members: ['T20'], kind: 'urgent', expires: 190 }, approach: 'order', day: DAY };
    busy.urgentBooked = [booked]; busy.members[1].state.stamina = 20; Object.assign(book(busy).numbers, { dueT01: DAY, byLinkT01: 1 });
    book(busy).text.visitDaysT03 = [1, 2, 3, 4].map((n) => DAY - n).join(',');
    return { plain: serialize(at(DAY)), quiet: serialize(at(DAY + 7)), busy: serialize(busy) };
  });
  await make.close();
  if (process.env.SAVES) for (const [k, v] of Object.entries(saves)) writeFileSync(join(process.env.SAVES, 'weekend-four-' + k + '.json'), v);

  const sizes = [[568, 320], [720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(`${w}x${h}`));
  // 글끼리 · 글과 단추가 겹치지 않고, 단추는 44px 이상, 글은 13px 이상이며 화면 안에 있다
  const check = (page, at) => page.evaluate(() => {
    const root = document.querySelector('.wf4'), R = root.getBoundingClientRect(), bad = [];
    const scale = root.offsetWidth ? R.width / root.offsetWidth : 1;
    const items = [...root.querySelectorAll('.wf4-text,.wf4-top h2,.wf4-top p,.wf4-go,.wf4-menu')].map((e) => {
      const r = document.createRange(); r.selectNodeContents(e);
      const b = e.matches('button') ? e.getBoundingClientRect() : r.getBoundingClientRect();
      return { e, n: e.className || e.tagName, l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width };
    }).filter((x) => x.w);
    for (const x of items) if (x.l < R.left - 1 || x.r > R.right + 1 || x.t < R.top - 1 || x.b > R.bottom + 1) bad.push('밖: ' + x.n + ' ' + x.e.textContent.slice(0, 20));
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j], w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w > 1 && h > 1) bad.push('겹침: ' + a.e.textContent.slice(0, 14) + ' / ' + b.e.textContent.slice(0, 14));
    }
    for (const b of root.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.height / scale < 43.5 || r.width / scale < 43.5) bad.push('작은 단추: ' + b.textContent.slice(0, 14)); }
    for (const e of root.querySelectorAll('.wf4-text *,.wf4-top *,button')) if (e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) bad.push('작은 글: ' + e.textContent.slice(0, 14));
    // 그림이 칸을 다 채움(빈 칸 · 옆으로 모자란 그림)
    for (const p of root.querySelectorAll('.wf4-panel')) { const a = p.querySelector('.wf4-art').getBoundingClientRect(), q = p.getBoundingClientRect(); if (a.left > q.left + 1 || a.right < q.right - 1 || a.height < q.height - 1) bad.push('빈 그림: ' + p.dataset.member); }
    // 다른 화면이 단추를 가리지 않음
    for (const b of root.querySelectorAll('.wf4-go')) { const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!b.contains(hit)) bad.push('가려짐: ' + b.textContent + ' ← ' + hit?.className); }
    return bad;
  }).then((bad) => assert.deepEqual(bad, [], at));
  await Promise.all(sizes.map(async ([w, h]) => {
    const at = `${w}x${h}`;
    const load = async (save) => {
      const own = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: dir ? 2 : 1, ...(h <= 430 ? { hasTouch: true, isMobile: true } : {}) });
      await own.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, save);
      const tab = await own.newPage(), errors = []; tab.setDefaultTimeout(15000);
      tab.on('pageerror', (e) => errors.push(String(e)));
      await tab.goto(base + '?freeze', { timeout: 60000 });
      await tab.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .trip-board'), null, { timeout: 40000 });
      // 작은 화면은 안쪽 창에 그린다
      const page = await tab.locator('iframe[title=DEBUT]').count() ? tab.frames().find((x) => x.url().includes('gameViewport')) : tab.mainFrame();
      await page.locator(FREE).waitFor().catch(async (e) => { if (dir) await tab.screenshot({ path: join(dir, `fail-${at}.png`) }); throw e; });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      return { page, tab, errors };
    };
    const shot = async (page, name) => { await page.waitForTimeout(350); if (dir) await page.page().screenshot({ path: join(dir, `${at}-${name}.png`) }); if (await page.locator('.wf4').count()) await check(page, `${at} ${name}`); else await free(page, `${at} ${name}`); };
    // 갈 곳 고르기 · 만남 장면: 단추가 화면 안에 있고 44px 이상
    const free = (page, name) => page.evaluate(() => {
      const root = document.querySelector('.trip-board, .wk-vn'), k = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
      return [...root.querySelectorAll('button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').flatMap((b) => { const r = b.getBoundingClientRect(), n = b.textContent.trim().slice(0, 14);
        return [...(r.width / k < 43.5 || r.height / k < 43.5 ? ['작은 단추: ' + n + ' ' + Math.round(r.width / k) + 'x' + Math.round(r.height / k)] : []), ...(r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ? ['밖: ' + n] : [])]; });
    }).then((bad) => assert.deepEqual(bad, [], name));
    const read = async (page, sel) => { for (let i = 0; i < 80 && !await page.locator(sel + ':visible').count(); i++) { await page.locator(next).click({ force: true }); await page.waitForTimeout(40); } };
    const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('debut-save')));
    // 토요일: 갈 곳을 고르면 원래 있던 주말 사건
    const saturday = async (page) => {
      assert.equal(await page.locator(FREE).getAttribute('data-weekend'), 'free-sat'); assert.equal(await page.locator('.wf4').count(), 0, '토요일에는 네 칸이 없음');
      await page.locator('[data-free-go]').click(); await page.locator('[data-weekend=event]').waitFor();
      await read(page, '.wkr-answer, .wkr-go'); if (await page.locator('.wkr-answer:visible').count()) await page.locator('.wkr-answer').first().click();
      await read(page, '.wkr-go'); await page.locator('.wkr-go').click(); await page.locator('[data-weekend=free-sun]').waitFor();
    };
    const monday = async (page) => { await page.locator('.wf4-monday').click(); await page.locator('.wf4').waitFor({ state: 'detached' }); };
    {
      const { page, tab, errors } = await load(saves.plain);
      await shot(page, '1-토요일');
      for (const b of await page.locator('[data-place]').all()) { await b.click(); await free(page, at + ' 장소'); }
      await page.locator('[data-place]').first().click(); await saturday(page); await shot(page, '2-일요일');
      const day = (await saved(page)).day;
      await page.locator('[data-place=out-1]').click(); await page.locator('[data-free-go]').click();
      const meet = page.locator('.meet-vn[data-meet-kind=sunday]'); await meet.waitFor(); await shot(page, '3-마주침');
      const id = await meet.getAttribute('data-meet');
      await read(page, '[data-meet-end]'); await shot(page, '3-마주침-끝'); await page.locator('[data-meet-end]').click();
      await page.locator('.wf4[data-weekend=four-night]').waitFor(); await shot(page, '4-일요일-저녁');
      assert.equal(await page.locator('.wf4-panel').count(), 4); assert.equal(await page.locator('.wf4-panel.on').getAttribute('data-member'), id);
      await page.locator('.wf4-menu').click(); await page.locator('.scene-pause').waitFor(); await tab.keyboard.press('Escape'); await page.locator('.scene-pause').waitFor({ state: 'detached' });
      const s = await saved(page); assert.equal(s.processed.filter((x) => x === 'life/weekend/' + day || x === 'life/meet/' + day).length, new Set(s.processed.filter((x) => x === 'life/weekend/' + day || x === 'life/meet/' + day)).size);
      await monday(page);
      assert.deepEqual(errors, [], at); await tab.context().close();
    }
    {
      // 마주치지 않는 주: 쉬어도 일요일 저녁에는 네 칸
      const { page, tab, errors } = await load(saves.quiet);
      await page.locator('[data-place=free]').click(); await page.locator('[data-free-go]').click(); await page.locator('[data-weekend=free-sun]').waitFor();
      await page.locator('[data-place=free]').click(); await page.locator('[data-free-go]').click();
      await page.locator('.wf4[data-weekend=four-night]').waitFor(); await shot(page, '5-마주치지-않은-저녁'); await monday(page);
      assert.deepEqual(errors, [], at); await tab.context().close();
    }
    {
      // 일정이 잡힌 멤버 · 지친 멤버 · 약속한 멤버: 일요일에 약속한 멤버와 마주침
      const { page, tab, errors } = await load(saves.busy);
      await page.locator('[data-place=free]').click(); await page.locator('[data-free-go]').click(); await page.locator('[data-weekend=free-sun]').waitFor();
      await page.locator('[data-free-go]').click();
      const meet = page.locator('.meet-vn'); await meet.waitFor(); assert.equal(await meet.getAttribute('data-meet'), 'T01', '약속한 멤버가 먼저');
      await read(page, '[data-meet-end]'); await page.locator('[data-meet-end]').click();
      await page.locator('.wf4[data-weekend=four-night]').waitFor(); await shot(page, '6-약속-지킨-저녁');
      assert.deepEqual(errors, [], at); await tab.context().close();
    }
  }));
  console.log('네 칸 주말 통과: ' + sizes.map((x) => x.join('x')).join(' · '));
} finally { await browser?.close(); await server.close(); }
