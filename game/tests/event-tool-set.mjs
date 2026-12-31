// 데이터베이스의 음악 · 의상 · 운영 · 멤버 관계: 원본 값 그대로 보이기, 고치기, 범위, 관계 이벤트 만들기, 저장 파일을 원본에 넣고 되돌리기, 가로 화면 크기.
// 실행(game/에서): node tests/event-tool-set.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execFileSync, execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { apply } from '../tools/event-apply.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const html = resolve(process.argv[2] ?? '../play/events.html');
if (!process.argv[2]) execFileSync(process.execPath, ['tools/event-tool/build.mjs'], { stdio: 'inherit' });
const root = mkdtempSync(join(tmpdir(), 'debut-set-')), game = join(root, 'game'), json = (f) => JSON.parse(readFileSync(f, 'utf8'));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [], open = async (width, height) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    p.setDefaultTimeout(10000); p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    await p.goto(pathToFileURL(html).href + '#v=week'); await p.waitForFunction(() => window.TOOL);
    return { c, p, by: (name, role = 'button') => p.getByRole(role, { name, exact: true }), mine: () => p.evaluate(() => TOOL.mine), show: (ui) => p.evaluate((x) => { Object.assign(TOOL.ui, x); TOOL.show('데이터베이스'); }, ui), shot: (n) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/set-${width}-${n}.png` }) };
  };
  const { c, p, by, mine, show, shot } = await open(1363, 800);
  const write = async (loc, text) => { const el = await loc.elementHandle(); await el.click(); await el.fill(text); await el.press('Tab'); await p.waitForTimeout(60); };
  // 1. 「제작 설정」은 없고, 칸마다 원본의 값이 그대로 있다
  await show({ db: '운영' });
  assert.equal(await p.getByText('제작 설정').count(), 0);
  assert.deepEqual(await p.locator('.dbtabs .tabs button').allTextContents(), ['멤버', '인물 명부', '지표', '음악', '의상', '운영', '결말', '배경', '원본 자료']);
  await show({ db: '배경' });
  const previews = p.locator('.db article img');
  assert.equal(await previews.count(), Object.keys(json('data/backgrounds.json').cuts).length);
  await p.locator('.db input[type=search]').fill('BG02A');
  assert.equal(await previews.count(), 1);
  await previews.first().evaluate(img => img.decode());
  assert.equal(await previews.first().getAttribute('src'), 'backgrounds/BG02A.webp');
  await show({ db: '운영' });
  const list = await p.evaluate(() => TOOL.DATA.fields), pick = (o, at) => at.reduce((v, k) => v[k], o), value = (f) => pick(json(f.file), f.at);
  const seen = async () => Object.fromEntries(await p.locator('[data-field]').evaluateAll((l) => l.map((x) => { const e = x.querySelector('input,select,.fdtext,.seg .on,.fdpics'); return [x.dataset.field, e?.value || e?.dataset.value || e?.textContent]; })));
  const all = {};
  for (const view of [{ db: '운영' }, ...['곡', '배경음', '장면별 배경음'].map((x) => ({ db: '음악', setPage: { 음악: x } })), ...['옷', '화면 글'].map((x) => ({ db: '의상', setPage: { 의상: x } })), ...['결말', '나의 후일담', '화면 글'].map((x) => ({ db: '결말', setPage: { 결말: x } })),
    ...['T01', 'T02', 'T03', 'T20'].map((dbItem) => ({ db: '멤버', dbItem, mbView: 'rel', relView: 'call' })), { relView: 'rule' }]) { await show(view); Object.assign(all, await seen()); }
  const shownElsewhere = list.filter((f) => f.page !== '성격');
  assert.deepEqual(shownElsewhere.filter((f) => !(f.id in all)).map((f) => f.id), [], '화면에 없는 칸');
  for (const f of shownElsewhere) assert.equal(String(all[f.id]).replace(/^해요체$/, '해요').toLowerCase(), (f.unit === '원' ? Number(value(f)).toLocaleString('ko') : String(value(f))).toLowerCase(), f.label);
  // 결말 ↔ 기록 ↔ 이벤트를 양쪽으로 오간다
  await show({ db: '결말', setPage: { 결말: '결말' } });
  assert.equal(await p.locator('.endrow').count(), json('data/endings.json').results.length);
  await p.locator('.endrow[data-end=A2] summary').click(); await shot('ends');
  await p.locator('.endrow[data-end=A2] [data-ev="e.tg5a"]').first().click(); await p.locator('.detail [data-end=A2]').waitFor();
  await p.locator('.detail [data-end=A2]').click(); await p.locator('.endrow[data-end=A2][open]').waitFor();
  await p.locator('.endrow[data-end=A2] [data-work=cover]').click(); await p.waitForFunction(() => TOOL.ui.db === '운영');
  const goal = list.find((f) => f.file === 'data/endings.json' && f.short === '조건 1 횟수'); assert.ok(goal, '결말의 횟수 칸');
  await show({ db: '결말', setPage: { 결말: '결말' } }); await p.locator('.endrow[data-end=A2][open]').waitFor(); const times = p.locator(`[data-field="${goal.id}"] input`); await write(times, '2');
  assert.equal(Object.values((await mine()).src).length, 1); await write(times, '3'); assert.deepEqual((await mine()).src, {});
  // 2. 운영 · 음악 · 의상을 고친다. 범위를 넘으면 넣지 않는다
  await show({ db: '운영' });
  // 이벤트 전체에서 고르는 긴 목록은 누를 때 채운다: 미리 다 그리면 이벤트가 늘수록 화면이 느려진다
  assert.ok(await p.locator('.dbtabs ~ * option, [data-field] option').count() < 2000, '선택지를 미리 다 그림');
  const long = list.find((f) => f.file === 'data/work-log.json' && f.short === '생기는 때'), when = p.locator(`[data-field="${long.id}"] select`), first = await when.inputValue();
  await when.focus(); const ids = await when.locator('option').evaluateAll((l) => l.map((o) => o.value));
  assert.deepEqual(ids, await p.evaluate((id) => TOOL.DATA.fields.find((f) => f.id === id).options.map(([k]) => k), long.id)); assert.equal(await when.inputValue(), first);
  await when.selectOption(ids.find((k) => k !== first)); assert.equal(Object.keys((await mine()).src).length, 1);
  await when.focus(); await when.selectOption(first); assert.deepEqual((await mine()).src, {});
  const money = p.getByLabel('신생 · 월 활동비 (원)', { exact: true }), was = await money.inputValue();
  await money.fill('-5'); await money.press('Tab'); assert.deepEqual((await mine()).src, {}); assert.equal(await money.inputValue(), was);
  await money.fill(String(+was.replaceAll(',', '') + 10000)); await money.press('Tab');
  await show({ db: '음악', setPage: { 음악: '장면별 배경음' } });
  await p.getByLabel('순위 발표 · 1위 배경음', { exact: true }).selectOption({ label: '무대' });
  await show({ db: '음악', setPage: { 음악: '곡' } });
  const track = json('data/track-names.json'), group = Object.keys(track).find((k) => track[k]?.t1);
  await write(p.locator(`[data-field="${list.find((f) => f.file === 'data/track-names.json' && f.sec === group && f.short === '타이틀').id}"] .fdtext`), '시험 곡명');
  await shot('song');
  // 3. 매니저와의 관계: 첫 팀이 아닌 인물에게 이벤트를 만들고 단계를 옮긴다
  await show({ db: '멤버', dbItem: 'T04', mbView: 'rel', relView: 'mgr' });
  await write(p.getByRole('textbox', { name: '탁이현 2단계 홈에서 하는 말' }), '오늘 늦게 끝나요?');
  await by('탁이현 1단계 이벤트 만들기').click();
  assert.match(await p.locator('.writer').textContent(), /매니저와 1단계가 되면 나와요/);
  await p.locator('.writer .wr-title').fill('이어폰 한쪽'); await p.locator('.writer [data-line="0"]').fill('이거 들어 보실래요?'); await shot('write');
  await by('다 썼어요').click();
  const card = p.locator('.ladder [data-stage="1"] .relev', { hasText: '이어폰 한쪽' }); assert.equal(await card.count(), 1);
  await card.locator('select').selectOption('3'); assert.equal(await p.locator('.ladder [data-stage="3"] .relev', { hasText: '이어폰 한쪽' }).count(), 1); await shot('manager');
  const [[id, made]] = Object.entries((await mine()).events); assert.deepEqual([made.bond, made.who, made.cmds[0]], [{ who: 'T04', stage: 3 }, ['T04'], { c: 'say', who: 'T04', text: '이거 들어 보실래요?' }]);
  // 아무것도 안 쓰고 닫으면 만들지 않는다
  const zero = p.locator('.ladder [data-stage="0"] .relev'), had = await zero.count();
  await by('탁이현 0단계 이벤트 만들기').click(); await by('다 썼어요').click();
  assert.equal(await zero.count(), had);
  // 있던 관계 이벤트의 단계, 성격, 두 단계의 앞뒤가 바뀌는 점수
  await show({ dbItem: 'T01' }); await p.getByLabel('그거 올리시게요? 열리는 단계', { exact: true }).selectOption('2');
  // 성격이 「초안」이면 화면에 없고, 정해지면 나온다
  assert.equal(await p.evaluate(() => TOOL.DATA.cast.types), json('data/member-types.json').status !== '초안');
  await p.evaluate(() => { TOOL.DATA.cast.types = false; }); await show({ dbItem: 'T05', relView: 'team' });
  assert.equal(await p.getByText('팀원과', { exact: true }).count() + await p.locator('.typepick').count(), 0); assert.equal(await p.locator('.ladder').count(), 1);
  await p.evaluate(() => { TOOL.DATA.cast.types = true; });
  await show({ dbItem: 'T05', relView: 'team' }); await p.getByLabel('지강우 성격', { exact: true }).selectOption('dig'); await shot('team');
  await show({ relView: 'rule' }); const cut = p.getByLabel('매니저와 1단계가 되는 점수', { exact: true }); const cut0 = await cut.inputValue();
  await cut.fill('99'); await cut.press('Tab'); assert.ok((await p.evaluate(() => TOOL.problems())).some((x) => /2단계가 되는 점수/.test(x.text)), '단계 점수의 차례');
  await cut.fill(cut0); await cut.press('Tab'); assert.deepEqual((await p.evaluate(() => TOOL.problems())).filter((x) => !x.soft), []);
  // 4. 저장 목록에서 그 칸으로 간다
  await p.locator('.savebtn').first().click(); await p.getByText('신생 · 월 활동비 (원)').first().click();
  assert.equal(await p.evaluate(() => TOOL.ui.db), '운영'); await p.locator('.fd.at').waitFor(); await shot('changes');
  // 5. 원본에 넣으면 그 자리만 바뀌고, 다시 뽑으면 나오고, 되돌리면 처음과 같다
  const part = await mine(), FILES = Object.keys(part.src).sort();
  assert.deepEqual(FILES, ['config/rules.json', 'data/bgm.json', 'data/bond-scenes.json', 'data/home-lines.json', 'data/member-types.json', 'data/track-names.json']);
  for (const d of ['data', 'config', 'src', 'tools', 'studio']) cpSync(d, join(game, d), { recursive: true });
  for (const f of ['package.json', 'node_modules', 'public', 'docs', 'fixtures']) if (existsSync(f)) symlinkSync(resolve(f), join(game, f));
  for (const d of ['00-bible', '01-database', '02-reference', '04-scenario']) if (existsSync('../' + d)) cpSync('../' + d, join(root, d), { recursive: true });
  const inbox = join(root, '04-scenario/event-inbox'), send = (x) => { mkdirSync(inbox, { recursive: true }); const f = join(inbox, 'a.json'); writeFileSync(f, JSON.stringify(x)); return apply(root, [f]); };
  const before = FILES.map((f) => readFileSync(f, 'utf8'));
  assert.deepEqual(send(part).failed, []);
  FILES.forEach((f, i) => { const a = before[i].split('\n'), b = readFileSync(join(game, f), 'utf8').split('\n'); assert.equal(a.length, b.length); assert.equal(a.filter((l, k) => l !== b[k]).length, 1, f + ' 한 줄만'); });
  assert.equal(json(join(game, 'data/event-db.json')).events[id].bond.stage, 3); assert.equal(json(join(game, 'data/home-lines.json')).T04[2], '오늘 늦게 끝나요?');
  assert.doesNotMatch(execFileSync(process.execPath, ['--input-type=module', '-e', "const { fieldProblems, commonProblems } = await import('./tools/event-tool/fields.mjs'); console.log([...fieldProblems(), ...commonProblems()].join('\\n') || 'ok')"], { cwd: game }).toString(), /[^ok\s]/);
  assert.deepEqual(send({ src: Object.fromEntries(Object.entries(part.src).map(([f, l]) => [f, l.map((r) => ({ ...r, was: r.v, v: r.was }))])), events: { [id]: null }, days: { [id]: null } }).failed, []);
  assert.deepEqual(FILES.map((f) => readFileSync(join(game, f), 'utf8')), before);
  await c.close();
  // 6. 가로 화면 크기마다: 넘치지 않고, 본문이 보이고, 누르는 곳이 44보다 작지 않다
  await Promise.all([[720, 406], [844, 390], [1024, 768], [1363, 800]].map(async ([w, height]) => {
    const s = await open(w, height);
    await s.p.evaluate(() => { TOOL.DATA.cast.types = true; });
    for (const [n, view] of Object.entries({ 운영: { db: '운영' }, 곡: { db: '음악', setPage: { 음악: '곡' } }, 옷: { db: '의상' }, 매니저: { db: '멤버', dbItem: 'T01', mbView: 'rel', relView: 'mgr' }, 팀원: { relView: 'team' }, 호칭: { relView: 'call' }, 기준: { relView: 'rule' } })) {
      await s.show(view); await s.shot(n);
      const bad = await s.p.evaluate(() => { const box = [...document.querySelectorAll('.setbody,.mbscroll')].find((x) => x.offsetParent), out = [];
        if (!box || box.clientHeight < 120) out.push('본문이 안 보임'); else if (box.scrollWidth > box.clientWidth + 1) out.push('넘침');
        if (document.documentElement.scrollWidth > innerWidth) out.push('화면 넘침');
        for (const e of document.querySelectorAll('.db :is(button,input:not([hidden]),select,summary),.dbtabs :is(button,select)')) { const r = e.getBoundingClientRect(); if (e.offsetParent && (r.width < 43.5 || r.height < 43.5)) out.push(`작음 ${e.textContent.slice(0, 12)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
        return out; });
      assert.deepEqual(bad, [], `${w}×${height} ${n}`);
    }
    await s.c.close();
  }));
  assert.deepEqual(errors, []);
  console.log('음악 · 의상 · 운영 · 관계 통과');
} finally { await browser?.close(); rmSync(root, { recursive: true, force: true }); }
