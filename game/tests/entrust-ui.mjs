// 「할 일과 기록」의 맡긴 일: 팬레터와 일반 게시물을 따로 맡기고, 묶어서 처리한 일을 본다. 저녁을 쓰지 않는다. 가로 화면 여섯 크기.
// node tests/entrust-ui.mjs   (SHOT=폴더, PORT)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5241) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  let save;
  // 보이는 단추는 44px 가까이, 화면 안에, 다른 것에 가리지 않게. 글은 잘리지 않게
  const fits = (p, sel) => p.evaluate((q) => {
    const out = [], root = document.querySelector(q);
    for (const e of root.querySelectorAll('button')) {
      const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const x = b.x + b.width / 2, y = b.y + b.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      if (b.height < 43 || b.width < 43) out.push(`${e.textContent} ${Math.round(b.width)}×${Math.round(b.height)}`);
      if (e.scrollWidth > e.clientWidth + 1) out.push('넘침 ' + e.textContent);
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로 넘침');
    return out;
  }, sel);
  for (const [width, height] of [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]]) {
    const at = `${width}x${height}`, ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(30000); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url); await p.locator('.start-photo').first().waitFor();
    save ??= await p.evaluate(async () => {
      const { act, newStoryGame, R } = await import('/src/game.ts');
      const { serialize } = await import('/src/core/save.ts'), { ensureChat } = await import('/src/core/chat.ts');
      const { book } = await import('/src/core/life/shared.ts');
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = 72; s.minute = 1140; s.phase = 'night'; for (const r of Object.values(s.rel.mgr)) r.sharedLast = 71; // 어제 만나 저녁 만남이 저절로 생기지 않는 밤
      book(s).work = [{ day: 71, kind: 'bundle', id: 'late_night', n: 2 }, { day: 65, kind: 'letter', n: 10 }];
      const ch = ensureChat(s); ch.day = s.day; ch.threads = []; ch.call = null;
      for (const m of s.members) m.state.stamina = 80;
      return serialize(s);
    });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url); await p.locator('.night-moon').waitFor().catch(async (e) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/fail.png` }); throw e; });
    await p.locator('.mtabs button').filter({ hasText: 'TEAM' }).first().click();
    await p.locator('.pane-me .nb-tabs button').filter({ hasText: '멤버' }).first().click();
    await p.locator('[data-team-goal]').click(); await p.locator('[data-plan-log]').click();
    await p.locator('.qp-work .nb-seg button').filter({ hasText: '맡긴 일' }).click();
    const sw = (k) => p.locator(`[data-entrust=${k}]`);
    await sw('letters').waitFor();
    assert.equal(await sw('letters').getAttribute('aria-checked'), 'false', at);
    await sw('letters').click();
    await p.waitForFunction(() => document.querySelector('[data-entrust=letters]')?.getAttribute('aria-checked') === 'true');
    assert.equal(await sw('posts').getAttribute('aria-checked'), 'false', at + ' 따로 켜짐');
    assert.match(await p.locator('.qp-entrust').innerText(), /늦은 밤 안부 2건[\s\S]*팬레터 10통/, at);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/entrust-${at}.png` });
    assert.deepEqual(await fits(p, '.qp-work'), [], at);
    await p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.teamOps.numbers['auto-letters'] === 1 && !s.teamOps.numbers['auto-posts'] && s.teamOps.personal === undefined; });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '통과');
  }
} finally { await browser?.close(); await server.close(); }
