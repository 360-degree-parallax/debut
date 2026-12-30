// 데뷔 활동 둘째 주의 저녁: PULSE에 노바 레이블 글 · 순위 두 줄이 보이고, 공식 글로 순위 대응을 고른다. 가로 화면 여섯 크기.
// node tests/rival-ui.mjs   (SHOT=폴더, PORT)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5237) }, logLevel: 'error' });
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
      const { ensureActivity } = await import('/src/core/activity.ts'), { growNova } = await import('/src/core/life/nova.ts'), { growRivals } = await import('/src/core/life/rivals.ts'), { book } = await import('/src/core/life/shared.ts');
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = 92; s.minute = 1140; s.phase = 'night'; s.company.debutDay = 84; s.calendar = { comebacks: [84], day0Weekday: 0 };
      ensureActivity(s, R, { ...R, calendar: s.calendar });
      const b = book(s), n = growNova(s, b, 13, R); growRivals(s, b, 13, R);
      n.come = 15; n.ranks = [{ day: 90, us: 6, nova: 4 }]; s.rel.mgr.T01.sharedLast = 91; // 어제 만나 저녁 만남이 저절로 생기지 않는 밤
      s.inbox.push({ id: 'nova:soon:d90', day: 90, minute: 1200, channel: 'news', from: 'system', to: 'manager', read: false, text: 'NHF가 2주 뒤 새 노래를 낸다. 노바 레이블은 제목 대신 날짜만 적힌 사진을 올렸다.' });
      s.inbox.push({ id: 'rival:r4:d90', day: 90, minute: 1200, channel: 'news', from: 'system', to: 'manager', read: false, text: 'ALT+1이 새 노래를 냈다. 이번 주 음악방송에는 OVERTIME도 나온다.' });
      const ch = ensureChat(s); ch.day = s.day; ch.threads = []; ch.call = null;
      for (const m of s.members) m.state.stamina = 80;
      return serialize(s);
    });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url); await p.locator('.night-moon').waitFor().catch(async (e) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/fail.png` }); throw e; });
    await p.locator('.mtabs button', { hasText: 'PULSE' }).click();
    const post = p.locator('[data-label-post]'); await post.scrollIntoViewIfNeeded();
    await post.getByText('우리 활동과 겹쳐요').waitFor();
    assert.match(await p.locator('[data-rank-board]').innerText(), /4\s*NHF[\s\S]*6\s*OVERTIME/);
    assert.equal(await p.locator('[data-scoop="rival:r4:d90"]').count(), 1);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/rival-${at}-board.png` });
    assert.deepEqual(await fits(p, '.pa-right'), [], at + ' 순위');
    await p.locator('[data-pulse-write]').click();
    const reply = (k) => p.locator(`[data-reply=${k}]`);
    for (const k of ['collab', 'own', 'focus']) await reply(k).waitFor();
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/rival-${at}-reply.png` });
    assert.deepEqual(await fits(p, '.postsheet'), [], at + ' 대응');
    // 스크롤하지 않아도 세 가지가 다 보이고, 효과 글씨가 바탕에서 읽힌다
    for (const k of ['collab', 'own', 'focus']) assert.ok(await reply(k).evaluate((e) => { const b = e.getBoundingClientRect(), x = b.x + b.width / 3; return [b.top + 3, b.bottom - 3].every((y) => e.contains(document.elementFromPoint(x, y))); }), `${at} ${k} 가려짐`);
    assert.equal(await reply('own').locator('small').evaluate((e) => getComputedStyle(e).color), 'rgb(255, 255, 255)', at);
    await reply('focus').click();
    await p.locator('.pu-live .pu-text', { hasText: '이번 주는 무대만 준비할게요.' }).waitFor();
    await p.locator('[data-reserve]').click();
    await p.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.teamOps.personal === s.day && s.teamOps.nova.moves.at(-1)?.kind === 'focus' && s.feed.posts.some((q) => q.kind === 'official' && q.text === '이번 주는 무대만 준비할게요.'); });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '통과');
  }
} finally { await browser?.close(); await server.close(); }
