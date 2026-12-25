// 며칠 만에 돌아왔을 때(DEC-310): 그사이 온 연락이 있으면 그 LINK 방에서 시작, 없거나 짧게 비웠으면 HOME.
// node tests/return-link.mjs   (SHOTS=폴더, SIZE=가로x세로, PORT)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const [width, height] = (process.env.SIZE ?? '993x459').split('x').map(Number);
const server = await createServer({ server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5196) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  const run = async (name, { hours, day = 8, link }) => {
    const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
    p.setDefaultTimeout(20000);
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url, { timeout: 90000 });
    await p.locator('.start-photo').first().waitFor({ timeout: 90000 });
    const saved = await p.evaluate(async ({ hours, day }) => {
      const { act, newStoryGame } = await import('/src/game.ts');
      const { serialize } = await import('/src/core/save.ts');
      const { ensureChat } = await import('/src/core/chat.ts');
      const s = newStoryGame(7);
      act.nameCompany(s, '온결엔터'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.next(s); act.t4.done(s, false); act.t4.nameGroup(s, '온새미'); act.t4.done(s, false);
      s.day = day; s.minute = 560; s.phase = 'morning'; ensureChat(s).day = day;
      const leftAt = Date.now() - hours * 3600000;
      return { save: serialize(s), rt: JSON.stringify({ version: 1, plan: { leftAt, dueAt: leftAt + 3600000 }, lastDate: null }) };
    }, { hours, day });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v.save); }, saved);
    await p.addInitScript((v) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-rt', v); } }, saved.rt);
    await p.goto(url, { timeout: 90000 });
    const on = p.locator('.mtabs button[aria-current], .mtabs button[aria-selected=true], .mtabs button.on').first();
    await on.waitFor();
    const tab = async () => (await on.innerText()).trim().split('\n')[0];
    const shot = async (n) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/return-${name}${n}-${width}.png` }); };
    assert.equal(await tab(), link ? 'LINK' : 'HOME', name);
    if (link) {
      await p.locator('.pane-chat .lkx-side, .lkx-side').first().waitFor();
      const answer = p.locator('.lkx-opts button, .lkx-choices button, [data-lk-reply], .chat-opts button').first();
      await shot('-in');
      await answer.waitFor({ timeout: 20000 });
      await shot('-ask');
      await answer.click();
      await p.waitForTimeout(2500);
      await shot('-done');
      await p.reload(); await on.waitFor();
      assert.equal(await tab(), 'HOME', name + ': 다시 열면 HOME'); // 한 번만
    }
    await shot('-home');
    assert.deepEqual(errors, []);
    console.log('OK', name);
    await p.close();
  };
  await Promise.all([run('days', { hours: 120, link: true }), run('short', { hours: 3 }), run('early', { hours: 120, day: 3 })]);
  console.log('돌아왔을 때 LINK 통과', width + 'x' + height);
} finally { await browser?.close(); await server.close(); }
