import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', {
  paths: [process.cwd(), execSync('npm root -g').toString().trim() + '/..'],
}));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const [width,height] of [[390,844],[320,568],[375,667],[430,932],[768,1024],[844,390]]) {
    const page = await browser.newPage({ viewport:{width,height}, hasTouch:true, isMobile:true });
    if (width === 390) {
      await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}));
    }
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', err=>errors.push(err.message));
    await page.goto(new URL('?dev&seed=12345',process.argv[2]).href);
    const game = page.frameLocator('iframe[title=DEBUT]');
    const input = game.locator('#hire-name');
    await input.waitFor();
    const check = async () => {
      await page.waitForFunction(()=> {
        const el = document.querySelector('iframe');
        if (!el) return false;
        const r=el.getBoundingClientRect();
        return Math.abs(r.width-innerWidth)<2 && Math.abs(r.height-innerHeight)<2;
      });
      assert.ok(await input.evaluate(el=>{
        const title=document.querySelector('.hire-mark').getBoundingClientRect();
        return innerWidth>innerHeight && title.right < el.getBoundingClientRect().left &&
          document.querySelector('.start-go').getBoundingClientRect().bottom <= innerHeight+1;
      }));
    };
    await check();
    await input.tap();
    await page.keyboard.type('Test');
    await game.locator('.pro-gender button').first().tap();
    await page.setViewportSize({width:height,height:width});
    await check();
    assert.equal(await input.inputValue(),'Test');
    await game.locator('.start-go').tap();
    await game.getByPlaceholder('그룹 이름').waitFor();
    await input.fill('여름소년');
    await game.locator('.start-go').tap();
    await game.locator('.photo-home').waitFor();
    await game.locator('.ph-switch').tap();
    await game.locator('.ph-cast').waitFor();
    assert.equal(await game.locator('.ph-cast button').count(),4);
    await game.locator('[data-home-weekly]').tap();
    await game.locator('.wa-grid').waitFor();
    await page.setViewportSize({width,height});
    await game.locator('.devdock > summary').tap();
    await game.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().tap();
    await game.locator('.devdock > summary').tap();
    await game.locator('.mtabs button').first().waitFor();
    for (const tab of ['HOME','LINK','PULSE','POST','TEAM','STORE']) {
      await game.locator('.mtabs button',{hasText:tab}).tap();
      await game.locator('main.tabbed .pane:visible').first().waitFor();
      assert.ok(await game.locator('main.tabbed').evaluate(el=>innerWidth>innerHeight && Math.abs(el.getBoundingClientRect().width-innerWidth)<1));
    }
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' OK');
    await page.close();
  }
} finally { await browser.close(); }
