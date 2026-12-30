// 이야기 LINK가 남은 평일 밤: 단추가 그 방을 열고, 답하면 다음 날 단추로 바뀐다. 가로 화면 여섯 크기.
// node tests/story-wait-ui.mjs   (SHOT=폴더, PORT)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { skipEvening } from './skip-evening.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5231) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  for (const [width, height] of [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(60000); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url); await p.locator('.start-photo').first().waitFor();
    const save = await p.evaluate(async () => {
      const { act, newStoryGame, R } = await import('/src/game.ts');
      const { ensureHand } = await import('/src/core/hand.ts'), { serialize } = await import('/src/core/save.ts');
      const { ensureChat } = await import('/src/core/chat.ts'), { allEvents, ensureLink, send } = await import('/src/core/link-events.ts'), { Rng } = await import('/src/core/rng.ts');
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
      s.day = 22; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
      const flags = (s.opening.t4.flags ??= {}); flags['main:w12'] = '1'; flags['answer:seat'] = '1';
      s.phase = 'night'; s.minute = 1380;
      const ch = ensureChat(s); ch.day = s.day; ch.threads = []; ch.call = null;
      const e = allEvents().find((x) => x.id === 'slate'); ensureLink(s);
      send(s, R, new Rng(1), { e, es: null, b: e.beats[0], i: 0 }); ch.threads.at(-1).at = s.day * 1440 + 600;
      return serialize(s);
    });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url);
    const go = p.locator('.df-go:visible').first(); await go.waitFor(); await p.waitForTimeout(600);
    const day = () => p.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return (x.state ?? x).day; });
    assert.equal(await go.textContent(), '도하 LINK 답하기');
    assert.match(await p.locator('.nm-item[data-must]').first().textContent(), /도하 답장.*답해야 하루를 마칠 수 있어요/);
    const box = await go.boundingBox(); assert.ok(box.height >= 43 && box.x >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, `단추 ${width}x${height} ${JSON.stringify(box)}`);
    assert.ok(await go.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `단추 글 넘침 ${width}`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/story-wait-${width}x${height}.png` });
    await go.click();
    const opt = p.locator('.chat-opt:visible').first(); await opt.waitFor();
    assert.equal(await day(), 22, '날이 안 넘어감');
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/story-wait-${width}x${height}-room.png` });
    await opt.click(); await p.waitForTimeout(500);
    await p.goto(url); await skipEvening(p); // 답할 LINK가 없어지면 저절로 생긴 저녁 만남(DEC-467)이 먼저 열림
    await go.waitFor(); await p.waitForTimeout(400);
    assert.ok(!/LINK 답하기/.test(await go.textContent()), await go.textContent());
    assert.deepEqual(errors, []);
    console.log(`${width}x${height} 통과 · 답한 뒤 「${await go.textContent()}」`);
    await ctx.close();
  }
} finally { await browser?.close(); await server.close(); }
