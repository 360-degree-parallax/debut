// npm run build 후 Vite preview 주소를 인자로 전달한다.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const url = new URL('?dev&layoutProbe&seed=12345', process.argv[2] || 'http://localhost:4173/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [width, height] of [[667,375], [844,390], [1024,768], [1363,800]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(5000);
    await page.goto(url.href + (url.search ? '&' : '?') + 'edition=free'); // STORE까지 보려고 무료판(DEC-202)
    const dock = page.locator('.devdock > summary');
    await dock.click();
    await page.getByRole('button', {name:'빠른 시작(시험 멤버)'}).first().click();
    await dock.click();
    const compact = height <= 540;
    // 6탭 명세(UX 인계 02-shell): HOME LINK PULSE POST TEAM STORE, STORE가 마지막. 상단 스토어 입구는 없음
    const tabButtons = page.locator('.mtabs button');
    assert.equal(await tabButtons.count(), 6, width + ' 탭 수');
    assert.deepEqual((await tabButtons.allInnerTexts()).map((t) => t.split('\n')[0].trim()), ['HOME', 'LINK', 'PULSE', 'POST', 'TEAM', 'STORE'], width + ' 탭 순서');
    for (const tabBox of await tabButtons.all()) {
      const box = await tabBox.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width && box.width >= 44 && box.height >= 44, width + ' 탭 크기');
    }
    assert.equal(await page.locator('[data-home-shop]').count(), 0, width + ' 윗줄 스토어 중복');
    for (const [label, selector] of Object.entries({
      HOME: null, LINK: null, PULSE: null, POST: null,
      TEAM: '.pane-me .nb-tabs', STORE: null,
    })) {
      const key = width + ' ' + label;
      await page.locator('.mtabs button', { hasText:label }).click();
      await page.evaluate(() => document.fonts.ready);
      const panes = page.locator('main.tabbed .pane:visible');
      assert.equal(await panes.count(), 1, key);
      assert.equal(await page.locator('.pane-chat:visible').count(), Number(label === 'LINK'), key);
      const main = await page.locator('main.tabbed').boundingBox();
      const nav = await page.locator('.mtabs').boundingBox();
      assert.equal(main.width, width, key);
      assert.equal(main.y, ['LINK', 'TEAM', 'POST'].includes(label) ? 0 : compact ? 44 : 88, key); // LINK · TEAM · POST는 위 줄 없이 전체
      assert.ok(nav.y + nav.height <= height && nav.width === width, key);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight), key);
      if (selector) {
        const tabs = page.locator(selector + ' button:visible');
        assert.ok(await tabs.count(), key);
        for (const tab of await tabs.all()) {
          const box = await tab.boundingBox();
          assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width, key);
          if (!compact && label === 'POST') assert.equal(box.y, 140, key); // PULSE · TEAM · STORE는 자기 머리 줄을 씀(layout-check와 같음)
          if (await tab.isEnabled()) await tab.click({ trial:true });
        }
      }
      // STORE는 코스튬 상점(전체 화면, DEC-234)뿐 — 닫아야 다음 탭을 누를 수 있음
      if (label === 'STORE') await page.locator('.wr-back').click();
      if (label === 'LINK') {
        // DEC-198: 얼굴 카드 = 대화 목록, 오른쪽 줄에 사진첩 · 그 밖의 연락. 방 · 사진첩이 화면 안
        const inside = async (q) => {
          for (const el of await page.locator(q).all()) {
            const box = await el.boundingBox();
            if (box) assert.ok(box.x >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, key + ' ' + q);
          }
        };
        assert.ok(await page.locator('.lkx-facecard').count(), key + ' 얼굴 카드');
        await inside('.lkx-facecard, [data-lk-album]');
        await page.locator('.lkx-facecard:not([disabled])').first().click();
        await inside('.lkx-bar button, .lkx-gauges li, .lkx-answer-row .lk-chip');
        await page.locator('.lkx-back').click();
        await page.locator('[data-lk-album]').click();
        const gl = await page.locator('.gl').boundingBox();
        assert.ok(gl.x >= 0 && gl.x + gl.width <= width, key + ' 사진첩 폭');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), key + ' 사진첩 넘침');
        await page.locator('.lkx-back').click();
      }
    }
    console.log(width + '×' + height + ' OK');
    await page.close();
  }
} finally {
  await browser.close();
}
