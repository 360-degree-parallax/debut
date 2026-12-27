// P1(멤버가 먼저 움직이는 생활): 밤에 온 만남 제안을 LINK에서 받고, 운영 창에서 상태를 본다. 가로 여섯 크기에서 글과 단추가 잘리거나 겹치지 않는지.
// 실행(game/에서): node tests/world-ui.mjs · LAYOUT_SHOTS=폴더면 캡처도 남김
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const server = await createServer({ server: { host: '127.0.0.1', port: 5261 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const dir = process.env.LAYOUT_SHOTS && join(process.env.LAYOUT_SHOTS, 'world');
if (dir) mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const make = await browser.newPage();
  await make.goto(base + '?dev&layoutProbe&freeze&seed=3', { timeout: 90000 });
  await make.locator('.start-photo').waitFor({ timeout: 90000 });
  const [save, tale, spot, past, rift, chart, asked] = await make.evaluate(async () => {
    const { act, newStoryGame, R } = await import('/src/game.ts');
    const { serialize } = await import('/src/core/save.ts');
    const { ensureChat } = await import('/src/core/chat.ts');
    const { tutPick } = await import('/src/core/tutscene.ts');
    const { sendInvite } = await import('/src/core/life/invite.ts');
    const s = newStoryGame(3);
    act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
    s.day = 37; s.hand = null; s.minute = 1140; s.phase = 'night'; s.mode = 'active'; s.queue = []; s.running = null; s.incidents = []; s.inbox = [];
    s.calendar = { comebacks: [], day0Weekday: 0 };
    s.firstWeek08 = { personal: [], free: true };
    for (let i = 0; i < 60; i++) { const t = tutPick(s, R, 'night'); if (!t) break; if (t.choice && !t.choice.picked) act.tut.choose(s, t.id, t.choice.options[0].id); if (!act.tut.done(s, t.id)) break; }
    if (s.chat?.call) act.chat.decline(s);
    for (const m of s.members) { s.rel.mgr[m.id].rapport = 45; m.state.stamina = 70; }
    s.rel.mgr.T03.sharedLast = 10; for (const id of ['T01', 'T02', 'T20']) s.rel.mgr[id].sharedLast = 36;
    const ch = ensureChat(s); ch.threads = []; delete ch.delivery;
    const { sendStory } = await import('/src/core/life/story-link.ts');
    const t = structuredClone(s);
    if (!sendInvite(s, R)) throw new Error('만남 제안이 안 열림');
    t.teamOps = { numbers: {}, text: {}, journal: [], work: [{ day: 35, kind: 'bundle', id: 'compare_post', n: 2 }] };
    const plain = serialize(t);
    const { sendMemo } = await import('/src/core/life/memo.ts');
    const m = structuredClone(t);
    m.day = 44; m.checkpoint.day = 45; m.teamOps = { numbers: { memoSeq: 1 }, text: {}, journal: [], memos: [{ id: 1, member: 'T20', kind: 'leak', day: 40 }] };
    if (!sendMemo(m, R)) throw new Error('지난 일이 안 열림');
    const c = structuredClone(t);
    c.rel.pairs['T01|T03'].crack = 62;
    const split = serialize(c);
    // 연습 불참 면담이 LINK로 와 있는 밤
    const { sendAsk } = await import('/src/core/life/ask.ts');
    const k = structuredClone(c);
    k.teamOps.text.caseT01 = '지난번 면담 뒤에도 피로가 남았다고 합니다.'; k.teamOps.numbers.dueT20 = k.day + 1;
    if (!sendAsk(k, R, ['case'])) throw new Error('불참 면담이 안 열림');
    const nag = serialize(k);
    // 데뷔 활동 둘째 주: 라이벌이 새 노래를 앞두고 있다
    const { growNova } = await import('/src/core/life/nova.ts');
    const { ensureActivity } = await import('/src/core/activity.ts');
    const v = structuredClone(t);
    v.day = 92; v.company.debutDay = 84; v.calendar = { comebacks: [84], day0Weekday: 0 };
    ensureActivity(v, R, { ...R, calendar: v.calendar });
    const n = growNova(v, v.teamOps, 13, R);
    n.come = 15; n.ranks = [{ day: 90, us: 6, nova: 4 }];
    v.inbox.push({ id: 'nova:soon:d90', day: 90, minute: 1200, channel: 'news', from: 'system', to: 'manager', read: false, text: 'NHF가 2주 뒤 새 노래를 낸다.' });
    // 진태건의 네 번째 장(갈등)이 LINK로 와 있는 밤
    t.day = 44; t.teamOps = { numbers: { storyT02: 3, nextstoryT02: 44, storyAskT01: 44, storyAskT03: 44, storyAskT20: 44 }, text: { storyT02: '메인 안무 제안', outcomeT02: '메인 안무 제안 개인 무대 공개' }, journal: [] };
    if (!sendStory(t, R)) throw new Error('개인 이야기가 안 열림');
    return [serialize(s), serialize(t), plain, serialize(m), split, serialize(v), nag];
  });
  await make.close();
  const SIZES = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]];
  const fits = (g, root) => g.evaluate((sel) => {
    const out = [], r = document.querySelector(sel), box = (e) => e.getBoundingClientRect(), R = box(r);
    // 스크롤로 가려진 단추(지난 말풍선의 반응 단추)는 뺀다: 한가운데를 눌러 닿는 것만
    const b = [...r.querySelectorAll('button')].filter((e) => { const x = box(e), at = document.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2); return !!at && e.contains(at); });
    if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) out.push('화면 밖');
    for (const e of b) if (e.scrollWidth > e.clientWidth + 1) out.push('잘린 단추 ' + e.textContent);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      if (b[i].contains(b[j]) || b[j].contains(b[i])) continue;
      const x = box(b[i]), y = box(b[j]);
      if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push('겹친 단추 ' + b[i].textContent + ' · ' + b[j].textContent);
    }
    return out;
  }, root);
  const open = async (width, height, data = save) => {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(height <= 430 ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript((x) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('debut-save', x); } }, data);
    const p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base + '?freeze', { timeout: 90000 });
    await p.waitForFunction(() => document.querySelector('iframe[title=DEBUT]') || document.querySelector('.mtabs, .vn'), null, { timeout: 60000 });
    const g = await p.locator('iframe[title=DEBUT]').count() ? p.frames().find((f) => f.url().includes('gameViewport')) : p.mainFrame();
    await g.locator('.mtabs').waitFor();
    return { ctx, p, g, errors };
  };
  const check = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height);
    const state = () => g.evaluate(() => { const x = JSON.parse(localStorage.getItem('debut-save')); return x.state ?? x; });
    const shot = async (name) => { if (dir) { await g.evaluate(() => document.fonts.ready.then(() => true)); await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); } };
    await shot('0-밤');
    // LINK에서 제안을 열고 수락
    await g.locator('.mtabs button', { hasText: 'LINK' }).click();
    await g.locator('.chat [data-room=T03]:visible').first().click();
    await g.getByText('기다리는 걸로 할까요?').or(g.getByText('제가 혼자 왔어요')).first().waitFor();
    await shot('1-제안');
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 제안');
    await g.getByRole('button', { name: /남는 건 내 거야|기다려/ }).first().click();
    await g.getByText(/남도하는 음료|창가에 앉은/).first().waitFor();
    await shot('2-만남');
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 만남');
    const s = await state();
    assert.equal(s.teamOps.personal, 37, at + ' 저녁 한 번');
    assert.equal(s.teamOps.invite, undefined, at);
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, 'LINK 제안 · 수락 통과');
  };
  // 개인 이야기: LINK로 온 장을 열면 만난 장면이 같은 방에 남고, 운영 창에 다음 때가 보인다
  const chapter = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, tale);
    const shot = async (name) => { if (dir) await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); };
    await g.locator('.mtabs button', { hasText: 'LINK' }).click();
    await g.locator('.chat [data-room=T02]:visible').first().click();
    await g.getByRole('button', { name: '지금 갈게.' }).waitFor();
    await shot('3-이야기');
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 이야기');
    await g.getByRole('button', { name: '지금 갈게.' }).click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.teamOps.numbers.storyT02 === 4 && s.teamOps.personal === 44; });
    await shot('4-장면');
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 장면');
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '개인 이야기 통과');
  };
  // 장소 장면: 운영 창에서 들르면 장면과 두 가지 말이 보이고, 다시 불러와도 그대로다
  const place = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, spot);
    const shot = async (name) => { if (dir) await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); };
    const box = g.locator('.life-box');
    await g.locator('.life-open').click();
    await box.locator('nav button', { hasText: '자유 시간' }).click();
    await box.getByRole('button', { name: /들르기/ }).click();
    await box.getByRole('button', { name: '요새 뭐 듣고 있어?' }).waitFor();
    await shot('5-장소');
    assert.deepEqual(await fits(g, '.life-box'), [], at + ' 장소');
    const before = await box.locator('h3 + p').innerText();
    await box.getByRole('button', { name: '요새 뭐 듣고 있어?' }).click();
    await g.getByText('매니저님 오셨잖아요.', { exact: false }).waitFor();
    assert.ok((await box.locator('h3 + p').innerText()).startsWith(before.slice(0, 40)), at + ' 같은 장면');
    assert.deepEqual(await fits(g, '.life-box'), [], at + ' 대답');
    await shot('6-대답');
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '장소 이야기 통과');
  };
  // 지난 일: 평가 전날 멤버가 실제로 있었던 일을 꺼내고, 긴 사과 답도 잘리지 않는다
  const recall = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, past);
    await g.locator('.mtabs button', { hasText: 'LINK' }).click();
    await g.locator('.chat [data-room=T20]:visible').first().click();
    const sorry = g.getByRole('button', { name: /믿고 한 얘기였는데/ });
    await sorry.waitFor();
    if (dir) await p.screenshot({ path: join(dir, `${at}-7-기억.png`), animations: 'disabled' });
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 기억');
    await sorry.click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return !!s.teamOps.memos[0].used && s.teamOps.numbers.mendT20 === 58; });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '지난 일 통과');
  };
  // 업무 위임: 팬레터와 게시물을 따로 맡기고 처리 내역을 본다
  const entrust = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, spot);
    // 운영 창에는 없고 「할 일과 기록」의 맡긴 일 탭에만 있다
    await g.locator('.life-open').click();
    assert.equal(await g.locator('.life-box nav button', { hasText: '업무 위임' }).count(), 0);
    await g.locator('.life-box header button').click();
    await g.locator('.mtabs button', { hasText: 'TEAM' }).click();
    await g.getByRole('tab', { name: '나와 회사', exact: true }).click();
    await g.locator('[data-office=note]').click();
    await g.getByRole('tab', { name: '맡긴 일', exact: true }).click();
    const one = g.locator('[data-entrust=letters]'), two = g.locator('[data-entrust=posts]');
    await one.click();
    await g.locator('[data-entrust=letters][aria-checked=true]').waitFor();
    assert.equal(await two.getAttribute('aria-checked'), 'false');
    await g.getByText('실력 비교 글 모니터링 2건').first().waitFor();
    if (dir) await p.screenshot({ path: join(dir, `${at}-8-맡긴일.png`), animations: 'disabled' });
    assert.deepEqual(await fits(g, '.rec-page'), [], at + ' 맡긴 일');
    await two.click(); await g.locator('[data-entrust=posts][aria-checked=true]').waitFor();
    await one.click(); await two.click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), n = (x.state ?? x).teamOps.numbers; return !n['auto-letters'] && !n['auto-posts'] && !n.delegate; });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '업무 위임 통과');
  };
  // 멤버 사이: 가장 걱정되는 둘과 할 수 있는 일이 보이고, 갈등을 풀면 바뀐다
  const pairs = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, rift);
    const box = g.locator('.life-box');
    await g.locator('.life-open').click();
    await box.getByText('갈등 조정으로 풀 수 있어요.').first().waitFor();
    await box.locator('nav button', { hasText: '멤버 사이' }).click();
    const mend = box.getByRole('button', { name: /남도하 · 갈등 조정/ });
    await mend.waitFor();
    if (dir) await p.screenshot({ path: join(dir, `${at}-9-사이.png`), animations: 'disabled' });
    assert.deepEqual(await fits(g, '.life-box'), [], at + ' 사이');
    await mend.click();
    await box.getByText('갈등을 풀고 다시 맞추는 중이에요').first().waitFor();
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '멤버 사이 통과');
  };
  // 답하지 않아도 다음 날로 넘어가고, 제안은 조용히 끝난다
  const skip = async () => {
    const { ctx, g, errors } = await open(844, 390);
    await g.getByRole('button', { name: /목요일로/ }).click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.day === 38 && !s.teamOps?.invite; });
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log('답하지 않고 다음 날 통과');
  };
  await skip();
  // 운영 창 재기획: HOME 네 줄의 근황, 관계 지도의 갈등, LINK에서 답하는 불참 면담
  const merged = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, asked);
    const shot = async (name) => { if (dir) await p.screenshot({ path: join(dir, `${at}-${name}.png`), animations: 'disabled' }); };
    await g.locator('[data-night-member=T01] [data-now=ask]').waitFor();
    await g.locator('[data-night-member=T03] [data-now=rift]').waitFor();
    assert.equal(await g.locator('[data-night-member=T20] [data-now]').innerText(), '내일 만나기로 했어요');
    const cut = await g.locator('.nm-name').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
    assert.deepEqual(cut, [], at + ' 근황 잘림');
    await shot('11-근황');
    await g.locator('.mtabs button', { hasText: 'TEAM' }).click();
    await g.getByRole('tab', { name: '관계', exact: true }).click();
    await g.locator('.t1-stage[data-rift]').waitFor();
    assert.equal(await g.locator('.t1-photo small[data-rift]').innerText(), '갈등 · 함께하면 성장 -15%');
    assert.deepEqual(await fits(g, '.t1-rel'), [], at + ' 관계');
    await shot('12-관계');
    await g.locator('.mtabs button', { hasText: 'LINK' }).click();
    await g.locator('.chat [data-room=T01]:visible').first().click();
    const go = g.getByRole('button', { name: '트레이너님이랑 셋이 얘기하자. 나도 갈게.' });
    await go.waitFor();
    assert.deepEqual(await fits(g, '.chat'), [], at + ' 면담');
    await shot('13-면담');
    await go.click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.teamOps.personal === s.day && !s.teamOps.text.caseT01; });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '재기획 통과');
  };
  // 경쟁 팀: 라이벌의 이번 주와 대응 세 가지가 보이고, 고르면 그 주에는 다시 뜨지 않는다
  const rival = async ([width, height]) => {
    const at = `${width}x${height}`;
    const { ctx, p, g, errors } = await open(width, height, chart);
    // 데뷔 뒤 PULSE: 경쟁 팀 글 · 순위 두 줄 → 공식 글에서 대응. 운영 창에는 같은 대응이 다시 나오지 않는다
    await g.locator('.life-open').click();
    await g.locator('.life-box nav button', { hasText: '팬과 경쟁 팀' }).click();
    assert.equal(await g.locator('.life-box').getByRole('button', { name: /챌린지|준비에 집중/ }).count(), 0);
    await g.locator('.life-box header button').click();
    await g.locator('.mtabs button', { hasText: 'PULSE' }).click();
    const post = g.locator('[data-label-post]');
    await post.scrollIntoViewIfNeeded();
    await post.getByText('우리 활동과 겹쳐요').waitFor();
    assert.match(await g.locator('[data-rank-board]').innerText(), /4\s*NHF[\s\S]*6\s*OVERTIME/);
    if (dir) await p.screenshot({ path: join(dir, `${at}-10-순위.png`), animations: 'disabled' });
    assert.deepEqual(await fits(g, '.pa-right'), [], at + ' 순위');
    await g.locator('[data-pulse-write]').click();
    for (const x of ['collab', 'own', 'focus']) await g.locator(`[data-reply=${x}]`).waitFor();
    await g.locator('[data-reply=focus]').scrollIntoViewIfNeeded();
    await g.locator('[data-reply=focus]').click();
    await g.locator('.pu-live .pu-text', { hasText: '이번 주는 무대만 준비할게요.' }).waitFor();
    if (dir) await p.screenshot({ path: join(dir, `${at}-10-대응.png`), animations: 'disabled' });
    assert.deepEqual(await fits(g, '.postsheet'), [], at + ' 대응');
    await g.locator('[data-reserve]').click();
    await g.waitForFunction(() => { const x = JSON.parse(localStorage.getItem('debut-save')), s = x.state ?? x; return s.teamOps.personal === s.day && s.teamOps.nova.moves.at(-1)?.kind === 'focus' && s.feed.posts.some((q) => q.kind === 'official' && q.text === '이번 주는 무대만 준비할게요.'); });
    assert.deepEqual(errors, [], at);
    await ctx.close();
    console.log(at, '라이벌 통과');
  };
  if (process.env.WORLD_ONLY) await merged([568, 320]);
  else for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(async (x) => { await check(x); await chapter(x); await place(x); await recall(x); await entrust(x); await pairs(x); await merged(x); await rival(x); }));
} finally {
  await browser?.close();
  await server.close();
}
