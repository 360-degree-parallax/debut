// npm run dev 실행 후 node tests/ui-kit.browser.mjs http://localhost:5173/design-system.html
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  try { return require('playwright'); }
  catch { return require(execFileSync('npm', ['root','-g'], {encoding:'utf8'}).trim()+'/playwright'); }
}
const {chromium} = loadPlaywright();
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
const url = process.argv[2] || 'http://localhost:5173/design-system.html';
try {
  for (const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,800]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width<768});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto(url);
    await page.waitForSelector('h1');
    await page.evaluate(()=>document.fonts.ready);
    const button = name=>page.getByRole('button',{name,exact:true});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('button,input,summary')]
      .filter(el=>Math.min(el.offsetWidth,el.offsetHeight)<44).map(el=>el.outerHTML.slice(0,120))),[]);
    await button('일정 확인').click();
    const modal = page.getByRole('dialog');
    const check = modal.getByRole('checkbox');
    const rect = await check.boundingBox();
    assert(rect.width>=44 && rect.height>=44);
    const edge = {position:{x:2,y:3}};
    if (width<768) await check.tap(edge);
    else await check.click(edge);
    assert(await check.isChecked());
    await page.keyboard.press('Escape');
    await modal.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'일정 확인');
    assert(!await page.getByRole('checkbox').first().isChecked());
    await button('일정 확인').click();
    await check.check();
    await button('설정 적용').click();
    assert(await page.getByRole('checkbox').first().isChecked());
    await page.getByRole('tab',{name:'정상'}).click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getByRole('tab',{selected:true}).textContent(),'주의');
    await page.keyboard.press('End');
    assert(await page.getByRole('alert').isVisible());
    const input = page.getByRole('textbox');
    await input.fill('1234567890123');
    assert.equal(await input.getAttribute('aria-invalid'),'true');
    await button('연습 아래로').click();
    assert(await button('멤버 위로').isDisabled());
    assert(await button('연습 위로').isEnabled());
    assert.deepEqual(errors,[]);
    console.log(width+'×'+height+' OK');
    await page.close();
  }
} finally {
  await browser.close();
}
