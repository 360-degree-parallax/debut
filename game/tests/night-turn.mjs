// DEC-269 ③ 하루 넘김: 평일 밤에만, 그날 멤버 그림 · 주차 · 요일 · 월~금 줄 · 실제 체력 앞 → 뒤, 누를 때까지 남고 누르면 HOME, 움직임 줄이기면 없음, 상태는 바로 다음 날.
// node tests/night-turn.mjs   (SHOT=폴더, SIZES, PORT, VITE_CACHE, CPU=4)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { skipEvening } from './skip-evening.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
const sizes = (process.env.SIZES ?? '720x406,667x375,844x390,932x430,1024x768,1363x800').split(',');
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
      // 「퇴근」까지: 밤 화면의 다음 날 단추 한 번(DEC-378: 확인 창 없음)
      const finish = async () => {
        await p.goto(url, { timeout: 120000 });
        await skipEvening(p); const go = p.locator('.df-go:visible').first();
        await go.waitFor({ timeout: 60000 });
        await p.waitForTimeout(800);
        await go.click();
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
      assert.equal(info.left, motion === 'reduce' ? 0 : 1, '누를 때까지 저절로 닫히지 않음');
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      if (motion === 'reduce') assert.equal(info.at, null, '움직임 줄이기면 없음');
      else {
        assert.ok(info.at, '평일 밤에 옮김이 뜸');
        const before = await day();
        await p.waitForFunction(() => getComputedStyle(document.querySelector('.night-turn .nt-art')).opacity === '1');
        await p.locator('.night-turn[data-set]').waitFor({ timeout: 15000 });
        const view = await p.locator('.night-turn').evaluate((d) => {
          const box = (q) => [...d.querySelectorAll(q)].map((e) => e.getBoundingClientRect());
          const inside = (r) => r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
          const side = box('.nt-side')[0], go = box('.nt-go')[0];
          return { name: d.getAttribute('aria-label'), art: d.querySelector('.nt-art').getAttribute('src'), week: d.querySelector('.nt-week').textContent,
            days: [...d.querySelectorAll('.nt-days > span')].map((e) => [e.textContent, e.className]),
            faces: [...d.querySelectorAll('li')].map((e) => [Number(e.dataset.from), Number(e.dataset.to), e.querySelector('span').textContent]),
            seen: ['.nt-week', 'strong', '.nt-days > span', 'li', '.nt-go'].every((q) => box(q).length && box(q).every(inside)), clear: side.bottom <= go.top + 1 };
        });
        console.log(size, JSON.stringify(view));
        assert.match(view.name, /^WEEK \d\d 수요일$/);
        assert.ok(view.art.endsWith('art/day/dorm-T02.webp'), '수요일은 태건');
        assert.deepEqual(view.days, [['월', 'is-done'], ['화', 'is-done'], ['수', 'is-now'], ['목', 'is-next'], ['금', 'is-next']]);
        assert.equal(view.faces.length, 4);
        assert.ok(view.faces.every(([a, b, t]) => b > a && t === `${a} → ${b}`), '밤사이 실제로 찬 체력');
        assert.ok(view.seen, '글이 화면 안');
        assert.ok(view.clear, '안내와 체력이 겹치지 않음');
        if (SHOT) await p.screenshot({ path: `${SHOT}/night-${width}.png` });
        // 누르면 HOME
        await p.mouse.click(width / 2, height / 3);
        await p.locator('.night-turn').waitFor({ state: 'detached', timeout: 3000 });
        assert.equal(await day(), before, '누른 것이 아래 단추까지 가지 않음');
        assert.ok(await p.locator('.sun-home').count(), '누르면 HOME');
        // 막대와 숫자는 처음 값에서 천천히 올라가고, 차는 도중에 눌러도 바로 HOME
        await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
        await finish();
        await p.locator('.night-turn').waitFor();
        const early = await p.locator('.night-turn li em').allTextContents();
        assert.ok(early.some((t, k) => Number(t) < view.faces[k][1]), '한 번에 차지 않고 올라감 ' + early);
        await p.mouse.click(width / 2, height / 3);
        await p.locator('.night-turn').waitFor({ state: 'detached', timeout: 3000 });
        assert.ok(before > 9, '상태는 이미 다음 날');
      }
      // 주가 바뀌는 밤: 회차 제목 화면만(그림 · 제목 · 평가까지의 줄). 얼굴도 새 덮개도 없음
      await p.goto(url, { timeout: 120000 });
      await p.locator('.start-photo, .wrap.app').first().waitFor({ timeout: 120000 });
      await p.evaluate(async (v) => {
        const { deserialize } = await import('/src/core/save.ts');
        const { gateDay } = await import('/src/ui/PurchaseGate.tsx');
        const s = deserialize(v).state ?? deserialize(v);
        s.day = 13; s.opening.flow = 'fixed4'; s.firstWeek08 = { ...(s.firstWeek08 ?? {}), free: true };
        s.calendar = { comebacks: [], day0Weekday: 0 }; // 본편 주 단위 판의 달력(0일 = 월요일, lockFirstWeek)
        gateDay(s, (f) => f(s), (x) => { x.day += 1; for (const m of x.members) m.state.stamina = Math.min(100, m.state.stamina + 20); });
      }, save);
      await p.locator('dialog.chapter-turn').waitFor();
      // 글 · 그림이 다 나타날 때까지(화면은 약 2.4초 뒤 닫힘)
      await p.waitForFunction(() => ['button > span', 'strong', '.dt-strip', '.dt-art'].every((q) => { const e = document.querySelector('dialog.chapter-turn ' + q); return e && getComputedStyle(e).opacity === '1'; }), null, { timeout: 2200 });
      const card = await p.locator('dialog.chapter-turn').evaluate((d) => {
        const seen = (q) => [...d.querySelectorAll(q)].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && c.opacity === '1' && c.visibility === 'visible'; });
        const art = d.querySelector('.dt-art');
        return { name: d.getAttribute('aria-label'), art: art ? [art.naturalWidth > 0, getComputedStyle(art).opacity, art.getAttribute('src')] : null,
          label: seen('button > span').map((e) => e.textContent), title: seen('strong').map((e) => e.textContent),
          strip: seen('.dt-strip > span').map((e) => [e.textContent, e.className]), faces: d.querySelectorAll('.nt-side, [data-face-of]').length };
      });
      assert.equal(card.name, 'WEEK 03 한 명이 없는데요');
      assert.deepEqual(card.label, ['WEEK 03 월요일']);
      assert.deepEqual(card.title, ['한 명이 없는데요']);
      assert.ok(card.art?.[0] && card.art[1] === '1' && card.art[2].endsWith('art/story/w02-seungjae-monitor.webp'), '인물 그림이 보임 ' + JSON.stringify(card.art));
      assert.deepEqual(card.strip, [['1주', 'is-done'], ['2주', 'is-done'], ['3주', 'is-now'], ['월말 평가', 'is-next']]);
      assert.equal(card.faces, 0, '회차 제목 화면에 얼굴 없음');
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
