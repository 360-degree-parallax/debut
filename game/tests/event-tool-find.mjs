// 이벤트맵의 모두에서 찾기 · 뒤로 가기 복원 · 없어진 대상 · 내 변경이 번지는 곳 · 하루에 뜨는 서브이벤트.
// 실행(game/에서): node tests/event-tool-find.mjs [이미 만든 html]
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const url = 'http://localhost:9/events.html', body = readFileSync(html);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
const errors = [];
const open = async (width, height, hash = '') => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] }); await c.addInitScript(() => { localStorage['debut.tool.lmode'] ??= 'table'; }); // 표를 보는 시험. 보드는 event-tool-board.mjs
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => { errors.push(`${width} ${e.message}`); console.error(e.stack.slice(0, 600)); });
  await p.route('**/*', (r) => (new URL(r.request().url()).pathname === '/events.html' ? r.fulfill({ contentType: 'text/html; charset=utf-8', body }) : r.fulfill({ status: 204 })));
  await p.goto(url + hash); await p.waitForFunction(() => window.TOOL);
  const box = p.getByRole('dialog', { name: '모두에서 찾기' });
  return { c, p, box, by: (name, role = 'button') => p.getByRole(role, { name, exact: true }), sec: (name) => box.getByRole('region', { name, exact: true }), ask: async (q) => { await box.getByRole('searchbox').fill(q); await p.waitForTimeout(160); } };
};
async function search() {
  const { c, p, box, by, sec, ask } = await open(1440, 900);
  await p.keyboard.press('Control+k'); await box.waitFor(); assert.equal(await p.evaluate(() => document.activeElement.type), 'search');
  await ask('표승재');
  for (const n of ['멤버', '등장 이벤트', '하는 말', '본문 언급', '지표 변화', '그림']) assert.ok(await sec(n).count(), n);
  // 하는 말 = 그 사람이 한 말, 본문 언급 = 다른 줄에 이름이 나온 것. 누르면 그 줄로
  const said = await sec('하는 말').locator('.pal-go').first().innerText(), [title, line] = said.split('\n');
  assert.ok(await p.evaluate(([t, l]) => [...TOOL.EV.values()].some((v) => v.title === t && v.pages.some((q) => JSON.stringify(q.list).includes(l.slice(0, 6)))), [title, line]));
  await sec('하는 말').locator('.pal-go').first().click(); await p.locator('.pane .hitline').first().waitFor(); assert.equal(await box.count(), 0);
  // 지표: 처음 값, 올리고 내리는 이벤트, 요구 조건
  await p.keyboard.press('Control+k');
  assert.equal(await sec('최근 찾은 말').getByRole('button').first().innerText(), '표승재'); assert.match(await sec('최근 연 것').innerText(), new RegExp(title.slice(0, 6).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  await ask('신뢰도'); assert.match(await sec('지표').innerText(), /처음 값 승재 \d+/);
  for (const n of ['올리는 이벤트', '내리는 이벤트', '발생 조건']) assert.ok(await sec(n).count(), n);
  assert.match(await sec('내리는 이벤트').innerText(), /신뢰도 [−-]/); assert.ok(!/신뢰도 \+/.test(await sec('내리는 이벤트').innerText()));
  // 더 보기, 지시문 복사
  await sec('발생 조건').getByRole('button', { name: '더 보기' }).click(); assert.ok(await box.locator('.pal-go').count() > 5); await box.locator('.pal-ask').first().click();
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /이벤트: [\s\S]*찾은 줄: [\s\S]*할 일:/);
  // 빠르게 이어 쳐도 마지막에 친 것만 남는다. 글쇠로 오르내리고 Esc로 닫으면 있던 자리
  await box.getByRole('searchbox').pressSequentially('없는말없는말', { delay: 5 }); await p.waitForTimeout(160); assert.match(await box.innerText(), /찾는 것이 없어요/);
  await ask('도하'); await p.keyboard.press('ArrowDown'); assert.ok(await p.evaluate(() => document.activeElement.classList.contains('pal-go'))); await p.keyboard.press('Escape'); assert.equal(await box.count(), 0);
  // 문제: 작업 번호로 찾아 연다. 설정: 그 칸으로
  const issue = await p.evaluate(() => { const x = TOOL.issues()[0]; return { id: x.id, no: x.no }; });
  await p.keyboard.press('Control+k'); await ask(issue.no); await p.keyboard.press('Enter'); await p.waitForFunction((id) => TOOL.ui.page === '대시보드' && TOOL.ui.dash.id === id, issue.id);
  await p.keyboard.press('Control+k'); await ask('활동비'); await sec('설정').locator('.pal-go').first().click(); await p.waitForFunction(() => TOOL.ui.page === '데이터베이스' && TOOL.ui.db === '운영');
  await c.close();
}
async function restore() {
  const { c, p, by } = await open(1440, 900);
  // 대시보드 거르기 → 문제 → 이벤트 → 데이터베이스 → 뒤로 세 번: 거르기 · 스크롤 · 연 문제가 그대로
  await p.getByLabel('심각도').selectOption('P2'); await p.evaluate(() => { TOOL.ui.dash.more = 200; });
  const id = await p.evaluate(() => TOOL.issues().find((x) => x.g === 'P2' && x.ev.length).id);
  await p.evaluate(() => { document.querySelector('.ds').scrollTop = 120; }); await p.waitForTimeout(60); const top = await p.evaluate(() => document.querySelector('.ds').scrollTop);
  await p.evaluate((t) => [...document.querySelectorAll('.ds-go')].find((b) => b.textContent.includes(t)).click(), await p.evaluate((i) => TOOL.issues().find((x) => x.id === i).title, id));
  await p.waitForFunction((i) => location.hash.includes('i=' + encodeURIComponent(i)), id);
  await p.evaluate((i) => TOOL.openItem('이벤트', TOOL.issues().find((x) => x.id === i).ev[0]), id); await p.waitForFunction(() => location.hash.startsWith('#v=list'));
  await p.evaluate(() => TOOL.openItem('지표', 'rapport')); await p.waitForFunction(() => /v=db.*o=rapport/.test(location.hash));
  await p.goBack(); await p.waitForFunction(() => TOOL.ui.page === '이벤트' && TOOL.ui.view === 'list');
  await p.goBack(); await p.waitForFunction((i) => TOOL.ui.page === '대시보드' && TOOL.ui.dash.id === i, id); assert.equal(await p.getByLabel('심각도').inputValue(), 'P2');
  await p.goBack(); await p.waitForFunction(() => !TOOL.ui.dash.id); assert.equal(await p.getByLabel('심각도').inputValue(), 'P2'); assert.equal(await p.evaluate(() => document.querySelector('.ds').scrollTop), top);
  // 목록: 거르기 · 정렬 · 스크롤 · 고른 줄
  await by('이벤트').click(); await p.locator('[data-v=list]').click(); await p.getByRole('searchbox', { name: '이벤트 찾기' }).fill('연습'); await p.waitForTimeout(50);
  await p.evaluate(() => { const l = document.querySelector('.vrows').closest('[class*=scroll],.lbox,.lwrap') ?? document.querySelector('.vrows').parentElement; l.scrollTop = 600; }); await p.waitForTimeout(80);
  const was = await p.evaluate(() => [TOOL.ui.q, TOOL.ui.scroll.list]); await p.locator('.vrows .lr').nth(6).click(); await p.waitForFunction(() => /v=list&e=/.test(location.hash)); const sel = await p.evaluate(() => TOOL.ui.sel);
  await by('검수').click(); await p.waitForFunction(() => location.hash === '#v=check'); await p.goBack(); await p.waitForFunction((s) => TOOL.ui.paneId === s, sel);
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.q, TOOL.ui.scroll.list]), was); assert.equal(await p.getByRole('searchbox', { name: '이벤트 찾기' }).inputValue(), '연습');
  // 주차와 날짜
  await p.locator('[data-v=week]').click(); await p.evaluate(() => { TOOL.ui.f.who = 'T01'; }); await p.evaluate(() => document.querySelectorAll('.rail button.wk')[4].click()); const day = await p.evaluate(() => TOOL.ui.day);
  await by('데이터베이스').click(); await p.waitForFunction(() => location.hash.startsWith('#v=db')); await p.goBack(); await p.waitForFunction(() => TOOL.ui.view === 'week' && TOOL.ui.page === '이벤트'); assert.deepEqual(await p.evaluate(() => [TOOL.ui.day, TOOL.ui.f.who]), [day, 'T01']);
  await c.close();
  // 새 탭 주소: 문제 · 데이터베이스가 그대로 열리고, 없는 것은 까닭과 가까운 목록
  for (const [hash, ok, say] of [[`#v=dash&i=${encodeURIComponent(id)}`, (i) => TOOL.ui.dash.id === i], ['#v=db&d=지표&o=rapport', () => TOOL.ui.db === '지표' && TOOL.ui.dbItem === 'rapport'],
    ['#v=dash&i=nope', () => TOOL.ui.page === '대시보드' && !TOOL.ui.dash.id, /지금은 없는 문제/], ['#v=list&e=BOND/NOPE', () => TOOL.ui.view === 'list' && !TOOL.ui.paneId, /지금 자료에 없는 이벤트/], ['#v=db&d=지표&o=nope', () => TOOL.ui.db === '지표', /지금 자료에 없는 지표/]]) {
    const x = await open(1363, 800, hash); assert.ok(await x.p.evaluate(`(${ok})(${JSON.stringify(id)})`), hash); if (say) assert.match(await x.p.locator('.toast').innerText(), say); await x.c.close();
  }
}
/** 바꾸기 앞뒤의 전체 검수를 견줘, 달라진 줄이 모두 「내 변경과 이어진 것」 안에 있는지 본다 */
async function scoped() {
  const { c, p, by } = await open(1363, 800, '#v=list');
  const line = (x) => JSON.stringify([x.group, x.ids, x.text]);
  const kinds = await p.evaluate(() => {
    const l = TOOL.entries(), free = l.find((e) => /^BOND/.test(e.v.id) && e.t.edit), day = l.find((e) => e.v.id === 'TUT/w1.fall');
    return { free: free?.v.id, day: !!day, bond: l.filter((e) => e.v.area === '관계' && e.v.day)[0]?.v.id };
  });
  assert.ok(kinds.day);
  const cases = {
    '대사 한 줄': { lines: null }, '날짜': { days: { 'w1.fall': { day: 3, spot: 'morning' } } }, '새 이벤트': { events: { 'e.s': { title: '새 이야기', kind: '장면', who: ['T01'], cond: { stat: 'rapport', who: 'T01', min: 40, max: 100 }, cmds: [{ c: 'say', who: 'T01', text: '안녕하세요.' }] } }, days: { 'e.s': { day: 9, spot: 'night', order: 1000 } } },
    '멤버 처음 값': { start: { T01: { rapport: 10 } } }, '공통 규칙': { src: 'all' },
  };
  for (const [name, mine] of Object.entries(cases)) {
    await p.evaluate(() => { localStorage.removeItem('debut.tool.2'); sessionStorage.clear(); }); await p.reload(); await p.waitForFunction(() => window.TOOL);
    const was = new Set((await p.evaluate(() => TOOL.findings())).map(line));
    if (name === '대사 한 줄') await p.evaluate(() => { const v = TOOL.EV.get('TUT/w1.fall'), l = v.pages[0].list.find((x) => x.c === 'say' && x.seat !== undefined); const n = Array.isArray(l.seat) ? l.seat[0] : l.seat, [f, at] = TOOL.DATA.seats.rows[n]; TOOL.setSource(TOOL.DATA.seats.files[f], at, l.text.replace(/\.$/, '') + ' 정말요.'); });
    else if (name === '공통 규칙') await p.evaluate(() => { const f = TOOL.DATA.fields.find((x) => x.page === '그룹 성장' && x.type === 'number'); TOOL.setSource(f.file, f.at, f.max ?? 9); });
    else { await p.evaluate((m) => localStorage.setItem('debut.tool.2', JSON.stringify(m)), mine); await p.reload(); await p.waitForFunction(() => window.TOOL); }
    const s = await p.evaluate(() => { const x = TOOL.scope(); return { all: x.all, ids: [...x.ids], rows: x.rows.map((r) => [r.name, r.note, r.all]) }; }), now = await p.evaluate(() => TOOL.findings());
    const seen = new Set(now.map(line)), diff = [...now.filter((x) => !was.has(line(x))), ...[...was].filter((x) => !seen.has(x)).map((x) => { const [group, ids, text] = JSON.parse(x); return { group, ids, text }; })];
    assert.ok(s.rows.length, `${name}: 변경이 잡히지 않음`);
    if (name === '공통 규칙') { assert.ok(s.all, '공통 규칙은 전체'); continue; }
    assert.ok(!s.all, `${name} ${JSON.stringify(s.rows)}`); for (const x of diff) assert.ok(!x.ids.length || x.ids.some((id) => s.ids.includes(id)), `${name}: 범위 밖에서 달라짐 ${line(x)}`);
    if (name === '대사 한 줄') assert.ok(s.ids.length <= 3, `대사 한 줄이 ${s.ids.length}개로 번짐`);
    if (name === '날짜' || name === '새 이벤트') {
      await by('검수').click(); const box = p.getByLabel('내 변경과 이어진 것만'); await box.uncheck(); const n = await p.getByRole('group', { name: '검수 갈래' }).innerText(); await box.check(); assert.notEqual(await p.getByRole('group', { name: '검수 갈래' }).innerText(), n);
      await p.getByRole('group', { name: '검수 갈래' }).getByRole('button', { name: /^오류/ }).click(); assert.ok(await box.isChecked());
    }
  }
  await c.close();
}
async function daily() {
  for (const [w, h] of [[1440, 900], [720, 406], [390, 844]]) {
    const { c, p, by } = await open(w, h); await by('전체 현황').click(); const box = p.getByRole('region', { name: '하루에 뜨는 서브이벤트' }), r = await p.evaluate(() => TOOL.DATA.dash.shown);
    assert.equal(await box.locator('.ds-dplot button').count(), 84); const t = await box.innerText(); assert.ok(t.includes(r.spans[0].all.toFixed(1) + '개')); assert.match(t, /자동 플레이에서 실제로 뜬 수[\s\S]*자료상 나올 수 있는 수/); assert.match(t, new RegExp(`${r.runs}판`));
    assert.equal(await p.evaluate(() => { const d = document.querySelector('.ds'); return d.scrollWidth - d.clientWidth; }), 0, `${w} 가로 넘침`);
    // 폰은 돋보기로 같은 창을 연다
    if (w < 800) { await by('이벤트 찾기').click(); const f = p.getByRole('dialog', { name: '모두에서 찾기' }); await f.getByRole('searchbox').fill('신뢰도'); await p.waitForTimeout(160); assert.ok(await f.locator('.pal-go').count()); const small = await f.locator('button').evaluateAll((l) => l.filter((b) => b.offsetHeight < 32).length); assert.equal(small, 0); await by('찾기 닫기').click(); }
    await c.close();
  }
}
try { await Promise.all([search(), restore(), scoped(), daily()]); assert.deepEqual(errors, []); console.log('통과: 모두에서 찾기 · 뒤로 가기 복원 · 번지는 범위 · 하루 서브이벤트'); } finally { await browser.close(); }
