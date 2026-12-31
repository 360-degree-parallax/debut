// 멤버 사이와 맞는 연습(5단계): 관계 지도의 갈등 한 쌍과, 활동 이력에 보이는 맞는 연습. 가로 화면 여섯 크기.
// node tests/pair-fit-ui.mjs   (SHOT=폴더, PORT)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5243) }, logLevel: 'error' });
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
      s.rel.pairs['T01|T03'].crack = 60; book(s).numbers.observeT01 = 1;
      const ch = ensureChat(s); ch.day = s.day; ch.threads = []; ch.call = null;
      for (const m of s.members) m.state.stamina = 80;
      return serialize(s);
    });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url); await p.locator('.night-moon').waitFor().catch(async (e) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/fail.png` }); throw e; });
    const tab = async (name) => { await p.locator('.mtabs button').filter({ hasText: 'TEAM' }).first().click(); await p.locator('.pane-me .nb-tabs button').filter({ hasText: name }).first().click(); };
    await tab('관계');
    const worry = p.locator('.t1-photo', { hasText: '승재' }).filter({ hasText: '함께하면 성장 -15%' });
    await worry.waitFor(); assert.equal(await p.locator('.t1-relside h3', { hasText: '지금 걱정되는 사이' }).count(), 1, at);
    assert.equal(await worry.locator('small').evaluate((e) => getComputedStyle(e).color), 'rgb(255, 179, 179)', at);
    const chip = p.locator('.t1-stage[data-rift]'); assert.equal(await chip.count(), 1, at);
    // 갈등 칩은 다른 누르는 것에 가리지 않는다
    assert.ok(await chip.evaluate((e) => { const b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e.contains(hit); }), at + ' 갈등 칩 가려짐');
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/pair-${at}-rel.png` });
    assert.deepEqual(await fits(p, '.t1-relside'), [], at);
    await worry.click(); await p.locator('.t1-pair').waitFor();
    await tab('멤버');
    await p.locator('.tm2-faces button[data-member=T01]').click(); await p.locator('[data-team-profile]').click();
    assert.match(await p.locator('[data-fit]').innerText(), /혼자 하는 연습이 잘 맞아요\s*성장 \+8% · 체력 소모 -20%/, at);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/pair-${at}-fit.png` });
    assert.deepEqual(await fits(p, '.qp-log'), [], at);
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '통과');
  }
} finally { await browser?.close(); await server.close(); }
