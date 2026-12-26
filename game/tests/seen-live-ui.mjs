// DEC-372 직접 본 장면이 연습실 라이브 안에서 열리고, 답하면 밤에 다시 안 나오며, 건너뛰면 밤에 한 번 나오는지 가로 여섯 크기에서 확인.
// 실행(game/에서): node tests/seen-live-ui.mjs   (LAYOUT_SHOTS=폴더, SIZE=720x406 은 practice-live-ui와 같음)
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
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'seen-live');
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
    const { dayCards } = await import('/src/core/morning-card.ts');
    const { setPick, picksNow, confirmMorning } = await import('/src/core/morning-detail.ts');
    const { pendingSeen } = await import('/src/core/seen.ts');
    const { pendingLife } = await import('/src/core/life-night.ts');
    const { draft } = await import('/src/core/studio.ts');
    const { liveParts, sceneSpot } = await import('/src/ui/practice-live.ts');
    const nightStory = (s) => { for (let i = 0; i < 40; i++) { const t = tutPick(s, R, 'night'); if (!t) break; if (t.choice && !t.choice.picked) act.tut.choose(s, t.id, t.choice.options[0].id); if (!act.tut.done(s, t.id)) break; } };
    const day = (s, calm = false) => {
      const list = dayCards(s, draft(s, R), R), e = confirmMorning(s, R, picksNow(s, draft(s, R), R, list));
      if (e) return e;
      for (let i = 0; i < 10 && s.phase !== 'night'; i++) { quiet(s); act.week.run(s, () => true, { morning: true }); if (calm && s.phase !== 'night' && s.incidents.some((i) => i.status === 'open')) return '낮에 사건이 끼어 라이브가 멈추는 날'; }
      return s.phase === 'night' ? '' : '밤이 안 옴';
    };
    const morning = (seed, act_) => {
      const s = newStoryGame(seed);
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
      // 월요일 밤에는 정해진 이야기가 있어 장면이 쉬므로, 하루를 보내고 화요일 아침부터
      day(s); nightStory(s); act.endDay(s); quiet(s);
      if (s.day !== 22 || s.phase !== 'morning') throw new Error('화요일 아침이 아님 ' + s.day + s.phase);
      const err = swapToday(s, R, act_, undefined, undefined, {}); if (err) throw new Error(err);
      quiet(s); s.studio = draft(s, R); return s;
    };
    // 실제 카드를 골라 하루를 끝까지 돌려 보고, 라이브 안에서 장면이 열리는 아침만 사람마다 하나씩
    const out = {};
    for (let seed = 1; seed <= 60 && Object.keys(out).length < 4; seed++) for (const id of ['duo', 'joint']) {
      const base = morning(seed, id);
      for (const { half, cards } of dayCards(base, base.studio, R)) for (const c of cards) {
        const x = structuredClone(base);
        if (setPick(x, R, half, c.id)) continue;
        const save = serialize(x), run = structuredClone(x);
        if (day(run, true)) continue;
        const n = pendingSeen(run);
        if (n && !out[n.member] && pendingLife(run)?.kind === 'seen' && sceneSpot(liveParts(run), n) >= 0) out[n.member] = { save, pick: c.name };
      }
    }
    return out;
  });
  await make.close();

  // 폰은 게임 안쪽 크기로(568×320 폰 = 720×406)
  const sizes = [[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].filter(([w, h]) => !process.env.SIZE || process.env.SIZE.split(',').includes(w + 'x' + h));
  const open = async (save, width, height) => {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [];
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400 && /art\/(practice|story)/.test(r.url())) errors.push(r.status() + ' ' + r.url()); });
    await page.route('**/__seed__', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>seed</title>' }));
    await page.goto(base + '__seed__');
    await page.evaluate((x) => { localStorage.clear(); localStorage.setItem('debut-save', x); }, save);
    await page.goto(base + '?dev&layoutProbe&freeze&live');
    return { page, errors };
  };
  const start = async (page) => {
    await page.locator('.md').waitFor();
    await page.getByRole('button', { name: '하루 시작' }).first().click();
  };
  const ids = Object.keys(saves);
  console.log('장면이 열리는 사람', ids.map((id) => id + ' ' + saves[id].pick).join(' · '));
  assert.ok(ids.length >= 2, '장면이 열리는 날을 찾지 못함');
  const stored = (page) => page.evaluate(() => { const j = JSON.parse(localStorage.getItem('debut-save')), s = j.state ?? j; return { night: s.seen?.night ?? null, stories: s.seen?.stories ?? {}, day: s.day, members: JSON.stringify(s.members) }; });
  const measure = (page) => page.evaluate(() => {
    const bad = [], box = (e) => e.getBoundingClientRect(), pin = box(document.querySelector('.plive-pin')), picks = [...document.querySelectorAll('.plive-picks button')];
    for (const e of document.querySelectorAll('.plive-bar button,.plive-title,.plive-pin li>*,.plive-picks button')) { const r = box(e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) bad.push(e.className + ' 화면 밖'); }
    for (const e of picks) { const r = box(e); if (r.height < 43.5) bad.push('작은 답 단추'); if (e.scrollWidth > e.clientWidth + 1) bad.push('답이 잘림 ' + e.textContent); if (r.top < pin.bottom) bad.push('답이 능력치에 가림'); }
    const last = [...document.querySelectorAll('.plive-row')].at(-1), r = box(last);
    if (r.top < pin.bottom - 4 || r.bottom > (picks[0] ? box(picks[0]).top : innerHeight) + 1) bad.push('마지막 줄이 가림 ' + last.textContent);
    for (const e of document.querySelectorAll('.plive :is(p,b,small,h2,button)')) if (e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 13) bad.push('작은 글자 ' + e.textContent);
    return bad;
  });
  /** 멈춰 두고 그림을 눌러 장면이 열릴 때까지 */
  const toScene = async (page) => {
    await start(page); await page.locator('.plive').waitFor();
    await page.locator('.plive-bar button').first().click();
    for (let i = 0; i < 20 && !await page.locator('.plive[data-seen-live]').count(); i++) { await page.locator('.plive-cam').click({ position: { x: 40, y: 150 } }); await page.waitForTimeout(80); }
    await page.locator('.plive[data-seen-live]').waitFor({ timeout: 3000 });
  };
  await Promise.all(sizes.map(async ([w, h]) => {
    for (const id of ids) {
      const { page, errors } = await open(saves[id].save, w, h), tag = `${w}x${h} ${id}`;
      await toScene(page);
      const was = await stored(page);
      assert.equal(await page.locator('.plive').getAttribute('data-seen-live'), id, tag);
      assert.equal(await page.locator('.vn').count(), 0, tag + ' 따로 뜨는 이야기 화면이 없음');
      let answered = false;
      for (let i = 0; i < 24 && await page.locator('.plive[data-seen-live]').count(); i++) {
        await page.waitForTimeout(500);
        assert.deepEqual(await measure(page), [], `${tag} ${i}`);
        if (dir) await page.screenshot({ path: join(dir, `${w}-${id}-${String(i).padStart(2, '0')}.png`) });
        const pick = page.locator('[data-seen-pick]').first();
        if (await pick.count()) { await pick.click(); answered = true; } else await page.locator('.plive-cam').click({ position: { x: 40, y: 150 } });
      }
      assert.equal(await page.locator('.plive[data-seen-live]').count(), 0, tag + ' 장면이 끝나지 않음');
      const now = await stored(page);
      assert.equal(now.night, null, tag + ' 닫은 장면이 남음'); assert.notDeepEqual(now.stories, was.stories, tag + ' 본 기록이 저장되지 않음');
      assert.equal(now.members, was.members, tag + ' 멤버 값이 바뀜');
      // 이어서 끝까지 → 밤에 같은 장면이 다시 뜨지 않음
      for (let i = 0; i < 20 && await page.locator('.plive').count(); i++) { await page.locator('.plive-cam').click({ position: { x: 40, y: 150 } }).catch(() => {}); await page.waitForTimeout(80); }
      await page.locator('nav.mtabs').waitFor(); assert.equal(await page.locator('[data-seen]').count(), 0, tag + ' 밤에 또 나옴');
      assert.deepEqual(errors, [], tag); console.log(tag, answered ? '답함' : '읽음');
      await page.close();
    }
  }));
  // 건너뛰면 지금처럼 밤에 한 번 · 가만히 두어도 답 앞까지 저절로 나옴
  const [w, h] = sizes[0], ask = ids.find((id) => id !== 'T01') ?? ids[0];
  await Promise.all([async () => {
    const { page } = await open(saves[ask].save, w, h);
    await start(page); await page.locator('[data-live-skip]').click();
    await page.locator('nav.mtabs').waitFor(); assert.equal((await stored(page)).night?.member, ask, '건너뛴 장면은 밤에 남음');
    // 급한 일이 있으면 그것이 먼저라, 치우고 다시 열어 밤의 장면을 확인
    await page.evaluate(() => { const j = JSON.parse(localStorage.getItem('debut-save')), s = j.state ?? j; s.incidents = s.incidents.filter((i) => i.status !== 'open'); sessionStorage.setItem('x', JSON.stringify(j)); });
    await page.goto(base + '__seed__'); await page.evaluate(() => localStorage.setItem('debut-save', sessionStorage.getItem('x')));
    await page.goto(base + '?dev&layoutProbe&freeze&live');
    // 그날 밤의 다른 이야기 화면 위에 놓일 수 있어, 장면 제목이 있는 화면을 찾음
    await page.locator('.vn').filter({ hasText: /남은 십 분|녹음 두 개|사진 한 장 더/ }).first().waitFor();
    await page.close();
  }, async () => {
    const { page } = await open(saves[ask].save, w, h);
    await start(page);
    // 오후 장면이면 점심에서 한 번 눌러야 오후로 넘어감(DEC-403). 나머지는 저절로
    for (let i = 0; i < 160 && !await page.locator('.plive[data-seen-live]').count(); i++) { if (await page.locator('.plive.at-noon').count()) await page.locator('.plive-cam').click({ position: { x: 40, y: 150 } }); await page.waitForTimeout(250); }
    await page.locator('.plive[data-seen-live]').waitFor({ timeout: 1000 });
    await page.locator('[data-seen-pick]').first().waitFor({ timeout: 40000 }); await page.close();
  }].map((f) => f()));
  console.log('라이브 안의 직접 본 장면 확인 끝');
} finally { await browser?.close(); await server.close(); }
