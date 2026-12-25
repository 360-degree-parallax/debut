// DEC-350 받지 못한 전화와 다시 걸기: LINK 목록 「부재중 1」 → 방의 부재중 말풍선 → 방 안 통화 → 답 → 통화 종료.
// node tests/missed-redial.mjs   (SHOT=폴더, SIZES=993x459,720x406, PORT, VITE_CACHE)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
const sizes = (process.env.SIZES ?? '993x459,844x390,720x406,568x320,1363x768').split(',');
const server = await createServer({ cacheDir: process.env.VITE_CACHE, server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5195) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  const run = async (size, script, urgent, still) => {
    const [width, height] = size.split('x').map(Number);
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOT ? 2 : 1, reducedMotion: still ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(60000);
    const errors = []; p.on('pageerror', (e) => errors.push(e.message)); 
    await p.goto(url, { timeout: 120000 });
    await p.locator('.start-photo').first().waitFor({ timeout: 120000 });
    const save = await p.evaluate(async ({ script, urgent }) => {
      const { act, newStoryGame, R } = await import('/src/game.ts');
      const { serialize } = await import('/src/core/save.ts');
      const { ensureChat, declineCall, drawChat } = await import('/src/core/chat.ts');
      const s = newStoryGame(7);
      act.nameCompany(s, '온결엔터'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.next(s); act.t4.done(s, false); act.t4.nameGroup(s, '온새미'); act.t4.done(s, false);
      s.day = 36; s.phase = 'night'; s.minute = 1300;
      const ch = ensureChat(s); ch.day = 36;
      ch.call = { id: 'call36:T03', member: 'T03', script, at: 36 * 1440 + 1300, status: 'ring', urgent, thread: null };
      declineCall(s, R);
      s.day = 37; s.phase = 'morning'; s.minute = 600; drawChat(s, 'morning', R);
      return serialize(s);
    }, { script, urgent });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url, { timeout: 120000 });
    const tag = `${script === 'call_urgent' ? '-urgent' : ''}-${width}`;
    const shot = async (n) => { if (SHOT && !still) await p.screenshot({ path: `${SHOT}/${n}${tag}.png` }); };
    const inside = async (sel) => {
      for (const box of await p.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.height]; }))) {
        assert.ok(box[0] >= -1 && box[1] >= -1 && box[2] <= width + 1 && box[3] <= height + 1, `${size} ${sel} 화면 밖 ${box}`);
        assert.ok(box[4] >= 43.5, `${size} ${sel} 높이 ${box[4]}`);
      }
    };
    await p.locator('.mtabs button', { hasText: 'LINK' }).click();
    const face = p.locator('[data-room="T03"]').first();
    await face.waitFor();
    assert.match(await face.innerText(), /부재중 1/);
    assert.equal(await p.getByText('지금 다시 걸기').count(), 0);
    await p.waitForTimeout(600);
    await shot('0list');
    await face.click();
    const redial = p.locator('[data-lk-redial]');
    await redial.waitFor();
    await p.waitForTimeout(4500);
    await inside('[data-lk-redial]');
    await shot('1missed');
    await redial.click();
    await p.locator('[data-lk-band]').waitFor();
    assert.equal(await p.locator('dialog.ph-phone').count(), 0, '통화 창은 뜨지 않음');
    assert.equal(await redial.count(), 0);
    await p.locator('.lk-call-opt').first().waitFor({ timeout: 20000 }).catch(async (e) => {
      if (SHOT) await p.screenshot({ path: `${SHOT}/fail${tag}.png` });
      console.log(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('debut-save') ?? '{}'); const st = s.state ?? s; return JSON.stringify([st.chat?.call, st.chat?.threads?.at(-1)?.lines?.length, document.querySelector('.lkx-main')?.innerText]); }));
      throw e;
    });
    await p.waitForTimeout(still ? 200 : 2200);
    await inside('.lk-call-opt');
    await shot('2live');
    // 방을 나갔다 들어와도 이어짐
    await p.reload(); await p.locator('.mtabs button', { hasText: 'LINK' }).click(); await p.locator('[data-room="T03"]').first().click();
    await p.locator('[data-lk-band]').waitFor();
    for (let i = 0; i < 10 && !(await p.locator('.lk-call-opt').count()); i++) await p.locator('.chat-log').click({ position: { x: 5, y: 5 } });
    await p.locator('.lk-call-opt').first().click();
    await p.locator('[data-lk-band]').waitFor({ state: 'detached' });
    await p.getByText('통화 종료').waitFor();
    await p.waitForTimeout(still ? 200 : 3000);
    assert.equal(await redial.count(), 0);
    assert.equal(await p.locator('.lk-call-opt').count(), 0);
    await shot('3done');
    assert.deepEqual(errors, []);
    console.log(size, script, still ? '움직임 줄이기' : '', '통과');
    await ctx.close();
  };
  for (const size of sizes) {
    await run(size, 'call_good_news', false, false);
    if (size === sizes[0]) { await run(size, 'call_urgent', true, false); await run(size, 'call_good_news', false, true); }
  }
  console.log('missed-redial 통과');
} finally { await browser?.close(); await server.close(); }
