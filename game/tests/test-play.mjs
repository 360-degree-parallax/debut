// 이벤트 툴의 테스트 플레이(?test=<이벤트>): 묶은 게임을 PC 크기 새 탭으로 열어 종류마다 고친 글이 진짜 화면에 나오는지,
// 플레이어의 저장이 그대로인지, 끝난 뒤 이어 할 수 있는지, 출시판에는 없는지 본다.
// 실행(game/에서): node tests/test-play.mjs [이미 묶은 폴더]  (SHOT=폴더 를 주면 그림을 남김)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { build } from 'vite';
import { skipEvening } from './skip-evening.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const temp = mkdtempSync(join(tmpdir(), 'test-play-')), www = process.argv[2] ?? join(temp, 'www'), release = join(temp, 'release');
const make = (outDir, mode) => build({ mode, logLevel: 'error', build: { outDir, copyPublicDir: false } });
if (!process.argv[2]) await make(www, 'production');

// ── 종류마다 하나: 고칠 글은 그 자료에서 바로 꺼낸다
const J = (file) => JSON.parse(readFileSync(`data/${file}`, 'utf8')), NEW = '툴에서 고친 글이에요';
const at = (file, pick) => [file, pick(J(file))], byId = (id) => (list) => list.find((x) => x.id === id);
const CASES = [
  ['돌발', 'INC/sick', ...at('incidents.json', (d) => byId('sick')(d.incidents).text)],
  ['돌발-메일', 'INC/ceo_order', ...at('incidents.json', (d) => byId('ceo_order')(d.incidents).options[0].label)],
  ['LINK', 'LINK/l02', ...at('link-events.json', (d) => byId('l02')(d.events).beats[0].lines[0][1])],
  ['전화', 'CHAT/calls/studio_frame', ...at('chat.json', (d) => byId('studio_frame')(d.calls).lines[0]), '받기'],
  ['일상 톡', 'CASUAL/g06', ...at('link-casual.json', (d) => byId('g06')(d).lines[0][1])],
  ['생활 톡', 'LINKLIFE/tail', ...at('link-life.json', (d) => byId('tail')(d.stories).lines[0])],
  ['관계', 'BOND/B01', ...at('bond-scenes.json', (d) => byId('B01')(d.scenes).lines[0][1])],
  ['숙소', 'W01', ...at('studio-events.json', (d) => byId('W01')(d).title)],
  ['둘의 장면', '승01', ...at('duo.json', (d) => byId('승01')(d).lines[0][1])],
  ['직접 본 장면', 'SEEN/T01-start', ...at('seen-moments.json', (d) => d.stories.T01.start.lines[0][1])],
  ['PULSE', 'PP/S24', ...at('personal-pulse.json', (d) => d.stories.S24.text)],
  ['팬 논쟁', 'JOB/music/reply', ...at('fandom-response.json', (d) => d.actions.notice.label)],
  ['활동 공개', 'JOB/advert/release', ...at('project-release.json', (d) => d.advert.solid.lines[0])],
  ['데뷔 뒤 이야기', 'SERIES/A01', ...at('series-154.json', (d) => byId('A01')(d).lines[0][1])],
  ['결산', 'FINAL/preview', ...at('edition-ui.json', (d) => d.lastDay.title)],
];
const MADE = {
  title: '새로 만든 장면', kind: '장면', who: ['T01'], map: 'w3', cond: { ev: 'e.never' },
  cmds: [{ c: 'say', who: 'T01', text: '이건 툴에서 만든 이벤트예요.' }, { c: 'ask', opts: [{ id: 'a', label: '그래, 잘 보여.', list: [{ c: 'say', who: 'T01', text: '다행이에요.' }] }] }],
};
const mine = {
  events: { 'e.test1': MADE, 'e.test2': { ...MADE, title: '새 톡', kind: 'LINK' }, 'e.test3': { ...MADE, title: '새 메일', kind: '메일', cmds: [{ c: 'say', who: '', text: '새 메일 제목' }, MADE.cmds[0]] } },
  days: { 'e.test1': { day: 16, spot: 'night' }, 'e.test2': { day: 20, spot: 'night' } },
};
const EVENTS = [
  ['본편', 'TUT/w08', { lines: { w08: [{ at: J('weekly-scripts.json').w08.lines.find((l) => l.startsWith('사무실로 돌아와')), add: [NEW] }] } }, NEW],
  ['본편 톡', 'TUT/w09', {}, '전에 같이 일하던 분들 그만두시면'],
  ['본편 메일', 'TUT/d7.report', {}, '짜장 하나, 짬뽕 하나'],
  ['새 이벤트', 'e.test1', mine, MADE.cmds[0].text],
  ['새 LINK', 'e.test2', mine, MADE.cmds[0].text],
  ['새 메일', 'e.test3', mine, MADE.cmds[0].text],
  ...CASES.map(([name, id, file, from, press]) => [name, id, { texts: { [file]: [[from, NEW]] } }, NEW, press]),
  ['검수', 'DRAFT/3', {}, '승재'],
  ['단톡 사건', 'INC/part_dispute', {}, J('incidents.json').incidents.find((x) => x.id === 'part_dispute').options[0].label],
  ['결산 평가', 'EVAL/month1', {}, '순서 정하기'],
  ['주간 그림', 'STILL/w34', {}, '첫 소절만 들어 보세요'],
  ['읽기만', 'URGENT/x', { texts: { 'urgent-link.json': [['원래 부탁', NEW]] } }, NEW],
];

