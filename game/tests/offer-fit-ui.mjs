// 기획 #370 「이번 주에 넣어 보기」 화면: 가로 여섯 크기에서 비교 판이 넘치지 않고, 닫으면 그대로, 확정하면 한 번만 잡히는지.
// 실행(game/에서): node tests/offer-fit-ui.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: 5253 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'offer-fit');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { draft } = await import('/src/core/studio.ts');
    const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
    const { syncPost } = await import('/src/core/post.ts');
    const one = (full) => {
      const s = newStoryGame(3);
      act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
      s.day = 28; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active';
      s.calendar = { comebacks: [], day0Weekday: 0 };
      s.firstWeek08 = { personal: [], free: true };
      ensureHand(s, R);
      prepareMissions(s, R);
      if (s.studio?.mission?.slate) { chooseMission(s, s.studio.mission.slate.ids[0], R); s.studio.mission.intro = null; }
      s.hand.cards = [{ uid: 'fit1', kind: 'chance', task: 'field_shoot', approach: 'breaks', members: [], reason: '화보 촬영 스튜디오가 하루 비었다.', need: null, day: 28, expires: 34, title: '그룹 화보' }];
      const all = ['T01', 'T02', 'T03', 'T20'];
      const w = draft(s, R);
      w.jobs = [{ task: 'train_solo', approach: 'vocal', members: ['T20'], half: 'am' }, { task: 'train_team4', approach: 'order', members: all, half: 'pm' }];
      if (full) { for (const d of [1, 2, 3, 4]) { w.calendar[d] = { task: 'train_team4', approach: 'order', members: all, half: 'am' }; (w.afternoons ??= {})[d] = { task: 'train_team4', approach: 'order', members: all, half: 'pm' }; } }
      s.studio = w;
      syncPost(s);
      return serialize(s);
    };
    return [one(false), one(true)];
  });
  await make.close();
  // 여섯 크기. 폰 크기는 바깥 틀이 안쪽 화면을 다시 재므로 실제 틀 그대로 연다
  for (const [width, height] of [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]]) {
    for (const [k, save] of saves.entries()) {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(height <= 430 ? { hasTouch: true, isMobile: true } : {}) });
      await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, save);
      const p = await ctx.newPage(), errors = [];
      p.setDefaultTimeout(20000);
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(base + '?freeze', { timeout: 90000 });
      await p.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs'), null, { timeout: 60000 });
      const g = await p.locator('iframe[title=DEBUT]').count() ? p.frames().find((f) => f.url().includes('gameViewport')) : p.mainFrame();
      const game = () => g.evaluate(() => localStorage.getItem('debut-save'));
      // 바깥 화면이 게임 틀의 크기를 맞추기 전에 누르면 단추가 옮겨 가 헛누르므로, 맞춘 뒤 누르고 POST가 열렸는지까지 본다
      if (await p.locator('iframe[title=DEBUT]').count()) await g.waitForFunction(() => document.documentElement.dataset.fitted === 'true');
      await g.locator('.mtabs button').filter({ hasText: 'POST' }).click();
      await g.locator('.mtabs [data-tab=mail][aria-current=page]').waitFor();
      await g.locator('[data-case=fit1]').click();
      assert.match(await g.locator('[data-post-thread=fit1]').innerText(), /이번 호에 네 분을 한 면에/);
      const opened = await game();
      await g.locator('[data-fit-open]').click();
      await g.locator('[data-fit]').waitFor();
      const shot = async (name) => { if (dir) { await g.evaluate(() => document.fonts.ready.then(() => true)); await p.screenshot({ path: join(dir, `${width}x${height}-${name}.png`), animations: 'disabled' }); } };
      const fits = async () => {
        const bad = await g.evaluate(() => {
          const out = [], pane = document.querySelector('[data-fit]'), r = pane.getBoundingClientRect();
          if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1) out.push('판이 화면 밖');
          for (const b of pane.querySelectorAll('button')) {
            const q = b.getBoundingClientRect();
            if (q.height < 43.5 || q.width < 43.5) out.push('작은 단추 ' + b.textContent);
            if (q.right > r.right + 1 || q.bottom > r.bottom + 1) out.push('단추가 판 밖 ' + b.textContent);
          }
          for (const c of pane.querySelectorAll('.of-col')) if (c.scrollWidth > c.clientWidth + 1) out.push('가로로 넘침 ' + c.dataset.side);
          const nav = document.querySelector('nav.mtabs')?.getBoundingClientRect();
          if (nav && nav.top > r.top && r.bottom > nav.top + 1) out.push('아래 탭과 겹침');
          return out;
        });
        assert.deepEqual(bad, [], `${width}x${height}`);
      };
      if (k === 0) {
        assert.match(await g.locator('[data-side=after] .of-put').innerText(), /금요일 오전에 촬영을 넣어요/);
        await fits(); await shot('1-빈시간');
        await g.locator('[data-fit-pick=move]').click();
        assert.match(await g.locator('[data-side=after]').innerText(), /합동 연습.*월요일 → 화요일/s);
        await fits(); await shot('2-옮기기');
        await g.locator('[data-fit-back]').click();
        assert.equal(await g.locator('[data-fit]').count(), 0);
        assert.equal(await game(), opened, '보기만 하면 저장이 그대로');
        await g.locator('[data-fit-open]').click();
        await g.locator('[data-fit-go]').click();
        await g.locator('[data-mx-confirm]').waitFor();
        assert.equal(await g.locator('[data-fit-open]').count(), 0);
        await shot('3-확정');
      } else {
        await fits(); await shot('4-꽉찬주');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log(width, height, '비교 · 되돌리기 · 확정 통과');
  }
} finally {
  await browser?.close();
  await server.close();
}
