// DEC-374 연습실 라이브: 「하루 시작」 뒤 고른 카드의 한두 사람이 시작 → 진행 → 성공 · 실패로 나오고, 끝나거나 건너뛰면 그날 밤으로 가는지 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/practice-live-ui.mjs   (LAYOUT_SHOTS=폴더 를 주면 화면을 남김. SIZE=720x406 이면 그 크기만)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { hmr: false, host: '127.0.0.1', port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'practice-live');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const saves = await make.evaluate(async () => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { pendingCheckIn, answerCheckIn } = await import('/src/core/studio.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { needsChoice } = await import('/src/core/week-auto.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec, swapToday } = await import('/src/core/today-swap.ts');
    const quiet = (s) => {
      s.incidents = s.incidents.filter((i) => i.status !== 'open');
      for (let i = 0; i < 40; i++) { const t = tutPick(s, R, 'morning'); if (!t) break; act.tut.done(s, t.id); }
      if (needsChoice(s, R) === 'morning' || s.chat?.call) act.chat.decline(s);
      if (pendingCheckIn(s)) answerCheckIn(s, R, false);
    };
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = 21; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; s.mode = 'active'; s.queue = []; s.running = null;
    s.calendar = { comebacks: [], day0Weekday: 0 }; s.firstWeek08 = { personal: [], free: true };
    for (const m of s.members) m.state.stamina = 90;
    ensureHand(s, R); quiet(s); prepareMissions(s, R); prepareThemes(s, R, F);
    s.studio.mission.cards = [{ id: 'joint', why: 'plain', title: themeTitle('joint') }];
    const e = startTheme(s, R, F, 'joint', true); if (e) throw new Error(e);
    if (s.studio.mission.intro) finishIntro(s.studio);
    if (!goTheme(s, R)) throw new Error('확정 안 됨');
    rememberRec(s, R); s.company.balance = 5_000_000;
    const out = { solo: serialize(s) };
    for (const [id, opts] of [['duo', {}], ['joint', {}], ['dorm', {}]]) { const x = structuredClone(s), err = swapToday(x, R, id, undefined, undefined, opts); if (err) throw new Error(id + ' ' + err); quiet(x); out[id] = serialize(x); }
    return out;
  });
  await make.close();

  // 폰은 게임 안쪽 크기로(568×320 폰 = 720×406)
  const sizes = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  const open = async (save, width, height) => {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [];
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400 && /art\/practice/.test(r.url())) errors.push(r.status() + ' ' + r.url()); });
    await page.route('**/__seed__', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>seed</title>' }));
    await page.goto(base + '__seed__');
    await page.evaluate((x) => { localStorage.clear(); localStorage.setItem('debut-save', x); }, save);
    await page.goto(base + '?dev&layoutProbe&freeze&live');
    return { page, errors };
  };
  // 라이브 뒤에 그날의 「연습 끝」 이야기가 있으면(DEC-395) 읽고 밤으로
  const night = async (page) => {
    for (let i = 0; i < 12 && !await page.locator('nav.mtabs').isVisible(); i++) {
      for (const sel of ['.vn-skip', '.fw-acts .choice', '.vn-end']) { const b = page.locator(sel).first(); if (await b.isVisible() && await b.isEnabled()) { await b.click(); break; } }
      await page.waitForTimeout(300);
    }
    await page.locator('nav.mtabs').waitFor();
  };
  const start = async (page) => {
    await page.locator('.md').waitFor();
    await page.getByRole('button', { name: '하루 시작' }).first().click();
  };
  await Promise.all(sizes.map(async ([w, h]) => {
    const tag = `${w}x${h}`;
    for (const id of ['solo', 'duo', 'joint']) {
      const { page, errors } = await open(saves[id], w, h);
      await start(page);
      const live = page.locator('.plive');
      await live.waitFor();
      assert.equal(await page.locator('nav.mtabs').count(), 0, tag + ' 라이브 중에는 아래 탭이 없음');
      await page.locator('.plive-bar button').first().click(); // 멈춤: 넘기는 것은 그림을 눌러서
      const cuts = [], halves = new Set(); let noon = 0;
      for (let i = 0; i < 20 && await live.count(); i++) {
        const now = await page.locator('.plive-now .plive-pic').evaluate(async (e) => { if (e.tagName === 'IMG') await e.decode().catch(() => {}); return { cut: e.dataset.cut, ok: e.tagName !== 'IMG' || e.naturalWidth === 1216 }; });
        assert.ok(now.ok, `${tag} ${id} 그림을 받지 못함 ${now.cut}`);
        cuts.push(now.cut); halves.add(await live.getAttribute('data-live'));
        const people = await page.locator('.plive-pin li').evaluateAll((e) => e.map((x) => x.dataset.who));
        assert.ok(people.length >= 1 && people.length <= 2, `${tag} ${id} 한두 사람만`);
        assert.ok(people.includes(now.cut.slice(0, 3)), `${tag} ${id} 카드에 없는 사람의 그림 ${now.cut}`);
        await page.waitForTimeout(500); // 기록이 올라오는 움직임(.45초)이 끝난 뒤
        const off = await page.evaluate(() => {
          const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
          const bad = [], pin = box(document.querySelector('.plive-pin')), cam = box(document.querySelector('.plive-cam'));
          for (const e of document.querySelectorAll('.plive-bar button,.plive-title,.plive-pin li>*,.plive-row')) { const r = box(e); if (r.l < -1 || r.r > innerWidth + 1 || r.b > innerHeight + 1) bad.push(e.className + ' 화면 밖'); }
          for (const e of document.querySelectorAll('.plive-bar button')) { const r = box(e); if (r.h < 43.5 || r.w < 43.5) bad.push('작은 단추'); if (r.r > cam.r) bad.push('단추가 기록 칸 위'); }
          for (const e of document.querySelectorAll('.plive-row')) if (e.scrollWidth > e.clientWidth + 1) bad.push('기록이 넘침');
          const last = [...document.querySelectorAll('.plive-row')].at(-1); if (last && box(last).t < pin.b - 4) bad.push('마지막 기록이 능력치에 가림');
          for (const e of document.querySelectorAll('.plive :is(p,b,span,time,small,h2,button,em)')) if (e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) bad.push('작은 글자 ' + e.textContent);
          return bad;
        });
        assert.deepEqual(off, [], `${tag} ${id} ${i}`);
        if (dir) await page.screenshot({ path: join(dir, `${tag}-${id}-${i}.png`) });
        // 오전 끝: 저절로 넘어가지 않고, 보라 칸이나 그림을 눌러야 오후(DEC-403)
        const gate = page.locator('.plive-noon');
        if (await gate.count()) {
          noon++;
          assert.equal(await live.getAttribute('data-live'), 'am', tag + ' ' + id + ' 누르기 전에는 오전');
          const g = await gate.boundingBox(); assert.ok(g.x >= 0 && g.x + g.width <= w + 1 && g.y + g.height <= h + 1 && g.height >= 44, tag + ' 보라 칸이 화면 안');
          if (id === 'solo') { await gate.click(); assert.equal(await live.getAttribute('data-live'), 'pm', tag + ' 보라 칸을 누르면 오후'); continue; }
        }
        await page.locator('.plive-cam').click({ position: { x: 40, y: Math.round(h / 2) } });
      }
      assert.equal(noon, { solo: 1, duo: 1, joint: 0 }[id], tag + ' ' + id + ' 오전 끝에서 한 번 기다림');
      assert.deepEqual([...halves], { solo: ['am', 'pm'], duo: ['am', 'pm'], joint: ['am'] }[id], tag + ' ' + id + ' 오전 · 오후(그림 없는 촬영 · 휴식은 건너뜀)');
      assert.equal(await live.count(), 0, tag + ' ' + id + ' 끝나면 닫힘');
      await night(page);
      assert.deepEqual(errors, [], tag + ' ' + id);
      console.log(tag, id, cuts.join(' '));
      await page.close();
    }
  }));
  // 건너뛰기 · 저절로 끝남 · 쉬는 날
  const [w, h] = sizes[0];
  {
    const { page } = await open(saves.solo, w, h);
    await start(page); await page.locator('[data-live-skip]').click();
    await night(page); assert.equal(await page.locator('.plive').count(), 0, '건너뛰면 바로 밤');
    await page.close();
  }
  {
    const { page } = await open(saves.solo, w, h);
    await start(page); await page.locator('.plive').waitFor();
    await page.locator('.plive-noon').waitFor({ timeout: 60000 }); await page.waitForTimeout(3000);
    assert.equal(await page.locator('.plive').getAttribute('data-live'), 'am', '기다려도 저절로 오후가 되지 않음');
    await page.locator('.plive-noon').click();
    await page.locator('.plive').waitFor({ state: 'detached', timeout: 60000 });
    await night(page);
    await page.close();
  }
  {
    const { page } = await open(saves.dorm, w, h);
    // 쉬는 날: 숙소에 들른 이야기 한 편만(#408 원고). 연습 능력치와 오전 끝 없이 끝나고 밤으로
    await start(page); await page.locator('.plive').waitFor();
    assert.match(await page.locator('.plive-title').innerText(), /숙소 휴식/, '쉬는 날에는 숙소 이야기만');
    for (let i = 0; i < 12 && await page.locator('.plive').count(); i++) { assert.equal(await page.locator('.plive-noon').count(), 0, '쉬는 날에는 오전 끝이 없음'); await page.locator('.plive-cam').click({ position: { x: 40, y: Math.round(h / 2) } }); await page.waitForTimeout(150); }
    await night(page);
    assert.equal(await page.locator('.plive').count(), 0, '숙소 이야기가 끝나면 닫힘');
    await page.close();
  }
  console.log('연습실 라이브 확인 끝');
} finally { await browser?.close(); await server.close(); }
