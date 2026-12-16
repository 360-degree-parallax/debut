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
    await page.goto(url.href);
    const dock = page.locator('.devdock > summary');
    await dock.click();
    await page.getByRole('button', {name:'빠른 시작(시험 멤버)'}).first().click();
    await dock.click();
    const compact = height <= 540;
    for (const [label, selector] of Object.entries({
      HOME: null, LINK: '.lk-tabs', PULSE: '.pu-subtabs', POST: '.po-filters',
      TEAM: '.tm .nb-tabs', 수첩: '.pane-note .nb-tabs',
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
          if (!compact && label !== '수첩') assert.equal(box.y, 140, key);
          if (await tab.isEnabled()) await tab.click({ trial:true });
        }
      }
      if (compact && label === 'LINK') {
        const list = await page.locator('.lk-list').boundingBox();
        assert.ok(list.height >= 200, key);
      }
    }
    console.log(width + '×' + height + ' OK');
    await page.close();
  }
} finally {
  await browser.close();
}
