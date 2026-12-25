// DEC-269 ③ 하루 넘김: 평일 밤에만, 실제 체력 앞 → 뒤, 누르면 바로 끝, 움직임 줄이기면 없음, 상태는 바로 다음 날.
// node tests/night-turn.mjs   (SHOT=폴더, SIZES, PORT, VITE_CACHE, CPU=4)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
const sizes = (process.env.SIZES ?? '993x459,720x406,844x390,1363x768').split(',');
const CPU = Number(process.env.CPU ?? 4);
const server = await createServer({ cacheDir: process.env.VITE_CACHE, server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5200) }, logLevel: 'error' });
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
        const { act, F, newStoryGame, R } = await import('/src/game.ts');
        const { ensureHand } = await import('/src/core/hand.ts');
        const { serialize } = await import('/src/core/save.ts');
        const { calOf, weekday } = await import('/src/core/calendar.ts');
        const s = newStoryGame(3);
        act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
        let day = 9; while (weekday(day + 1, calOf(s, F)) !== 2) day++;
        s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
        const flags = (s.opening.t4.flags ??= {}); flags['main:w12'] = '1'; flags['answer:seat'] = '1';
        s.phase = 'night'; s.minute = 1380;
        for (const [i, m] of s.members.entries()) m.state.stamina = 35 + i * 10;
        return serialize(s);
      });
      await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
      const cdp = await ctx.newCDPSession(p);
      // 「퇴근」까지: 밤 화면의 마치는 단추(남은 일이 있으면 한 장 더)
      const finish = async () => {
        await p.goto(url, { timeout: 120000 });
        const go = p.locator('.df-go:visible').first();
        await go.waitFor({ timeout: 60000 }).catch(async (e) => { await p.screenshot({ path: '/tmp/claude-0/s/046933726883/scratchpad/vnpix/move/fail.png' }); console.log(await p.evaluate(() => document.body.innerText.slice(0, 600) + ' || ' + [...document.querySelectorAll('button')].map((b) => b.className + ':' + b.textContent).join(' / ').slice(0, 1500))); throw e; });
        await p.waitForTimeout(800);
        await go.click();
        const more = p.locator('.sheet button:visible, [role="dialog"] button:visible', { hasText: /마치기|퇴근|넘기기/ }).first();
        await p.waitForTimeout(200);
        if (!(await p.locator('.night-turn, dialog.chapter-turn').count()) && await more.count()) await more.click();
      };
      const day = () => p.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return (x.state ?? x).day; });
      await p.addInitScript(() => {
        window.__long = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask' });
        new MutationObserver((_, o) => { if (document.querySelector('.night-turn')) { window.__ntAt = performance.now(); o.disconnect(); } }).observe(document, { subtree: true, childList: true });
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
      const start = Date.now();
      await finish();
      await p.waitForTimeout(3500);
      const info = await p.evaluate(() => ({ at: window.__ntAt ?? null, long: window.__long.filter(([t]) => window.__ntAt && t > window.__ntAt).map(([, d]) => d), left: document.querySelectorAll('.night-turn').length, home: !!document.querySelector('.sun-home') }));
      console.log('day', await day(), await p.evaluate(() => document.querySelector('.wrap.app')?.innerText.slice(0, 60).replace(/\n/g, ' ')));
      console.log(size, motion, `CPU x${CPU}`, '멈춤(ms)', JSON.stringify(info), Date.now() - start);
      assert.equal(info.left, 0, '끝난 뒤 남지 않음');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      if (motion === 'reduce') assert.equal(info.at, null, '움직임 줄이기면 없음');
      else {
        assert.ok(info.at, '평일 밤에 옮김이 뜸');
        // 느리게 돌려 연속 장면
        await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
        await cdp.send('Animation.enable');
        await finish();
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.08 });
        await p.locator('.night-turn').waitFor();
        const before = (await day());
        const faces = await p.locator('.night-turn .nt-faces li').evaluateAll((els) => els.map((e) => [Number(e.dataset.from), Number(e.dataset.to)]));
        console.log(size, '밤사이 체력', JSON.stringify(faces));
        assert.ok(faces.length >= 1 && faces.length <= 4);
        if (SHOT) {
          const t0 = Date.now();
          for (const [i, at] of [150, 480, 900, 1500, 2000, 2600].entries()) {
            await p.waitForTimeout(Math.max(0, at / 0.08 - (Date.now() - t0)));
            await p.screenshot({ path: `${SHOT}/night-${width}-${i}.png` });
          }
        }
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
        // 한 번 누르면 바로 끝
        await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
        await finish();
        await p.locator('.night-turn').waitFor();
        await p.mouse.click(width / 2, height / 3);
        await p.waitForTimeout(100);
        assert.equal(await p.locator('.night-turn').count(), 0, '한 번 누르면 바로 끝');
        assert.ok(before > 9, '상태는 이미 다음 날');
      }
      // 주가 바뀌는 밤: 회차 제목 암전에 얼굴만 붙고 새 덮개는 없음
      await p.goto(url, { timeout: 120000 });
      await p.locator('.start-photo, .wrap.app').first().waitFor({ timeout: 120000 });
      await p.evaluate(async (v) => {
        const { deserialize } = await import('/src/core/save.ts');
        const { gateDay } = await import('/src/ui/PurchaseGate.tsx');
        const s = deserialize(v).state ?? deserialize(v);
        s.day = 13; s.opening.flow = 'fixed4'; s.firstWeek08 = { ...(s.firstWeek08 ?? {}), free: true };
        gateDay(s, (f) => f(s), (x) => { x.day += 1; for (const m of x.members) m.state.stamina = Math.min(100, m.state.stamina + 20); });
      }, save);
      await p.locator('dialog.chapter-turn').waitFor();
      await p.waitForTimeout(900);
      assert.equal(await p.locator('dialog.chapter-turn .nt-faces li').count(), motion === 'reduce' ? 0 : 4, '회차 제목 화면에 얼굴이 붙음(움직임 줄이기면 그대로)');
      assert.equal(await p.locator('.night-turn').count(), 0, '새 화면을 하나 더 만들지 않음');
      if (SHOT) await p.screenshot({ path: `${SHOT}/card-${width}-${motion}.png` });
      await p.locator('dialog.chapter-turn').waitFor({ state: 'detached', timeout: 15000 });
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  }
  console.log('night-turn 통과');
} finally {
  await browser?.close();
  await server.close();
}
