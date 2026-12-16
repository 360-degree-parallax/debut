// Run against vite preview with node tests/store146.mjs http://localhost:4173
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.goto((process.argv[2] || 'http://localhost:4173')+'/?dev&seed=12345');
  const click=selector=>page.locator(selector).click();
  await click('.devdock > summary');
  await page.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
  await click('.devdock > summary');
  await click('[data-home-shop]');
  const shot=async name=>{
    if(process.env.STORE_SHOTS) await page.screenshot({path:process.env.STORE_SHOTS+'/'+page.viewportSize().width+name+'.png'});
    const overflow=await page.locator('.store146,.store146 nav,.catalog,.look-card,.look-info,.store146 button').evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className));
    assert.deepEqual(overflow,[]);
  };
  for(const [width,height] of [[844,390],[320,568],[375,667],[390,844],[430,932],[667,375],[768,1024],[1363,800]]){
    await page.setViewportSize({width,height});
    const tabs=page.locator('.store146 nav .sh-sec button');
    await tabs.nth(0).click();
    await shot('pass');
    await click('.sh-buy.gold');
    await page.locator('.sh-pend').waitFor();
    await tabs.nth(1).click();
    await shot('packs');
    await tabs.nth(2).click();
    for(let i=0;i<4;i++){
      await page.locator('.look-room > .look-tabs button').nth(i).click();
      await page.locator('.look-info button').nth(i%3).click();
      await page.locator('.look-motion img').evaluate(img=>img.decode());
      await page.locator('.look-zoom .look-art').evaluate(el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.split('"')[1];return img.decode()});
      await shot('look'+i);
      await click('.look-zoom');
      await page.locator('.look-large[open]').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('.look-large[open]').waitFor({state:'detached'});
      assert.equal(await page.locator('.look-info button[aria-pressed=true]').innerText(),['기본','연습','포즈'][i%3]);
    }
    console.log('PASS',width);
  }
  await click('.store146 .scene');
  await click('.office-store .sh-back');
  await page.locator('.look-room').waitFor();
  await click('.office-store .sh-back');
  await page.locator('.mtabs button',{hasText:'LINK'}).click();
  await click('.link-tickets');
  await page.locator('.office-store .packs').waitFor();
  const before=await page.evaluate(()=>localStorage.getItem('debut-wallet'));
  await page.locator('.pack').nth(1).click();
  await page.locator('.ticket-detail[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.ticket-detail').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('debut-wallet')),before);
  await click('.office-store .sh-back');
  await page.locator('.link-tickets').waitFor();
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
