// 이벤트맵 대시보드: 오늘 확인 · 지난 확인과 비교 · 내용 검수 · 작업 추적 · 기록 옮기기 · 처음 여는 화면 · 숫자와 목록의 수 · 지시문 복사 · 처리 단계 · 까닭 남기기 · 자료로 갔다 오기 · GitHub을 못 읽을 때 · 가로 여섯 크기.
// 실행(game/에서): node tests/event-tool-dash.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { board, pictures } from '../tools/event-tool/dash-data.mjs';

// 자료 읽기
assert.deepEqual(board('| 1 가 | ✓ a | ✓ b | ✓ c | 3/3 | x |\n| 2 나 | ✓ a | △ b | ? c | 1/3 | x |'), { items: 2, done: 1, checks: 4, total: 6, left: [['2 나', '1 / 3', 'b · c']] });
assert.equal(board('표가 없음'), null, '못 읽으면 0이 아니라 null');
assert.deepEqual(pictures([{ channel: 'A', state: '연결', member: 'T01·T02' }, { channel: 'A', state: '파일 누락', name: 'n' }]).kinds, { A: { 연결: 1, '파일 누락': 1 } });

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const DASH = JSON.parse(/<script type="application\/json" id="data">(.*?)<\/script>/s.exec(readFileSync(html, 'utf8'))[1]).dash;
const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html`;

/** 흉내 낸 GitHub: 이 버전의 배포는 성공, 단위 검사는 옛 버전만 성공, PR 하나는 충돌 */
const run = (file, sha, made, conclusion = 'success') => ({ path: `.github/workflows/${file}`, head_sha: sha, status: 'completed', conclusion, updated_at: made, created_at: made, head_commit: { timestamp: made }, html_url: 'https://github.com/x/actions/runs/1' });
let commits = [];
const answer = (u) => (u.includes('/runs') ? { workflow_runs: [run('pages.yml', DASH.sha, DASH.at), run('game-check.yml', 'aaaaaaaaaaaa', '2026-01-01T00:00:00Z')] }
  : u.includes('/commits?') ? commits : /\/files/.test(u) ? [{ filename: 'game/data/x.json' }] : /pulls\/8/.test(u) ? { number: 8, title: '충돌한 PR', mergeable: false } : u.includes('state=open') ? [{ number: 8 }]
    : [{ number: 7, title: '<b>병합한 PR</b>', head: { ref: 'claude/x' }, merged_at: '2026-01-01T00:00:00Z' }]);

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const errors = [];
  const open = async (width, height, github = true) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    let asked = 0;
    await p.route('https://api.github.com/**', (r) => { asked++; return github ? r.fulfill({ contentType: 'application/json', body: JSON.stringify(answer(r.request().url())) }) : r.abort(); });
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    return { c, p, asked: () => asked, by: (name, role = 'button') => p.getByRole(role, { name, exact: true }), sec: (name) => p.getByRole('region', { name, exact: true }) };
  };
  const { c, p, by, sec, asked } = await open(1440, 900);
  const text = (l) => l.innerText(), clip = () => p.evaluate(() => navigator.clipboard.readText());

  // 처음 여는 화면은 대시보드, 주소에 적힌 화면은 그대로
  assert.equal(await p.evaluate(() => TOOL.ui.page), '대시보드');
  assert.equal(await p.locator('.top .tabs button').first().innerText(), '대시보드');
  await p.waitForFunction(() => location.hash === '#v=dash');
  // 처음 보는 사람: 견줄 기준이 없다고 적고, 네 묶음이 나온다
  assert.match(await text(sec('마지막 확인 이후')), /비교 기준 없음/);
  const today = await p.evaluate(() => { const l = TOOL.issues(), of = (k) => l.filter((x) => TOOL.jobOf(x) === k && TOOL.stageOf(x) !== 'later'); return { hot: of('fix').filter((x) => x.g < 'P2').length, judge: of('decide').length, make: of('make').length, text: of('text').length, again: of('again').length, sum: ['fix', 'decide', 'text', 'make', 'again'].reduce((n, k) => n + of(k).length, 0), all: l.filter((x) => TOOL.stageOf(x) !== 'later').length, held: l.filter((x) => TOOL.stageOf(x) === 'later').map((x) => [x.id, x.why]) }; });
  assert.equal(today.sum, today.all, '한 문제는 한 갈래에만');
  assert.ok(today.held.some(([id, why]) => id === 'B15' && /보류/.test(why)), '보류한 원고는 「오늘 확인」에서 빠지고 까닭이 남는다');
  for (const [name, want] of [['긴급 수정', today.hot], ['기획 결정', today.judge], ['원고 검수', today.text], ['신규 제작', today.make], ['재검증', today.again], ['완료 확인', 0]]) assert.equal(await text(sec(name).locator('header b')), String(want), name);
  // 관계 초안은 한 건으로 묶고 남은 수를 적는다. 이전 버전에서 잰 것은 버전과 재검증 단추가 붙고, 누르면 다시 재는 명령을 복사한다
  if (today.text) assert.match(await text(sec('원고 검수')), /84편 가운데 \d+편 검수 남음/);
  if (today.again) { assert.match(await text(sec('재검증')), /20\d\d-\d\d-\d\d · [0-9a-f]{8}에서 잼/); await sec('재검증').getByRole('button', { name: /재검증$/ }).first().click(); assert.match(await clip(), /^node tools\/event-tool\/play108\/run\.mjs/); }
  await by('전체 현황').click();
  // GitHub: 이 버전의 통과와 옛 버전의 통과를 나눈다
  await sec('검증 · 배포').getByText('✓ 통과').first().waitFor();
  const proof = await text(sec('검증 · 배포'));
  assert.equal(proof.match(/✓ 통과/g).length, 3); assert.equal(proof.match(/이전 버전/g).length, 2); assert.match(proof, /실기기 플레이\n기기와 버전을 적는 기록이 없어요/);
  assert.match(await text(sec('최근 변경')), /Claude\t<b>병합한 PR<\/b>\t원고 · 자료\t✓ 배포/);
  assert.match(await text(p.locator('.ds-card').nth(6)), /이전 버전\naaaaaaaa/);
  const calls = asked(); await by('이벤트').click(); await by('대시보드').click(); assert.equal(asked(), calls, '10분 안에는 GitHub을 다시 읽지 않는다');

  // 갈래마다의 수는 따로 센 것과 같고, 더하면 전체다. 누르면 같은 수의 목록이 열리고 뒤로 오면 그대로
  const kinds = await sec('콘텐츠 제작 진행률').locator('tbody tr').evaluateAll((l) => l.map((r) => [...r.cells].map((x) => x.innerText)));
  const n = (t) => +t.replaceAll(',', ''), total = await p.evaluate(() => [TOOL.entries().length, TOOL.entries().filter((e) => e.t.how !== 'none').length]);
  assert.equal(kinds.length, 11);
  assert.deepEqual([1, 2].map((i) => kinds.slice(0, 10).reduce((a, r) => a + n(r[i]), 0)), total); assert.deepEqual([n(kinds[10][1]), n(kinds[10][2])], total);
  assert.deepEqual(await sec('콘텐츠 제작 진행률').locator('thead th').allInnerTexts(), ['콘텐츠', '작성', '게임 연결', '', '연결 안 됨', '승인'], '없는 자료(계획)는 열을 두지 않는다'); assert.ok(kinds.every((r) => r.length === 6 && r[5] === '0'), '승인 기록이 없으면 승인 0');
  await p.getByLabel('분야').selectOption('원고');
  await p.locator('.ds').evaluate((d) => { d.scrollTop = 300; }); await p.waitForTimeout(50);
  /** 목록에 나온 이벤트 수(보이는 줄만 그리므로 높이로 센다) */
  const listed = () => p.evaluate(() => { const l = [...document.querySelectorAll('.vrows button.lr')].map((e) => parseFloat(e.style.top)); return Math.round(parseFloat(document.querySelector('.vrows').style.height) / (l[1] - l[0])); });
  await sec('콘텐츠 제작 진행률').getByRole('button', { name: kinds[1][1], exact: true }).first().click();
  await p.waitForFunction(() => TOOL.ui.view === 'list' && TOOL.ui.page === '이벤트'); assert.equal(await listed(), n(kinds[1][1]));
  await p.waitForFunction(() => location.hash.startsWith('#v=list')); await p.goBack(); await p.waitForFunction(() => TOOL.ui.page === '대시보드');
  assert.equal(await p.getByLabel('분야').inputValue(), '원고'); assert.equal(await p.locator('.ds').evaluate((d) => d.scrollTop), 300);
  const seung = await sec('멤버별 콘텐츠').locator('tbody tr').first().locator('button').innerText();
  await sec('멤버별 콘텐츠').locator('tbody tr').first().locator('button').click(); assert.equal(await listed(), n(seung)); await by('대시보드').click();
  await by('거르기 풀기').click();

  // 문제: 급한 차례, 근거와 추정, 지시문
  const all = await p.evaluate(() => TOOL.issues().filter((x) => TOOL.stageOf(x) !== 'later').map((x) => ({ id: x.id, no: x.no, g: x.g, title: x.title, weeks: x.weeks, who: x.who })));
  assert.deepEqual(all.map((x) => x.g), all.map((x) => x.g).sort()); assert.equal(new Set(all.map((x) => x.id)).size, all.length); assert.ok(all.some((x) => x.id === 'pr-8'));
  assert.equal(await sec('조치 필요').locator('.ds-row').count(), Math.min(5, all.length));
  await p.getByLabel('멤버', { exact: true }).selectOption('T02'); assert.equal(await sec('조치 필요').locator('.ds-row').count(), Math.min(5, all.filter((x) => x.who.includes('T02')).length)); await by('거르기 풀기').click();
  const first = all[0], pane = p.getByRole('complementary', { name: '문제 상세' });
  await sec('조치 필요').locator('.ds-go').first().click(); await pane.waitFor();
  assert.ok((await text(pane)).includes(first.title)); assert.equal(await text(pane.locator('[aria-current=step]')), '발견');
  await pane.getByRole('button', { name: '수정 지시문 복사' }).click();
  const md = await clip(); assert.ok(md.startsWith(`# [DEBUT 수정 요청] ${first.no} ${first.title}`)); for (const k of ['## 재현 조건', '## 실제 결과', '## 기대 동작', '- 추정: ', '## 고치면 안 되는 것', '## 완료 조건', '## 플레이어에게 미치는 영향', '## 요청', '- 다시 검사: ', `main ${DASH.sha.slice(0, 8)}`]) assert.ok(md.includes(k), k);
  assert.equal(await text(pane.locator('[aria-current=step]')), '전달 준비'); // 복사는 맡긴 것이 아니다
  await pane.getByRole('button', { name: '작업 시작함' }).click(); assert.equal(await text(pane.locator('[aria-current=step]')), '작업 중');
  await pane.getByRole('button', { name: '완료 보고 받음' }).click(); assert.equal(await text(pane.locator('[aria-current=step]')), '작업 중', '보고만으로는 수정 완료가 아니다');
  await pane.getByRole('button', { name: '다시 검사' }).click(); assert.match(await text(p.locator('.toast')), /아직 남아 있어요/);
  // 의도된 동작은 까닭이 있어야 하고, 새로 고쳐도 남는다
  await pane.getByRole('button', { name: '의도된 동작' }).click(); await pane.getByRole('button', { name: '남기기' }).click(); assert.match(await text(p.locator('.toast')), /까닭을 적어/);
  await pane.getByLabel('까닭').fill('일부러 뺐어요'); await pane.getByRole('button', { name: '남기기' }).click(); await pane.waitFor({ state: 'detached' });
  assert.ok(!(await text(sec('조치 필요'))).includes(first.title));
  await p.reload(); await p.waitForFunction(() => window.TOOL); await sec('조치 필요').getByRole('button', { name: '전체 보기' }).click();
  await p.getByRole('button', { name: '의도된 동작 1' }).click(); await p.locator('.ds-go').click(); assert.match(await text(pane), /일부러 뺐어요/);
  // 근거가 달라지면 다시 열린다
  await p.evaluate((id) => { const k = 'debut.tool.issues', x = JSON.parse(localStorage.getItem(k)); x[id].proof = '옛 근거'; x.gone = { step: 'sent', title: '없어진 문제', at: 1 }; x['cg-없음'] = { title: '통과했던 문제', sent: 1, passed: { sha: 'aaaaaaaa', at: '2026-01-01T00:00:00Z' }, seen: 1 }; localStorage.setItem(k, JSON.stringify(x)); }, first.id);
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.equal(await p.getByRole('button', { name: /^진행 / }).innerText(), '진행 1');
  await p.getByRole('button', { name: '완료 확인 1' }).click(); assert.match(await text(p.locator('.ds-list')), /없어진 문제\n.*재검사 통과 · 배포 확인/); await by('없어진 문제 확인 완료').click(); await p.getByRole('button', { name: '완료 확인 0' }).waitFor();
  // 여러 건 한 번에, 보고서 파일
  await p.getByRole('button', { name: /^새로 발견/ }).click(); for (const i of [0, 1]) await p.locator('.ds-ck input').nth(i).check();
  await p.getByRole('button', { name: '고른 2건 복사' }).click(); assert.equal((await clip()).split('# [DEBUT 수정 요청]').length, 3);
  const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: '보고서 받기' }).click()]); assert.match(file.suggestedFilename(), /\.md$/);
  await p.getByRole('button', { name: '대시보드로' }).click();

  // 로드맵: 108주, 네 보기, 주를 누르면 그 주
  assert.equal(await p.locator('.ds-plot button').count(), 108);
  for (const [name, some] of [['읽는 시간', '.wide'], ['문제', '.bad'], ['제작 현황', '.late']]) { await by(name).click(); assert.ok(await p.locator('.ds-plot i' + some).count(), name); }
  await p.locator('.ds-plot [data-w="12"]').click(); const wk = p.getByRole('complementary', { name: '주차 상세' }); assert.match(await text(wk), /12주/);
  await wk.getByRole('button', { name: '캘린더에서 열기' }).click(); assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.week]), ['week', 12]);
  // 고치면 셈이 따라오고, 내 변경이 들어갔다고 적힌다
  await p.evaluate(() => { TOOL.moveEvents(['TUT/d1.meet'], { day: 1 }); }); await by('대시보드').click();
  if (await p.evaluate(() => Object.keys(TOOL.mine.days).length)) { assert.match(await text(p.locator('.ds-filters')), /내 변경 1개를 넣어 계산/); await p.evaluate(() => TOOL.undo()); }
  await c.close();

  // 지난 확인과 견주기 → 검수 → 승인 → 달라지면 다시 검수
  { const { c, p, by, sec } = await open(1440, 900), id = 'TUT/d1.meet', store = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(`debut.tool.${k}`)), k), again = async () => { await p.reload(); await p.waitForFunction(() => window.TOOL); };
    await by('지금을 기준으로 삼기').click(); await sec('마지막 확인 이후').getByText('달라진 것이 없어요.').waitFor();
    const base = await store('base'); await again(); assert.deepEqual(await store('base'), base, '새로 고쳐도 기준을 옮기지 않는다');
    // 기준을 바꿔 두 이벤트와 문제 하나가 달라진 것으로: 순증감이 0이어도 새 문제와 해결을 따로 적는다
    const two = await p.evaluate((id) => { const k = 'debut.tool.base', x = JSON.parse(localStorage.getItem(k)), other = Object.keys(x.ev).find((y) => y !== id), a = x.ev[id].split('.'); a[0] = 'old'; x.ev[id] = a.join('.'); delete x.ev[other]; const first = Object.keys(x.is)[0]; delete x.is[first]; x.is.gone = '1'; localStorage.setItem(k, JSON.stringify(x)); return other; }, id);
    await again(); const since = sec('마지막 확인 이후'), rows = await text(since);
    assert.match(rows, /모든 문제\t(\d+)\t\1\t0\t새로 1 · 해결 1/); assert.match(rows, /새 문제/); assert.match(rows, /없어진 문제/); assert.match(rows, /새 이벤트/); assert.match(rows, /달라짐\n.+\n원고/);
    await p.getByLabel('분야').selectOption('원고'); assert.deepEqual((await store('base')).at, base.at); await by('거르기 풀기').click();
    const before = await since.locator('.ds-row').count(); await since.locator('.ds-row', { hasText: '새 이벤트' }).getByRole('button', { name: /확인$/ }).click();
    assert.equal(await since.locator('.ds-row').count(), before - 1); assert.ok((await store('base')).ev[two]); assert.equal((await store('base')).at, base.at, '하나를 확인해도 전체 기준은 그대로');
    // 새로 달라진 이벤트를 열어 승인
    await since.locator('.ds-row', { hasText: '달라짐' }).locator('.ds-go').first().click(); const one = p.getByRole('article', { name: '검수할 이벤트' }); await one.waitFor();
    await by('이전 이벤트').waitFor(); await p.getByLabel('검수자').fill('기획자'); await p.getByLabel('검수자').blur(); await p.getByRole('button', { name: /^남은 \d개 승인$/ }).click();
    const ok = (await store('review')).ok[id]; assert.ok(ok.text[0] && ok.text[1] && ok.text[2] === '기획자'); assert.ok(!ok.opts || ok.opts[0]);
    assert.equal((await p.evaluate(() => TOOL.reviews().ok.length)), 1);
    // 표정만 바꾸면 원고의 승인은 그대로, 원고가 달라지면 그 단위만 다시
    const set = (u, v) => p.evaluate(([id, u, v]) => { const k = 'debut.tool.review', x = JSON.parse(localStorage.getItem(k)); x.ok[id][u][v] = 'old'; localStorage.setItem(k, JSON.stringify(x)); }, [id, u, v]);
    await set('text', 4); await again(); assert.deepEqual(await p.evaluate(() => TOOL.reviews().changed), [], '띄어쓰기만 바뀐 것은 승인을 풀지 않는다');
    await set('art', 0); await again(); assert.deepEqual(await p.evaluate(() => TOOL.reviews().changed), [id]);
    await by('대시보드').click(); assert.equal(await text(sec('원고 검수').locator('header b')), String(today.text + 1)); await by('검수 시작').click(); await p.locator('.rv-row').click();
    assert.equal(await text(p.locator('.rv-units .on')), '이미지 · 연출\n▲ 달라짐'); assert.match(await text(p.locator('.rv-units button').first()), /✓ 승인/);
    // 수정 요청은 작업이 되고, 그 단위를 다시 승인하면 끝난다
    await by('수정 요청').click(); await p.getByLabel('고칠 내용').fill('표정을 웃는 얼굴로'); await by('요청 남기기').click();
    const ask = await p.evaluate(() => TOOL.issues().find((x) => x.id.startsWith('ask-'))); assert.match(ask.no, /^AST-/); assert.deepEqual(ask.ev, [id]);
    await p.getByRole('button', { name: /^남은 1개 승인$/ }).click(); assert.ok(!(await p.evaluate(() => TOOL.issues().some((x) => x.id.startsWith('ask-')))));
    // 기록 옮기기: 다른 브라우저에서 그대로
    const [file] = await Promise.all([p.waitForEvent('download'), by('기록 내보내기').click()]), path = await file.path(), other = await open(1024, 768);
    await other.by('검수').click(); await other.by('승인됨 0').click(); await other.p.locator('input[type=file]').last().setInputFiles(path); await other.by('승인됨 1').waitFor(); assert.equal(await other.p.evaluate(() => TOOL.reviews().ok[0]), id);
    await other.p.locator('input[type=file]').last().setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await other.p.getByText('검수 기록 파일이 아니에요').waitFor(); assert.equal(await other.p.evaluate(() => TOOL.reviews().ok.length), 1);
    await other.c.close(); await c.close(); }
  // 작업 번호가 적힌 커밋: 수정 완료까지만. 통과했던 문제가 다시 나오면 재발
  { const probe = await open(1440, 900), x = await probe.p.evaluate(() => { const x = TOOL.issues()[0]; return { id: x.id, no: x.no, title: x.title }; }); await probe.c.close();
    commits = [{ sha: 'bbbbbbbbbbbb', html_url: 'https://github.com/x/commit/b', commit: { message: `고침 (${x.no})`, committer: { date: '2026-01-02T00:00:00Z' } } }];
    const { c, p, sec } = await open(1440, 900); await p.waitForFunction((id) => TOOL.stepOf(id) === '수정 완료', x.id);
    await p.evaluate(({ id, title }) => localStorage.setItem('debut.tool.issues', JSON.stringify({ [id]: { title, sent: 1, passed: { sha: 'aaaaaaaa', at: '2026-01-01T00:00:00Z' } } })), x);
    await p.reload(); await p.waitForFunction((id) => window.TOOL?.stepOf(id) === '재발', x.id); assert.match(await text(sec('긴급 수정')), /↻ 재발/);
    assert.ok(await p.evaluate((id) => TOOL.logOf(id).hist.some((h) => h[1] === '재발'), x.id)); commits = []; await c.close(); }

  // GitHub을 못 읽으면 통과라고 적지 않는다
  { const { c, sec } = await open(1363, 800, false); await sec('검증 · 배포').getByText('지금은 GitHub에서 확인할 수 없어요.').waitFor(); const t = await text(sec('검증 · 배포')); assert.ok(!t.includes('✓ 통과')); assert.equal(t.match(/확인 못 함/g).length, 5); await c.close(); }
  // 주소로 바로
  { const { c, p } = await open(1363, 800); await p.goto('about:blank'); await p.goto(url + '#v=week'); await p.waitForFunction(() => window.TOOL); assert.deepEqual(await p.evaluate(() => [TOOL.ui.page, TOOL.ui.view]), ['이벤트', 'week']); await c.close(); }

  // 관리자 화면은 폰을 세로로 들어도 쓴다(게임 화면은 아니다). 가로 여섯 크기와 함께: 넘치지 않고, 글이 잘리지 않고, 단추가 겹치지 않는다
  await Promise.all([[390, 844], [720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].map(async ([w, h]) => {
    const { c, p, sec } = await open(w, h);
    const look = () => p.evaluate(() => {
      const out = [], d = document.querySelector('.ds');
      if (d.scrollWidth > d.clientWidth) out.push(`가로로 넘침 ${d.scrollWidth - d.clientWidth}`);
      for (const e of document.querySelectorAll('.ds *,.ds-pane *')) {
        const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()); if (!own) continue;
        if (parseFloat(getComputedStyle(e).fontSize) < 12) out.push('작은 글 ' + e.textContent.slice(0, 20));
        if (e.matches('b,button,td,th,h2,.ds-tag') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('잘린 글 ' + e.textContent.slice(0, 20));
      }
      const top = [...document.querySelectorAll('.top > :is(h1,nav,.find,button)')].filter((e) => e.offsetParent ?? e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      for (let i = 1; i < top.length; i++) if (top[i].left < top[i - 1].right - 1) out.push('위 줄이 겹침');
      return out;
    });
    assert.deepEqual(await look(), [], `${w}×${h}`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/dash-${w}.png` });
    await p.getByRole('button', { name: '전체 현황', exact: true }).click(); assert.deepEqual(await look(), [], `${w}×${h} 전체 현황`);
    await p.getByRole('button', { name: '오늘 확인', exact: true }).click(); await sec((await p.evaluate(() => TOOL.issues().some((x) => TOOL.jobOf(x) === 'decide'))) ? '기획 결정' : '재검증').locator('.ds-go').first().click(); assert.deepEqual(await look(), [], `${w}×${h} 상세`);
    const box = await p.locator('.ds-main').boundingBox(); assert.ok(box && box.width > 200);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/dash-${w}-pane.png` });
    // 검수: 단추 줄이 화면 맨 아래에 붙고 넘치지 않는다
    await p.keyboard.press('Escape'); await p.getByRole('button', { name: '첫 승인 시작', exact: true }).click(); await p.locator('.rv-row').first().click();
    const foot = await p.locator('.rv-foot').evaluate((e) => [Math.round(innerHeight - e.getBoundingClientRect().bottom), e.scrollWidth - e.clientWidth, document.documentElement.scrollWidth - innerWidth]); assert.deepEqual(foot, [0, 0, 0], `${w}×${h} 검수`);
    await c.close();
  }));
  // 주소에 적힌 대시보드(즐겨찾기 · 복사한 주소)로 처음 들어와도 다른 보기가 열리고, 새로 고쳐도 하얗게 비지 않는다
  { const { c } = await open(1440, 900);
    const q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', (e) => errors.push(`주소 ${e.message}`)); await q.route('https://api.github.com/**', (r) => r.abort());
    await q.goto(url + '#v=dash'); await q.getByRole('button', { name: '전체 현황', exact: true }).click(); await q.locator('.ds-plot').waitFor();
    await q.reload(); await q.locator('.ds-plot').waitFor(); await c.close(); }
  // 대조: 누를 때만 열린 PR을 읽고, 같은 원고를 고치는 둘만 겹침으로 적는다. 못 읽으면 없다고 하지 않는다
  { const { c } = await open(1363, 800), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', (e) => errors.push(`대조 ${e.message}`));
    let fail = true, calls = 0; const pr = (n) => ({ number: n, title: `작업 ${n}`, updated_at: '2026-12-29T00:00:00Z', html_url: 'https://github.com/x/' + n, head: { ref: 'b' + n, sha: 's' + n } });
    await q.route('https://api.github.com/**', (r) => { const u = r.request().url(), m = /pulls\/(\d+)\/files/.exec(u), body = (x) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(x) });
      if (m) { calls++; return body([{ filename: 'game/data/a.json', patch: `@@ -1 +1 @@\n-  "${line}",\n+  "새 글 ${m[1]}",` }]); }
      return u.includes('/pulls?state=open&sort=updated') ? (fail ? r.abort() : body([pr(901), pr(902)])) : body(u.includes('/runs') ? { workflow_runs: [] } : []); });
    await q.goto(url + '#v=dash'); const line = await q.evaluate(() => { const seen = new Map(); for (const v of TOOL.DATA.events) for (const b of v.beats) for (const l of b.lines) seen.set(l[1], (seen.get(l[1]) ?? 0) + 1); return [...seen].find(([t, n]) => n === 1 && /^[가-힣 ]{12,}[.?]$/.test(t))[0]; });
    await q.getByRole('button', { name: '대조', exact: true }).click(); assert.equal(calls, 0);
    const part = (name) => q.locator('.ds-sec').filter({ has: q.getByRole('heading', { name, exact: true }) }), clash = part('작업 겹침');
    await clash.getByRole('button', { name: '열린 PR 읽기' }).click(); await clash.getByText('지금은 GitHub에서 확인할 수 없어요.').waitFor(); assert.ok(!(await clash.innerText()).includes('PR이 없어요'));
    fail = false; await clash.getByRole('button', { name: '열린 PR 읽기' }).click(); await clash.locator('summary').first().click();
    const said = await clash.innerText(); assert.match(said, /열린 PR 2개 가운데 2개 대조/); assert.match(said, /− "/); assert.match(said, /새 글 901/); assert.match(said, /새 글 902/); assert.equal(calls, 2);
    await clash.getByRole('button', { name: '다시 읽기' }).click(); await q.waitForTimeout(300); assert.equal(calls, 2, '같은 커밋은 다시 읽지 않는다');
    assert.match(await part('기획 대조').innerText(), /같음 \d+/); assert.match(await part('안 쓰는 파일').innerText(), /자동으로 지우지 않아요/);
    for (const [w, h] of [[1024, 768], [844, 390], [568, 320], [390, 844]]) { await q.setViewportSize({ width: w, height: h }); assert.equal(await q.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `대조 ${w}`); }
    await c.close(); }
  assert.deepEqual(errors, []);
  console.log('이벤트맵 대시보드 확인을 마쳤어요.');
} finally { await browser?.close(); server.close(); }
