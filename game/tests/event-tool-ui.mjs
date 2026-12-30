// 이벤트 툴(play/events.html): 지표 → 이벤트 → 맵에 놓기 → 옮기기 → 있던 이벤트 고치기 → 되돌리기 → 다시 열기 → GitHub 저장 세 길 → 테스트 플레이, 그리고 가로 여섯 화면 크기.
// 실행(game/에서): node tests/event-tool-ui.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });

// 배포한 곳처럼 게임과 같은 출처에서 연다. 그림은 public에서 준다
const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (path === '/') return r.writeHead(200, { 'content-type': TYPE['.html'] }).end('<title>game</title>'); // 테스트 플레이가 여는 게임 자리
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  if (path === '/favicon.ico') return r.writeHead(204).end();
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html#v=week`;

/** 「새 이벤트」 창: 집필 화면의 「기간 · 앞 이벤트로 시작」으로 연다 */
const newBox = async (by) => { await by('새 이벤트').click(); await by('기간 · 앞 이벤트로 시작').click(); };

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } }); // 한글 파일 이름
  const errors = [];
  const open = async (width, height, more = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...more }); await c.addInitScript(() => { localStorage['debut.tool.lmode'] ??= 'table'; }); // 표를 보는 시험. 보드는 event-tool-board.mjs
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()} ${m.location().url}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    const shot = (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/tool-${width}x${height}-${name}.png` });
    return { c, p, shot, by: (name, role = 'button') => p.getByRole(role, { name, exact: true }), mine: () => p.evaluate(() => TOOL.mine) };
  };

  // 기존 이벤트에서 연동 → 다시 열기 → 고정 수치. 원고와 일정은 바꾸지 않는다.
  {
    const { c, p, mine } = await open(1363, 800);
    const show = () => p.evaluate(() => TOOL.openItem('이벤트', 'TALK/cough'));
    await show();
    const form = p.locator('.post.form').filter({hasText:'나오는 조건'}).last();
    const mini = form.locator('.mini').last();
    const button = name => form.getByRole('button',{name,exact:true}).last();
    await form.getByRole('button',{name:'＋ 지표',exact:true}).first().click();
    await mini.getByLabel('누구',{exact:true}).selectOption('T20');
    await mini.getByLabel('상대',{exact:true}).selectOption('grade');
    await mini.getByRole('button',{name:'A등급 이상'}).click();
    await mini.getByRole('button',{name:'자세히'}).click();
    await mini.getByLabel('미리 볼 주차').selectOption('7');
    await mini.getByLabel('대체값').fill('49');
    await mini.getByLabel('대체값').blur();
    assert.ok((await mini.innerText()).includes('판'));
    await button('넣기').click();
    const cond = async () => (await mine()).marks['TALK/cough#main'].if;
    assert.deepEqual(await cond(), {who:'T20',stat:'rapport',grade:'A',fallback:49});
    await p.reload(); await p.waitForFunction(() => window.TOOL); await show();
    await button('기준 수정').click();
    await mini.getByLabel('상대',{exact:true}).selectOption('num');
    await button('넣기').click();
    assert.deepEqual(await cond(), {who:'T20',stat:'rapport',min:49});
    await c.close();
  }
  // 기존 이벤트에서 기간 둘을 대안으로 묶고 새로 열어도 원고와 일정은 유지한다.
  {
    const { c, p, mine } = await open(1363, 800);
    const show = () => p.evaluate(() => TOOL.openItem('이벤트', 'TALK/cough'));
    await show();
    const btn = (el, name) => el.getByRole('button', { name, exact: true });
    const form = p.locator('.post.form').filter({ hasText: '나오는 조건' }).last();
    for (const week of [3, 5]) {
      await btn(form, '＋ 조건 묶음').last().click();
      const box = form.locator('.route-group').last();
      await btn(box, '＋ 기간 안').click();
      await box.getByLabel('시작 주차', { exact: true }).fill(String(week));
      await box.getByLabel('종료 주차', { exact: true }).fill(String(week));
      await btn(box, '넣기').click();
    }
    await btn(form, '하나라도 맞을 때').first().click();
    const expected = { any: [14, 28].map((day) => ({ all: [{ during: { day, until: day + 6 } }] })) };
    assert.deepEqual((await mine()).marks['TALK/cough#main'], { if: expected });
    await p.reload(); await p.waitForFunction(() => window.TOOL); await show();
    assert.equal(await form.locator('.route-group').count(), 2);
    assert.deepEqual((await mine()).marks['TALK/cough#main'], { if: expected });
    await c.close();
  }
  // ── 처음부터 끝까지
  const { c, p, shot, by, mine } = await open(1363, 800);
  const list = async (page = p) => { await page.getByRole('button', { name: '이벤트', exact: true }).click(); await page.getByRole('button', { name: '이벤트 목록', exact: true }).click(); };
  assert.deepEqual(await p.locator('.top .tabs button').allTextContents(), ['대시보드', '이벤트', '데이터베이스', '검수']);
  const views = await p.locator('.viewbar .vtabs button').allTextContents();
  assert.deepEqual(views, ['로드맵', '캘린더', '타임라인', '이벤트 목록', '플로우']);
  await by('플로우').click(); await shot('map');
  /** 오른쪽 칸에서 고치는 화면으로 */
  const editor = async () => { // 어느 화면에서 열어도 「크게 보기」 한 곳
    const open = p.locator('.pane .open-edit');
    const write = p.locator('.pane button.write'); // 툴에서 만든 이벤트는 「글 쓰기」에서 고치는 화면으로 간다
    await open.or(write).first().waitFor({ state: 'attached' });
    if (!(await open.count())) { await write.click(); await p.locator('.writer').getByRole('button', { name: '조건 · 수치 고치기' }).click(); return; }
    await open.click();
  };
  await by('데이터베이스').click(); await by('지표').click(); await by('새 지표').click();
  await by('이름', 'textbox').fill('녹음 결과'); await p.keyboard.press('Tab');
  assert.equal(Object.keys((await mine()).stats).length, 0, '만들기 전에는 내 변경에 안 들어간다');
  await by('만들기').click();
  const stat = Object.keys((await mine()).stats)[0];
  assert.match(stat, /^v\./); assert.equal((await mine()).stats[stat].name, '녹음 결과');
  await shot('stat');

  await list(); await newBox(by); await by('만들기').click(); // 「새 이벤트」 창: 처음 값 그대로
  await by('제목', 'textbox').fill('승재의 첫 녹음');
  await p.locator('.chips.wrap button').first().click();
  await by('＋ 글').click(); await p.keyboard.type('녹음실 불이 켜졌다.'); await p.keyboard.press('Enter'); await p.keyboard.type('준비됐어?');
  await p.locator('.say').nth(1).getByLabel('말하는 사람').selectOption('manager');
  await by('＋ 답 고르기').click();
  await p.locator('.arm').nth(0).locator('b[contenteditable]').click(); await p.keyboard.type('한 번만 더 가자.');
  await p.locator('.arm').nth(1).locator('b[contenteditable]').click(); await p.keyboard.type('오늘은 여기까지.');
  await p.locator('.arm').nth(0).getByText('＋ 지표', { exact: true }).click(); await by('넣기').click();
  await by('＋ 지표 바꾸기').click(); await by('＋ 조건 분기').click();
  const fork = p.locator('.cmds > .branch').nth(1);
  await fork.getByLabel('이어지는 이벤트').first().selectOption('+');
  await shot('event');
  let m = await mine();
  const [id, next] = Object.keys(m.events), e = m.events[id];
  assert.deepEqual(e.cmds.map((x) => x.c), ['say', 'say', 'ask', 'set', 'if']);
  assert.deepEqual(e.cmds[0], { c: 'say', who: '', text: '녹음실 불이 켜졌다.' }); assert.equal(e.cmds[1].who, 'manager');
  assert.deepEqual(e.cmds[2].opts.map((o) => o.label), ['한 번만 더 가자.', '오늘은 여기까지.']); assert.equal(e.cmds[2].opts[0].fx[0].stat, 'rapport');
  assert.deepEqual(e.cmds[3], { c: 'set', stat, who: 'team', op: '=', a: { rand: [1, 100] } });
  assert.equal(e.cmds[4].arms[0].go, next); assert.equal(e.id, undefined);
  assert.deepEqual(await fork.locator('.pct').allTextContents(), ['41%', '59%']);
  await p.locator('.say').first().hover(); await p.locator('.say').first().getByLabel('글 아래로').click();
  assert.equal((await mine()).events[id].cmds[0].text, '준비됐어?');
  await p.keyboard.press('Control+z'); assert.equal((await mine()).events[id].cmds[1].text, '준비됐어?');
  // 지표의 이름을 바꿔도 이어져 있고, 쓰고 있으면 못 지운다
  await p.evaluate((x) => TOOL.openItem('지표', x), stat); await by('고치기').click(); await by('이름', 'textbox').fill('첫 녹음 결과'); await by('저장').click();
  await by('지우기').click(); assert.match(await p.locator('.toast').textContent(), /승재의 첫 녹음.*쓰고 있어요/);
  // PULSE · 메일에는 답 고르기가 없다
  await list(); await newBox(by); await by('만들기').click(); await p.locator('.pane').getByRole('button', { name: 'PULSE', exact: true }).click();
  assert.equal(await by('＋ 답 고르기').count(), 0);
  await by('이벤트 지우기').click(); assert.equal(Object.keys((await mine()).events).length, 2);

  // 새로 생긴 빈 이벤트는 글을 적어야 저장된다
  const write = async (text) => { await by('＋ 글').click(); await p.keyboard.type(text); await p.keyboard.press('Tab'); };
  await p.evaluate((x) => TOOL.openItem('이벤트', x), next); await write('결과가 좋았다.');

  // ── 맵 만들기 · 놓기 · 옮기기
  await by('플로우').click(); await by('전체 구조').click(); await by('맵 추가').click(); await p.keyboard.type('일본 활동'); await by('만들기').click();
  await p.locator('.n.add').first().click(); await p.locator('.pane').getByText('승재의 첫 녹음', { exact: true }).click();
  const map = Object.keys((await mine()).maps)[0];
  assert.deepEqual((await mine()).days[id], { spot: 'night', order: 10, map, lane: '첫째 주' });
  await editor(); await p.locator('.whens').getByRole('button', { name: '메인' }).click(); await p.getByLabel('몇 주').fill('2'); await p.keyboard.press('Tab'); await p.getByRole('group', { name: '요일' }).getByRole('button', { name: '수', exact: true }).click();
  assert.equal((await mine()).days[id].day, 9);
  await p.locator('.fold2 summary', { hasText: '맵 자리' }).click(); await p.getByLabel('맵', { exact: true }).selectOption('본편');
  m = await mine(); assert.equal(m.days[id].day, 9); assert.equal(`${m.days[id].lane} ${m.days[id].sub}`, '2주 수');
  await p.evaluate((x) => TOOL.go(x), id); await shot('placed');
  const drag = async (key, dy) => {
    const b = await p.locator('.n.ev.sel:not(.ref)').boundingBox();
    await p.mouse.move(b.x + 60, b.y + 20); await p.mouse.down(); await p.mouse.move(b.x + 60, b.y + 30, { steps: 3 }); await p.mouse.move(b.x + 60, b.y + 20 + dy, { steps: 8 });
    await p.waitForFunction(() => document.querySelector('.n.gap')); await shot('drag'); await p.mouse.up();
  };
  const before = JSON.stringify((await mine()).days[id]);
  await drag(id, 170);
  assert.notEqual(JSON.stringify((await mine()).days[id]), before); assert.match(await p.locator('.toast').textContent(), /되돌리기/);
  await p.keyboard.press('Control+z'); assert.equal(JSON.stringify((await mine()).days[id]), before);
  await p.keyboard.press('Control+Shift+z'); assert.notEqual(JSON.stringify((await mine()).days[id]), before);
  // 끌어 놓은 자리(2주 목 점심)는 게임의 표승재 장면과 겹쳐 저장이 막히는 자리다. 아래 저장 확인은 겹치지 않는 자리에서 한다
  await p.keyboard.press('Control+z'); assert.equal(JSON.stringify((await mine()).days[id]), before);

  // ── 있던 이벤트
  const [free, locked] = await p.evaluate(() => {
    const l = [...TOOL.EV.values()].filter((v) => TOOL.DB.days[v.id.slice(4)]?.day > 7 && !v.old), ask = (v) => v.pages[0].list.some((x) => x.c === 'say' && typeof x.at === 'string') && v.pages.some((q) => q.list.some((x) => x.c === 'ask'));
    return [l.find((v) => !TOOL.lockText(v) && ask(v))?.id, l.find((v) => TOOL.lockText(v))?.id];
  });
  assert.ok(free);
  if (locked) { await p.evaluate((x) => TOOL.openItem('이벤트', x), locked); assert.equal(await p.locator('.seat').count(), 0); assert.ok(await p.locator('.none.lock').count()); }
  await p.evaluate((x) => TOOL.openItem('이벤트', x), free);
  const initialFx = await p.evaluate(id => TOOL.DB.marks[id + '#main']?.fx ?? {}, free);
  const line = p.locator('.say p[contenteditable]').first(), was = await line.textContent();
  await line.click(); await p.keyboard.press('End'); await p.keyboard.type(' 정말로.'); await p.keyboard.press('Enter'); await p.keyboard.type('새로 넣은 줄.'); await p.keyboard.press('Tab');
  await p.locator('.arm').first().getByText('＋ 지표', { exact: true }).click(); await by('넣기').click();
  await shot('old');
  m = await mine();
  const edit = m.lines[free.slice(4)][0];
  assert.ok(edit.at.endsWith(was)); assert.equal(edit.add.length, 2); assert.ok(edit.add[0].endsWith(was + ' 정말로.')); assert.ok(edit.add[1].endsWith('새로 넣은 줄.'));
  const finalFx = m.marks[free + '#main'].fx;
  const changed = Object.keys(finalFx).filter(k => finalFx[k].length !== (initialFx[k]?.length ?? 0));
  assert.equal(changed.length, 1);
  const answer = changed[0], added = finalFx[answer].at(-1);
  assert.equal(added.stat, 'rapport');
  assert.deepEqual(finalFx, { ...initialFx, [answer]: [...(initialFx[answer] ?? []), added] });
  await p.locator('.arm').first().getByText('＋ 이어지는 이벤트').click();
  await write('그 뒤의 이야기.');
  m = await mine();
  assert.equal(Object.values(m.events).at(-1).cond.ev, free);
  // 답이 있어야 나오는 이벤트는 테스트 플레이에 그 답을 함께 넘긴다
  const [tab] = await Promise.all([c.waitForEvent('page'), p.locator('.play').click()]);
  assert.match(tab.url(), /\/\?test=e\./); await tab.close();
  const sent = await p.evaluate(() => JSON.parse(localStorage['debut-test']));
  assert.equal(sent.answers[0].ev, free); assert.ok(sent.answers[0].ans); assert.deepEqual(sent.mine, m);

  // ── 다시 열어도 남아 있고, 하나씩 되돌리면 사라진다
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.deepEqual(await mine(), m);
  await p.locator('.savebtn').click(); await shot('changes');
  const [got] = await Promise.all([p.waitForEvent('download'), by('파일로 받기').click()]);
  assert.match(got.suggestedFilename(), /^\d{4}-\d\d-\d\d-\d{4}-.+\.json$/); const file = await got.path();
  await by('모두 되돌리기').click(); assert.equal(Object.keys((await mine()).events).length, 0);
  await p.locator('.savepop input[type=file]').setInputFiles(file); await p.waitForFunction(() => Object.keys(TOOL.mine.events).length); assert.deepEqual(await mine(), m);
  const count = await p.locator('.savepop .why.mine > .cut').count(); assert.equal(await p.locator('.savebtn b').textContent(), String(count));
  await p.locator('.savepop .why.mine > .cut').filter({ hasText: '줄 고침' }).getByRole('button').last().click();
  assert.equal((await mine()).lines[free.slice(4)], undefined);

  // ── GitHub에 저장: 그대로 → 줄여서 → 복사
  await p.keyboard.press('Escape'); await p.locator('.savebtn').click();
  await p.locator('.savepop .why').first().waitFor(); await shot('save');
  assert.match(await p.locator('.savepop p.steps').textContent(), /Propose changes.*Create pull request.*병합/); // main은 가지 보호라 PR로 들어간다
  const grow = (n) => p.evaluate(({ x, n }) => { let t = 7; for (let i = 0; i < n; i++) { t = (t * 16807) % 2147483647; TOOL.mine.events[x].cmds.push({ c: 'say', who: '', text: n < 100 ? '오늘 영상 다시 봐도 웃기다. 매니저님 뒤에 있는 거 나만 봤나.' : t.toString(36) }); } return TOOL.sendLink(); }, { x: id, n });
  let to = await grow(0); assert.equal(to.way, 'text'); assert.deepEqual(JSON.parse(new URL(to.url).searchParams.get('value')), await mine());
  assert.match(to.url, /^https:\/\/github\.com\/360-degree-parallax\/debut\/new\/[^/]+\/04-scenario\/event-inbox\?filename=/);
  to = await grow(60); assert.equal(to.way, 'zip'); assert.match(new URL(to.url).searchParams.get('value'), /^H4sI/); assert.ok(to.url.length <= 7500);
  to = await grow(3000); assert.equal(to.way, 'copy'); assert.deepEqual(JSON.parse(to.text), await mine()); assert.ok(to.url.length <= 7500);
  // 원래 글이 그새 바뀐 고침은 까닭을 보여 주고 저장을 막는다
  await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ texts: { 'link-events.json': [['없어진 글', '고친 글']] } })));
  await p.reload(); await p.waitForFunction(() => window.TOOL); await p.locator('.savebtn').click();
  assert.match(await p.locator('.savepop .bad').textContent(), /원래 글이 달라져서/); assert.equal(await p.getByRole('link', { name: 'GitHub에서 열기' }).count(), 0);
  // 아직 안 놓은 이벤트는 알리기만 하고 저장은 열린다
  const store = async (x) => { await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), x); await p.reload(); await p.waitForFunction(() => window.TOOL); await p.locator('.savebtn').click(); };
  const loose = { title: '안 놓은 이벤트', kind: '장면', cmds: [{ c: 'say', who: '', text: '빈 연습실.' }] }, link = p.getByRole('link', { name: 'GitHub에서 열기' });
  await store({ events: { 'e.loose': loose } });
  await p.locator('.savepop a[data-way]').waitFor();
  assert.ok((await link.getAttribute('href')).startsWith('https://github.com/')); assert.match(await p.locator('.savepop .bad').textContent(), /아직 어디에도 놓지 않아서/);
  // 있던 이벤트의 없는 답을 가리키면 저장을 막는다
  await store({ events: { 'e.loose': { ...loose, cond: { ev: free, ans: '없는 답' } } } });
  assert.match(await p.locator('.savepop .bad').textContent(), /지운 답/); assert.equal(await link.count(), 0);
  await c.close();

  // ── 세 갈래: 메인 · 기간 · 조건
  {
    const { c, p, shot, by, mine } = await open(1363, 800);
    const one = (title, more = {}) => ({ title, kind: '장면', who: ['T01'], cmds: [{ c: 'say', who: '', text: '빈 연습실.' }], ...more });
    const seed = async (events, days, maps = { 'm.t': { name: '일본 활동', lanes: ['첫째 주'] } }) => { await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { maps, events, days }); await p.reload(); await p.waitForFunction(() => window.TOOL); };
    const at = { map: 'm.t', lane: '첫째 주', order: 10, spot: 'night' };
    await seed({ 'e.p': one('기간 이야기'), 'e.c': one('언젠가 이야기'), 'e.m': one('조건 붙은 메인', { cond: { stat: 'chemi', who: 'T01', min: 50 } }) },
      { 'e.p': { ...at, day: 8 }, 'e.c': at, 'e.m': { map: '본편', lane: '2주', sub: '수', order: 10, day: 9, spot: 'night' } });
    const day = async () => (await mine()).days['e.p'];
    await p.evaluate(() => TOOL.go('e.p'));
    await by('기간').click();
    assert.deepEqual([(await day()).day, (await day()).until], [8, 14]);
    await p.getByLabel('끝 요일').selectOption('4'); // 3주 월 → 3주 금
    assert.equal((await day()).until, 18);
    await p.getByLabel('끝 몇 주').fill('1'); await p.keyboard.press('Tab');
    assert.match(await p.locator('.toast').textContent(), /끝이 시작보다 빨라요/); assert.equal((await day()).until, 18);
    assert.equal(await p.getByLabel('끝 몇 주').inputValue(), '3');
    await p.getByLabel('시작 몇 주').fill('4'); await p.keyboard.press('Tab');
    assert.match(await p.locator('.toast').textContent(), /끝을 먼저/); assert.equal((await day()).day, 8);
    await p.getByLabel('시간대').selectOption('morning'); assert.deepEqual([(await day()).day, (await day()).until, (await day()).spot], [8, 18, 'morning']);
    assert.match(await p.locator('.seat').last().textContent(), /같은 멤버의 장면이 겹치면 다음 날/);
    await shot('lane-period');

    // 메인에 조건: 알려 주되 저장은 된다
    await p.evaluate(() => TOOL.go('e.m'));
    assert.match(await p.locator('.pane .by').textContent(), /독립형 · 메인/); assert.equal((await p.locator('.pane .by').textContent()).split('메인').length, 2); // 갈래는 한 번만 적는다
    await p.locator('.pane button.write').click(); await p.locator('.writer').getByRole('button', { name: '조건 · 수치 고치기' }).click();
    assert.equal(await p.locator('.warn').textContent(), '조건이 안 맞으면 이 이벤트는 안 나와요.');
    await p.locator('.savebtn').click(); await p.locator('.savepop a[data-way]').waitFor();
    assert.match(await p.locator('.savepop .bad').textContent(), /조건 붙은 메인.*조건이 안 맞으면/);
    await p.keyboard.press('Escape');

    // 목록 거르기
    await by('이벤트 목록').click();
    // 보이는 줄만 그리므로, 없다는 것은 그 제목으로 찾아서도 확인한다
    const listed = async (t) => { await by('이벤트 찾기', 'searchbox').last().fill(t); const n = await p.locator('.items b', { hasText: t }).count(); await by('이벤트 찾기', 'searchbox').last().fill(''); return n > 0; };
    const only = p.getByLabel('세부', { exact: true }), titles = () => p.locator('.items b').allTextContents();
    await p.locator('[data-pop=more]').click(); // 세부 · 배치 유형은 「거르기」 안에
    await only.selectOption({ label: '기간' });
    assert.ok((await titles()).includes('기간 이야기') && !(await titles()).includes('조건 붙은 메인')); assert.ok(!(await listed('조건 붙은 메인')));
    assert.equal(await p.locator('.items button .tag:not(.br-period):not(.k-지표)').count(), 0);
    await shot('lane-filter');
    // 조건 장면이 첫 화면보다 많을 때에도 검색으로 포함과 제외를 모두 확인한다.
    await only.selectOption({ label: '조건' }); assert.ok(await listed('언젠가 이야기')); assert.ok(!(await titles()).includes('기간 이야기')); assert.ok(!(await listed('기간 이야기')));
    await only.selectOption({ label: '메인' }); assert.ok((await titles()).includes('조건 붙은 메인') && !(await titles()).includes('언젠가 이야기')); assert.ok(!(await listed('언젠가 이야기')));

    // 본편 맵: 기간은 걸치는 주마다, 기한 없는 조건은 한 곳에. 시간표에는 메인만
    await by('플로우').click();
    await p.evaluate(() => { TOOL.toMap('본편'); for (const k of ['본편|2주', '본편|3주', '본편|조건이 맞는 날']) TOOL.ui.open.add(k); TOOL.go('e.m'); });
    await p.keyboard.press('Escape');
    const faint = await p.evaluate(() => [...TOOL.nodes.values()].filter((n) => n.faint && n.t === 'ev').map((n) => n.k));
    const placements = JSON.parse(readFileSync(new URL('../data/event-days.json', import.meta.url), 'utf8')).scenes;
    const conditional = Object.keys(placements).filter(id => id.startsWith('e.') && placements[id].day === undefined);
    assert.deepEqual(faint.sort(), ['본편|2주|~>e.p', '본편|3주|~>e.p', '본편|조건이 맞는 날>e.c',
      ...conditional.map(id => '본편|조건이 맞는 날>' + id)].sort());
    // 아래 좌표 드래그는 고정된 세로 길이의 테스트 맵에서 검사한다.
    const dragFixture = Object.fromEntries(conditional.map(id => [id, null]));
    await p.evaluate(() => TOOL.go('e.p')); // 다른 맵의 것은 그 맵으로
    assert.equal(await p.evaluate(() => TOOL.ui.map), 'm.t');
    await p.evaluate(() => TOOL.toMap('본편', '2주'));
    await p.locator('.n.ev.faint', { hasText: '기간 이야기' }).click();
    assert.equal(await p.evaluate(() => TOOL.ui.map + ' ' + TOOL.ui.sel), 'm.t e.p');

    // 본편에 놓아 둔 기간 이벤트도 흐린 가지. 끌어서 옮겨도 기간 길이는 지킨다
    await seed({ ...dragFixture, 'e.p': one('기간 이야기') }, { ...dragFixture, 'e.p': { map: '본편', lane: '2주', sub: '화', order: 10, day: 8, until: 11, spot: 'night' } });
    await p.evaluate(() => TOOL.go('e.p'));
    assert.equal(await p.locator('.n.ev.faint.sel').count(), 1);
    assert.equal(await p.locator('.n.ev.sel:not(.faint)').count(), 0);
    await p.keyboard.press('Escape');
    await p.evaluate(() => TOOL.fit(1, .55)); await shot('lane-map');
    await p.mouse.move(700, 400); await p.mouse.wheel(0, 240); // 끌 자리가 가장자리(맵이 밀리는 곳)를 벗어나게
    const from = await p.locator('.n.ev.faint').first().boundingBox(), slot = await p.evaluate(() => { const n = [...TOOL.nodes.values()].find((x) => x.t === 'add' && x.at.lane === '2주' && x.at.sub === '수'), b = n.el.getBoundingClientRect(); return { x: b.x, y: b.y }; });
    await p.mouse.move(from.x + 30, from.y + 15); await p.mouse.down(); await p.mouse.move(from.x + 30, from.y + 30, { steps: 3 }); await p.mouse.move(slot.x + 20, slot.y - 6, { steps: 10 });
    await p.waitForFunction(() => document.querySelector('.n.gap')); await p.mouse.up();
    assert.match(await p.locator('.toast').textContent(), /옮겼어요/);
    assert.deepEqual([(await day()).day, (await day()).until, (await day()).sub], [9, 12, '수']);
    await p.keyboard.press('Control+z'); assert.deepEqual([(await day()).day, (await day()).until], [8, 11]);
    // 날이 없는(조건) 이벤트를 시간표에 놓으면 메인이 된다
    await seed({ ...dragFixture, 'e.p': one('언젠가 이야기') }, { ...dragFixture, 'e.p': at });
    await p.evaluate(() => { TOOL.toMap('본편'); for (const k of ['본편|2주', '본편|조건이 맞는 날']) TOOL.ui.open.add(k); TOOL.toMap('본편'); for (const k of ['본편|2주', '본편|조건이 맞는 날']) TOOL.ui.open.add(k); TOOL.setView('list'); TOOL.setView('map'); TOOL.fit(1, .55); }); await p.mouse.move(700, 400); await p.mouse.wheel(0, 240);
    const card = await p.locator('.n.ev.faint', { hasText: '언젠가 이야기' }).first().boundingBox(), slot2 = await p.evaluate(() => { const n = [...TOOL.nodes.values()].find((x) => x.t === 'add' && x.at.lane === '2주' && x.at.sub === '수'), b = n.el.getBoundingClientRect(); return { x: b.x, y: b.y }; });
    await p.mouse.move(card.x + 30, card.y + 15); await p.mouse.down(); await p.mouse.move(card.x + 30, card.y + 30, { steps: 3 }); await p.mouse.move(slot2.x + 20, slot2.y - 6, { steps: 10 });
    await p.waitForFunction(() => document.querySelector('.n.gap')); await p.mouse.up();
    assert.match(await p.locator('.toast').textContent(), /메인으로 바꿨어요/);
    assert.ok((await day()).day >= 7 && (await day()).day <= 13); assert.equal((await day()).until, undefined); // 떨어진 요일은 맵이 밀리는 만큼 달라진다
    await c.close();
  }

  // ── 배치 유형: 독립형 · 고정형 · 종속형
  {
    const { c, p, shot, by, mine } = await open(1363, 800);
    const say = { c: 'say', who: '', text: '빈 연습실.' }, one = (title, cmds, more = {}) => ({ title, kind: '장면', who: ['T01'], cmds, ...more });
    const ask = (go) => ({ c: 'ask', opts: [{ id: 'yes', label: '갈게', go }, { id: 'no', label: '말게' }] }), at = { map: '본편', lane: '2주', order: 10, spot: 'night' };
    const cond = { stat: 'chemi', who: 'T01', min: 50 };
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { events: {
      'e.a': one('앞 이야기', [say, ask('e.b')], { cond }), 'e.b': one('가운데 이야기', [say, ask('e.d')]), 'e.d': one('끝 이야기', [say]), 'e.p': one('기간 이야기', [say]) },
      days: { 'e.a': { ...at, sub: '수', day: 9 }, 'e.p': { ...at, sub: '화', day: 8, until: 11 } } });
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    const info = (id) => p.evaluate((id) => { const e = TOOL.entries().find((x) => x.v.id === id); return { type: e.place.type, sub: e.place.sub, day: e.t.day, row: TOOL.DB.days[e.v.id.replace('TUT/', '')] }; }, id);
    const pick = async (day) => {
      // 캘린더의 오른쪽 칸은 「날짜 옮기기」를 눌러야 자리 바꾸기 칸이 열린다
      const open = p.locator('.pane .wk-detail button[aria-expanded="false"]', { hasText: '날짜 옮기기' });
      if (await open.count()) await open.click();
      await p.locator('.pane').getByRole('group', { name: '요일' }).getByRole('button', { name: day, exact: true }).click();
    };
    // 메인을 옮기고 새로 고쳐도 남고, 친밀도 조건도 그대로
    await p.evaluate(() => TOOL.openEvent('e.a')); await pick('금'); assert.equal((await mine()).days['e.a'].day, 11);
    assert.match(await p.locator('.toast').textContent(), /함께 이동 2개/);
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    assert.equal((await mine()).days['e.a'].day, 11); assert.deepEqual((await mine()).events['e.a'].cond, cond);
    assert.match(await p.locator('.pane .by').textContent(), /독립형 · 메인/);
    // 종속형: 앞 이벤트를 따라가고 따로는 못 옮긴다. 두 단계 뒤까지
    for (const id of ['e.b', 'e.d']) assert.deepEqual([(await info(id)).type, (await info(id)).day], ['chain', 11]);
    await p.evaluate(() => TOOL.openEvent('e.d'));
    assert.match(await p.locator('.pane .stuck').textContent(), /앞 이벤트를 옮기면 함께 이동해요.*가운데 이야기/);
    assert.equal(await p.locator('.pane .seat').count(), 0);
    assert.equal(await p.evaluate(() => TOOL.moveEvents(['e.b'], { day: 3 }).skipped[0].why), '앞 이벤트를 옮기면 함께 이동해요.');
    await p.locator('.pane .stuck .go').click(); assert.equal(await p.evaluate(() => TOOL.ui.sel), 'e.b');
    await shot('place-chain');
    // 고정형: 날짜 입력 대신 까닭. 옮기는 길이 모두 막힌다
    for (const sub of ['날짜 고정', '주기 고정']) {
      const id = await p.evaluate((sub) => TOOL.entries().find((x) => x.place.sub === sub).v.id, sub), before = JSON.stringify(await mine());
      await p.evaluate((id) => TOOL.openEvent(id), id);
      assert.match(await p.locator('.pane .stuck').textContent(), /게임에서 정한 일정이라 옮길 수 없어요/);
      assert.equal(await p.locator('.pane .seat, .pane [aria-label="시각"]').count(), 0);
      assert.equal(await p.evaluate((id) => TOOL.moveEvents([id], { day: 3 }).skipped[0].why, id), '게임에서 정한 일정이라 옮길 수 없어요.');
      assert.equal(JSON.stringify(await mine()), before);
    }
    // 시각은 어느 기기에서나 24시간 HH:mm
    await p.evaluate(() => TOOL.openEvent('e.a'));
    const clock = p.locator('.pane').getByLabel('시각', { exact: true });
    await clock.fill('1330'); await clock.press('Enter'); assert.equal(await clock.inputValue(), '13:30'); assert.equal((await mine()).days['e.a'].time, '13:30');
    await clock.fill('25:00'); await clock.press('Enter'); assert.match(await p.locator('.toast').textContent(), /24시간/); assert.equal((await mine()).days['e.a'].time, '13:30'); assert.equal(await clock.inputValue(), '13:30');
    assert.equal(await p.locator('.fold2[open]', { hasText: '맵 자리' }).count(), 0);
    // 범위의 끝날은 되고 다음 날은 막힌다(첫 주 장면은 월~목)
    await p.evaluate(() => TOOL.openEvent('TUT/w1.fall')); await pick('목'); assert.equal((await mine()).days['w1.fall'].day, 3);
    await pick('금'); assert.match(await p.locator('.toast').textContent(), /설정된 기간 안에서만 옮길 수 있어요/); assert.equal((await mine()).days['w1.fall'].day, 3);
    // 유형과 갈래 거르기는 함께 걸린다
    await by('이벤트 목록').click();
    const listed = async (t) => (await p.locator('.items b', { hasText: t }).count()) > 0, chip = (g, n) => p.getByRole('group', { name: g }).getByRole('button', { name: n, exact: true }).click();
    await p.locator('[data-pop=more]').click();
    await chip('배치 유형', '독립형'); await p.getByLabel('세부', { exact: true }).selectOption({ label: '기간' }); assert.ok(await listed('기간 이야기')); assert.ok(!(await listed('앞 이야기')));
    await chip('배치 유형', '고정형'); assert.ok(!(await listed('기간 이야기')));
    await chip('배치 유형', '전체'); await p.getByLabel('세부', { exact: true }).selectOption('');
    // 독립형은 배지를 숨긴다. 가상 목록에 고정형을 불러와 실제 배지를 검사한다.
    await chip('배치 유형', '고정형');
    assert.ok(await p.locator('.items .place.p-fixed').count());
    await chip('배치 유형', '전체');
    // 저장에 실패하면 옮긴 것이 모두 원래대로
    const before = JSON.stringify(await mine());
    const out = await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; try { return TOOL.moveEvents(['e.a', 'e.p'], (v, r) => ({ day: r.day + 7 })); } finally { Storage.prototype.setItem = set; } });
    assert.equal(out.done.length, 0); assert.equal(JSON.stringify(await mine()), before); assert.match(await p.locator('.toast').textContent(), /모두 원래대로/);
    // 검수: 갈래 탭과 검토 목록, 누르면 그 자리
    await by('검수').click(); await p.getByRole('group', { name: '검수 갈래' }).getByRole('button', { name: /^검토 목록/ }).click();
    assert.ok(await p.locator('.finding').count()); await p.locator('.finding .go').first().click(); assert.ok(await p.locator('.pane').count());
    // 끊어진 연결 · 고리 갈래의 수는 플로우가 센 것과 같다
    await by('검수').click();
    const n = await p.evaluate(() => { const r = FLOW.refs(); return r.broken.length + r.loops.run.length + r.loops.wait.length; });
    assert.equal(await p.getByRole('group', { name: '검수 갈래' }).getByRole('button', { name: /^연결/ }).textContent(), `연결 ${n}`);
    await c.close();
  }

  // ── 검수: 급한 것부터 열고, 누르면 그 자리로 갔다가 보던 자리로. 오류와 시간 충돌은 시험용 저장 씨앗으로 만든다
  {
    const { c, p, by } = await open(1363, 800);
    const ask = [{ c: 'ask', opts: [{ id: 'a', label: '네', list: [] }, { id: 'b', label: '아니요', list: [] }] }];
    const room = (title) => ({ title, kind: 'LINK', room: 'T01', who: [], cmds: ask }), at = (time) => ({ day: 8, spot: 'noon', time, order: 10, map: 'LINK', lane: '2주' });
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { events: { 'e.one': room('첫 답 연락'), 'e.two': room('둘째 답 연락') }, days: { 'e.one': at('13:00'), 'e.two': at('13:30') }, texts: { 'link-events.json': [['없어진 글', '고친 글']] } });
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    await by('검수').click();
    const tabs = p.getByRole('group', { name: '검수 갈래' }), on = () => tabs.locator('[aria-pressed=true]').textContent();
    assert.match(await on(), /^오류 [1-9]/);
    assert.match(await p.locator('.checks').textContent(), /원래 글이 달라져서/);
    const fold = p.locator('.fmore').first();
    if (await fold.count()) { const n = await p.locator('.checks .finding').count(); await fold.click(); assert.ok(await p.locator('.checks .finding').count() > n, '같은 이벤트는 묶고 펼친다'); }
    await tabs.getByRole('button', { name: /^시간 충돌/ }).click();
    const clash = p.locator('.checks .finding', { hasText: '같은 방' }).first();
    assert.equal(await clash.locator('.flv').textContent(), '같은 방');
    await clash.locator('.go').first().click(); assert.ok(await p.locator('.pane').count());
    await by('검수').click(); assert.match(await on(), /^시간 충돌/);
    await c.close();
  }

  // ── 검수에서 글 문제를 누르면 집필 화면의 그 칸으로. 글 문제가 아니면 전처럼 이벤트 자리로
  {
    const { c, p, by } = await open(1363, 800);
    const say = (text) => ({ c: 'say', who: 'T01', text }), day = (time) => ({ day: 8, spot: 'noon', time, order: 10, map: '본편', lane: '2주', sub: '화' });
    const ev = (title, cmds) => ({ title, kind: '장면', who: ['T01'], cmds });
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), {
      events: { 'e.line': ev('빈 줄', [say('먼저 갈게요.'), say('')]), 'e.ans': ev('빈 답', [say('갈까요?'), { c: 'ask', opts: [{ id: 'a', label: '네', list: [] }, { id: 'b', label: '', list: [] }] }]), 'e.name': ev('', [say('안녕하세요.')]), 'e.if': { ...ev('조건', [say('네.')]), cond: { ev: 'e.none' } } },
      days: { 'e.line': day('12:07'), 'e.ans': day('12:20'), 'e.name': day('12:30'), 'e.if': day('12:40') } });
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    const here = () => p.evaluate(() => { const a = document.activeElement; return [a.className, a.dataset.line ?? '', !!a.closest('.writer')]; });
    for (const [text, at] of [['빈 글이', '1'], ['이름이 빈 답', '1.1'], ['제목을', '']]) {
      await by('검수').click();
      const row = p.locator('.checks .finding', { hasText: text }).first();
      await row.locator('.go').click();
      const [cls, line, inside] = await here();
      assert.ok(inside, `${text}: 집필 화면이 열린다`); assert.equal(line, at, text); if (!at) assert.match(cls, /wr-title/);
      await p.keyboard.press('Escape'); await p.locator('.writer').waitFor({ state: 'detached' });
    }
    await by('검수').click();
    await p.locator('.checks .finding', { hasText: '지운 이벤트를 가리키고' }).first().locator('.go').click();
    assert.equal(await p.locator('.writer').count(), 0); assert.ok(await p.locator('.pane').count());
    await c.close();
  }

  // ── 이벤트 목록: 44px 한 줄, 옛 저장은 눌러야 보이고, 종류 상자와 멤버 얼굴로 거른다
  for (const [w, h, least] of [[1363, 800, 12], [844, 390, 5]]) {
    const { c, p, by } = await open(w, h);
    await by('이벤트 목록').click();
    const seen = () => p.locator('.items').evaluate((u) => { const b = u.getBoundingClientRect(), head = u.querySelector('.thead').getBoundingClientRect().bottom; return [...u.querySelectorAll('.lr')].filter((r) => { const x = r.getBoundingClientRect(); return x.top >= head - 1 && x.bottom <= Math.min(b.bottom, innerHeight) + 1; }).map((r) => r.offsetHeight); });
    const rows = await seen();
    assert.ok(rows.length >= least && rows.every((x) => x === 44), `${w}×${h} 줄 ${rows.length}`);
    assert.doesNotMatch(await p.locator('.items').textContent(), /조건 없음|수치 없음|—/);
    if (w > 999) {
      const count = () => p.locator('.lhead h2 small').textContent(), before = await count();
      const old = p.locator('.oldbtn');
      assert.match(await old.textContent(), /옛 저장 [\d,]+ 보기/);
      await old.click(); assert.notEqual(await count(), before); await old.click(); assert.equal(await count(), before);
      await p.getByRole('group', { name: '종류' }).locator('[data-ch="LINK"]').click();
      assert.deepEqual(await p.locator('.items .lr .chname').allTextContents().then((l) => [...new Set(l)]), ['LINK']);
      await p.locator('.fchip').first().click(); assert.equal(await p.locator('.fchip').count(), 0);
    }
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await c.close();
  }

  // ── 틀: 보기 · 주차 · 거르기 · 칸 폭은 새로 고쳐도 남고, 칸은 글쇠로도 바꾼다
  {
    const { c, p, by } = await open(1363, 800);
    const state = () => p.evaluate(() => { const u = TOOL.ui; return [u.view, u.week, u.day, u.f.how, u.f.place, u.q, u.lw, u.sel]; }), reload = async () => { await p.reload(); await p.waitForFunction(() => window.TOOL); };
    await by('이벤트 목록').click(); await by('이벤트 찾기', 'searchbox').fill('연습'); await p.locator('[data-pop=more]').click(); await p.getByRole('group', { name: '배치 유형' }).getByRole('button', { name: '독립형', exact: true }).click(); await p.keyboard.press('Escape');
    await p.locator('.items button').first().click();
    await by('플로우').click(); await by('전체 구조').click();
    const sep = p.getByRole('separator', { name: '탐색 폭' });
    await sep.focus(); await p.keyboard.press('ArrowRight'); assert.equal(await sep.getAttribute('aria-valuenow'), '200');
    await by('탐색 칸').click(); assert.equal(await p.locator('.rail').isVisible(), false); await by('탐색 칸').click(); assert.equal(await p.locator('.rail').isVisible(), true);
    await by('이벤트 목록').click();
    const was = await state(); await reload();
    assert.deepEqual(await state(), was); assert.equal(await by('이벤트 찾기', 'searchbox').inputValue(), '연습');
    // 주소가 따라오기 전에 새로 고쳐도 보던 화면 그대로
    await p.evaluate(() => history.replaceState(null, '', '#v=map')); await reload();
    assert.deepEqual(await state(), was); assert.match(p.url(), /#v=list/);
    // 발생 테스트: 조건을 맞춰 주지 않고, 놓인 날이 없을 때 쓸 날을 넘긴다
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ events: { 'e.r': { title: '그냥 이야기', kind: '장면', who: [], cmds: [{ c: 'say', who: '', text: '빈 연습실.' }] } } })));
    await reload(); await p.evaluate(() => TOOL.openEvent('e.r'));
    const [tab] = await Promise.all([c.waitForEvent('page'), p.locator('.pane .here').click()]); await tab.close();
    const sent = await p.evaluate(() => JSON.parse(localStorage['debut-test']));
    assert.deepEqual([sent.id, sent.mode, sent.answers, sent.day], ['e.r', 'real', [], was[2]]);
    await c.close();
  }

  // ── 왼쪽 주차 수는 주간표가 그리는 카드와 띠 수와 같다
  {
    const { c, p, by } = await open(1363, 800);
    await p.evaluate(() => TOOL.setView('week'));
    await by('주차 목록').click(); // 캘린더의 주차 목록은 접힌 채 시작한다
    for (const w of [1, 2, 9]) {
      await p.locator('.rail button.wk').nth(w - 1).click();
      // 접힌 띠 · 채널 · 고정형 · 요일의 「+n」을 모두 펼친다
      for (let n = 0; n < 80; n++) {
        const shut = p.locator('.wkv .wk-morel[aria-expanded="false"], .wkv .wk-fold, .wkv .wk-fix[aria-expanded="false"]:has-text("고정형 "), .wkv .wk-plus[aria-expanded="false"]').first();
        if (!(await shut.count())) break;
        await shut.click();
      }
      const drawn = await p.evaluate(() => { const chain = new Set(TOOL.entries().filter((e) => e.place.type === 'chain').map((e) => e.v.id)), ids = [...document.querySelectorAll('.wkv .wk-card, .wkv .wk-band, .wkv button.wk-fix')].map((x) => x.dataset.id).filter((id) => id && !chain.has(id)); const single = [...document.querySelectorAll('.wkv button.wk-fix')].filter((x) => !x.hasAttribute('data-id') && !/고정형 \d/.test(x.textContent)).length; return new Set(ids).size + single; });
      assert.equal(+(await p.locator('.rail button.wk.on span').textContent()), drawn, `${w}주`);
    }
    await c.close();
  }

  // ── 화면끼리 이어지기 · 주소와 뒤로 가기 · 저장 상태 · 기본 그림 · 앞뒤 · 복사 · 이 이벤트만 되돌리기
  {
    const { c, p, by, mine } = await open(1363, 800);
    await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const say = { c: 'say', who: '', text: '빈 연습실.' }, at = { map: '본편', lane: '2주', sub: '화', order: 10, spot: 'night' };
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { events: { 'e.a': { title: '놓은 이야기', kind: '장면', who: ['T01'], cmds: [say] }, 'e.n': { title: '안 놓은 이야기', kind: '장면', who: [], cmds: [say] } }, days: { 'e.a': { ...at, day: 8 } } });
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    const state = () => p.evaluate(() => [TOOL.ui.page, TOOL.ui.view, TOOL.ui.sel, location.hash]);
    await by('이벤트 목록').click();
    await p.evaluate(() => TOOL.openEvent('e.n'));
    const go = (name) => p.locator('.ways').getByRole('button', { name: `${name}에서 보기` });
    assert.ok(await go('캘린더').isDisabled() && await go('타임라인').isDisabled()); assert.match(await p.locator('.ways p').textContent(), /날이 정해지지 않아/);
    await p.evaluate(() => TOOL.openEvent('e.a'));
    // 거르기에 안 걸려도 거르기는 그대로 두고 잠깐 보인다
    await p.evaluate(() => { TOOL.ui.f.who = 'T02'; });
    await go('캘린더').click();
    assert.equal(await p.evaluate(() => TOOL.ui.f.who), 'T02'); assert.match(await p.locator('.toast').textContent(), /잠깐 보여/);
    assert.ok(await p.locator('.wkv [data-id="e.a"]').isVisible()); assert.equal((await state())[1], 'week');
    await go('타임라인').click(); assert.ok(await p.locator('.box [data-id="e.a"]').count()); assert.equal((await state())[1], 'day');
    assert.equal(await p.evaluate(() => TOOL.ui.day), 8);
    await go('플로우').click(); assert.ok(await p.locator('.fl-card[data-id="e.a"]').count());
    await go('이벤트 목록').click(); assert.ok(await p.locator('.items button', { hasText: '놓은 이야기' }).count());
    await p.waitForFunction(() => location.hash === '#v=list&e=e.a');
    await p.goBack(); await p.waitForFunction(() => TOOL.ui.view === 'map'); assert.equal((await state())[2], 'e.a');
    await p.goForward(); await p.waitForFunction(() => TOOL.ui.view === 'list');
    // 주소로 바로 열기(새 탭)
    const other = await c.newPage(); await other.goto(p.url().split('#')[0] + '#v=day&e=e.a'); await other.waitForFunction(() => window.TOOL);
    assert.deepEqual(await other.evaluate(() => [TOOL.ui.view, TOOL.ui.sel, !!document.querySelector('.pane')]), ['day', 'e.a', true]); await other.close();
    // 저장 시각, GitHub와 구별
    assert.match(await p.locator('.savebtn').getAttribute('title'), /이 기기에 저장됨/);
    // 데이터베이스를 다녀와도 거르기 · 찾는 말 · 고른 줄은 그대로
    await by('이벤트 목록').click(); await by('이벤트 찾기', 'searchbox').fill('이야기');
    const kept = () => p.evaluate(() => [TOOL.ui.f.who, TOOL.ui.q, TOOL.ui.item]), was = await kept();
    await by('데이터베이스').click(); await by('이벤트').click(); assert.deepEqual(await kept(), was);
    await by('이벤트 찾기', 'searchbox').fill(''); await p.evaluate(() => { TOOL.ui.f.who = ''; TOOL.ui.peek = null; });
    // 통합 검색: 갈래를 나누고, 누르면 그 줄로
    await by('플로우').click(); await by('이벤트 찾기', 'searchbox').fill('빈 연습실');
    assert.match(await p.locator('.hits h4').first().textContent(), /본문 언급 \d+/);
    await p.locator('.hits button', { hasText: '놓은 이야기' }).first().click(); await p.locator('.pane .hitline').first().waitFor();
    assert.match(await p.locator('.pane .hitline').first().textContent(), /빈 연습실/);
    await by('이벤트 찾기', 'searchbox').fill('진태건');
    const names = await p.locator('.hits h4').allTextContents(); assert.match(names.join(), /멤버 1.*등장 이벤트 \d+/);
    await by('이벤트 찾기', 'searchbox').fill(''); await p.keyboard.press('Escape');
    await by('이벤트 목록').click(); await p.evaluate(() => TOOL.openEvent('e.a'));
    // 앞뒤 이벤트
    await p.locator('.pane .bar').getByRole('button', { name: '뒤 이벤트' }).click(); assert.notEqual(await p.evaluate(() => TOOL.ui.sel), 'e.a');
    await p.locator('.pane .bar').getByRole('button', { name: '앞 이벤트' }).click(); assert.equal(await p.evaluate(() => TOOL.ui.sel), 'e.a');
    await p.locator('.idrow').getByRole('button', { name: '주소 복사' }).click(); await p.waitForFunction(() => /주소를 복사했어요|#v=/.test(document.querySelector('.toast')?.textContent));
    // 이 이벤트만 되돌리기: 남의 변경은 남고, 되돌리기 한 번으로 다시
    await p.evaluate(() => TOOL.moveEvents(['e.a'], { day: 9 })); assert.match(await p.locator('.savebtn').getAttribute('title'), /\d\d:\d\d.*GitHub에는 아직 제출/);
    await p.evaluate(() => TOOL.openEvent('e.a'));
    const before = await mine();
    await p.locator('.fold2 summary', { hasText: '바꾼 것' }).click(); await by('이 이벤트의 변경 모두 되돌리기').click();
    const after = await mine(); assert.equal(after.events['e.a'], undefined); assert.equal(after.days['e.a'], undefined); assert.ok(after.events['e.n']);
    await p.locator('.toast button').click(); assert.deepEqual(await mine(), before);
    // 못 불러온 그림은 기본 그림
    await p.evaluate(() => { const i = new Image(); i.id = 'x'; i.src = 'data:image/webp;base64,AAAA'; document.body.append(i); });
    await p.waitForFunction(() => document.querySelector('#x').src.startsWith('data:image/svg'));
    await c.close();
  }

  // ── 조건 분기: 팀에 있는지 · 고른 답 · 가진 돈
  {
    const { c, p, by, mine } = await open(1363, 800);
    const say = { c: 'say', who: '', text: '빈 연습실.' };
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { events: {
      'e.q': { title: '물어본 이야기', kind: '장면', who: [], cmds: [say, { c: 'ask', opts: [{ id: 'yes', label: '갈게' }, { id: 'no', label: '말게' }] }] },
      'e.b': { title: '갈라지는 이야기', kind: '장면', who: [], cmds: [say] } } });
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.openItem('이벤트', 'e.b'));
    await by('＋ 조건 분기').click();
    const box = p.locator('.cmds > .branch'), arms = async () => (await mine()).events['e.b'].cmds[1].arms;
    const add = async (where, kind) => { await where.getByRole('button', { name: '＋ ' + kind, exact: true }).click(); };
    const put = () => box.locator('.mini').getByRole('button', { name: '넣기' }).click();
    // 팀에 있는지
    await add(box.locator('.arm').first(), '조건'); await add(box.locator('.arm').first(), '팀에 있는지'); await box.locator('.mini').getByLabel('누구').selectOption('T01'); await put();
    assert.deepEqual((await arms())[0].if, { in: 'T01' }); assert.equal((await arms())[0].min, undefined);
    assert.match(await box.locator('.why').first().textContent(), /표승재가 팀에 있으면/);
    assert.equal(await box.locator('.pct').allTextContents().then((l) => l.join('')), '');
    // 고른 답: 그 밖 앞에 넣는다
    await box.getByRole('button', { name: '＋ 조건 갈래' }).click(); await box.locator(':scope > .slot').getByRole('button', { name: '＋ 답', exact: true }).click();
    await box.getByLabel('어느 이벤트의 답').fill('물어본 이야기'); await box.locator('.hits button').first().click(); await box.getByLabel('어느 답').selectOption('0'); await put();
    assert.deepEqual((await arms())[1].if, { ev: 'e.q', ans: 'yes' }); assert.equal((await arms()).at(-1).if, undefined);
    // 가진 돈
    await box.getByRole('button', { name: '＋ 조건 갈래' }).click(); await box.locator(':scope > .slot').getByRole('button', { name: '＋ 가진 돈' }).click();
    await box.locator(':scope > .slot').getByLabel('값', { exact: true }).fill('500000'); await p.keyboard.press('Tab'); await put();
    assert.deepEqual((await arms())[2].if, { stat: 'balance', who: 'company', min: 500000 });
    assert.match(await box.locator('.why').nth(2).textContent(), /가진 돈 500,000원 이상/);
    assert.equal((await arms()).length, 4); assert.equal((await mine()).events['e.b'].cmds[1].stat, undefined);
    // 지표 바꾸기와 나오는 조건에서도 가진 돈
    await by('＋ 지표 바꾸기').click(); await p.locator('.cmds > .cmd').getByLabel('지표', { exact: true }).selectOption({ label: '가진 돈' });
    assert.equal((await mine()).events['e.b'].cmds[2].stat, 'balance');
    assert.deepEqual(await p.evaluate(() => TOOL.problems().filter((x) => !x.soft)), []);
    // 「같음」은 같은 min · max로 저장하고, 다시 열면 숫자 하나로 보인다. 나누기 · 나머지 안내, 곱하기 0.5
    const cond = p.locator('.wide .eset > .why + .adds');
    await cond.getByRole('button', { name: '＋ 지표' }).click(); await p.locator('.mini').getByLabel('견주기').selectOption('eq'); await p.locator('.mini').getByRole('button', { name: '넣기' }).click();
    assert.deepEqual((await mine()).events['e.b'].cond, { stat: 'rapport', who: 'T01', min: 50, max: 50 });
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.openItem('이벤트', 'e.b'));
    assert.equal(await p.locator('.wide .eset > .why').first().locator('span:not(.tag)').textContent(), '표승재 신뢰도 50');
    await cond.getByRole('button', { name: '＋ 지표' }).click(); await p.locator('.mini').getByLabel('견주기').selectOption('ne'); await p.locator('.mini').getByRole('button', { name: '넣기' }).click();
    assert.deepEqual((await mine()).events['e.b'].cond.all[1], { stat: 'rapport', who: 'T01', min: 50, max: 50, not: true });
    assert.equal(await p.locator('.wide .eset > .why').first().locator('span:not(.tag)').nth(1).textContent(), '표승재 신뢰도가 50이 아니면');
    const row = p.locator('.cmds > .cmd');
    for (const [op, hint] of [['/', '나머지는 버려요. 10 ÷ 6 = 1'], ['%', '나누고 남은 수예요. 10 ÷ 6이면 4']]) {
      await row.getByLabel('계산').selectOption(op); await row.getByLabel('값의 종류').selectOption('num'); assert.equal(await row.locator('.hint').textContent(), hint);
    }
    await row.getByLabel('계산').selectOption('*'); assert.equal(await row.locator('.hint').count(), 0);
    await row.getByLabel('값', { exact: true }).fill('0.5'); await p.keyboard.press('Tab');
    assert.equal((await mine()).events['e.b'].cmds[2].a, 0.5);
    assert.deepEqual(await p.evaluate(() => TOOL.problems().filter((x) => !x.soft)), []);
    // 맵의 가지에도 조건 글
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ ...TOOL.mine, days: { 'e.b': { map: '본편', lane: '2주', sub: '수', order: 10, day: 9, spot: 'night' } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.go('e.b'));
    const labels = await p.locator('.n.ans').allTextContents();
    for (const t of ['표승재가 팀에 있으면', '“갈게” 고름', '가진 돈 500,000원 이상', '그 밖']) assert.ok(labels.some((x) => x.includes(t)), t);
    assert.match(await p.locator('.pane').textContent(), /조건 분기.*표승재가 팀에 있으면/);
    if (process.env.SHOT) { await p.evaluate(() => TOOL.openItem('이벤트', 'e.b')); await p.locator('.cmds > .branch').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.SHOT}/branch-edit.png` }); }
    await c.close();
  }

  // ── 이 이벤트의 멤버: 멤버마다 하나씩
  {
    const { c, p, by, mine } = await open(1363, 800);
    const soft = () => p.evaluate(() => TOOL.problems().filter((x) => x.soft).map((x) => x.text)), hard = () => p.evaluate(() => TOOL.problems().filter((x) => !x.soft).map((x) => x.text));
    const say = { c: 'say', who: '', text: '빈 연습실.' }, f = async () => (await mine()).events['e.f'];
    await p.evaluate((v) => localStorage.setItem('debut.tool.2', JSON.stringify(v)), { events: {
      'e.f': { title: '연습 뒤 한마디', kind: '장면', who: [], cmds: [{ c: 'say', who: '', text: '고생했어.' }] }, 'e.n': { title: '보통 이야기', kind: '장면', who: [], cmds: [say] } } });
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.openItem('이벤트', 'e.f'));
    await by('멤버마다 하나씩').click();
    assert.deepEqual((await f()).for, ['T01', 'T02', 'T03', 'T20']);
    await p.locator('.say').getByLabel('말하는 사람').selectOption('me');
    assert.ok((await soft()).includes('멤버별 말투를 확인해 주세요.'));
    await by('＋ 지표 바꾸기').click();
    const row = p.locator('.cmds > .cmd');
    await row.getByLabel('지표', { exact: true }).selectOption('chemi'); assert.equal(await row.getByLabel('누구').inputValue(), 'me');
    await row.getByLabel('계산').selectOption('+'); await row.getByLabel('값의 종류').selectOption('num'); await row.getByLabel('값', { exact: true }).fill('2'); await p.keyboard.press('Tab');
    await by('멤버별로 다르게').click(); await p.locator('.byrows p').nth(1).fill('수고 많았어요.'); await p.locator('.byrows p').nth(2).click();
    assert.deepEqual((await f()).cmds, [{ c: 'say', who: 'me', text: '고생했어.', by: { T02: '수고 많았어요.' } }, { c: 'set', stat: 'chemi', who: 'me', op: '+', a: 2 }]);
    assert.deepEqual(await hard(), []); assert.ok(!(await soft()).includes('멤버별 말투를 확인해 주세요.'));
    // 모든 멤버: 지표 바꾸기의 「누구」에만 있고 글은 「모든 멤버 …」
    await by('＋ 지표 바꾸기').click(); const every = row.nth(1);
    await every.getByLabel('지표', { exact: true }).selectOption('chemi');
    assert.equal(await every.getByLabel('누구').locator('option').first().textContent(), '모든 멤버');
    await every.getByLabel('누구').selectOption('all'); await every.getByLabel('값의 종류').selectOption('rand');
    assert.equal(await every.locator('.hint').textContent(), '멤버마다 따로 뽑아요.');
    await every.getByLabel('계산').selectOption('+'); await every.getByLabel('값의 종류').selectOption('num'); await every.getByLabel('값', { exact: true }).fill('2'); await p.keyboard.press('Tab');
    assert.deepEqual((await f()).cmds[2], { c: 'set', stat: 'chemi', who: 'all', op: '+', a: 2 }); assert.deepEqual(await hard(), []);
    await p.locator('.wide .eset > .why + .adds').getByRole('button', { name: '＋ 지표' }).click(); assert.ok(!(await p.locator('.mini').getByLabel('누구').textContent()).includes('모든 멤버')); await p.locator('.mini').getByRole('button', { name: '그만두기' }).click();
    // 「이 멤버」를 쓰는 동안에는 「한 번만」으로 못 바꾼다
    await by('한 번만').click();
    assert.match(await p.locator('.toast').textContent(), /말하는 사람 · 지표 바꾸기/); assert.equal((await f()).for.length, 4);
    // 보통 이벤트의 조건: 아무나 봤으면 · 멤버별
    await p.evaluate(() => TOOL.openItem('이벤트', 'e.n'));
    const cond = p.locator('.wide .eset > .why + .adds');
    for (const who of ['|', 'T01|']) {
      await cond.getByRole('button', { name: '＋ 본 이벤트' }).click(); await p.getByLabel('어느 이벤트', { exact: true }).fill('연습 뒤 한마디'); await p.locator('.hits button').first().click();
      assert.deepEqual((await p.getByLabel('누가 봤는지').locator('option').allTextContents()).slice(0, 2), ['아무나 봤으면', '표승재가 봤으면']);
      await p.getByLabel('누가 봤는지').selectOption(who); await p.locator('.mini').getByRole('button', { name: '넣기' }).click();
    }
    assert.deepEqual((await mine()).events['e.n'].cond, { all: [{ ev: 'e.f' }, { ev: 'e.f@T01' }] });
    assert.deepEqual(await hard(), []);
    // 맵에는 하나로 보이고 「4명」을 단다
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ ...TOOL.mine, days: { 'e.f': { map: '본편', lane: '2주', sub: '수', order: 10, day: 9, spot: 'night' } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.go('e.f'));
    assert.equal(await p.locator('.n.ev', { hasText: '연습 뒤 한마디' }).count(), 1); assert.equal(await p.locator('.n.ev .tag.for').textContent(), '4명');
    // 테스트 플레이는 고른 멤버의 것을 연다
    assert.match(await p.locator('.pane').textContent(), /모든 멤버 호감도 \+2/);
    await p.evaluate(() => TOOL.openItem('이벤트', 'e.f')); await by('테스트 플레이로 볼 멤버', 'combobox').selectOption('T03');
    const [tab] = await Promise.all([c.waitForEvent('page'), p.locator('.play').click()]); await tab.close();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage['debut-test']).id), 'e.f@T03');
    await c.close();
  }

  // ── 글에 값 · 이름 넣기: 적을 때는 이름, 저장은 id. 지표 이름을 바꿔도 그대로
  {
    const { c, p, by, mine } = await open(1363, 800);
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ stats: { 'v.a': { name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100 } }, events: { 'e.t': { title: '결과를 말하는 날', kind: '장면', who: [], cmds: [{ c: 'say', who: '', text: '오늘 점수' }] } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.openItem('이벤트', 'e.t'));
    const line = p.locator('.say p'), put = async (what, pair, who) => {
      await line.click(); await p.keyboard.press('End'); await p.keyboard.type(' '); await by('값 · 이름 넣기').click();
      await p.getByLabel('넣을 것').selectOption(what); if (who) await p.locator('.mini').getByLabel('누구').selectOption(who); if (pair) await p.getByLabel('조사').selectOption(pair);
      await p.locator('.mini').getByRole('button', { name: '넣기' }).click();
    };
    await put('s:v.a'); await put('@T01', '은/는'); await put('s:rapport', '', 'T01'); await put('이름');
    const text = async () => (await mine()).events['e.t'].cmds[0].text;
    assert.equal(await text(), '오늘 점수 {@v.a:team} {@T01:은/는} {@rapport:T01} {이름}');
    assert.equal(await line.textContent(), '오늘 점수 {녹음 결과} {표승재 이름:은/는} {표승재 신뢰도} {매니저 이름}');
    assert.deepEqual(await p.evaluate(() => TOOL.problems().filter((x) => !x.soft)), []);
    await by('데이터베이스').click(); await by('지표').click(); await p.locator('.items button', { hasText: '녹음 결과' }).click(); await by('고치기').click(); await by('이름', 'textbox').fill('모니터 점수'); await by('저장').click();
    await p.evaluate(() => TOOL.openItem('이벤트', 'e.t'));
    assert.equal(await text(), '오늘 점수 {@v.a:team} {@T01:은/는} {@rapport:T01} {이름}'); assert.match(await line.textContent(), /\{모니터 점수\}/);
    // 손으로 고친 글도 id로, 닫지 않은 괄호는 막는다
    await line.fill('점수 {모니터 점수} {'); await by('제목', 'textbox').click();
    assert.equal(await text(), '점수 {@v.a:team} {');
    assert.match((await p.evaluate(() => TOOL.problems().map((x) => x.text))).join(), /닫히지 않은/);
    if (process.env.SHOT) { await line.fill('점수 {모니터 점수}'); await line.click(); await by('값 · 이름 넣기').click(); await p.getByLabel('넣을 것').selectOption('s:rapport'); await p.locator('.mini').evaluate((x) => x.scrollIntoView({ block: 'center' })); await p.screenshot({ path: `${process.env.SHOT}/insert-form.png` }); }
    await c.close();
  }

  // ── 지표끼리 견주기
  {
    const { c, p, by, mine } = await open(1363, 800);
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ events: { 'e.c': { title: '보컬을 견주는 날', kind: '장면', who: [], cmds: [{ c: 'say', who: '', text: '연습이 끝났다.' }] } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.openItem('이벤트', 'e.c'));
    const add = p.locator('.wide .eset > .why + .adds'), mini = p.locator('.mini'), put = () => mini.getByRole('button', { name: '넣기' }).click();
    await add.getByRole('button', { name: '＋ 지표' }).click(); await mini.getByLabel('지표', { exact: true }).selectOption('vocal');
    assert.equal(await mini.getByLabel('상대', { exact: true }).inputValue(), 'num');
    await mini.getByLabel('상대', { exact: true }).selectOption('stat');
    await mini.getByLabel('상대 누구').selectOption('T01'); await put();
    assert.match(await p.locator('.toast').textContent(), /같은 지표끼리/); assert.equal((await mine()).events['e.c'].cond, undefined);
    await mini.getByLabel('상대 누구').selectOption('T03');
    if (process.env.SHOT) { await mini.evaluate((x) => x.scrollIntoView({ block: 'center' })); await p.screenshot({ path: `${process.env.SHOT}/compare-form.png` }); }
    await put();
    assert.deepEqual((await mine()).events['e.c'].cond, { stat: 'vocal', who: 'T01', cmp: '>', to: { stat: 'vocal', who: 'T03' } });
    assert.equal(await p.locator('.wide .eset > .why').first().locator('span:not(.tag)').textContent(), '표승재 보컬이 남도하 보컬보다 높으면');
    assert.deepEqual(await p.evaluate(() => TOOL.problems().filter((x) => !x.soft)), []);
    if (process.env.SHOT) { await p.screenshot({ path: `${process.env.SHOT}/compare-saved.png` }); }
    await by('데이터베이스').click(); await by('지표').click(); await p.locator('.items button', { hasText: '보컬' }).first().click();
    assert.match(await p.locator('.detail').textContent(), /보컬을 견주는 날/);
    await c.close();
  }

  // ── 가로 여섯 크기: 글과 단추가 화면 밖으로 나가지 않고, 손가락으로 누를 만하다
  // 손가락 화면으로 여섯 크기, 마우스로 PC 크기 한 번(마우스 화면의 작은 단추는 시안 그대로라 높이를 보지 않는다)
  for (const [w, h, touch] of [[568, 320, true], [667, 375, true], [844, 390, true], [932, 430, true], [1024, 768, true], [1363, 800, true], [1363, 800, false]]) {
    const { c, p, shot, by } = await open(w, h, { hasTouch: touch });
    const list = async () => { await by('이벤트').click(); await by('이벤트 목록').click(); };
    const look = async (name) => {
      await shot('size-' + name);
      const bad = await p.evaluate((touch) => {
        const out = document.documentElement.scrollWidth > innerWidth ? ['화면이 옆으로 밀림'] : [];
        for (const box of document.querySelectorAll('.top,.viewbar,.pane,.detail,.list,.rail,.checks,.head,.zoom')) {
          const b = box.getBoundingClientRect(); if (!b.width) continue;
          for (const x of box.querySelectorAll('*')) { const r = x.getBoundingClientRect(); if (r.width && (r.right > b.right + 1 || r.left < b.left - 1)) out.push(`${x.className || x.tagName} ${x.textContent.slice(0, 20)}`); }
        }
        if (touch) for (const x of document.querySelectorAll('button,select,input')) { const r = x.getBoundingClientRect(); if (r.width && r.height < (x.closest('.top,.viewbar,.rail') ? 44 : 36) && !x.closest('.world')) out.push(`작은 단추 ${x.ariaLabel ?? x.textContent} ${r.height}`); }
        return out.slice(0, 5);
      }, touch);
      assert.deepEqual(bad, [], `${w}x${h} ${name}`);
    };
    await look('first'); await p.evaluate(() => TOOL.toMap('전체'));
    await look('all');
    // 전체 맵이 화면에 다 들어오는 크기에서는 확대 단추가 가지를 가리지 않는다
    if (h > 480) assert.deepEqual(await p.evaluate(() => { const z = document.querySelector('.zoom').getBoundingClientRect(); return [...document.querySelectorAll('.world .n')].filter((n) => { const r = [...(n.matches('.cloud') ? n.children : [n])]; return r.some((x) => { const b = x.getBoundingClientRect(); return b.right > z.left && b.left < z.right && b.bottom > z.top && b.top < z.bottom; }); }).map((n) => n.textContent.slice(0, 20)); }), [], `${w}x${h} 확대 단추`);
    await p.evaluate((x) => TOOL.go(x), free); await look('read');
    assert.equal(await p.locator('.pane .open-edit').count(), 1, '크게 보기는 한 곳에만'); await p.locator('.pane .open-edit').click(); await look('old');
    await p.evaluate(() => TOOL.toMap('전체')); await by('이벤트 목록').click(); await look('list');
    // 여러 개 고르기 · 검수 · 탐색 칸
    await by('여러 개').click(); await p.locator('.items button').nth(1).click(); await look('bulk');
    await by('모두 해제').click();
    await by('검수').click(); await look('check');
    if (w < 1000) { await p.evaluate(() => TOOL.toMap('전체')); await by('탐색 칸').click(); await look('nav'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.rail').isVisible(), false); }
    await list();
    await newBox(by); await by('만들기').click(); await by('＋ 글').click(); await p.keyboard.type('준비됐어? 오늘은 진짜로 끝까지 가 보자. 물 한 병씩 챙기고.');
    for (const x of ['＋ 답 고르기', '＋ 지표 바꾸기', '＋ 조건 분기']) await by(x).click();
    await look('new');
    await by('데이터베이스').click();
    for (const x of ['지표', '멤버']) { if (w < 1000 && (await p.locator('.db .detail').isVisible())) await p.locator('.db .backto').click(); await p.locator('.dbtabs').getByText(x, { exact: true }).click(); if (x === '멤버' && w <= 1240) { await p.getByLabel('멤버 고르기', { exact: true }).selectOption('T01'); assert.equal(await p.locator('.mbhead h2').textContent(), '표승재'); } else await p.locator('.items button').first().click(); await look(x === '지표' ? 'stat' : 'member'); }
    await p.locator('.savebtn').click(); await look('changes'); await p.keyboard.press('Escape');
    // 맵에 놓은 새 이벤트의 「나오는 때」 · 「맵 자리」
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ events: { 'e.seat': { title: '놓은 이벤트', kind: '장면', cmds: [{ c: 'say', who: '', text: '빈 연습실.' }] } }, days: { 'e.seat': { map: '본편', lane: '2주', sub: '수', order: 10, day: 9, spot: 'night' } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); await p.evaluate(() => TOOL.go('e.seat'));
    await p.locator('.pane .seat').last().scrollIntoViewIfNeeded(); await look('seat');
    await p.locator('.pane .whens').last().getByRole('button', { name: '기간' }).click(); await look('period');
    await p.keyboard.press('Escape'); await look('faint');
    await c.close();
  }
  // ── 「새 이벤트」 창: 제목 · 종류 · 첫 대사로 시작하고, 답 · 조건 · 지표는 더할 때 펼친다. 접으면 한 줄 요약
  for (const [w, h] of [[720, 406], [1363, 800]]) {
    const { c, p, by, mine } = await open(w, h);
    await p.evaluate(() => TOOL.setView('list'));
    await newBox(by);
    const box = p.locator('.newbox'), head = (k) => box.locator(`[data-sec="${k}"] .sech`);
    for (const name of ['새 이벤트 제목', '첫 대사']) assert.ok(await box.getByLabel(name).isVisible(), name);
    assert.ok(await box.getByRole('group', { name: '종류' }).isVisible());
    assert.equal(await box.locator('.secb').count(), 0, '처음에는 접혀 있다');
    assert.match(await head('when').textContent(), /독립형 · 메인 · 날은 나중에/);
    await box.getByLabel('새 이벤트 제목').fill('연습실의 밤'); await box.getByLabel('첫 대사').fill('불이 켜져 있다.');
    await head('ask').click(); await box.getByLabel('답 1').fill('한 번 더'); await box.getByLabel('답 2').fill('그만'); await head('ask').click();
    await head('cond').click(); await box.locator('.adds').getByRole('button', { name: '＋ 지표' }).click(); await box.locator('.cmd.mini').getByRole('button', { name: '넣기' }).click(); await head('cond').click();
    await head('set').click(); await box.getByRole('button', { name: '＋ 하나 더' }).click(); await head('set').click();
    assert.match(await head('ask').textContent(), /한 번 더 \/ 그만/);
    assert.match(await head('cond').textContent(), /신뢰도 50 이상/);
    assert.match(await head('set').textContent(), /신뢰도 \+1/);
    assert.equal(await box.evaluate((e) => e.scrollWidth - e.clientWidth), 0, `${w} 넘침`);
    assert.deepEqual(await box.evaluate((e) => [...e.querySelectorAll('button,select,input')].filter((x) => x.offsetParent && x.getBoundingClientRect().height < 43.5).map((x) => x.textContent || x.ariaLabel)), [], `${w} 누르는 자리`);
    await by('만들기').click();
    const e = Object.values((await mine()).events)[0];
    assert.deepEqual([e.title, e.cmds.map((x) => x.c), e.cmds[0].text, e.cmds[1].opts.map((o) => o.label)], ['연습실의 밤', ['say', 'ask', 'set'], '불이 켜져 있다.', ['한 번 더', '그만']]);
    assert.equal(e.cond.min, 50);
    // 고치기 칸: 조건 칸이 접혀 있어도 한 줄로 보인다
    await p.evaluate(() => { TOOL.setView('map'); TOOL.openEvent(Object.keys(TOOL.mine.events)[0]); });
    assert.match(await p.locator('.pane details[data-key="cond"] summary').textContent(), /신뢰도 50 이상/);
    await c.close();
  }
  // ── 저장 단추: 상태 글자, 창 닫기와 초점, 고른 이벤트 유지, 좁은 화면
  for (const [w, h] of [[568, 320], [720, 406], [1024, 768]]) {
    const { c, p } = await open(w, h);
    const btn = p.locator('.savebtn'), pop = p.locator('.savepop'), text = () => btn.textContent();
    const fits = async () => { assert.equal(await p.evaluate(() => { const t = document.querySelector('.top'); return t.scrollWidth - t.clientWidth; }), 0, `${w} 위 줄 넘침 ${await text()}`); assert.ok(await btn.locator('span').isVisible()); };
    assert.equal(await text(), '변경 없음'); await fits();
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ events: { 'e.k': { title: '고른 이벤트', kind: '장면', cmds: [{ c: 'say', who: '', text: '빈 연습실.' }] } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); if (h > 480) await p.evaluate(() => TOOL.openEvent('e.k')); // 낮은 화면에서는 오른쪽 칸이 위 줄까지 덮는다
    assert.equal(await text(), 'GitHub에 올리기1'); await fits();
    assert.equal(await p.getByRole('status').filter({ hasText: 'GitHub에 올리기 1' }).count(), 1);
    const kept = () => p.evaluate(() => [TOOL.ui.sel, document.querySelector('.pane')?.textContent]), was = await kept();
    await btn.click(); assert.equal(await btn.getAttribute('aria-expanded'), 'true'); assert.deepEqual(await kept(), was);
    const box = await pop.boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= w && box.y + box.height <= h, `${w} 창이 화면 안`);
    await p.keyboard.press('Escape'); assert.equal(await pop.count(), 0); assert.equal(await btn.getAttribute('aria-expanded'), 'false');
    assert.ok(await btn.evaluate((e) => e === document.activeElement)); assert.deepEqual(await kept(), was);
    await btn.click(); await p.mouse.click(5, h - 5); assert.equal(await pop.count(), 0);
    await p.waitForFunction(() => document.activeElement?.matches('.savebtn, .rail *, .box *'));
    // 상태 여섯: 올리는 중 · 검토 중 · 게임에 들어감 · 고칠 것
    const sent = async (rec) => { await p.evaluate((r) => { localStorage.setItem('debut.tool.2.sent', JSON.stringify(TOOL.mine)); localStorage.setItem('debut.tool.2.pr', JSON.stringify(r)); }, rec); await p.reload(); await p.waitForFunction(() => window.TOOL); };
    await c.route('https://api.github.com/**', (r) => r.abort());
    for (const [rec, label] of [[{ pr: null, stage: 'sent' }, '올리는 중'], [{ pr: 7, stage: 'review' }, '검토 중'], [{ pr: 7, stage: 'live' }, '게임에 들어갔어요']]) { await sent(rec); assert.equal(await text(), label); await fits(); }
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ texts: { 'link-events.json': [['없어진 글', '고친 글']] } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await text(), '고칠 것1'); await fits();
    for (let i = errors.length - 1; i >= 0; i--) if (/api\.github\.com|ERR_FAILED/.test(errors[i])) errors.splice(i, 1);
    await c.close();
  }
  // ── 저장 상태: GitHub에 올리기 → 올리는 중 → 검토 중 → 게임에 들어갔어요. GitHub에서 확인한 것만 올려 적는다
  {
    const { c, p, by } = await open(1363, 800);
    const gh = { pr: null, merged: false, left: false, deployed: false, down: false };
    await c.route('https://api.github.com/**', (r) => {
      const path = new URL(r.request().url()).pathname.replace('/repos/360-degree-parallax/debut', '');
      const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(x) });
      const pr = gh.pr && { number: 7, title: `Create ${gh.pr}`, created_at: new Date().toISOString(), state: gh.merged ? 'closed' : 'open', merged_at: gh.merged ? new Date().toISOString() : null, merge_commit_sha: 'abc', base: { ref: 'main' } };
      if (gh.down) return json({}, 403);
      if (path === '/pulls') return json(pr ? [pr] : []);
      if (path === '/pulls/7') return json(pr);
      if (path.startsWith('/contents/')) return gh.left ? json({}) : json({}, 404);
      if (path.endsWith('/runs')) return json({ workflow_runs: [{ head_sha: gh.deployed ? 'def' : 'old' }] });
      if (path.startsWith('/compare/')) return json({ status: path.endsWith('def') ? 'ahead' : 'behind' });
      return json([]);
    });
    await c.route('https://github.com/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
    await p.evaluate(() => localStorage.setItem('debut.tool.2', JSON.stringify({ events: { 'e.s': { title: '상태 확인', kind: '장면', who: [], cmds: [{ c: 'say', who: '', text: '빈 연습실.' }] } } })));
    await p.reload(); await p.waitForFunction(() => window.TOOL);
    const state = p.locator('.savebtn > span'), line = p.locator('.savepop .sendst'), check = () => by('상태 확인').click();
    assert.equal(await state.textContent(), 'GitHub에 올리기');
    await p.locator('.savebtn').click(); await p.locator('.savepop a[data-way]').waitFor();
    const [tab] = await Promise.all([c.waitForEvent('page'), p.locator('.savepop a[data-way]').click()]); await tab.close();
    // 제출 화면을 연 것만으로는 검토 요청이 아니다
    assert.equal(await state.textContent(), '올리는 중'); await check();
    await p.waitForFunction(() => /PR을 아직 찾지 못했어요/.test(document.querySelector('.sendst')?.textContent));
    assert.equal(await state.textContent(), '올리는 중');
    gh.pr = await p.evaluate(() => JSON.parse(localStorage['debut.tool.2.pr']).file);
    const shows = async (label, note) => { await check(); await p.waitForFunction(([a, b]) => document.querySelector('.sendst b')?.textContent === a && document.querySelector('.sendst').textContent.includes(b), [label, note]); assert.equal(await state.textContent(), label); };
    await shows('검토 중', 'PR #7');
    await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await state.textContent(), '검토 중'); // 다시 열어도 남는다
    await p.locator('.savebtn').click();
    gh.merged = true; await shows('검토 중', '배포는 아직 확인되지 않았어요');
    gh.left = true; gh.deployed = true; await shows('검토 중', '게임 자료에 들어가지 않았어요');
    gh.left = false; gh.down = true; await shows('검토 중', '확인할 수 없어요');
    gh.down = false; await check();
    await p.waitForFunction(() => document.querySelector('.sendst b')?.textContent === '게임에 들어갔어요');
    assert.equal(await state.textContent(), '게임에 들어갔어요'); assert.equal(await by('상태 확인').count(), 0);
    // 그 뒤에 더 고치면 그것은 아직 안 올린 것이다
    await p.keyboard.press('Escape');
    await p.evaluate(() => TOOL.newEventAt?.({ day: 0 }) ?? TOOL.openItem('이벤트', 'e.s'));
    await p.locator('input[maxlength="40"]').first().fill('상태 확인 2'); await p.keyboard.press('Tab');
    assert.equal(await state.textContent(), 'GitHub에 올리기');
    await c.close();
    // 없는 파일(404)과 막힘(403)은 이 시험이 일부러 준 답이라 브라우저가 적은 것만 뺀다
    for (let i = errors.length - 1; i >= 0; i--) if (/Failed to load resource.*api\.github\.com/.test(errors[i])) errors.splice(i, 1);
  }
  assert.deepEqual(errors, []);
  console.log('ok event-tool-ui');
} finally {
  await browser?.close(); server.close();
}
