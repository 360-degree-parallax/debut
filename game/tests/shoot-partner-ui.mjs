// 기획 #371: 촬영이 끝나기 20분 전 장면과 다음 의뢰의 준비. 가로 여섯 크기에서 답 셋이 화면 안에 있고, 고른 것이 한 번만 적용되고, POST에 보낸 사진이 남는지.
// 실행(game/에서): node tests/shoot-partner-ui.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: 5254 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'shoot-partner');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const [scene, next] = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { draft, launch } = await import('/src/core/studio.ts');
    const { startRun, advance } = await import('/src/core/day.ts');
    const { prepareMissions, chooseMission } = await import('/src/core/mission-flow.ts');
    const { syncPost, sendReply } = await import('/src/core/post.ts');
    const { SP } = await import('/src/core/shoot-partner.ts');
    const morning = (s, day, uid) => {
      s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
      s.calendar = { comebacks: [], day0Weekday: 0 };
      s.firstWeek08 = { personal: [], free: true };
      ensureHand(s, R);
      prepareMissions(s, R);
      if (s.studio?.mission?.slate) { chooseMission(s, s.studio.mission.slate.ids[0], R); s.studio.mission.intro = null; }
      s.hand.cards = [{ uid, kind: 'chance', task: SP.task, approach: 'breaks', members: [], reason: SP.reason, need: null, day, expires: day + 6, title: '그룹 화보', partner: SP.partner }];
      const w = draft(s, R);
      w.jobs = [{ task: 'train_solo', approach: 'vocal', members: ['T20'], half: 'am' }];
      s.studio = w;
      syncPost(s);
    };
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    morning(s, 28, 'o1');
    const sent = sendReply(s, R, 'o1', { kind: 'accept' });
    if (!sent.ok) throw new Error(sent.error);
    delete s.studio.checkIn;
    if (!launch(s, s.studio, R)) throw new Error('촬영 날을 시작하지 못함');
    startRun(s, R);
    advance(s, 1440, R);
    const inc = s.incidents.find((x) => x.id === SP.incident);
    if (!inc) throw new Error('촬영 현장 사건이 열리지 않음');
    const first = serialize(s);
    act.choose(s, inc.uid, 'pair');
    advance(s, 1440, R);
    morning(s, 42, 'o2');
    return [first, serialize(s)];
  });
  await make.close();
  const open = async (width, height, save) => {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(height <= 430 ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, save);
    const p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base + '?freeze', { timeout: 90000 });
    await p.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn'), null, { timeout: 60000 });
    const g = await p.locator('iframe[title=DEBUT]').count() ? p.frames().find((f) => f.url().includes('gameViewport')) : p.mainFrame();
    // 바깥 화면이 게임 틀의 크기를 맞추기 전에 누르면 단추가 옮겨 가 헛누른다. 맞춘 뒤부터 누른다
    if (await p.locator('iframe[title=DEBUT]').count()) await g.waitForFunction(() => document.documentElement.dataset.fitted === 'true');
    const state = () => g.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return x.state ?? x; });
    const shot = async (name) => { if (dir) { await g.evaluate(() => document.fonts.ready.then(() => true)); await p.screenshot({ path: join(dir, `${width}x${height}-${name}.png`), animations: 'disabled' }); } };
    return { ctx, g, state, shot, errors };
  };
  for (const [width, height] of [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]]) {
    const at = `${width}x${height}`;
    {
      const { ctx, g, state, shot, errors } = await open(width, height, scene);
      await g.locator('.vn[data-inc-place]').waitFor();
      const cash = (await state()).company.balance;
      const seen = [];
      for (let i = 0; i < 20 && !(await g.locator('.vn-chwrap .choice').count()); i++) { seen.push(await g.locator('.sl-reading').innerText()); await g.locator('.vn-next').click(); }
      assert.ok(seen.some((x) => /^사진작가/.test(x.trim())), at + ' 사진작가 이름표: ' + seen.join(' | '));
      assert.match(seen.join('\n') + await g.locator('.sl-reading').innerText(), /형 건 찍었어요/, at);
      const rows = g.locator('.vn-chwrap .choice');
      assert.equal(await rows.count(), 3, at);
      const bad = await g.evaluate(() => {
        const out = [], box = (e) => e.getBoundingClientRect(), wrap = box(document.querySelector('.vn-chwrap')), read = box(document.querySelector('.sl-reading'));
        for (const c of document.querySelectorAll('.vn-chwrap .choice')) {
          const r = box(c);
          if (r.height < 43.5) out.push('작은 답 ' + c.textContent);
          if (r.top < wrap.top - 1 || r.bottom > wrap.bottom + 1 || r.right > innerWidth + 1) out.push('잘린 답 ' + c.textContent);
          if (c.scrollWidth > c.clientWidth + 1) out.push('넘친 답 ' + c.textContent);
        }
        if (!(read.right <= wrap.left + 1 || wrap.right <= read.left + 1 || read.bottom <= wrap.top + 1 || wrap.bottom <= read.top + 1)) out.push('대사와 답이 겹침');
        return out;
      });
      assert.deepEqual(bad, [], at);
      assert.match(await rows.nth(1).innerText(), /20분 더 촬영/);
      await shot('1-고르기');
      await rows.nth(1).click();
      await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return (x.state ?? x).post.cases.o1.shoot; });
      const after = await state();
      assert.equal(cash - after.company.balance, 50000, at + ' 연장료는 한 번');
      assert.deepEqual(after.post.cases.o1.shoot, { format: 'solo', by: 'manager', fee: 50000 });
      let said = '';
      for (let i = 0; i < 12 && await g.locator('.vn[data-inc-place]').count(); i++) {
        said += await g.locator('.sl-reading').innerText();
        if (/승재 씨부터/.test(said) && i < 3) await shot('2-고른뒤');
        await g.locator('.vn-next').click();
      }
      assert.match(said, /이십 분만 더 쓸게요/, at);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    {
      const { ctx, g, state, shot, errors } = await open(width, height, next);
      await g.locator('.mtabs button').filter({ hasText: 'POST' }).click();
      await g.locator('.mtabs [data-tab=mail][aria-current=page]').waitFor();
      await g.locator('[data-case=o2]').click();
      assert.match(await g.locator('[data-post-thread=o2]').innerText(), /지난번에 두 분씩 찍은 사진은/);
      const pick = g.locator('[data-shoot-prep=pair] button');
      assert.equal(await pick.count(), 6);
      for (let i = 0; i < 6; i++) { await pick.nth(i).scrollIntoViewIfNeeded(); /* 568은 720 화면을 줄여 보이므로 게임 안 좌표로 잰다 */ const b = await pick.nth(i).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, width: r.width, height: r.height, right: innerWidth }; }); assert.ok(b.height >= 43.5 && b.width >= 43.5 && b.x >= 0 && b.x + b.width <= b.right + 1, at + ' 준비 단추 ' + JSON.stringify(b)); }
      await g.locator('[data-prep-pick="T03+T20"]').click();
      await g.locator('[data-prep-pick="T03+T20"][aria-pressed=true]').waitFor();
      const cases = (await state()).post.cases;
      assert.deepEqual(cases.o2.prep, { from: 'o1', pick: 'T03+T20' });
      assert.equal(cases.o1.shoot.usedBy, undefined, '고르기만 해서는 쓰지 않음');
      await shot('3-다음의뢰');
      await g.locator('[data-case=o1]').click();
      assert.match(await g.locator('[data-shoot-done]').innerText(), /두 명씩 찍은 사진 두 장/);
      await g.locator('[data-shoot-done]').scrollIntoViewIfNeeded();
      await shot('4-완료내역');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log(at, '현장 선택 · 다음 의뢰 준비 · 완료 내역 통과');
  }
} finally {
  await browser?.close();
  await server.close();
}
