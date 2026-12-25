// DEC-335 「한 번 더 보기」: 첫 음악방송을 실제로 넘기면 한 번만, ① → ② → ③, 새로고침 뒤 이어짐, 결산 기록이 있는 옛 저장에는 안 나옴.
// node tests/last-look.mjs   (SHOT=폴더, CASES=T20:993x459,..., PORT, VITE_CACHE)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const SHOT = process.env.SHOT;
// 멤버:크기[:still(움직임 줄이기) | old(결산한 적 있는 저장)]
const cases = (process.env.CASES ?? 'T20:993x459,T01:993x459,T02:993x459,T03:993x459,T20:720x406,T20:844x390,T20:568x320,T20:993x459:still,T20:993x459:old').split(',');
const server = await createServer({ cacheDir: process.env.VITE_CACHE, server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5197) }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
  for (const c of cases) {
    const [member, size, mode] = c.split(':');
    const [width, height] = size.split('x').map(Number);
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOT ? 2 : 1, reducedMotion: mode === 'still' ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(60000);
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(url, { timeout: 120000 });
    await p.locator('.start-photo').first().waitFor({ timeout: 120000 });
    const save = await p.evaluate(async ({ old }) => {
      const { act, F, newStoryGame, R } = await import('/src/game.ts');
      const { ensureHand } = await import('/src/core/hand.ts');
      const { ensureActivity, resolveOrder } = await import('/src/core/activity.ts');
      const { Rng } = await import('/src/core/rng.ts');
      const { serialize } = await import('/src/core/save.ts');
      const { afterStage, sit } = await import('/src/core/stage-day.ts');
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
      s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
      s.company.debutDay = 6;
      const flags = (s.opening.t4.flags ??= {}); flags['main:w12'] = '1'; flags['answer:seat'] = '1';
      const a = ensureActivity(s, R);
      s.calendar = { ...(s.calendar ?? F.calendar), comebacks: [7] };
      a.phase = 'live'; a.cycle = 1; a.comeback = 7; a.started = 7;
      if (old) a.records.push({ cycle: 0, comeback: 0, closed: true });
      s.day = 11;
      a.sched[11] = { pm: { task: 'act_live', show: 'music_lounge', label: '음방', time: '18:00', approach: 'quick', members: [] } };
      resolveOrder(s, { uid: 'live11', task: 'act_live', members: [], approach: 'quick' }, 900, new Rng(11), R);
      sit(s, null); afterStage(s, R, true);
      return serialize(s);
    }, { old: mode === 'old' });
    await p.evaluate((v) => { localStorage.clear(); localStorage.setItem('debut-save', v); }, save);
    await p.goto(url, { timeout: 120000 });
    const tag = `${member}-${width}${mode ? '-' + mode : ''}`;
    const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/${n}-${tag}.png` }); };
    // 무대: 고를 사람이 여럿이면 엔딩 고르기, 하나면 바로 컷 → 순위 카드
    const cams = p.locator('.sd-cam');
    await p.locator('.sd-cam, .sd-side button').first().waitFor();
    if (await cams.count()) await cams.first().click();
    await p.locator('.sd-side button').last().click();
    const board = p.locator('.sd-board-side button');
    const look = p.locator('.sd.ll');
    for (let i = 0; i < 40 && !(await look.count()); i++) {
      if (await board.count()) await board.click(); else await p.waitForTimeout(250);
      if (mode === 'old' && i > 12) break;
    }
    if (mode === 'old') {
      assert.equal(await look.count(), 0, '결산한 적 있는 저장에는 안 나옴');
      console.log(c, '통과'); await ctx.close(); continue;
    }
    await look.waitFor();
    // 보여 줄 멤버를 맞춤(엔딩 후보에 없던 멤버의 그림 확인용)
    await p.evaluate((id) => { const x = JSON.parse(localStorage.getItem('debut-save')); (x.state ?? x).activity.today.pick.id = id; localStorage.setItem('debut-save', JSON.stringify(x)); }, member);
    await p.reload(); await p.locator('.sd.ll.lookAsk').waitFor();
    const settle = () => p.waitForTimeout(mode === 'still' ? 300 : 900);
    const check = async (sel) => {
      for (const b of await p.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.height]; }))) {
        assert.ok(b[0] >= -1 && b[1] >= -1 && b[2] <= width + 1 && b[3] <= height + 1, `${c} ${sel} 화면 밖 ${b}`);
      }
    };
    await p.locator('.ll-pic').evaluate((img) => img.decode());
    await settle(); await check('.ll-btn, .ll-ask'); await shot('1ask');
    assert.ok((await p.locator('.ll-btn').boundingBox()).height >= 43.5);
    await p.locator('.ll-btn').click();
    await p.locator('.sd.ll.lookReplay').waitFor();
    await p.locator('.ll-pic').evaluate((img) => img.decode());
    await p.waitForTimeout(mode === 'still' ? 300 : 1200); await shot('2replay');
    // 3초 뒤 저절로 ③
    await p.locator('.sd.ll.lookLater').waitFor({ timeout: 15000 });
    await p.reload(); await p.locator('.sd.ll.lookLater').waitFor(); // 새로고침 뒤 이어짐
    await p.locator('.ll-pic').evaluate((img) => img.decode());
    await settle(); await check('.ll-btn, .ll-later'); await shot('3later');
    await p.locator('.ll-btn').click();
    await look.waitFor({ state: 'detached' });
    await p.reload(); await p.waitForTimeout(2500);
    assert.equal(await look.count(), 0, '한 번만');
    assert.deepEqual(errors, []);
    console.log(c, '통과');
    await ctx.close();
  }
  console.log('last-look 통과');
} finally {
  await browser?.close();
  await server.close();
}
