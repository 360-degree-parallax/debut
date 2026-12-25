// DEC-269 ① 탭 이동: 칸 올라옴 · 메뉴 줄 미끄러짐. 움직임 줄이기면 바로, 새로 누르면 끊김, 느린 기기에서 멈춤 재기.
// node tests/tab-move.mjs   (SHOT=폴더, SIZES, PORT, VITE_CACHE, CPU=4)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
const sizes = (process.env.SIZES ?? '993x459,720x406,844x390,1363x768').split(',');
const CPU = Number(process.env.CPU ?? 4);
const server = await createServer({ cacheDir: process.env.VITE_CACHE, server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5198) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  for (const size of sizes) {
    const [width, height] = size.split('x').map(Number);
    for (const motion of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: motion });
      const p = await ctx.newPage();
      p.setDefaultTimeout(90000);
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url, { timeout: 120000 });
      await p.locator('.start-photo').first().waitFor({ timeout: 120000 });
      const save = await p.evaluate(async () => {
        const { act, newStoryGame, R } = await import('/src/game.ts');
        const { ensureHand } = await import('/src/core/hand.ts');
        const { serialize } = await import('/src/core/save.ts');
        const s = newStoryGame(3);
        act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
        s.day = 9; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
        const flags = (s.opening.t4.flags ??= {}); flags['main:w12'] = '1'; flags['answer:seat'] = '1';
        return serialize(s);
      });
      await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
      await p.goto(url, { timeout: 120000 });
      await p.locator('nav.mtabs button.on').waitFor();
      await p.waitForTimeout(1500);
      const open = await p.locator('nav.mtabs button[data-tab]:not([disabled])').evaluateAll((els) => els.map((e) => e.dataset.tab).filter((t) => t !== 'store'));
      assert.ok(open.length >= 3, `열린 탭 ${open}`);
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
      await p.evaluate(() => {
        window.__long = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
      });
      // tab-move.ts가 거는 움직임(translate · opacity 키프레임)만 셈
      const running = () => p.evaluate(() => document.getAnimations().filter((a) => !('animationName' in a) && !('transitionProperty' in a) && a.effect.getKeyframes().some((k) => 'translate' in k || 'opacity' in k)).length);
      const order = [...open.filter((t) => t !== 'today'), 'today'];
      const measure = async (t) => {
        await p.evaluate(() => { window.__long.length = 0; });
        await p.locator(`nav.mtabs button[data-tab="${t}"]`).click();
        await p.waitForTimeout(1200);
        assert.equal(await p.locator('nav.mtabs button.on').getAttribute('data-tab'), t);
        assert.equal(await running(), 0, '끝난 뒤 남지 않음');
        return p.evaluate(() => window.__long.slice());
      };
      // 첫 방문(화면을 처음 그림)과 다시 방문을 따로 잼
      const first = [], again = [];
      for (const t of order) first.push([t, await measure(t)]);
      for (const t of order) again.push([t, await measure(t)]);
      console.log(size, motion, `CPU x${CPU}`, '첫 방문', JSON.stringify(first), '다시', JSON.stringify(again));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      if (motion === 'reduce') {
        await p.locator(`nav.mtabs button[data-tab="${order[0]}"]`).click();
        assert.equal(await running(), 0, '움직임 줄이기면 옮김 없음');
      } else {
        // 새로 누르면 바로 끊기고 마지막 것이 열림
        await p.evaluate((ids) => { for (const t of ids) document.querySelector(`nav.mtabs button[data-tab="${t}"]`).click(); }, [order[0], order[1]]);
        await p.waitForTimeout(800);
        assert.equal(await p.locator('nav.mtabs button.on').getAttribute('data-tab'), order[1]);
        // 옮기는 중에도 화면 속 누름이 그대로 닿음
        await p.locator(`nav.mtabs button[data-tab="today"]`).click();
        await p.waitForTimeout(600);
        await p.locator(`nav.mtabs button[data-tab="${order[0]}"]`).click();
        await p.waitForTimeout(30);
        const hit = await p.evaluate(() => {
          const moving = document.getAnimations().some((a) => a.playState === 'running' && !('animationName' in a));
          const b = [...document.querySelectorAll('main.tabbed button:not([disabled])')].find((e) => e.getClientRects().length && e.getBoundingClientRect().height > 20);
          if (!b) return { moving, found: false };
          const r = b.getBoundingClientRect();
          const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { moving, found: true, ok: b.contains(at), at: at?.tagName + '.' + at?.className };
        });
        assert.ok(!hit.found || hit.ok, '옮기는 중에도 누름이 닿음');
        if (process.env.DUMP) for (const t of order) {
          await p.locator(`nav.mtabs button[data-tab="${t}"]`).click();
          await p.waitForTimeout(600);
          console.log(t, await p.evaluate(() => {
            const walk = (e, d) => d > 4 ? '' : [...e.children].filter((c) => c.getClientRects().length).map((c) => { const r = c.getBoundingClientRect(); return `\n${'  '.repeat(d)}${c.tagName}.${c.className} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}` + walk(c, d + 1); }).slice(0, 8).join('');
            return walk(document.querySelector('main.tabbed'), 0);
          }));
        }
        console.log(size, '옮기는 중 누름', JSON.stringify(hit));
        await p.waitForTimeout(800);
        if (SHOT) {
          // 확정 gif와 나란히 볼 연속 장면: 애니메이션을 느리게 해서 6장
          await p.locator(`nav.mtabs button[data-tab="today"]`).click();
          await p.waitForTimeout(900);
          await cdp.send('Animation.enable');
          await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.04 });
          await p.screenshot({ path: `${SHOT}/tab-${width}-0.png` });
          await p.locator(`nav.mtabs button[data-tab="chat"]`).click();
          const t0 = Date.now();
          for (let i = 1, at = 40; i <= 5; i++, at = [40, 80, 130, 190, 320][i - 1]) {
            await p.waitForTimeout(Math.max(0, at / 0.04 - (Date.now() - t0)));
            await p.screenshot({ path: `${SHOT}/tab-${width}-${i}.png` });
          }
          await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
        }
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  }
  console.log('tab-move 통과');
} finally {
  await browser?.close();
  await server.close();
}
