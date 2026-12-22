// npm run build 후 Vite preview 주소를 인자로 전달한다.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const url = new URL('?dev&seed=12345', process.argv[2] || 'http://localhost:4173/');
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
      HOME: null, LINK: '.lk-tabs', PULSE: '.pu-subtabs', POST: '.po-filters',
      TEAM: '.tm .nb-tabs', STORE: '.store146 nav .sh-sec', 수첩: '.pane-note .nb-tabs',
    })) {
      const key = width + ' ' + label;
      if (label === '수첩') await page.locator('[data-home-note]').click();
      else await page.locator('.mtabs button', { hasText:label }).click();
      await page.evaluate(() => document.fonts.ready);
      const panes = page.locator('main.tabbed .pane:visible');
      assert.equal(await panes.count(), 1, key);
      assert.equal(await page.locator('.pane-chat:visible').count(), Number(label === 'LINK'), key);
      const main = await page.locator('main.tabbed').boundingBox();
      const nav = await page.locator('.mtabs').boundingBox();
      assert.equal(main.width, width, key);
      assert.equal(main.y, compact ? 44 : 88, key);
      assert.ok(nav.y + nav.height <= height && nav.width === width, key);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight), key);
      if (selector) {
        const tabs = page.locator(selector + ' button:visible');
        assert.ok(await tabs.count(), key);
        for (const tab of await tabs.all()) {
          const box = await tab.boundingBox();
          assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width, key);
          if (!compact && label !== '수첩' && label !== 'STORE') assert.equal(box.y, 140, key);
          if (await tab.isEnabled()) await tab.click({ trial:true });
        }
      }
      if (label === 'LINK') {
        // 탭 순서는 친구 / 대화 / 사진첩(새 연락은 대화 탭 안의 묶음)
        assert.deepEqual(await page.locator('.lk-tabs button').evaluateAll((b) => b.map((x) => x.dataset.lkTab)), ['friends', 'chats', 'gallery'], key);
        await page.locator('[data-lk-tab=chats]').click();
        if (compact) {
          const list = await page.locator('.lk-listpane, .lk-list').first().boundingBox();
          assert.ok(list.height >= 200, key);
        }
        // 가로 화면(폭 600 이상)에서는 목록 38% · 상세 62% 두 열, 사진첩은 서비스 전체 폭
        const wide = await page.evaluate(() => matchMedia('(min-width: 600px) and (orientation: landscape)').matches);
        assert.equal(await page.locator('.lk-split').count(), Number(wide), key + ' 두 열');
        if (wide) {
          const [l, r] = await page.evaluate(() => ['.lk-listpane', '.lk-detail'].map((q) => document.querySelector(q).getBoundingClientRect().width));
          assert.ok(Math.abs(l / (l + r) - 0.38) < 0.02, key + ' 38%');
        }
        await page.locator('[data-lk-tab=gallery]').click();
        assert.equal(await page.locator('.lk-split').count(), 0, key + ' 사진첩은 두 열 아님');
        const gl = await page.locator('.gl').boundingBox();
        assert.ok(gl.x >= 0 && gl.x + gl.width <= width, key + ' 사진첩 폭');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), key + ' 사진첩 넘침');
        await page.locator('[data-lk-tab=friends]').click();
      }
    }
    console.log(width + '×' + height + ' OK');
    await page.close();
  }
} finally {
  await browser.close();
}
