// 인물 명부 왕복 시험: 저장소를 복사한 곳에서 화면으로 고치고 → 묶음을 내려받고 → 반영기로 넣고 다시 빌드한 뒤 → 초안 없는 새 브라우저와 게임이 같은 값을 읽는지.
// 실제 원본은 건드리지 않는다. 실행(game/에서): node tests/event-tool-people.mjs  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const from = resolve('..'), root = mkdtempSync(join(tmpdir(), 'people-')), game = join(root, 'game');
mkdirSync(game);
for (const d of ['src', 'data', 'config', 'tools', 'studio', 'fixtures', 'package.json', 'tsconfig.json']) cpSync(join(from, 'game', d), join(game, d), { recursive: true });
for (const d of ['public', 'node_modules']) symlinkSync(join(from, 'game', d), join(game, d));
for (const d of ['00-bible', '04-scenario']) symlinkSync(join(from, d), join(root, d));
const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
git('init', '-q'); git('add', 'game/data'); git('commit', '-qm', '원본');
const env = { ...process.env }; for (const k of ['GITHUB_ACTIONS', 'GITHUB_OUTPUT', 'GITHUB_STEP_SUMMARY']) delete env[k]; // GitHub 안에서는 반영기가 실패를 종료 코드 대신 GITHUB_OUTPUT으로 알린다. 여기서는 손으로 돌릴 때의 종료 코드를 본다
const node = (...a) => spawnSync(process.execPath, a, { cwd: game, env, encoding: 'utf8', maxBuffer: 1e8 });
const must = (...a) => { const r = node(...a); assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout; };
const PROFILE = join(game, 'data/roster-profile.json'), html = join(root, 'play/events.html'), ORIGINAL = readFileSync(PROFILE, 'utf8');
const row = (id) => JSON.parse(readFileSync(PROFILE, 'utf8')).members.find((m) => m.id === id);
/** 게임 코드로 저장을 만들고(make) 다시 불러(load) 화면이 쓰는 profileView와 멤버 상태를 적는다 */
const PROBE = `import { readFileSync, writeFileSync } from 'node:fs'; import { core } from './tools/event-tool/load.mjs';
const [, , mode, file] = process.argv, { game, save, bonds, profile } = core;
if (mode === 'make') {
  const s = game.newStoryGame(12345), { tut } = game.act; // 첫날을 열어 첫 팀 네 명이 있는 저장
  tut.nameManager(s, '한결'); tut.gender(s, 'm'); tut.choose(s, 'd1.pro-b', 'nerve'); tut.finishPrologue(s); core.tutorial_b.beginTutorialB(s, game.F);
  writeFileSync(file, save.serialize(s));
}
const s = save.deserialize(readFileSync(file, 'utf8'));
console.log('PROBE' + JSON.stringify({ members: s.members, cast: s.members.map((m) => m.id), view: bonds.profileView(s, 'T01'), T05: profile.profileOf('T05'), n: profile.PROFILES.length }));`;
writeFileSync(join(game, 'probe.mjs'), PROBE);
const probe = (mode) => JSON.parse(must('probe.mjs', mode, join(root, 'old-save.json')).split('PROBE')[1]);

const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = [join(root, 'play', path), join(from, 'game/public', path)].find((f) => existsSync(f));
  file && path !== '/' ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(204).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
