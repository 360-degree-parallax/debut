// 로드맵: 108주 한 줄 · 자료 대조 · 달 · 접기 · 거르기 · 여러 주 비교 · 멤버 수치 · 오가기 · 가로 크기 · 속도.
// 실행(game/에서): node tests/event-tool-roadmap.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김, BIG=1이면 10,000개도: 여는 데 1분 반)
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
const TYPE = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const file = path === '/events.html' ? html : [join(html, '..', path), join('public', path)].find((f) => existsSync(f));
  file ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/events.html#v=week`;

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const errors = [];
  const open = async (width, height, seed, scale = 1, view = 'road') => {
    const c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' }), p = await c.newPage();
    if (seed) await c.addInitScript((s) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', s); }, JSON.stringify(seed));
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()}`));
    const t = Date.now();
    await p.goto(url, { timeout: 120000 }); await p.waitForFunction(() => window.TOOL, null, { timeout: 120000 });
    await p.evaluate((v) => TOOL.setView(v), view);
    return { c, p, load: Date.now() - t };
  };
  const { c, p } = await open(1363, 800);
  const shot = (page, name) => process.env.SHOT && page.screenshot({ path: `${process.env.SHOT}/road-${name}.png` });
  const card = (w) => p.locator(`.rd-z[data-w="${w}"]`);
  const month = async (w) => { await p.evaluate((n) => { TOOL.ui.scroll.road.week = n; TOOL.show('이벤트'); }, w); };
  const nums = async (w) => { await month(w); const t = await card(w).getAttribute('aria-label'); return { must: +t.match(/필수 (\d+)개/)[1], cand: +t.match(/후보 (\d+)개/)[1], text: t }; };
  const settings = async () => { if (!(await p.getByRole('dialog', { name: '보기 설정' }).count())) await p.getByRole('button', { name: '보기 설정', exact: true }).click(); };
  /** 폭은 늘 위에 있고, 단위와 아래 줄은 「보기 설정」 안에 있다 */
  const seg = async (group, name) => { if (group !== '폭') await settings(); await p.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click(); if (group !== '폭') await p.getByRole('button', { name: '보기 설정 닫기' }).click(); };
  const metric = async (v) => { await settings(); await p.getByLabel('막대 기준').selectOption(v); };
  const shut = () => p.getByRole('button', { name: '자세히 닫기' }).click();

  // ── 108주와 수: 자료에서 따로 센 값과 대조(종속형 · 이레 넘는 기간 · 날 없음 제외, 고유 id)
  assert.equal(await p.locator('.rd-bars.must i').count(), 108);
  assert.equal(await p.locator('.rd-bars.cand i').count(), 108);
  const want = await p.evaluate(() => {
    const all = TOOL.entries(), must = Array(109).fill(0), cand = Array(109).fill(0), n = Array(109).fill(0), who = Array.from({ length: 109 }, () => new Set());
    const fits = ({ t, place }) => !(place.type === 'chain' || t.how === 'none' || t.day === null || (t.until ?? Infinity) - t.day > 6);
    for (const e of all) {
      const { v, t, place } = e;
      if (fits(e)) for (const w of new Set([Math.floor(t.day / 7) + 1, Math.floor(t.until / 7) + 1])) {
        if (w > 108) continue;
        n[w]++; if (t.how === 'main' || place.type === 'fixed') must[w]++; else cand[w]++;
        for (const id of v.who ?? []) who[w].add(id);
      } else if (place.type !== 'chain' && !v.old && !['none', 'chain'].includes(t.how) && t.day !== null) {
        const w = Math.floor(t.day / 7) + 1; if (w > 1 && w <= 108) cand[w]++;
      }
    }
    return { must, cand, n, who: who.map((x) => [...x]), total: all.length, ids: new Set(all.map((e) => e.v.id)).size, old: all.filter((e) => e.v.old).length };
  });
  assert.equal(want.total, want.ids);
  for (const w of [1, 2, 4, 8, 9, 12, 30, 108]) {
    const got = await nums(w);
    assert.deepEqual([got.must, got.cand], [want.must[w], want.cand[w]], `${w}주`);
  }
  await month(1);
  const head = await p.locator('.rd-key .total').textContent();
  assert.ok(head.includes(want.total.toLocaleString('ko')) && head.includes(`옛 저장 ${want.old}`), head);

  // 예상 읽는 시간: 네 주 카드의 값 = 자세히 표의 필수 칸
  const times = [];
  for (const w of [1, 2, 3, 4]) times.push((await nums(w)).text.match(/필수 \d+개 ([^,]+),/)[1]);
  await p.locator('.rd-more').click();
  const rows = await p.locator('.rd-pop tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((x) => x.textContent)));
  assert.equal(rows.length, 5);
  for (const w of [1, 2, 3, 4]) { assert.equal(rows[w - 1][2], `${want.must[w]} · ${times[w - 1]}`, `${w}주 시간`); assert.equal(+rows[w - 1][1].split(' ')[0], want.n[w]); }
  assert.match(await p.locator('.rd-pop').textContent(), /종류.*배치 유형.*멤버.*4주 바뀌는 수치.*1달 바뀌는 수치/);
  for (const re of [/대표 신임 [−+\d]/, /나중에 \d+% 대표 신임/]) assert.match(await p.locator('.rd-pop').textContent(), re);
  await shut();

  // 멤버 공백: 「n주 공백」으로 덮인 주에는 그 멤버가 적힌 이벤트가 없다. 규칙의 평가일 · 무료 구간
  const gaps = await p.evaluate(() => [...document.querySelectorAll('.rd-r.mem .rd-pres')].map((row) => [...row.querySelectorAll('.gap')].map((g) => ({ from: parseInt(g.style.gridColumnStart, 10), to: parseInt(g.style.gridColumnEnd, 10) - 1, text: g.textContent }))));
  assert.equal(gaps.length, 4);
  for (const [i, list] of gaps.entries()) for (const g of list) {
    assert.equal(g.text, `${g.to - g.from + 1}주 공백`);
    for (let w = g.from; w <= g.to; w++) assert.ok(!want.who[w].includes(['T01', 'T02', 'T03', 'T20'][i]), `${i} ${w}주`);
  }
  await seg('단위', '달로 접기'); // 접어도 공백의 주 수는 같다
  assert.deepEqual(await p.locator('.rd-pres .gap').allTextContents(), gaps.flat().map((g) => g.text));
  await seg('단위', '주마다');
  assert.match(await p.locator('.rd-key').textContent(), /공백 = 주가 정해진 이벤트가 없는 기간/);
  // 잘린 막대에는 실제 수, 주의 개수는 종속형을 따로
  assert.equal(+(await p.locator('.rd-bars.cand i.clip em').first().textContent()), want.cand[2]);
  await month(1);
  assert.ok((await card(1).textContent()).includes(`${want.n[1]}개`), '1주 개수');
  const rules = JSON.parse(readFileSync('config/rules.json', 'utf8'));
  const free = Math.floor((rules.release.freeThroughDay.value + 1) / 7);
  const key = await p.locator('.rd-key').textContent();
  for (const c of rules.opening.checkpoints.value) assert.ok(key.includes(`${Math.floor(c.day / 7) + 1}주 ${c.name}`), c.name);
  assert.ok(key.includes(`${free}주`) && key.includes('여기까지 무료') && !key.includes('예시'), key);

  // ── 폭: 처음은 1~12주를 넓게(몫 70%), 뒤는 좁게 다 보인다. 고른 폭은 남는다
  const part = () => p.locator('.rd-bars.must i').evaluateAll((l) => l.slice(0, 12).reduce((n, e) => n + e.offsetWidth + 1, 0) / l[0].parentElement.offsetWidth);
  assert.ok(Math.abs((await part()) - .7) < .03, '1~12주 넓게');
  await seg('폭', '108주'); assert.ok(Math.abs((await part()) - 12 / 108) < .03);
  await p.evaluate(() => { TOOL.setView('week'); TOOL.setView('road'); });
  assert.equal(await p.getByRole('group', { name: '폭' }).locator('[aria-pressed=true]').textContent(), '108주');
  await seg('폭', '1~12주');
  // 네 주 카드는 세 줄
  assert.deepEqual(await p.locator('.rd-z').evaluateAll((l) => [...new Set(l.map((e) => e.children.length))]), [3]);
  assert.match(await card(1).textContent(), /답 필요 \d+ · 조건부 최대 \d+/);

  // ── 올리기 · 화살표 · 달 · 접기 · 아래 줄
  await p.locator('.rd-hit').focus(); await p.keyboard.press('ArrowRight');
  assert.match(await p.locator('.rd-info').textContent(), /^\d+주 \d+개.*필수 \d+개.*후보 \d+개/);
  await p.keyboard.press('Enter');
  await p.locator('.rd-months button').nth(2).click();
  assert.equal(await p.locator('.rd-z').first().getAttribute('data-w'), '9');
  await seg('단위', '달로 접기');
  assert.equal(await p.locator('.rd-bars.must i').count(), 27);
  await shot(p, 'month-1363x800');
  await seg('단위', '주마다');
  for (const [name, count] of [['종류', 7], ['배치 유형', 3], ['멤버', 4]]) {
    await seg('아래 줄', name);
    assert.equal(await p.locator('.rd-r.mem').count(), count, name);
  }
  await shot(p, 'all-1363x800');

  // ── 막대 기준 · 읽는 속도
  for (const m of ['count', 'time', 'main', 'lines', 'answers', 'issues', 'must']) { await metric(m); assert.equal(await p.locator('.rd-bars.must i').count(), 108, m); }
  await p.getByLabel('1분에 읽는 글자 수').fill('250'); await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => localStorage.getItem('debut.tool.read')), '250');
  await settings(); await p.getByLabel('1분에 읽는 글자 수').fill('500'); await p.keyboard.press('Enter');
  await settings(); await p.getByRole('button', { name: '보기 설정 닫기' }).click();

  // ── 거르기(채널 · 멤버)는 다른 보기와 같은 것
  await month(2);
  await p.locator('.viewbar .fwrap button').first().click();
  await p.getByRole('group', { name: '종류' }).getByRole('button', { name: 'LINK', exact: true }).click();
  await p.getByRole('button', { name: '거르기 닫기' }).click();
  const filtered = await nums(2);
  assert.ok(filtered.must + filtered.cand < want.must[2] + want.cand[2]);
  assert.match(await p.locator('.rd-key .total').textContent(), /거른 결과/);
  await p.evaluate(() => { TOOL.ui.f.ch = ''; TOOL.ui.f.who = 'T01'; TOOL.show('이벤트'); });
  assert.equal(await p.locator('.rd-r.mem').count(), 1);
  await p.evaluate(() => { TOOL.ui.f.who = ''; TOOL.show('이벤트'); });

  // ── 여러 주 비교
  await month(1);
  await p.getByRole('button', { name: '여러 주 비교' }).click();
  await card(2).click(); await card(4).click({ modifiers: ['Shift'] });
  assert.equal(await p.locator('.rd-cmp tbody tr').count(), 4);
  assert.equal(await p.locator('.rd-cmp tr.all th').textContent(), '합계 3주');
  assert.equal(await p.evaluate(() => TOOL.ui.view), 'road');
  await shot(p, 'compare-1363x800');
  await p.getByRole('button', { name: '여러 주 비교' }).click();
  assert.equal(await p.locator('.rd-cmp').count(), 0);

  // ── 누르면 그 주 캘린더, 돌아오면 그대로
  await seg('아래 줄', '종류'); await seg('단위', '달로 접기'); await month(9);
  await card(9).click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.week]), ['week', 9]);
  await p.evaluate(() => TOOL.setView('road'));
  assert.ok(await card(9).evaluate((e) => e.classList.contains('now') && e.classList.contains('on')));
  assert.equal(await p.locator('.rd-bars.must i').count(), 27);
  assert.equal(await p.locator('.rd-r.mem').count(), 7);
  await seg('아래 줄', '멤버'); await seg('단위', '주마다');

  // ── 멤버 수치 · 목록으로 가기
  await settings(); await p.getByRole('button', { name: '멤버 수치 보기' }).click();
  assert.equal(await p.locator('.rd-pop tbody tr').count(), 4);
  await p.locator('.rd-pop tbody .rd-link').nth(1).click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.f.who]), ['list', 'T02']);
  await p.evaluate(() => { TOOL.ui.f.who = ''; TOOL.setView('road'); });
  await month(3);
  await p.locator('.rd-more').click();
  await p.locator('.rd-pop .rd-chip').first().click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.f.week, !!TOOL.ui.f.ch]), ['list', 3, true]);
  await p.evaluate(() => { TOOL.ui.f.ch = ''; TOOL.ui.f.week = ''; TOOL.setView('road'); });
  await p.locator('.rd-open').click();
  assert.deepEqual(await p.evaluate(() => [TOOL.ui.view, TOOL.ui.f.week]), ['list', 'none']);
  await c.close();

  // ── 가로 크기: 화면 넘침 없음, 누르는 자리 44px
  for (const [w, h] of [[568, 320], [667, 375], [720, 406], [844, 390], [932, 430], [1024, 768], [1280, 720], [1363, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
    const { c, p } = await open(w, h, null, w === 720 ? 2 : 1);
    const check = async (label) => {
      const got = await p.evaluate(() => {
        const s = document.querySelector('.rd-scroll'), bar = document.querySelector('.viewbar'), zoom = document.querySelector('.rd-zoom').getBoundingClientRect();
        const small = [...document.querySelectorAll('.rd button, .rd select, .viewbar button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map((e) => e.className || e.getAttribute('aria-label') || e.tagName);
        return { page: document.documentElement.scrollWidth - innerWidth, scroll: s.scrollWidth - s.clientWidth, bar: bar.scrollWidth - bar.clientWidth, cut: Math.max(0, Math.round(zoom.bottom - innerHeight)), small: [...new Set(small)] };
      });
      assert.deepEqual(got, { page: 0, scroll: 0, bar: 0, cut: 0, small: [] }, `${w}x${h} ${label}`);
    };
    for (const rows of ['멤버', '종류', '배치 유형']) { await p.getByRole('button', { name: '보기 설정', exact: true }).click(); await p.getByRole('group', { name: '아래 줄' }).getByRole('button', { name: rows, exact: true }).click(); await check(`${rows} 설정`); await p.getByRole('button', { name: '보기 설정 닫기' }).click(); await check(rows); }
    await p.getByRole('button', { name: '보기 설정', exact: true }).click(); await p.getByRole('group', { name: '아래 줄' }).getByRole('button', { name: '멤버', exact: true }).click(); await p.getByRole('button', { name: '보기 설정 닫기' }).click();
    // 720×406에서는 네 멤버 줄과 달 단추가 스크롤 없이 보인다
    if (w === 720) assert.ok(await p.evaluate(() => document.querySelector('.rd-months').getBoundingClientRect().bottom <= document.querySelector('.rd-info').getBoundingClientRect().top + 1));
    if (w === 720) await shot(p, 'all-720x406');
    await p.getByRole('button', { name: '보기 설정', exact: true }).click(); await p.getByRole('group', { name: '단위' }).getByRole('button', { name: '달로 접기' }).click(); await p.getByRole('button', { name: '보기 설정 닫기' }).click(); await check('달');
    await p.locator('.rd-more').click(); await check('자세히');
    if (w === 720) await shot(p, 'detail-720x406');
    await c.close();
  }

  // ── 속도: 2,707 · 5,000 · 10,000개
  for (const size of process.env.BIG ? [0, 5000, 10000] : [0, 5000]) {
    const seed = size ? { events: {}, days: {} } : null;
    for (let i = 0; i < size - want.total; i++) {
      seed.events['e.z' + i] = { title: '속도 ' + i, kind: '장면', who: ['T01'], cmds: [{ c: 'say', who: 'T01', text: '속도를 재는 글이에요.' }] };
      seed.days['e.z' + i] = { day: (i * 13) % 756, spot: 'night', map: '본편', lane: '1주', sub: '월', order: i };
    }
    const { c, p, load } = await open(1363, 800, seed, 1, 'week'); // 로드맵을 처음 여는 값을 잰다
    const ms = await p.evaluate(() => {
      const time = (fn) => { const t = performance.now(); fn(); document.body.offsetHeight; return Math.round(performance.now() - t); };
      const pick = (m) => () => { if (!document.querySelector('[aria-label="막대 기준"]')) document.querySelector('[data-at="view"]').click(); const s = document.querySelector('[aria-label="막대 기준"]'); s.value = m; s.dispatchEvent(new Event('change')); };
      return {
        n: TOOL.entries().length, 열기: time(() => TOOL.setView('road')), 읽는시간: time(pick('time')), 개수: time(pick('count')), 겹침: time(pick('issues')), 개수다시: time(pick('count')),
        거르기: time(() => { TOOL.ui.f.who = 'T01'; TOOL.show('이벤트'); }), 멤버수치: time(() => { TOOL.ui.f.who = ''; TOOL.show('이벤트'); document.querySelector('[data-at="members"]').click(); }),
      };
    });
    console.log(JSON.stringify({ 페이지열기: load, ...ms }));
    assert.ok(ms.n >= size);
    if (!size) assert.ok(ms.개수다시 < 200 && ms.거르기 < 400, JSON.stringify(ms));
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('로드맵 시험 통과');
} finally {
  await browser?.close(); server.close();
}
