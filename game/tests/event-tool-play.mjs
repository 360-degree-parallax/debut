// 이벤트 툴에서 넣은 이벤트를 진짜 게임 화면에서 끝까지 누른다: 글 → 답 → 지표 게이지 → 다음 고르기 → 다른 이벤트로 넘어감 → 끝, 하루 진행 사이(점심), LINK 답장, PULSE · 메일, 주말 밤.
// 실행(game/에서): node tests/event-tool-play.mjs   (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createServer } from 'vite';
import { skipEvening } from './skip-evening.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const say = (who, text) => ({ c: 'say', who, text });
const ask = (...opts) => ({ c: 'ask', opts });
const plus = (stat, who, a) => ({ stat, who, op: '+', a });
const scene = (title, cmds, more = {}) => ({ title, kind: '장면', cmds, ...more });
const db = JSON.parse(readFileSync('data/event-db.json', 'utf8')), days = JSON.parse(readFileSync('data/event-days.json', 'utf8'));
db.stats = { 'v.rec': { name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100 } };
db.events = {
  'e.rec': scene('녹음실의 아침', [
    say('', '녹음실 불이 하나씩 켜진다.'), say('T01', '형, 오늘 첫 곡부터 갈까요?'),
    ask({ id: 'p', label: '한 번에 가 보자.', fx: [plus('v.rec', 'team', 60), plus('rapport', 'T01', 3), plus('stamina', 'T01', -4)], list: [say('T01', '좋아요. 목 풀고 올게요.')] }, { id: 'q', label: '천천히 하자.' }),
    say('T02', '물 여기 있어.'),
    { c: 'if', stat: 'v.rec', who: 'team', arms: [{ id: 'x', min: 50, go: 'e.good' }, { id: 'y', go: 'e.bad' }] }], { art: 'tut/practice' }),
  'e.good': scene('잘 나온 녹음', [say('T03', '방금 거 진짜 좋았어요.'), ask({ id: 'p', label: '한 번 더 들어 보자.', fx: [plus('v.rec', 'team', 5)] }), say('T20', '저 소름 돋았어요, {이름} 매니저님.')], { art: 'tut/practice' }),
  'e.bad': scene('다시 하는 녹음', [say('T03', '다시 해야겠죠?')]),
  'e.first': scene('고르기부터', [ask({ id: 'p', label: '문을 연다', fx: [plus('v.rec', 'team', 1)] }, { id: 'q', label: '그냥 간다' }), say('', '문 안쪽에서 웃음소리가 난다.')], { art: 'tut/office' }),
  'e.quiet': scene('말없이', [{ c: 'set', ...plus('v.rec', 'team', 7) }]),
  'e.noon': scene('점심의 말', [say('T02', '김밥은 두 줄이지.'), ask({ id: 'p', label: '세 줄 사 올게.', fx: [plus('chemi', 'T02', 2)] })]),
  'e.link': { title: '지금 뭐 해요', kind: 'LINK', room: 'T03', cmds: [say('T03', '지금 뭐 해요?'), say('T03', '저 연습실 앞인데'),
    ask({ id: 'p', label: '금방 갈게.', fx: [plus('chemi', 'T03', 2)] }, { id: 'q', label: '오늘은 못 가.' }), say('T03', '그럼 기다릴게요'), ask({ id: 'p', label: '커피 사 갈게.' }), say('T03', '저 아이스요')] },
  'e.pulse': { title: '연습 끝', kind: 'PULSE', cmds: [say('T01', '오늘 녹음 끝. 목이 다 쉬었다.'), say('T02', '물 마셔')] },
  'e.mail': { title: '초대장', kind: '메일', cmds: [say('', '토요일 라이브 초대'), say('', '두 자리를 비워 둘게요.')] },
  'e.sat': scene('토요일 밤', [say('T01', '주말인데 아직 계셨네요.')]),
  'e.sat1': scene('첫 토요일', [say('T20', '오늘은 푹 쉬어요.')]),
  'e.sun1': scene('첫 일요일', [say('T02', '내일 일찍 보자.')]),
};
Object.assign(days.scenes, {
  'e.rec': { day: 9, spot: 'morning' }, 'e.first': { day: 9, spot: 'night' }, 'e.quiet': { day: 9, spot: 'side' }, 'e.noon': { day: 21, spot: 'noon' },
  'e.link': { day: 10, spot: 'morning' }, 'e.pulse': { day: 10, spot: 'morning' }, 'e.mail': { day: 10, spot: 'morning' }, 'e.sat': { day: 12, spot: 'night' },
  'e.sat1': { day: 5, spot: 'night' }, 'e.sun1': { day: 6, spot: 'night' },
});
const server = await createServer({
  server: { hmr: false, host: '127.0.0.1', port: 0 },
  plugins: [{ name: 'test-events', enforce: 'pre', load: (id) => (id.endsWith('/data/event-db.json') ? JSON.stringify(db) : id.endsWith('/data/event-days.json') ? JSON.stringify(days) : null) }],
});
await server.listen();
const base = server.resolvedUrls.local[0], errors = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const blank = async (page) => {
    await page.route('**/__seed__', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>seed</title>' }));
    await page.goto(base + '__seed__', { timeout: 90000 });
  };
  const make = await browser.newPage();
  await blank(make);
  const saves = await make.evaluate(async (old) => {
    const { act, newStoryGame, R, F } = await import('/src/game.ts');
    const { monday } = await import('/src/dev/saves.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureHand } = await import('/src/core/hand.ts');
    const { ensureFeed } = await import('/src/core/feed.ts');
    const { prepareMissions, finishIntro } = await import('/src/core/mission-flow.ts');
    const { prepareThemes, startTheme, goTheme, themeTitle } = await import('/src/core/week-theme.ts');
    const { rememberRec } = await import('/src/core/today-swap.ts');
    const { draft } = await import('/src/core/studio.ts');
    // 본편을 모두 읽은 저장이라 새 이벤트만 나온다
    const at = (day, phase = 'morning') => {
      const s = monday();
      Object.assign(s, { day, phase, minute: phase === 'night' ? 1260 : R.dayStartMinute, incidents: [], queue: [], running: null, hand: null });
      for (const id of old) s.opening.t4.flags['s:' + id] = '1';
      if (s.chat) { s.chat.call = null; s.chat.threads = []; }
      ensureHand(s, R); s.studio = draft(s, R);
      return s;
    };
    // 오전과 오후에 모두 그림이 있는 날(tests/practice-live-ui.mjs와 같은 판)
    const live = newStoryGame(3);
    act.nameCompany(live, '일신기획'); act.prologue(live, '매니저', 'f', 'nerve'); act.t4.done(live, true); act.t4.nameGroup(live, 'OVERTIME'); act.t4.done(live, false);
    Object.assign(live, { day: 21, hand: null, minute: R.dayStartMinute, phase: 'morning', mode: 'active', queue: [], running: null, incidents: [], calendar: { comebacks: [], day0Weekday: 0 }, firstWeek08: { personal: [], free: true } });
    for (const m of live.members) m.state.stamina = 90;
    for (const id of old) live.opening.t4.flags['s:' + id] = '1';
    ensureHand(live, R);
    prepareMissions(live, R); prepareThemes(live, R, F);
    live.studio.mission.cards = [{ id: 'joint', why: 'plain', title: themeTitle('joint') }];
    const e = startTheme(live, R, F, 'joint', true); if (e) throw new Error(e);
    if (live.studio.mission.intro) finishIntro(live.studio);
    if (!goTheme(live, R)) throw new Error('확정 안 됨');
    rememberRec(live, R);
    const link = at(10), mail = at(10, 'night'); ensureFeed(link, R);
    return Object.fromEntries(Object.entries({ morning: at(9), night: at(9, 'night'), live, link, mail, first: at(5), sat: at(12) }).map(([k, s]) => [k, serialize(s)]));
  }, Object.keys(days.scenes).filter((id) => !id.startsWith('e.')));
  await make.close();

  for (const [width, height, phone] of [[1363, 800], [568, 320, true]]) {
    const tag = `${width}x${height}`;
    const open = async (save) => {
      const c = await browser.newContext({ viewport: { width, height }, ...(phone ? { isMobile: true, hasTouch: true } : {}) }), p = await c.newPage();
      p.setDefaultTimeout(20000);
      p.on('pageerror', (e) => errors.push(`${tag} ${e.message}`));
      p.on('console', (m) => m.type() === 'error' && errors.push(`${tag} ${m.text()} ${m.location().url}`));
      await blank(p);
      await p.evaluate((x) => { localStorage.clear(); localStorage.setItem('debut-save', x); }, save);
      await p.goto(base + '?dev&freeze&live', { timeout: 90000 });
      await p.locator('iframe').waitFor();
      const g = p.frameLocator('iframe');
      return { p, g, close: () => c.close(), shot: async (name) => { await p.waitForTimeout(700); if (process.env.SHOT) await p.screenshot({ path: join(process.env.SHOT, `scene-${tag}-${name}.png`) }); },
        save: () => p.evaluate(() => JSON.parse(localStorage.getItem('debut-save'))) };
    };
    const tap = (l, o) => (phone ? l.tap(o) : l.click(o));
    /** 답이 나올 때까지 · 끝까지 넘긴다 */
    const to = async (g, sel) => {
      for (let i = 0; i < 30 && !(await g.locator(sel).first().isVisible()); i++) {
        const n = g.locator('.vn-next');
        if (await n.isVisible()) await tap(n, { timeout: 1500 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 60));
      }
      await g.locator(sel).first().waitFor();
    };
    const fits = async (g, sel) => {
      const off = await g.locator(sel).evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => ({ t: e.textContent, r: e.getBoundingClientRect(), w: innerWidth, h: innerHeight })).filter(({ r, w, h }) => r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1).map((x) => x.t));
      assert.deepEqual(off, [], `${tag} ${sel} 화면 밖`);
    };
    const choices = '.vn-chwrap .choice', stage = (id) => `[data-scene="${id}"]`;

    // 아침 장면
    let { p, g, shot, save, close } = await open(saves.morning);
    await g.locator(stage('e.rec')).waitFor({ timeout: 90000 });
    assert.match(await g.locator('.sl-text').first().innerText(), /녹음실 불이/);
    await shot('1-start');
    await to(g, choices);
    assert.deepEqual(await g.locator(choices + ' .c-label').allInnerTexts(), ['한 번에 가 보자.', '천천히 하자.']);
    assert.equal(await g.locator('.vn-gauge').count(), 0);
    assert.doesNotMatch(await g.locator('.vn').innerText(), /녹음 결과|신뢰도|체력/, '고르기 전에는 지표를 알리지 않는다');
    await fits(g, choices); await shot('2-choice');
    await tap(g.locator(choices).first());
    await g.locator('.vn-gauge').waitFor();
    await shot('3-gauge'); await fits(g, '.vn-gauge');
    assert.match((await g.locator('.vn-gauge').innerText()).replace(/\s+/g, ' '), /녹음 결과.*신뢰도.*체력|신뢰도.*체력.*녹음 결과/);
    const mid = await save();
    assert.equal(mid.story.vars['team.v.rec'], 60);
    await p.reload(); await g.locator(stage('e.rec')).waitFor(); // 이어 하기
    assert.equal((await save()).story.vars['team.v.rec'], 60);
    await to(g, choices);
    assert.deepEqual(await g.locator(choices + ' .c-label').allInnerTexts(), ['한 번 더 들어 보자.']); // 60이라 잘 나온 녹음으로 넘어왔다
    await shot('4-jump');
    await tap(g.locator(choices).first());
    await g.locator('.vn-gauge').waitFor();
    await to(g, '.vn-end');
    assert.match(await g.locator('.sl-text').first().innerText(), /한결 매니저님/);
    await shot('5-last');
    await tap(g.locator('.vn-end').first());
    await g.locator(stage('e.rec')).waitFor({ state: 'detached' });
    await shot('6-home');
    const end = await save();
    assert.deepEqual([end.story.runs, end.story.vars['team.v.rec'], 'e.good=p' in end.story.seen], [{}, 65, true]);
    await close();

    // 밤: 고르기부터 시작하는 장면. 끝나면 글 없는 이벤트가 화면 없이 지나간다
    ({ p, g, shot, save, close } = await open(saves.night));
    await g.locator(choices).first().waitFor({ timeout: 90000 });
    await fits(g, choices); await shot('7-choice-first');
    await tap(g.locator(choices).first()); await to(g, '.vn-end'); await tap(g.locator('.vn-end').first());
    await g.locator(stage('e.first')).waitFor({ state: 'detached' });
    await p.waitForTimeout(300);
    assert.deepEqual([(await save()).story.vars['team.v.rec'], (await save()).story.runs], [8, {}]);
    await close();

    // 연습실 라이브 사이의 점심
    ({ g, shot, close } = await open(saves.live));
    await tap(g.getByRole('button', { name: '하루 시작' }).first());
    await tap(g.locator('[data-live-skip]')); // 오전 연습
    await g.locator(stage('e.noon')).waitFor();
    await to(g, choices); await shot('8-noon');
    await tap(g.locator(choices).first()); await g.locator('.vn-gauge').waitFor(); await to(g, '.vn-end'); await tap(g.locator('.vn-end').first());
    await tap(g.locator('[data-live-skip]')); // 오후 연습
    await g.locator('nav.mtabs').waitFor();
    await close();

    // LINK · PULSE · 메일
    ({ p, g, shot, save, close } = await open(saves.link));
    const tab = (name) => tap(g.locator('.mtabs button', { hasText: name })), chips = g.locator('.lkx-answer-row .lk-chip');
    await g.locator('nav.mtabs').waitFor({ timeout: 90000 });
    await tab('LINK'); await shot('9-link-list');
    await tap(g.locator('.lkx-facecard', { hasText: '도하' }));
    await chips.nth(1).waitFor();
    assert.deepEqual(await chips.allInnerTexts(), ['금방 갈게.', '오늘은 못 가.']);
    await shot('10-link');
    await tap(chips.first());
    await g.locator('.lkx-answer-row .lk-chip', { hasText: '커피' }).waitFor();
    await shot('11-link-next');
    await tap(chips.first());
    await g.locator('.chat-log', { hasText: '저 아이스요' }).waitFor();
    await shot('12-link-end');
    assert.deepEqual((await save()).story.runs, {});
    await tap(g.locator('.lkx-back')); await tab('PULSE');
    await g.getByText('오늘 녹음 끝. 목이 다 쉬었다.').first().waitFor(); await shot('13-pulse');
    await close();
    ({ g, shot, close } = await open(saves.mail)); // 메일은 연락이 없는 시간에 오므로 밤에 본다
    await skipEvening(g);
    await tap(g.locator('.mtabs button', { hasText: 'POST' }));
    await tap(g.getByText('토요일 라이브 초대').first()); await g.getByText('두 자리를 비워 둘게요.').first().waitFor(); await shot('14-mail');
    await close();

    // 주말 밤의 장면을 읽고 월요일로: 첫 주말은 이틀 내내, 그 뒤는 토요일
    for (const [name, want, monday] of [['first', ['e.sat1', 'e.sun1'], 7], ['sat', ['e.sat'], 14]]) {
      ({ g, shot, save, close } = await open(saves[name]));
      const seen = new Set();
      for (let i = 0; i < 160 && (await save()).day < monday; i++) {
        for (const id of want) if (!seen.has(id) && await g.locator(stage(id)).count()) { seen.add(id); await shot('15-' + id.slice(2)); }
        for (const sel of ['[data-free-go]', '.wkr-answer', '.wkr-go', '.vn-end', '.vn-next', 'button:text-matches("^(일|월)요일로")']) {
          const b = g.locator(sel).first();
          if (await b.isVisible() && await tap(b, { timeout: 1500 }).then(() => true, () => false)) break; // 누르는 사이 화면이 바뀌면 다시 본다
        }
        await new Promise((ok) => setTimeout(ok, 200));
      }
      assert.deepEqual([[...seen], (await save()).day], [want, monday], `${tag} ${name} 주말`);
      await close();
    }
    console.log(tag, 'OK');
  }
  assert.deepEqual(errors, []);
  console.log('event-tool-play OK');
} finally { await browser?.close(); await server.close(); }
