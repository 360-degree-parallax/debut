// 글 검수 실화면 검사. 가로 전용.
// 실행(game/에서): node tests/word-review-screen.mjs [720x406,667x375,...]  (크기를 나눠 동시에 돌려도 됨)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'vite';
import { start } from './word-review-save.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'] }));
const sizes = (process.argv[2] || '720x406,667x375,844x390,932x430,1024x768,1363x800').split(',').map((s) => s.split('x').map(Number));
const server = await createServer({ server: { host: '127.0.0.1', port: 5300 + (process.pid % 500), strictPort: false }, logLevel: 'error' });
await server.listen();
const url = new URL('?dev&layoutProbe&freeze&seed=12345', server.resolvedUrls.local[0]).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [width, height] of sizes) {
    const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(20000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const at = (name) => `${width}x${height} ${name}`;
    const tab = (name) => p.locator('.mtabs button').filter({ hasText: name }).click();
    // 가로 넘침 0, 보이는 단추는 화면 안 · 서로 겹치지 않음
    const fits = async (name, root, buttons) => {
      const bad = await p.evaluate(({ root, buttons }) => {
        const out = [];
        const el = document.querySelector(root);
        if (!el) return ['없음 ' + root];
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push('가로 넘침 ' + document.documentElement.scrollWidth);
        const list = [...el.querySelectorAll(buttons)].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden')
          .map((b) => ({ t: (b.textContent || b.getAttribute('aria-label') || '').slice(0, 16), r: b.getBoundingClientRect() }));
        for (const { t, r } of list) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push('화면 밖 ' + t);
        list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
          const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (x > 2 && y > 2) out.push(`겹침 ${a.t} / ${b.t}`);
        }));
        return out;
      }, { root, buttons });
      assert.deepEqual(bad, [], at(name));
    };
    const openReview = async (item, who) => {
      await start(p, url, { item, who });
      await tab('PULSE');
      await p.locator('button:visible').filter({ hasText: '보러 가기' }).first().click();
      await p.locator('.wr.rc').waitFor();
    };
    const review = () => fits('글 검수', '.wr.rc', '.rc-top button, .rc-foot button');
    // 글과 안내는 메모 위에서 끝나고, 메모는 양쪽 단추를 덮지 않고, 메모 글은 화면 안에서 다 보임
    const clear = async () => {
      const bad = await p.evaluate(() => {
        const all = (q) => [...document.querySelectorAll(q)].map((e) => e.getBoundingClientRect());
        const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
        const cards = all('.rc-card'), out = [];
        for (const t of all('.rc-text, .rc-say:not(.rc-sr)')) if (cards.some((c) => hit(c, t))) out.push('글과 메모');
        for (const f of all('.rc-foot button')) if (cards.some((c) => hit(c, f))) out.push('메모와 단추');
        const boxes = [...document.querySelectorAll('.rc-card')];
        if (boxes.some((c) => { const b = c.getBoundingClientRect(); return b.top < 0 || b.left < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1; })) out.push('메모 카드가 화면 밖');
        if (boxes.some((c) => c.querySelector('.rc-memo').offsetTop + c.querySelector('.rc-memo').offsetHeight > c.clientHeight + 1)) out.push('메모 글이 카드에서 잘림');
        for (const f of all('.rc-foot button')) if (f.height < 43.5) out.push('낮은 단추');
        return out;
      });
      assert.deepEqual(bad, [], at('글 검수 자리'));
    };
    const fixBy = async (how) => {
      const cards = p.locator('.rc-card'), phrases = p.locator('[data-phrase]');
      for (let c = 0; c < await cards.count(); c++) for (let i = 0; i < await phrases.count(); i++) {
        if (how === 'tap') { await cards.nth(c).click(); await phrases.nth(i).click(); }
        else {
          const a = await cards.nth(c).boundingBox(), b = await phrases.nth(i).boundingBox();
          await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down();
          await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 }); await p.mouse.up();
        }
        await p.waitForTimeout(30);
        if (await p.locator('.rc-fixed').count()) return;
      }
      assert.fail(at(how + ' 로 고치지 못함'));
    };
    const task = () => p.evaluate(() => { const t = JSON.parse(localStorage.getItem('debut-save')); const all = JSON.stringify(t); return { chosen: all.match(/"uid":"draft:d7:T03"[^{}]*"chosen":"?(\w+)/)?.[1], held: all.includes('"heldReview"') }; });

    const foot = () => p.locator('.rc-foot button').allInnerTexts();
    await openReview('secret');
    assert.equal(await p.locator('.rc-title').innerText(), '올리기 전에 확인');
    assert.deepEqual(await foot(), ['보류', '안 올리기', '올리기']);
    await review(); await clear();
    // 비공개 사진은 그대로 못 올리고 이유가 나옴
    await p.locator('.rc-ok').dispatchEvent('click');
    assert.equal(await p.locator('.rc-say:not(.rc-sr)').innerText(), '비공개 사진이 있어서 그대로는 올릴 수 없어요.');
    await clear();
    await fixBy('tap'); await review();
    await p.locator('.rc-cta').click();
    await p.locator('.rr').waitFor();

    await openReview('secret');
    await fixBy('drag');
    await p.locator('.rc-cta').click();
    await p.locator('.rr').waitFor();

    await openReview('plain');
    assert.deepEqual(await p.locator('.rc-foot button').allInnerTexts(), ['보류', '안 올리기', '그대로 올리기']);
    await review(); await clear();
    await p.locator('.rc-block').click();
    await p.locator('.wr.rc').waitFor({ state: 'detached' });

    await openReview('plain');
    await p.locator('.rc-hold').click();
    await p.locator('.wr.rc').waitFor({ state: 'detached' });

    // 고칠 것이 없는 글(24번): 메모를 대어 봐도 다음 구절을 찾으라고 하지 않고 그대로 올릴 수 있음. 문제 있는 글과 처음 화면이 같음
    await openReview(24);
    assert.deepEqual(await foot(), ['보류', '안 올리기', '그대로 올리기']);
    assert.equal(await p.locator('.rc-say:not(.rc-sr)').count(), 0);
    await p.locator('.rc-card').first().click();
    await p.locator('[data-phrase]').first().click();
    assert.equal(await p.locator('.rc-say:not(.rc-sr)').innerText(), '이 메모와는 어긋나지 않아요.');
    await clear();
    await p.locator('.rc-ok').click();
    await p.locator('.wr.rc').waitFor({ state: 'detached' });

    assert.deepEqual(errors, [], at('페이지 오류'));
    await p.close();
    console.log('ok', at(''));
  }
} finally {
  await browser.close();
  await server.close();
}
