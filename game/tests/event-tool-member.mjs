// 데이터베이스 「멤버」: 고칠 수 없는 정보는 없음, 처음 값 고치기(저장 전 미리보기 · 저장 · 되돌리기 · 범위), 이어진 이벤트로 갔다 오기, 가로 화면 여러 크기.
// 실행(game/에서): node tests/event-tool-member.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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
  file && path !== '/' ? r.writeHead(200, { 'content-type': TYPE[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)) : r.writeHead(204).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (width, height, saved) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage();
    if (saved) await c.addInitScript((x) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', x); }, saved);
    p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    await p.goto(`http://127.0.0.1:${server.address().port}/events.html#v=week`); await p.waitForFunction(() => window.TOOL);
    await p.evaluate(() => TOOL.openItem('멤버', 'T01'));
    const by = (name, role = 'button') => p.getByRole(role, { name, exact: true });
    return { c, p, by, mine: () => p.evaluate(() => TOOL.mine), shot: (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/member-${width}x${height}-${name}.png` }) };
  };
  {
    const { c, p, by, mine } = await open(1363, 800);
    assert.equal(await p.locator('.mbhead h2').textContent(), '표승재');
    // 고칠 수 없는 프로필 · 바이블 글 · 경력 · 레벨은 화면에도 자료에도 없다. 처음 여는 보기는 고치는 칸이 있는 쪽
    const none = async () => { assert.equal(await by('설정').count(), 0); assert.ok(!/맞벌이|태건에게|캐릭터 바이블|경력 보정|계약금|멤버 레벨|cm/.test(await p.locator('.db.mbx').textContent())); };
    await none(); assert.ok(await p.locator('.mbscroll input').count() > 10, '처음 값 칸');
    assert.deepEqual(await p.evaluate(() => TOOL.DATA.members.flatMap((m) => Object.keys(m.about))), ['art', 'art', 'art', 'art']);
    // 첫 팀이 아닌 사람은 관계만
    await p.evaluate(() => TOOL.openItem('멤버', 'T04')); await none(); assert.equal(await by('이벤트와 이어진 값').count(), 0); assert.ok(await p.locator('.rel').isVisible());
    await p.evaluate(() => TOOL.openItem('멤버', 'T01'));
    // 그림은 고른 것 하나만 부른다
    assert.equal(await p.locator('.mbart img').count(), 1);
    // 옛 집 옷 그림은 지웠다: 단추가 없고 처음 옷이 보인다
    assert.equal(await p.getByRole('button', { name: /집 옷/ }).count(), 0);
    assert.match(await p.locator('.mbstand').getAttribute('src'), /member\/T01-base-A0/);
    await p.locator('.mbrow[data-stat="rapport"] .mbname').click();
    assert.equal(await p.locator('.mbrow.on').getAttribute('data-stat'), 'rapport');
    assert.ok(await p.locator('.mbrow.on .mbuse').count() > 1);
    // 이벤트 하나만 쓰는 원래 수치는 칸, 함께 쓰는 값은 누르면 까닭
    assert.ok(await p.locator('.mbopen input').count() > 0, '홀로 쓰는 값은 고친다');
    const seats = await p.evaluate(() => { const n = new Map(); for (const [k, l] of Object.entries(TOOL.DATA.src)) for (const x of l) if (x) (n.get(x.id) ?? n.set(x.id, new Set()).get(x.id)).add(k.split('|')[0]); return [...n].filter(([id, s]) => s.size > 1 && id.startsWith('incidents')).length; });
    assert.ok(seats > 0, '함께 쓰는 자리가 있다');
    // 고치면 목록 · 지표 · 멤버 · 이벤트가 같은 값, 되돌리면 모두 원래 값
    const sources = p.locator('.mbuse .mbamt[data-origin="source"] input[aria-label$="바뀌는 양"]');
    while (!await sources.count() && await p.locator('.mbmore').count()) await p.locator('.mbmore').first().click();
    const box = sources.first(), old = await box.inputValue(), label = await box.getAttribute('aria-label');
    await box.fill(String(+old === 1 ? 2 : 1)); await p.keyboard.press('Tab');
    const patch = await mine(); assert.equal(Object.keys(patch.patch).length, 1, '자료 칸 하나');
    const same = await p.evaluate(() => { const [seat] = Object.keys(TOOL.mine.patch), [key, l] = Object.entries(TOOL.DATA.src).find(([, l]) => l.some((s) => s?.id === seat)), [id, beat, ans, i] = key.split('|');
      const o = TOOL.EV.get(id).pages.find((x) => x.id === beat).list.flatMap((c) => c.opts ?? []).find((x) => x.id === ans); return { id, text: o.fx[i], n: TOOL.DATA.vals[o.fx[i]].map((x) => x.n) }; });
    assert.ok(same.n.includes(+old === 1 ? 2 : 1), JSON.stringify(same));
    assert.equal(await p.getByLabel(label, { exact: true }).first().inputValue(), String(+old === 1 ? 2 : 1));
    await p.evaluate((id) => TOOL.openItem('이벤트', id), same.id);
    assert.ok((await p.locator('body').textContent()).includes(same.text), '이벤트 화면도 같은 값');
    await p.evaluate(() => TOOL.undo()); assert.deepEqual((await mine()).patch, {});
    assert.ok(!(await p.evaluate((x) => TOOL.EV.get(x.id).pages.flatMap((q) => q.list).flatMap((c) => c.opts ?? []).flatMap((o) => o.fx ?? []), same)).includes(same.text) || +old === same.n[0]);
    await p.evaluate(() => TOOL.openItem('멤버', 'T01')); if (!await p.locator('.mbrow.on').count()) await p.locator('.mbrow[data-stat="rapport"] .mbname').click();
    assert.match(await p.locator('.mbopen .mbgo small').first().textContent(), /\d+주|주 없음/);
    await p.locator('.mbopen .mbfix').first().click(); assert.match(await p.locator('.toast').textContent(), /못 고쳐요|고쳐요/);
    for (const col of await p.locator('.mbrow.on .mbopen > div').all()) { const ids = await col.locator('.mbuse').evaluateAll((l) => l.map((e) => e.dataset.id)); assert.equal(new Set(ids).size, ids.length, '이벤트 이름은 한 번만'); }
    // 처음 값: 저장 전에는 내 변경에 없고, 범위를 넘으면 끝값
    const input = by('표승재 신뢰도 처음 값', 'spinbutton'), was = await input.inputValue();
    await input.fill('999'); await p.keyboard.press('Tab');
    assert.equal(await input.inputValue(), '100');
    assert.match(await p.locator('.mbpre').textContent(), /새로 열리는 이벤트 \d+ · 막히는 이벤트 0.*하던 저장은 그대로/s);
    assert.deepEqual((await mine()).start, {});
    await by('그만두기').click(); assert.equal(await input.inputValue(), was);
    await by('표승재 신뢰도 처음 값 1 올리기').click(); await by('저장').click();
    assert.equal((await mine()).start.T01.rapport, +was + 1);
    // 지표 화면에서 같은 값
    await by('지표에서 모두 보기').click();
    assert.equal(await p.getByRole('group', { name: '멤버마다 처음 값' }).getByLabel('표승재 처음 값', { exact: true }).inputValue(), String(+was + 1));
    assert.equal(await p.getByLabel('멤버', { exact: true }).inputValue(), 'T01');
    await p.evaluate(() => TOOL.undo()); assert.deepEqual((await mine()).start, {});
    // 이벤트로 갔다 돌아오면 보던 자리 그대로
    await p.evaluate(() => TOOL.openItem('멤버', 'T01')); await by('이벤트와 이어진 값').click();
    const row = p.locator('.mbrow.on .mbgo').nth(6); await row.scrollIntoViewIfNeeded();
    const top = await p.locator('.mbscroll').evaluate((e) => e.scrollTop);
    await row.click(); await by('표승재로 돌아가기').click();
    assert.equal(await p.locator('.mbrow.on').getAttribute('data-stat'), 'rapport');
    assert.ok(Math.abs((await p.locator('.mbscroll').evaluate((e) => e.scrollTop)) - top) < 3);
    // 「이벤트 n」 = 그 멤버로 거른 목록의 수
    const n = (await p.locator('.mbfoot .btn.main').textContent()).replace(/\D/g, '');
    await p.locator('.mbfoot .btn.main').click();
    assert.equal((await p.locator('.db.ev .lhead h2 small').textContent()).split(' ')[0].replace(/,/g, ''), n);
    await c.close();
  }
  // 툴에서 답에 더한 수치: 여기서 고치면 내 변경 · 지표 화면에 같게, 범위 밖은 막고, 되돌리기
  {
    const probe = await open(1363, 800);
    const at = await probe.p.evaluate(() => { for (const v of TOOL.EV.values()) if (!v.own && !v.old && v.id.startsWith('LINK/')) for (const pg of v.pages) for (const c of pg.list) for (const o of c.opts ?? []) if (o.id !== 'line') return { key: `${v.id}#${pg.id}`, id: v.id, ans: o.id }; });
    await probe.c.close();
    const { c, p, by, mine } = await open(1363, 800, JSON.stringify({ marks: { [at.key]: { fx: { [at.ans]: [{ c: 'set', stat: 'rapport', who: 'T01', op: '+', a: 19 }] } } } }));
    await by('이벤트와 이어진 값').click(); await p.locator('.mbrow[data-stat="rapport"] .mbname').click();
    while (!(await p.locator(`.mbuse[data-id="${at.id}"] .mbamt input`).count()) && (await p.locator('.mbmore').count())) await p.locator('.mbmore').last().click();
    // 원래 수치 칸도 함께 있으니, 이 이벤트에서 더한 값 19인 칸 하나를 집는다
    const box = p.locator(`.mbuse[data-id="${at.id}"] .mbamt input`), nth = (await box.evaluateAll((l) => l.map((e) => e.value))).indexOf('19');
    assert.ok(nth >= 0, '더한 값의 칸');
    const input = box.nth(nth), now = async () => (await mine()).marks[at.key].fx[at.ans][0];
    assert.equal(await input.inputValue(), '19');
    await input.fill('50'); await p.keyboard.press('Tab');
    assert.equal((await now()).a, 19, '범위 밖은 막는다'); assert.match(await p.locator('.toast').textContent(), /20까지/);
    await input.fill('-4'); await p.keyboard.press('Tab');
    assert.deepEqual([(await now()).op, (await now()).a], ['-', 4]);
    assert.equal(await input.inputValue(), '-4');
    await by('지표에서 모두 보기').click();
    assert.match(await p.locator(`.col.up .grp[data-id="${at.id}"]`).textContent(), /−4/);
    await p.evaluate(() => TOOL.undo()); assert.equal((await now()).a, 19);
    await c.close();
  }
  for (const [w, h] of [[568, 320], [720, 406], [844, 390], [1024, 768], [1363, 800], [1920, 1080]]) {
    const { c, p, by, shot } = await open(w, h);
    for (const view of ['이벤트와 이어진 값']) {
      await by(view).click();
      await p.locator('.mbrow[data-stat="rapport"] .mbname').click();
      const bad = await p.evaluate(() => ({
        small: [...document.querySelectorAll('.db.mbx button, .db.mbx input, .dbtabs button, .db.mbx summary')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.slice(0, 12), r.width, r.height, r.right]; }).filter((x) => x[1] < 43.5 || x[2] < 43.5 || x[3] > innerWidth + 1),
        over: [...document.querySelectorAll('.db.mbx, .mbscroll, .mbfoot, .mbhead, .dbtabs, .mbmain')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className),
      }));
      assert.deepEqual(bad, { small: [], over: [] }, `${w}x${h} ${view}`);
      await shot(view);
    }
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('멤버 화면 시험 통과');
} finally {
  await browser?.close(); server.close();
}
