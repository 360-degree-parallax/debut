// DEC-269 ② HOME에서 이야기로: 장소 퍼짐 → 아래 어둠 → 이름 → 글. 한 번 누르면 바로, 움직임 줄이기면 없음, 끝난 뒤 남는 것 없음.
// node tests/story-enter.mjs   (SHOT=폴더, SIZES, PORT, VITE_CACHE, CPU=4)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
const sizes = (process.env.SIZES ?? '993x459,720x406,844x390,1363x768').split(',');
const CPU = Number(process.env.CPU ?? 4);
const server = await createServer({ cacheDir: process.env.VITE_CACHE, server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5199) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  // still = 주 이야기(HOME 주간표 위), bond = 다른 멤버의 장면, same = 앞에 선 멤버의 장면
  for (const size of sizes) for (const kind of (process.env.KINDS ?? 'still,bond,same').split(',')) {
    const [width, height] = size.split('x').map(Number);
    for (const motion of ['no-preference', 'reduce']) {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: motion });
      const p = await ctx.newPage();
      p.setDefaultTimeout(90000);
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(url, { timeout: 120000 });
      await p.locator('.start-photo').first().waitFor({ timeout: 120000 });
      const save = await p.evaluate(async (kind) => {
        const { act, F, newStoryGame, R } = await import('/src/game.ts');
        const { ensureHand } = await import('/src/core/hand.ts');
        const { serialize } = await import('/src/core/save.ts');
        const { BOND, ensureBond } = await import('/src/core/bond-scenes.ts');
        const s = newStoryGame(3);
        act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
        s.day = kind === 'still' ? 49 : 20; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
        s.calendar = s.calendar ?? F.calendar;
        const flags = (s.opening.t4.flags ??= {}); flags['main:w12'] = '1'; flags['answer:seat'] = '1';
        if (kind === 'still') s.firstWeek08 = { ...(s.firstWeek08 ?? {}), free: true };
        else {
          s.company.debutDay = 10;
          for (const m of s.members) Object.assign(s.rel.mgr[m.id], { chemi: 90, rapport: 90, guard: 0, stage: undefined });
          // same = 앞에 선 멤버(T01)가 말하는 장면
          const scene = kind === 'same' ? BOND.scenes.find((x) => x.member === 'T01') : BOND.order;
          ensureBond(s).pending = { id: scene.id, member: scene.member, day: s.day };
        }
        return serialize(s);
      }, kind);
      await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
      await p.addInitScript(() => {
        window.__long = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask' });
        // 장면이 뜬 때를 적음
        new MutationObserver((_, o) => { if (document.querySelector('.vn.sl')) { window.__vnAt = performance.now(); o.disconnect(); } }).observe(document, { subtree: true, childList: true });
      });
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
      await p.goto(url, { timeout: 120000 });
      await p.locator('.vn.sl .sl-text').first().waitFor();
      await p.waitForTimeout(1500);
      const long = await p.evaluate(() => window.__long.filter(([at]) => at > window.__vnAt).map(([, d]) => d));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const left = () => p.evaluate(() => ({
        cls: !!document.querySelector('.vn-enter'),
        anims: document.querySelector('.vn.sl').getAnimations({ subtree: true }).filter((a) => !('animationName' in a) && !('transitionProperty' in a) && a.playState === 'running' && a.effect.getTiming().fill !== 'none').length,
        hidden: document.querySelector('.sun-bust img')?.style.visibility ?? '',
      }));
      const after = await left();
      assert.equal(after.cls, false); assert.equal(after.hidden, '');
      const info = await p.evaluate(() => ({ home: !!document.querySelector('.sun-home'), bust: document.querySelector('.sun-bust img')?.style.backgroundImage.split('/').at(-1), fig: document.querySelector('.sl-fig.front img.sl-bust')?.style.backgroundImage.split('/').at(-1), bg: !!document.querySelector('.sl-bgimg') }));
      if (process.env.DUMP) console.log(await p.evaluate(() => [...document.querySelectorAll('.pane-today, .pane-today > *, .pane-today > * > *, .pane-today > * > * > *')].map((e) => e.className).join(' | ') + ' || ' + document.querySelector('.wrap.app').className));
      console.log(size, kind, motion, `CPU x${CPU}`, '멈춤(ms)', JSON.stringify(long), JSON.stringify(info));
      if (motion === 'no-preference') {
        // 느리게 돌려 연속 장면 · 누름
        await cdp.send('Animation.enable');
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.05 });
        await p.goto(url, { timeout: 120000 });
        await p.locator('.vn.sl .sl-text').first().waitFor();
        const t0 = Date.now();
        assert.equal((await left()).cls, info.bg, '옮기는 중');
        if (SHOT) for (const [i, at] of [20, 120, 220, 330, 460, 900].entries()) {
          await p.waitForTimeout(Math.max(0, at / 0.05 - (Date.now() - t0)));
          await p.screenshot({ path: `${SHOT}/story-${kind}-${width}-${i}.png` });
        }
        await p.goto(url, { timeout: 120000 });
        await p.locator('.vn.sl .sl-text').first().waitFor();
        const text = await p.locator('.sl-text').first().innerText();
        await p.mouse.click(width / 2, height / 3);
        await p.waitForTimeout(100);
        const cut = await left();
        assert.deepEqual([cut.cls, cut.anims, cut.hidden], [false, 0, ''], '한 번 누르면 바로 끝');
        assert.equal(await p.locator('.sl-text').first().innerText(), text, '그 누름으로 첫 줄이 넘어가지 않음');
      } else {
        assert.equal((await left()).anims, 0, '움직임 줄이기면 옮김 없음');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  }
  console.log('story-enter 통과');
} finally {
  await browser?.close();
  await server.close();
}
