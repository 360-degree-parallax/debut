// 데이터베이스 「지표」 · 「새 지표」: 잘못 막기, 만들기 전 저장 안 됨, 멤버 처음 값 고치기 · 되돌리기, 이벤트로 갔다 돌아오기, 옛 저장 읽기, 가로 화면 여러 크기.
// 실행(game/에서): node tests/event-tool-db.mjs [이미 만든 html]  (SHOT=폴더 를 주면 그림을 남김)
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
  const open = async (width, height, more = {}, saved) => {
    const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...more }), p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errors.push(`${width} ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${width} ${m.text()}`));
    if (saved) await c.addInitScript((x) => { if (!localStorage.getItem('debut.tool.2')) localStorage.setItem('debut.tool.2', x); }, saved);
    await p.goto(`http://127.0.0.1:${server.address().port}/events.html#v=week`); await p.waitForFunction(() => window.TOOL);
    const by = (name, role = 'button') => p.getByRole(role, { name, exact: true });
    return { c, p, by, mine: () => p.evaluate(() => TOOL.mine), shot: (name) => process.env.SHOT && p.screenshot({ path: `${process.env.SHOT}/db-${width}x${height}-${name}.png` }) };
  };
  const toStat = async (by) => { await by('데이터베이스').click(); await by('지표').click(); };

  {
    const { c, p, by, mine } = await open(1363, 800);
    await toStat(by);
    const panel = p.locator('.dbpanel'), starts = p.getByRole('group', { name: '멤버마다 처음 값' }), title = () => p.locator('.sname h2').textContent();
    assert.equal(await title(), '신뢰도');
    assert.match(await p.locator('.items button[data-id="rapport"]').textContent(), /조건 [\d,]+ · 변경 [\d,]+/);
    assert.match(await p.locator('.sum').textContent(), /값 변경 [\d,]+곳 \(이벤트 [\d,]+\).*발생 조건 [\d,]+개 \(이벤트 [\d,]+\)/);

    // 멤버 처음 값: 고치기 → 내 변경에 남고 → 되돌리면 빠진다
    const was = await starts.getByLabel('표승재 처음 값', { exact: true }).inputValue();
    for (const who of ['표승재', '진태건', '남도하', '안준희']) { await starts.getByLabel(`${who} 처음 값`, { exact: true }).fill('41'); await p.keyboard.press('Tab'); }
    assert.deepEqual(Object.values((await mine()).start).map((x) => x.rapport), [41, 41, 41, 41]);
    await starts.getByRole('button', { name: `표승재 처음 값 ${was}(으)로 되돌리기` }).click();
    assert.equal((await mine()).start.T01?.rapport, undefined);
    assert.equal(await starts.getByLabel('표승재 처음 값', { exact: true }).inputValue(), was);
    for (let i = 0; i < 5; i++) await p.keyboard.press('Control+z');
    assert.deepEqual(Object.values((await mine()).start).filter((x) => Object.keys(x).length), []);

    // 거르고 내려간 자리에서 줄을 누르면 그 이벤트의 그 줄, 뒤로 가면 그대로
    await p.getByLabel('멤버', { exact: true }).selectOption('T01');
    await p.getByLabel('배치 유형', { exact: true }).selectOption('free');
    assert.match(await p.locator('.col.see .colh').textContent(), /표승재에게 걸리는 것/);
    const row = p.locator('.col.see .dbuse').nth(6); await row.scrollIntoViewIfNeeded();
    const y = await p.locator('.detail').evaluate((d) => d.scrollTop);
    for (const back of ['browser', 'button']) {
      await p.locator('.col.see .dbuse').nth(6).click();
      await p.locator('.dbhit').waitFor();
      assert.match(await p.locator('.dbback').textContent(), /표승재 신뢰도로 돌아가기/);
      assert.ok(await p.locator('.dbback').isVisible());
      if (back === 'browser') await p.goBack(); else await p.locator('.dbback').click();
      await p.locator('.sname h2').waitFor();
      assert.equal(await title(), '신뢰도');
      assert.equal(await p.getByLabel('멤버', { exact: true }).inputValue(), 'T01');
      assert.equal(await p.getByLabel('배치 유형', { exact: true }).inputValue(), 'free');
      assert.equal(await p.locator('.detail').evaluate((d) => d.scrollTop), y, back);
    }
    await p.locator('.col.up .dbans').first().click(); await p.locator('.dbhit').waitFor(); await p.goBack(); await p.locator('.sname h2').waitFor();
    await p.getByLabel('배치 유형', { exact: true }).selectOption('');

    // 새 지표: 잘못은 그 칸 바로 아래, 만들기는 막힘, 만들기 전에는 아무것도 안 남는다
    const under = async (key) => (await panel.locator(`.err[data-for="${key}"]`).textContent());
    const had = await p.locator('.items button[data-id^="v."]').count();
    await by('새 지표').click();
    assert.ok(await by('만들기').isDisabled());
    await by('이름', 'textbox').fill('신뢰도'); assert.match(await under('name'), /이미 있어요/);
    await by('이름', 'textbox').fill(''); assert.match(await under('name'), /이름을 적어/);
    await by('이름', 'textbox').fill('녹음 감각');
    await by('가장 작은 값', 'spinbutton').fill('50'); await by('가장 큰 값', 'spinbutton').fill('10'); assert.equal(await under('min'), '가장 큰 값보다 커요');
    await by('가장 작은 값', 'spinbutton').fill('0'); await by('가장 큰 값', 'spinbutton').fill('100'); await by('처음 값', 'spinbutton').fill('120'); assert.equal(await under('init'), '0~100 안으로');
    await by('처음 값', 'spinbutton').fill('30');
    await by('멤버마다').click();
    await panel.getByLabel('남도하 처음 값', { exact: true }).fill('-1'); assert.equal(await under('T03'), '0~100 안으로'); assert.ok(await by('만들기').isDisabled());
    await panel.getByLabel('남도하 처음 값', { exact: true }).fill('55');
    await by('설명', 'textbox').fill('녹음실에서 쌓는 감각'); await panel.getByLabel('분류').selectOption('퍼포먼스');
    assert.deepEqual([(await mine()).stats, await p.locator('.items button[data-id^="v."]').count()], [{}, had]);
    await by('만들기').click();
    const [id, made] = Object.entries((await mine()).stats)[0];
    assert.deepEqual(made, { name: '녹음 감각', who: 'member', type: 'num', init: 30, min: 0, max: 100, desc: '녹음실에서 쌓는 감각', group: '퍼포먼스' });
    assert.equal((await mine()).start.T03[id], 55);
    assert.equal(await title(), '녹음 감각');
    assert.equal(await p.locator('.items button.on').getAttribute('data-id'), id);
    assert.match(await panel.textContent(), /지표를 만들었어요.*조건 만들기.*선택지 효과 추가.*비슷한 지표 복제/);

    // 바로 조건에 쓴다 → 쓰는 곳이 보이고 지우기는 막힌다
    await panel.getByRole('button', { name: /조건 만들기/ }).click();
    const [ev, e] = Object.entries((await mine()).events)[0];
    assert.equal(e.cond.stat, id);
    await p.evaluate((x) => TOOL.openItem('지표', x), id);
    assert.match(await p.locator('.sum').textContent(), /발생 조건 1개 \(이벤트 1\)/);
    assert.equal(await p.locator('.col.see .dbuse').getAttribute('data-id'), ev);
    await by('지우기').click(); assert.match(await p.locator('.toast').textContent(), /새 이벤트.*쓰고 있어요/);
    await by('고치기').click(); await by('이름', 'textbox').fill('모니터 감각'); await by('저장').click();
    assert.equal((await mine()).stats[id].name, '모니터 감각');
    await p.evaluate((x) => TOOL.openItem('이벤트', x), ev); await by('이벤트 지우기').click();
    await p.evaluate((x) => TOOL.openItem('지표', x), id); await by('지우기').click();
    assert.equal((await mine()).stats[id], undefined);
    await c.close();
  }

  // 설명 · 분류가 없는 옛 저장
  {
    const old = JSON.stringify({ stats: { 'v.old': { name: '녹음 결과', who: 'member', type: 'num', init: 4, min: 0, max: 9 } }, start: { T02: { 'v.old': 7 } } });
    const { c, p, by } = await open(1363, 800, {}, old);
    await toStat(by); await p.getByRole('button', { name: /^직접 만든 것 [1-9]/ }).click(); await p.locator('.items button[data-id="v.old"]').click();
    assert.equal(await p.getByLabel('진태건 처음 값', { exact: true }).inputValue(), '7');
    assert.equal(await p.getByLabel('표승재 처음 값', { exact: true }).inputValue(), '4');
    await by('고치기').click(); assert.equal(await p.locator('.dbpanel').getByLabel('분류').inputValue(), '');
    await c.close();
  }

  // 가로 화면 여러 크기: 옆으로 밀리거나 넘치지 않고, 누르는 자리는 44px
  for (const [w, h] of [[568, 320], [720, 406], [844, 390], [1024, 768], [1363, 800], [1920, 1080]]) {
    const { c, p, by, shot } = await open(w, h, { hasTouch: true });
    const look = async (name) => {
      await shot(name);
      const bad = await p.evaluate(() => {
        const out = document.documentElement.scrollWidth > innerWidth ? ['화면이 옆으로 밀림'] : [];
        for (const box of document.querySelectorAll('.dbtabs,.db .list,.db .detail,.dbpanel')) {
          const b = box.getBoundingClientRect(); if (!b.width) continue;
          for (const x of box.querySelectorAll('*')) { const r = x.getBoundingClientRect(); if (r.width && !x.closest('.tip') && (r.right > b.right + 1 || r.left < b.left - 1)) out.push(`넘침 ${x.className || x.tagName} ${x.textContent.slice(0, 20)}`); }
        }
        for (const x of document.querySelectorAll('.dbtabs button,.db button,.db select,.db input')) {
          const r = x.getBoundingClientRect(); if (!r.width || x.closest('.seg')) continue;
          if (r.height < 43.5) out.push(`작은 단추 ${x.ariaLabel ?? x.textContent} ${r.height}`);
        }
        for (const x of document.querySelectorAll('.db .seg')) { const r = x.getBoundingClientRect(); if (r.width && r.height < 43.5) out.push(`작은 고르기 ${x.textContent} ${r.height}`); }
        return out.slice(0, 6);
      });
      assert.deepEqual(bad, [], `${w}x${h} ${name}`);
    };
    await toStat(by);
    await look('list');
    if (w < 1000) await p.locator('.items button[data-id="rapport"]').click();
    await look('detail');
    await p.getByLabel('멤버', { exact: true }).selectOption('T01'); await look('filtered');
    await p.locator('.col.see .dbuse').first().click(); await p.locator('.dbhit').waitFor();
    assert.ok(await p.locator('.dbback').isVisible(), `${w} 돌아가기`);
    await p.locator('.dbback').click();
    await by('새 지표').click(); await by('멤버마다').click(); await by('이름', 'textbox').fill('신뢰도'); await look('new');
    await by('이름', 'textbox').fill('크기 확인'); await by('만들기').click(); await look('done');
    await by('닫기', 'button').last().click();
    await by('고치기').click(); await look('edit'); await by('취소').click();
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('ok event-tool-db');
} finally {
  await browser?.close(); server.close();
}
