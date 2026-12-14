// Run against build-play with node tests/day1-mobile.mjs http://localhost:5311/play/
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium} = createRequire(import.meta.url)('playwright');
const {scenes} = JSON.parse(readFileSync(new URL('../data/tutorial-scenes.json', import.meta.url)));
const lines = [];
function collect(item) {
  if (!item || typeof item !== 'object') return;
  if (item.text) lines.push(item.text.replaceAll('{이름}', '가나다라마바사아자차카타').replaceAll('{그룹}', '일신기획'));
  Object.values(item).forEach(collect);
}
scenes.filter(s => s.id.startsWith('d1.') && !['d1.dm','d1.group'].includes(s.id)).forEach(collect);
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto(process.argv[2]);
  await page.fill('#hire-name','시연');
  await page.getByText('여성',{exact:true}).click();
  await page.click('.start-go');
  await page.waitForSelector('.sl-reading');
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of [[320,568],[375,667],[390,740],[390,844],[430,932]]) {
    await page.setViewportSize({width,height});
    const failures = await page.evaluate(texts => {
      const read = document.querySelector('.sl-reading');
      const body = read.querySelector('.sl-text');
      const saved = body.textContent;
      const failed = texts.filter(text => {
        body.textContent = text;
        const box = read.getBoundingClientRect();
        return read.scrollHeight > read.clientHeight + 1 || read.scrollWidth > read.clientWidth + 1 ||
          box.top < document.querySelector('.sl-bar').getBoundingClientRect().bottom ||
          box.bottom > document.querySelector('.sl-leaf').getBoundingClientRect().top;
      });
      body.textContent = saved;
      return failed.length;
    }, lines);
    console.log(width,height,failures, '/', lines.length);
    assert.equal(failures,0);
  }
  await page.click('.sl-controls .vn-skip');
  assert.equal(await page.locator('.sl-controls button').count(),4);
  assert.ok(await page.locator('.sl-controls [aria-pressed]').isDisabled());
  const buttons = page.locator('.sl-controls button');
  const positions = () => buttons.evaluateAll(items => items.map(el => el.getBoundingClientRect().x));
  const start = await positions();
  for (let i = 0; i < 15; i++) {
    await page.locator('.vn-end, .vn-chwrap .choice, .vn-skip:enabled, .vn-chwrap input').first().waitFor({timeout:5000});
    if (await page.locator('.vn-chwrap input').count()) break;
    assert.deepEqual(await positions(), start);
    await page.locator('.vn-end, .vn-chwrap .choice, .vn-skip:enabled').first().click();
  }
  await page.fill('[data-scene="d1.name"] input', '일신', {timeout:3000});
  assert.deepEqual(await positions(), start);
  assert.ok(await page.locator('.sl-controls [aria-pressed="false"]').isDisabled());
} finally { await browser.close(); }