const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const TOOL = `<meta charset="utf-8"><script type="application/json" id="data">${JSON.stringify({ events: [{ id: 'URGENT/x', title: '부탁', beats: [{ id: 'main', lines: [['표승재', '원래 부탁']] }] }] })}</script>`;
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (path === '/events.html') return r.writeHead(200, { 'content-type': TYPE['.html'] }).end(TOOL);
  const file = [www, 'public'].map((d) => join(d, path === '/' ? 'index.html' : path)).find(existsSync);
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const c = await browser.newContext({ viewport: { width: 1363, height: 800 } }), tool = await c.newPage(), errors = [];
  await tool.goto(url + 'events.html');
  // 플레이어가 하던 게임: 저장 · 지갑 · 설정
  await tool.evaluate(() => { for (const k of ['debut-save', 'debut-save-2', 'debut-wallet', 'debut-notices', 'debut-bgm']) localStorage.setItem(k, k === 'debut-bgm' ? '0' : '내 ' + k); });
  const kept = () => tool.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'debut-test').sort()));
  const before = await kept();
  /** 툴의 단추처럼 새 탭으로 연다. more = 발생 테스트의 mode · day */
  async function open(id, mine = {}, answers = [], more = {}) {
    const t = Date.now(), [p] = await Promise.all([c.waitForEvent('page'), tool.evaluate(([id, mine, answers, more]) => {
      localStorage.setItem('debut-test', JSON.stringify({ id, answers, mine, ...more }));
      window.open('./?test=' + encodeURIComponent(id), '_blank');
    }, [id, mine, answers, more])]);
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errors.push(`${id} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${id} ${m.text()} ${m.location().url}`));
    const g = p.frameLocator('iframe');
    /** 그 글이 화면 안에, 창이 떠 있으면 맨 위 창에 보일 때까지 기다린다 */
    const see = (text) => p.waitForFunction((want) => {
      const d = document.querySelector('iframe')?.contentDocument, flat = (x) => (x ?? '').replace(/\s+/g, '');
      const top = [...d?.querySelectorAll('dialog[open]') ?? []].at(-1) ?? d?.body, has = (n) => flat(n.innerText).includes(flat(want));
      return !!top && [...top.querySelectorAll('*')].some((n) => {
        if (!has(n) || [...n.children].some(has) || !n.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
        const r = n.getBoundingClientRect(), x = r.left + r.width / 2;
        return r.width > 0 && x > 0 && x < d.documentElement.clientWidth && r.bottom > 0 && r.top < d.documentElement.clientHeight;
      });
    }, text).catch(async () => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/못-찾음.png` }); assert.fail(`${id}: 「${text}」가 안 보여요 — ${(await g.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`); });
    return { p, g, see, ms: () => Date.now() - t };
  }

  for (const [name, id, mine, want, press] of EVENTS.filter(([name]) => !process.env.ONLY || process.env.ONLY.split(',').includes(name))) {
    const { p, g, see, ms } = await open(id, mine);
    if (press) await g.getByRole('button', { name: press, exact: true }).click();
    await see(want);
    const took = ms();
    if (process.env.SHOT) { await p.waitForTimeout(1200); await p.screenshot({ path: `${process.env.SHOT}/play-${name.replace(/ /g, '-')}.png` }); }
    // PC 틀 그대로이고, 표시는 틀 밖에 있다
    const [stage, bar] = await p.evaluate(() => [document.querySelector('.game-stage'), document.querySelector('.game-stage + div')].map((n) => { const { top, bottom, width, height } = n.getBoundingClientRect(); return { top, bottom, width, height, text: n.innerText }; }));
    assert.deepEqual([stage.width, stage.height], [932, 430]);
    assert.ok(bar.top >= 0 && bar.bottom <= stage.top, '표시가 게임을 가려요');
    assert.match(bar.text, id === 'URGENT/x' ? /저장 안 돼요 · 읽기만 돼요/ : /테스트 플레이 · 저장 안 돼요\s+처음부터/);
    console.log(`${name} ${id} ${took}ms`);
    await p.close();
  }

  // ── 끝난 뒤 이어 하기 → 새로 고치면 처음부터
  const { p, g, see } = await open('e.test1', mine);
  await see(MADE.cmds[0].text);
  await g.getByRole('button', { name: MADE.cmds[1].opts[0].label }).click();
  const next = g.getByRole('button', { name: '다음', exact: true });
  while (await next.count()) await next.click().catch(() => {});
  const save = () => p.evaluate(() => JSON.parse(document.querySelector('iframe').contentWindow.localStorage.getItem('debut-save')));
  assert.equal((await save()).story.seen['e.test1#main=a'], 16, '고른 답이 안 남았어요');
  await skipEvening(g); await g.locator('.df-go').click(); // 밤 화면의 다음 날 단추
  await p.waitForFunction(() => JSON.parse(document.querySelector('iframe').contentWindow.localStorage.getItem('debut-save')).day === 17);
  if (process.env.SHOT) { await p.waitForTimeout(2500); await p.screenshot({ path: `${process.env.SHOT}/play-이어-하기.png` }); }
  await p.getByRole('button', { name: '처음부터' }).click();
  await see(MADE.cmds[0].text);
  await p.close();

  // ── 발생 테스트: 조건을 맞춰 주지 않고, 「발생 기록」이 까닭을 말한다. 처음에는 접혀 있다
  {
    const { p } = await open('e.test1', mine, [], { mode: 'real' });
    await p.waitForFunction(() => document.querySelector('.game-stage + div')?.innerText.includes('발생 테스트'));
    const panel = p.getByRole('complementary', { name: '발생 기록' });
    assert.equal(await panel.count(), 0);
    await p.getByRole('button', { name: '발생 기록' }).click();
    await panel.getByText('「e.never」를 먼저 봐야 해요').first().waitFor();
    assert.match(await panel.locator('.pick').innerText(), /새로 만든 장면[\s\S]*조건 미충족[\s\S]*3주차 수요일 밤[\s\S]*아직/);
    await panel.getByRole('button', { name: '닫기' }).click();
    assert.equal(await panel.count(), 0);
    await p.close();
  }

  assert.equal(await kept(), before, '플레이어의 저장이 바뀌었어요');
  assert.deepEqual(errors, []);
  // 툴 없이 연 게임은 그대로다
  const plain = await c.newPage(); await plain.goto(url);
  assert.equal(await plain.evaluate(() => '__debutTest' in window || !!document.querySelector('.game-stage + div')), false);

  await make(release, 'release');
  const files = ['index.html', ...readdirSync(join(release, 'assets')).filter((f) => f.endsWith('.js')).map((f) => 'assets/' + f)];
  for (const f of files) assert.doesNotMatch(readFileSync(join(release, f), 'utf8'), /debut-test|__debutTest|테스트 플레이|읽기만 돼요|발생 기록|답마다 비교|상태 보관/, f);
  console.log('테스트 플레이: 통과');
} finally {
  await browser?.close(); server.close(); rmSync(temp, { recursive: true, force: true });
}