let browser;
try {
  must('tools/event-tool/build.mjs');
  const before = probe('make'); assert.equal(before.members.length, 4);
  const eventsOf = (p) => p.evaluate(() => TOOL.DATA.members.map((m) => [m.id, TOOL.entries().filter((e) => (e.v.who ?? []).includes(m.id)).length]));
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (c, id = 'T05') => {
    const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/events.html`); await p.waitForFunction(() => window.TOOL);
    await p.evaluate((x) => TOOL.openItem('인물 명부', x), id); return p;
  };
  const make = (width, height) => browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const field = (p, k) => p.locator(`.ppfield[data-field="${k}"]`), typed = async (p, k, v) => { await field(p, k).locator('input').first().fill(v); await p.keyboard.press('Enter'); };
  const chosen = (p) => p.locator('.pphead h2').textContent(), names = (p) => p.locator('.ppcols .items button b').allTextContents();
  const status = (p) => p.locator('.ppfoot [role=status]').textContent();

  // ── 명부: 24명과 거르기, 예전 말, ID · 이름으로 찾기
  const A = await make(1363, 800), p = await open(A);
  assert.equal(await chosen(p), '지강우');
  assert.equal((await names(p)).length, 24);
  const group = (t) => p.locator('.ppgroups button', { hasText: t });
  await group('첫 팀').click(); assert.deepEqual(await names(p), ['표승재', '진태건', '남도하', '안준희']);
  await group('그 외 등록 멤버').click(); assert.equal((await names(p)).length, 20);
  await group('전체').click();
  const find = p.getByLabel('인물 찾기');
  await find.fill('t05'); assert.deepEqual(await names(p), ['지강우']);
  await find.fill('조연'); assert.match(await p.locator('.pptip').textContent(), /그 외 등록 멤버/);
  await find.fill('');
  const kept = await eventsOf(p); assert.equal(kept.length, 4); assert.ok(kept.every(([, n]) => n > 0));

  // ── 입력: 없는 날짜는 칸에서 막고, 활동명은 정했다가 해제하고, 취소한 것은 내보내지 않는다
  await typed(p, 'birthday', '02-30');
  assert.match(await field(p, 'birthday').locator('[role=alert]').textContent(), /달력에 있는 날짜/);
  assert.equal(await status(p), '변경 없음');
  await field(p, 'birthday').getByRole('button', { name: '적던 것 지우기' }).click();
  await typed(p, 'specialty', '진행 연습용 예시');
  await field(p, 'stageName').getByRole('button', { name: '활동명 정하기' }).click(); await typed(p, 'stageName', 'Kang');
  assert.equal(await status(p), '변경 2');
  await field(p, 'stageName').getByRole('button', { name: '활동명 없애기' }).click(); assert.equal(await status(p), '변경 1'); // 원래 값(없음)으로 돌아오면 변경이 아니다
  await typed(p, 'hometown', '수원'); await p.locator('.ppchange[data-key="member|T05|hometown"]').getByRole('button', { name: '이 변경 취소' }).click();
  assert.equal(await field(p, 'hometown').locator('input').inputValue(), '인천');
  // 좋아함에 있는 말은 싫어함에서 고를 수 없다
  const like = row('T05').likes[0]; assert.ok(!(await field(p, 'dislikes').locator('option').allTextContents()).includes(like));
  // 이름과 능력: 글에 적힌 이름은 막고, 비워 둔 포지션과 잠재력은 고친다. 숫자가 아닌 나이는 칸에서 막는다
  assert.equal(await field(p, 'name').locator('input').count(), 0); assert.match(await field(p, 'name').textContent(), /파일 \d+개에 이 이름이 적혀/);
  await typed(p, 'age', '스물'); assert.match(await field(p, 'age').locator('[role=alert]').textContent(), /사이의 숫자/); await field(p, 'age').getByRole('button', { name: '적던 것 지우기' }).click();
  await field(p, 'seed').getByLabel('잠재력 · 랩').selectOption('5'); await typed(p, 'position', '리드보컬'); assert.equal(await status(p), '변경 3');
  await typed(p, 'position', ''); assert.equal(await status(p), '변경 2'); // 빈칸은 다시 「정하지 않음」
  await field(p, 'languages').getByLabel('할 줄 아는 말 더하기').selectOption('th'); await field(p, 'languages').getByRole('button', { name: '태국어 빼기' }).click(); assert.equal(await status(p), '변경 2');
  if (process.env.SHOT) { await field(p, 'seed').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.SHOT}/people-seed.png` }); }
  await p.locator('.ppchange[data-key="member|T05|seed"]').getByRole('button', { name: '이 변경 취소' }).click();
  // 첫 팀 한 명의 순서 바꾸기 + 활동명, 한 명의 초안을 취소해도 다른 사람 것은 남는다
  await p.locator('.items button[data-id="T01"]').click();
  const [one, two] = row('T01').hobbies; await field(p, 'hobbies').getByRole('button', { name: `${two} 앞으로` }).click();
  await p.locator('.items button[data-id="T20"]').click(); await typed(p, 'specialty', '성대모사'); await p.keyboard.press('Escape');
  await p.locator('.pphead h2').click(); await p.keyboard.press('Control+z'); assert.equal(await status(p), '변경 2'); // 이 화면의 되돌리기
  if (process.env.SHOT) { await p.evaluate(() => TOOL.openItem('인물 명부', 'T05')); await p.screenshot({ path: `${process.env.SHOT}/people-draft.png` }); }
  // 새로고침해도 초안이 남고, 이벤트 변경에는 섞이지 않는다
  await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await status(p), '변경 2');
  assert.ok(await p.evaluate(() => Object.values(TOOL.mine).every((b) => !Object.keys(b).length)));

  // ── 내보내기 → 반영기 → 다시 빌드 → 새 브라우저
  const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: '파일 만들기' }).click()]);
  const pack = join(root, 'pack.json'); await file.saveAs(pack);
  const bundle = JSON.parse(readFileSync(pack, 'utf8'));
  assert.equal(bundle.format, 'character-edits/v1'); assert.match(bundle.base, /^[0-9a-f]{40}$/);
  assert.deepEqual(bundle.changes, [{ entity: 'member', id: 'T05', field: 'specialty', before: '즉석 MC', after: '진행 연습용 예시' }, { entity: 'member', id: 'T01', field: 'hobbies', before: [one, two], after: [two, one] }]);
  assert.ok((await p.locator('.ppside').textContent()).includes('파일 생성됨')); assert.ok(!(await p.locator('.ppside').textContent()).includes('반영 확인 '));
  await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await p.locator('.ppchange.done').count(), 0, '반영 전에는 확인이라고 하지 않는다');

  // 충돌: 한 칸을 남이 먼저 바꾸면 둘 다 안 들어간다
  writeFileSync(PROFILE, ORIGINAL.replace('"즉석 MC"', '"다른 사람이 고침"')); const theirs = readFileSync(PROFILE, 'utf8');
  const clash = node('tools/character-apply.mjs', pack); assert.equal(clash.status, 1); assert.match(clash.stdout, /지금 값 「다른 사람이 고침」/); assert.equal(readFileSync(PROFILE, 'utf8'), theirs);
  must('tools/event-tool/build.mjs'); await p.reload(); await p.waitForFunction(() => window.TOOL);
  assert.match(await p.locator('.ppchange.clash').textContent(), /즉석 MC.*다른 사람이 고침.*진행 연습용 예시/s);
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/people-clash.png` });
  await p.locator('.ppchange.clash').getByRole('button', { name: '내 값 쓰기' }).click();
  const [file2] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: '파일 만들기' }).click()]); const solved = join(root, 'solved.json'); await file2.saveAs(solved);
  console.log(must('tools/character-apply.mjs', solved)); assert.equal(row('T05').specialty, '진행 연습용 예시');
  // 원래 묶음도 같은 값이라 건너뛴다
  const once = readFileSync(PROFILE, 'utf8'); assert.match(must('tools/character-apply.mjs', pack), /이미 같은 값/); assert.equal(readFileSync(PROFILE, 'utf8'), once);
  const diff = git('diff', '--numstat').trim(); assert.match(diff, /^3\t3\tgame\/data\/roster-profile\.json$/, diff); // 특기 한 줄 + 취미 두 줄뿐
  console.log(git('diff', '-U0', '--', 'game/data'));

  const B = await make(1363, 800), q = await open(B);
  assert.equal(await status(q), '변경 없음'); assert.equal(await field(q, 'specialty').locator('input').inputValue(), '진행 연습용 예시', '초안 없는 새 브라우저');
  if (process.env.SHOT) await q.screenshot({ path: `${process.env.SHOT}/people-after.png` });
  const after = probe('load');
  assert.equal(after.T05.specialty, '진행 연습용 예시', '게임의 프로필'); assert.deepEqual(after.view.hobbies, [two, one], '게임 프로필 화면이 쓰는 값');
  // 회귀: 예전 저장의 멤버 상태 · 명부 24명 · 첫 팀 이벤트 대상은 그대로
  assert.deepEqual(after.members, before.members); assert.equal(after.n, 24); assert.deepEqual(after.cast, ['T01', 'T02', 'T03', 'T20']); assert.deepEqual(await eventsOf(q), kept);
  // 고친 브라우저는 다시 읽어 확인한다
  await p.reload(); await p.waitForFunction(() => window.TOOL); assert.equal(await status(p), '변경 없음'); assert.equal(await p.locator('.ppchange.done').count(), 2);
  await p.locator('.ppchange.done[data-key="member|T05|specialty"]').getByRole('button', { name: '되돌리는 변경 만들기' }).click(); assert.equal(await status(p), '변경 1');
  // 되돌리기: 뒤집은 묶음도 같은 검사를 거쳐 처음 파일로
  must('tools/character-apply.mjs', '--undo', '--no-build', pack); assert.equal(readFileSync(PROFILE, 'utf8'), ORIGINAL);

  // ── 가로 화면 여러 크기: 넘치지 않고, 누르는 곳은 44, 변경 검토를 펼칠 수 있다
  const look = async ([w, h]) => {
    const c = await make(w, h), s = await open(c); await typed(s, 'specialty', '예시');
    if (w < 1200) { await s.getByRole('button', { name: '변경 검토', exact: true }).click(); assert.ok(await s.locator('.ppside').isVisible(), `${w} 변경 검토`); }
    const odd = await s.evaluate(() => { const see = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const box = document.querySelector('.ppcols').getBoundingClientRect(), out = [...document.querySelectorAll('.ppcols>*')].filter(see).filter((e) => { const r = e.getBoundingClientRect(); return r.top < box.top - 1 || r.bottom > box.bottom + 1; }).map((e) => e.className);
      return { out, wide: document.documentElement.scrollWidth - innerWidth, foot: document.querySelector('.ppfoot').scrollWidth - document.querySelector('.ppfoot').clientWidth, small: [...document.querySelectorAll('.ppx button,.ppx input,.ppx select')].filter(see).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent || e.ariaLabel) }; });
    assert.deepEqual(odd, { out: [], wide: 0, foot: 0, small: [] }, `${w}×${h}`);
    if (process.env.SHOT) await s.screenshot({ path: `${process.env.SHOT}/people-${w}x${h}.png` });
    await c.close();
  };
  await Promise.all([[[568, 320], [932, 430]], [[667, 375], [1024, 768]], [[844, 390], [1363, 800]]].map(async (l) => { for (const x of l) await look(x); }));
  assert.deepEqual(errors, []);
  console.log('인물 명부 왕복 시험 통과');
} finally { await browser?.close(); server.close(); rmSync(root, { recursive: true, force: true }); }
