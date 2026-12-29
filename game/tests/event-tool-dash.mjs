// 이벤트맵 대시보드: 처음 여는 화면 · 숫자와 목록의 수 · 지시문 복사 · 처리 단계 · 까닭 남기기 · 자료로 갔다 오기 · GitHub을 못 읽을 때 · 가로 여섯 크기.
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
const answer = (u) => (u.includes('/runs') ? { workflow_runs: [run('pages.yml', DASH.sha, DASH.at), run('game-check.yml', 'aaaaaaaaaaaa', '2026-01-01T00:00:00Z')] }
  : /\/files/.test(u) ? [{ filename: 'game/data/x.json' }] : /pulls\/8/.test(u) ? { number: 8, title: '충돌한 PR', mergeable: false } : u.includes('state=open') ? [{ number: 8 }]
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
  assert.deepEqual([2, 3].map((i) => kinds.slice(0, 10).reduce((a, r) => a + n(r[i]), 0)), total); assert.deepEqual([n(kinds[10][2]), n(kinds[10][3])], total);
  assert.ok(kinds.every((r) => r[1] === '미측정' && r[6] === '미측정'), '없는 자료를 숫자로 적지 않는다');
  await p.getByLabel('분야').selectOption('원고');
  await p.locator('.ds').evaluate((d) => { d.scrollTop = 300; }); await p.waitForTimeout(50);
  /** 목록에 나온 이벤트 수(보이는 줄만 그리므로 높이로 센다) */
  const listed = () => p.evaluate(() => { const l = [...document.querySelectorAll('.vrows button.lr')].map((e) => parseFloat(e.style.top)); return Math.round(parseFloat(document.querySelector('.vrows').style.height) / (l[1] - l[0])); });
  await sec('콘텐츠 제작 진행률').getByRole('button', { name: kinds[1][2], exact: true }).first().click();
  await p.waitForFunction(() => TOOL.ui.view === 'list' && TOOL.ui.page === '이벤트'); assert.equal(await listed(), n(kinds[1][2]));
  await p.waitForFunction(() => location.hash.startsWith('#v=list')); await p.goBack(); await p.waitForFunction(() => TOOL.ui.page === '대시보드');
  assert.equal(await p.getByLabel('분야').inputValue(), '원고'); assert.equal(await p.locator('.ds').evaluate((d) => d.scrollTop), 300);
  const seung = await sec('멤버별 콘텐츠').locator('tbody tr').first().locator('button').innerText();
  await sec('멤버별 콘텐츠').locator('tbody tr').first().locator('button').click(); assert.equal(await listed(), n(seung)); await by('대시보드').click();
  await by('거르기 풀기').click();

  // 문제: 급한 차례, 근거와 추정, 지시문
  const all = await p.evaluate(() => TOOL.issues().map((x) => ({ id: x.id, g: x.g, title: x.title, weeks: x.weeks, who: x.who })));
  assert.deepEqual(all.map((x) => x.g), all.map((x) => x.g).sort()); assert.equal(new Set(all.map((x) => x.id)).size, all.length); assert.ok(all.some((x) => x.id === 'pr-8'));
  assert.equal(await sec('조치 필요').locator('.ds-row').count(), Math.min(5, all.length));
  await p.getByLabel('멤버', { exact: true }).selectOption('T02'); assert.equal(await sec('조치 필요').locator('.ds-row').count(), Math.min(5, all.filter((x) => x.who.includes('T02')).length)); await by('거르기 풀기').click();
  const first = all[0], pane = p.getByRole('complementary', { name: '문제 상세' });
  await sec('조치 필요').locator('.ds-go').first().click(); await pane.waitFor();
  assert.ok((await text(pane)).includes(first.title)); assert.equal(await text(pane.locator('[aria-current=step]')), '발견');
  await pane.getByRole('button', { name: '수정 지시문 복사' }).click();
  const md = await clip(); assert.ok(md.startsWith(`# [DEBUT 수정 요청] ${first.title}`)); for (const k of ['## 확인된 사실', '## 플레이어에게 미치는 영향', '## 요청', '- 다시 검사: ', `main ${DASH.sha.slice(0, 8)}`]) assert.ok(md.includes(k), k);
  assert.equal(await text(pane.locator('[aria-current=step]')), '지시문 복사'); // 맡긴 것은 해결이 아니다
  await pane.getByRole('button', { name: '작업 끝남' }).click(); assert.equal(await text(pane.locator('[aria-current=step]')), '작업 완료 보고');
  await pane.getByRole('button', { name: '다시 검사' }).click(); assert.match(await text(p.locator('.toast')), /아직 남아 있어요/);
  // 의도된 동작은 까닭이 있어야 하고, 새로 고쳐도 남는다
  await pane.getByRole('button', { name: '의도된 동작' }).click(); await pane.getByRole('button', { name: '남기기' }).click(); assert.match(await text(p.locator('.toast')), /까닭을 적어/);
  await pane.getByLabel('까닭').fill('일부러 뺐어요'); await pane.getByRole('button', { name: '남기기' }).click(); await pane.waitFor({ state: 'detached' });
  assert.ok(!(await text(sec('조치 필요'))).includes(first.title));
  await p.reload(); await p.waitForFunction(() => window.TOOL); await sec('조치 필요').getByRole('button', { name: '전체 보기' }).click();
  await p.getByRole('button', { name: '의도된 동작 1' }).click(); await p.locator('.ds-go').click(); assert.match(await text(pane), /일부러 뺐어요/);
  // 근거가 달라지면 다시 열린다
  await p.evaluate((id) => { const k = 'debut.tool.issues', x = JSON.parse(localStorage.getItem(k)); x[id].proof = '옛 근거'; x.gone = { step: 'sent', title: '없어진 문제', at: 1 }; localStorage.setItem(k, JSON.stringify(x)); }, first.id);
  await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.equal(await p.getByRole('button', { name: /^맡긴 것 / }).innerText(), '맡긴 것 1');
  await p.getByRole('button', { name: '해결 1' }).click(); assert.match(await text(p.locator('.ds-list')), /없어진 문제\n재검사 통과 · 게임 반영/);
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

  // GitHub을 못 읽으면 통과라고 적지 않는다
  { const { c, sec } = await open(1363, 800, false); await sec('검증 · 배포').getByText('지금은 GitHub에서 확인할 수 없어요.').waitFor(); const t = await text(sec('검증 · 배포')); assert.ok(!t.includes('✓ 통과')); assert.equal(t.match(/확인 못 함/g).length, 5); await c.close(); }
  // 주소로 바로
  { const { c, p } = await open(1363, 800); await p.goto('about:blank'); await p.goto(url + '#v=week'); await p.waitForFunction(() => window.TOOL); assert.deepEqual(await p.evaluate(() => [TOOL.ui.page, TOOL.ui.view]), ['이벤트', 'week']); await c.close(); }

  // 가로 여섯 크기: 넘치지 않고, 글이 잘리지 않고, 단추가 겹치지 않는다
  await Promise.all([[720, 406], [667, 375], [844, 390], [932, 430], [1024, 768], [1363, 800]].map(async ([w, h]) => {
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
    await sec('조치 필요').locator('.ds-go').first().click(); assert.deepEqual(await look(), [], `${w}×${h} 상세`);
    const box = await p.locator('.ds-main').boundingBox(); assert.ok(box && box.width > 200);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/dash-${w}-pane.png` });
    await c.close();
  }));
  assert.deepEqual(errors, []);
  console.log('이벤트맵 대시보드 확인을 마쳤어요.');
} finally { await browser?.close(); server.close(); }
