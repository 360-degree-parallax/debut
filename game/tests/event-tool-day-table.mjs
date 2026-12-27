// 타임라인 「표」(처음 화면): 줄 · 배치 유형 · 막힘 · 원래 겹침 · 상황 넣어 보기 · 크기. 시간축은 event-tool-day.mjs가 본다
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

const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html`;

const ask = (go) => [{ c: 'ask', opts: [{ id: 'a', label: '챙겼어.', list: [], ...(go && { go }) }, { id: 'b', label: '뭐였지?', list: [] }] }];
const link = (title, more = {}) => ({ title, kind: 'LINK', room: 'T02', who: [], cmds: [], ...more });
const scene = (title, who) => ({ title, kind: '장면', who, cmds: [] });
const row = (day, spot, time, more = {}) => ({ day, spot, time, order: 10, map: 'LINK', lane: '2주', ...more });
const SEED = {
  events: {
    'e.room1': link('방 첫째'), 'e.room2': link('방 둘째'), 'e.room3': link('방 셋째'),
    'e.who1': scene('장면 첫째', ['T01']), 'e.who2': scene('장면 둘째', ['T01']),
    'e.first': link('앞 연락', { room: 'T03' }), 'e.second': link('뒤 연락', { room: 'T04', cond: { from: { ev: 'e.first' } } }),
    'e.parent': link('부모 연락', { room: 'T01', cmds: ask('e.child') }), 'e.child': link('자식 연락', { room: 'T01' }),
    'e.sit': link('답 따라 연락', { cond: { from: { ev: 'e.parent', ans: 'a' } } }),
  },
  days: {
    'e.room1': row(8, 'morning', '08:30'), 'e.room2': row(8, 'morning', '08:30'), 'e.room3': row(8, 'morning', '08:50'),
    'e.who1': row(9, 'start', '10:00'), 'e.who2': row(9, 'start', '10:30'),
    'e.first': row(10, 'end', '18:00'), 'e.second': row(10, 'noon', '12:00'),
    'e.parent': row(11, 'noon', '12:00'), 'e.sit': row(11, 'noon', '12:00', { until: 13 }),
  },
};

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (width, height, seed, more = {}) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...more });
    if (seed) await c.addInitScript((s) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', s); }, JSON.stringify(seed));
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    await p.goto(url); await p.waitForFunction(() => window.TOOL);
    await toDay(p, 8);
    return { c, p };
  };
  const toDay = (p, day) => p.evaluate((d) => { Object.assign(TOOL.ui, { day: d, week: Math.floor(d / 7) + 1 }); TOOL.setView('day'); }, day);
  const rows = (p) => p.locator('.tv-row').evaluateAll((l) => l.map((e) => ({ id: e.dataset.id, lone: e.classList.contains('lone'), blocked: e.classList.contains('blocked'), depth: +(e.style.getPropertyValue('--depth') || 0), badge: e.querySelector('.tv-type .place')?.textContent ?? '' })));
  const blocked = async (p) => (await rows(p)).filter((r) => r.blocked).map((r) => r.id).sort();
  const gate = (p) => p.evaluate(() => TOOL.problems().filter((x) => !x.soft && x.text.includes('타임라인에서')).map((x) => x.text));

  // ── 원래 자료: 줄과 배치 유형을 자료와 대조, 원래 겹침은 막지 않는다
  {
    const { c, p } = await open(1363, 800);
    assert.deepEqual(await p.locator('.tv-head > span').allTextContents().then((l) => l.map((t) => t.split(' 채움')[0])), ['종류', '시각', '이벤트', '수치 · 조건', '원고 줄', '멤버']);
    const types = new Set();
    for (const day of [0, 1, 8, 29, 55]) {
      await toDay(p, day);
      const want = await p.evaluate((d) => TOOL.entries().filter((e) => !e.v.old && e.t.how === 'main' && e.t.day === d && !['서브', '돌발'].includes(e.ch)).map((e) => ({ id: e.v.id, type: e.place.name })), day);
      const got = await rows(p);
      for (const w of want) {
        const r = got.find((x) => x.id === w.id);
        assert.ok(r, `${day}일 ${w.id} 줄`);
        assert.ok(w.type === '독립형' ? r.badge === '' : r.badge.startsWith(w.type), `${w.id} ${r.badge} ≠ ${w.type}`); // 독립형은 상자를 두지 않는다
        types.add(w.type);
      }
      const n = +(await p.locator('.tv-sum b').first().textContent()).replace(/\D/g, '');
      assert.equal(n, got.length, `${day}일 개수`);
      const counts = (await p.locator('.tv-types button').allTextContents()).slice(1).map((t) => +t.replace(/\D/g, ''));
      assert.equal(counts.reduce((a, b) => a + b), got.length, `${day}일 유형 합`);
      assert.equal(await p.locator('.tv-nosave').count(), 0, `${day}일 원래 겹침은 막지 않음`);
    }
    assert.deepEqual([...types].sort(), ['고정형', '독립형', '종속형']);
    assert.deepEqual(await gate(p), [], '원래 자료는 저장을 막지 않는다');
    // 앞 이벤트가 이날 표에 없는 종속형도 같은 열, 채널 색, 읽히는 앞 이벤트 글
    await toDay(p, 7);
    const lone = p.locator('.tv-row.lone.c-edge-PULSE').first();
    for (const cell of ['.tv-type .place', '.tv-fx', '.tv-n', '.tv-lines', '.tv-who']) assert.equal(await lone.locator(cell).count(), 1, `종속형 ${cell}`);
    assert.equal(await lone.evaluate((e) => getComputedStyle(e).borderLeftColor === getComputedStyle(document.querySelector('.tv-row:not(.c-edge-PULSE)')).borderLeftColor), false);
    assert.match(await p.locator('.tv-from').allTextContents().then((l) => l.join('\n')), /「.+」에서 ‘.+’[을를] 고르면/);
    assert.ok((await p.locator('.fxc').allTextContents()).every((t) => !/답 \d+개 중 \d+.*시간 안에|실제/.test(t)));
    await toDay(p, 0);
    assert.ok(await p.locator('.tv-why.old').count() > 0, '원래 겹침은 보인다');
    // 거르기
    await p.locator('.tv-types button', { hasText: '고정형' }).click();
    assert.ok((await rows(p)).every((r) => r.badge.startsWith('고정형')));
    await p.locator('.tv-types button', { hasText: '전체' }).click();
    // 고정형 · 종속형은 날짜 입력이 없다
    for (const type of ['fixed', 'chain']) {
      const id = await p.evaluate((t) => [...document.querySelectorAll('.tv-row:not(.lone)')].map((e) => e.dataset.id).find((i) => TOOL.entries().find((e) => e.v.id === i).place.type === t), type);
      await p.locator(`.tv-row[data-id="${id}"] .tv-lines`).click();
      await p.locator('.tv-facts').waitFor();
      assert.equal(await p.getByLabel('시각', { exact: true }).count(), 0, `${type} 시각 입력 없음`);
    }
    await c.close();
  }

  // ── 막힘 종류마다: 화면과 저장 검사가 같은 것을 말한다
  {
    const { c, p } = await open(1363, 800, SEED);
    assert.deepEqual(await blocked(p), ['e.room1', 'e.room2'], '같은 방 같은 시각(다른 시각은 됨)');
    assert.match(await p.locator('.tv-alarm').textContent(), /방 08:30에 LINK가 둘이에요/);
    assert.equal((await gate(p)).length, 3, '방 · 멤버 · 차례');
    // 새 LINK: 방 주인이 멤버, 답만 있어도 원고 줄을 센다
    const room = p.locator('.tv-row[data-id="e.room1"]');
    assert.equal(await room.locator('.tv-who img').count(), 1);
    await toDay(p, 9);
    assert.deepEqual(await blocked(p), ['e.who1', 'e.who2']);
    assert.match(await p.locator('.tv-alarm').textContent(), /두 장면에 나와요/);
    await toDay(p, 10);
    assert.deepEqual(await blocked(p), ['e.first', 'e.second']);
    assert.match(await p.locator('.tv-alarm').textContent(), /「뒤 연락」.*「앞 연락」보다 먼저 놓였어요/);
    // GitHub에 저장이 막힌다
    await p.getByRole('button', { name: /^고칠 것 \d+$/ }).click();
    assert.equal(await p.locator('.savepop a[data-way]').count(), 0);
    assert.match(await p.locator('body').textContent(), /타임라인에서 옮겨 주세요/);
    await p.keyboard.press('Escape');
    await p.evaluate(() => TOOL.setView('day'));
    // 고치는 단추
    await toDay(p, 8);
    await p.locator('.tv-alarm .fix').click();
    assert.equal(await p.locator('.tv-nosave').count(), 1);
    assert.deepEqual(await blocked(p), []);
    assert.equal((await gate(p)).length, 2);
    await p.evaluate(() => TOOL.undo());
    assert.equal((await gate(p)).length, 3, '되돌리기');
    // 종속형은 앞 이벤트 아래 들여쓴다
    await toDay(p, 11);
    const got = await rows(p), i = got.findIndex((r) => r.id === 'e.parent');
    assert.deepEqual([got[i + 1].id, got[i + 1].depth, got[i + 1].lone], ['e.child', 1, false]);
    // 오른쪽 칸: 함께 움직이는 것 · 답마다 수치
    await p.locator('.tv-row[data-id="e.parent"] .tv-lines').click();
    assert.match(await p.locator('.tv-facts').textContent(), /함께 움직이는 종속형 1/);
    assert.equal(await p.locator('.tv-ans').count(), 2);
    // 글쇠로 옮기기와 되돌리기
    const at = () => p.evaluate(() => TOOL.entries().find((e) => e.v.id === 'e.parent').t.minute);
    await p.locator('.tv-row[data-id="e.parent"]').focus();
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
    assert.equal(await at(), 725);
    await p.evaluate(() => TOOL.undo());
    assert.equal(await at(), 720);
    assert.equal((await p.locator('.tv-row[data-id="e.parent"] .tv-lines').textContent()).trim(), '2');
    // 「나올 수 있는 이벤트」는 접힌 한 줄로 시작한다
    assert.equal(await p.locator('.tv-card').count(), 0);
    await p.locator('.tv-fhead .ib').click();
    // 상황 넣어 보기
    const card = p.locator('.tv-card[data-id="e.sit"]');
    assert.equal(await card.locator('.verdict').count(), 0);
    await p.locator('.sitbtn').click();
    const sel = p.locator('.sitpop select[data-ev="e.parent"]');
    // 화면은 다음 그림 때 바뀌므로 바뀐 것을 기다린다
    await sel.selectOption('a'); await card.locator('.verdict.yes', { hasText: '나올 수 있어요' }).waitFor();
    await sel.selectOption('b'); await card.locator('.verdict.no', { hasText: '못 나와요' }).waitFor();
    await sel.selectOption('?'); await card.locator('.verdict').waitFor({ state: 'detached' });
    // 다른 화면에서 고른 것이 아래 목록의 네 번째 뒤에 있어도 보인다
    await p.locator('.sitpop .foot button', { hasText: '닫기' }).click(); await p.locator('.sitpop').waitFor({ state: 'detached' });
    await p.locator('.tv-all').click();
    const fourth = await p.locator('.tv-card').nth(3).getAttribute('data-id');
    await p.locator('.tv-all').click();
    await p.evaluate((id) => { TOOL.ui.sel = id; TOOL.setView('day'); }, fourth);
    assert.equal(await p.locator(`.tv-card[data-id="${fourth}"]`).count(), 1);
    await toDay(p, 0);
    await p.locator('.tv-scroll').evaluate((e) => { e.scrollTop = 200; e.dispatchEvent(new Event('scroll')); });
    await p.evaluate(() => TOOL.setView('week')); await p.evaluate(() => TOOL.setView('day'));
    assert.equal(await p.locator('.tv-scroll').evaluate((e) => e.scrollTop), 200);
    // 줄을 길게 눌러(마우스는 그냥) 다른 줄에 끌어 놓기
    await toDay(p, 11);
    await toDay(p, 8);
    const from = await p.locator('.tv-row[data-id="e.room3"] .tv-lines').boundingBox(), to = await p.locator('.tv-row[data-id="e.room1"] .tv-lines').boundingBox();
    await p.mouse.move(from.x + 5, from.y + 5); await p.mouse.down(); await p.mouse.move(from.x + 5, from.y - 10); await p.mouse.move(to.x + 5, to.y + 5, { steps: 4 }); await p.mouse.up();
    assert.equal(await p.evaluate(() => TOOL.entries().find((e) => e.v.id === 'e.room3').t.minute), 510, '놓은 줄의 시각으로');
    await c.close();
  }

  // ── 시각의 뜻 · 시간대 묶음 머리 · 위의 표 / 시간축 단추 · 답 마감과 가능 구간
  {
    const { c, p } = await open(1363, 800, SEED);
    assert.match(await p.locator('.tv-scroll .tv-time').allTextContents().then((l) => l.join(' ')), /\d\d:\d\d (표시|도착)/);
    const bands = await p.locator('.tv-band').allTextContents();
    assert.ok(bands.length > 0 && new Set(bands).size === bands.length, bands.join());
    const modes = p.getByRole('group', { name: '보기 방식' });
    assert.equal(await p.getByRole('button', { name: '보기 설정' }).count(), 0, '표에서는 「보기」가 없다');
    await modes.getByRole('button', { name: '시간축' }).click();
    assert.equal(await p.locator('.dgrid').count(), 1);
    // 처음은 「하루 맞춤」: 그날 마지막 카드까지 잘리지 않고, 카드는 종류 색과 종류 상자
    assert.equal(await p.locator('.zseg [aria-pressed=true]', { hasText: '하루 맞춤' }).count(), 1);
    assert.ok(await p.evaluate(() => { const edge = document.querySelector('.dsc').getBoundingClientRect().right; return [...document.querySelectorAll('.dcard')].every((c) => c.getBoundingClientRect().right <= edge + 1 && /(^| )c-/.test(c.className) && c.querySelector('.dmeta .kbox')); }), '마지막 카드 · 종류 색');
    await modes.getByRole('button', { name: '표', exact: true }).click();
    assert.equal(await p.locator('.tv-scroll').count(), 1);
    await c.close();
  }

  // ── 가로 크기: 넘침 없음, 누르는 자리 44px
  for (const [width, height] of [[720, 406], [844, 390], [1024, 768], [1363, 800], [1920, 1080]]) {
    const { c, p } = await open(width, height, SEED, { hasTouch: width < 1000, isMobile: width < 1000 });
    const check = () => p.evaluate(() => {
      const out = [], seen = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
      if (document.documentElement.scrollWidth > innerWidth) out.push('page ' + document.documentElement.scrollWidth);
      const sc = document.querySelector('.tv-scroll');
      if (sc.scrollWidth > sc.clientWidth + 1) out.push(`표 ${sc.scrollWidth} > ${sc.clientWidth}`);
      for (const e of document.querySelectorAll('.tv button,.tv select,.tv input,.tv-row,.viewbar button')) {
        if (!seen(e) || e.matches('.place')) continue;
        const r = e.getBoundingClientRect();
        if (r.height < 43.5 || r.width < 27) out.push(`작음 ${e.className} ${e.textContent.slice(0, 20)} ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (r.right > innerWidth + 0.5 || r.left < -0.5) out.push(`밖 ${e.className} ${e.textContent.slice(0, 20)} ${Math.round(r.right)}`);
      }
      return out;
    });
    assert.deepEqual(await check(), [], `${width}×${height}`);
    await p.locator('.sitbtn').click();
    assert.deepEqual(await check(), [], `${width}×${height} 상황`);
    await p.locator('.sitpop .foot button', { hasText: '닫기' }).click();
    await p.locator('.tv-all').click();
    assert.deepEqual(await check(), [], `${width}×${height} 모두 보기`);
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('event-tool-day-table: 통과');
} finally {
  await browser?.close(); server.close();
}
