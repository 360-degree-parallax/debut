// npm run build + vite preview 후 node tests/link-landscape.mjs http://localhost:4173
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.goto(new URL('?dev&seed=12345',process.argv[2]||'http://localhost:4173/').href);
  const click=sel=>page.locator(sel).click();
  await click('.devdock > summary');
  await page.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('debut-save'));
    const ids=['live:T01','live:T02','live:T03','live:T20','party:T01','live:cat:T03'];
    s.gallery=Object.fromEntries(ids.map((id,i)=>[id,{at:i*1440,heart:false}]));
    s.day=16;
    localStorage.setItem('debut-save',JSON.stringify(s));
  });
  await page.reload();
  await page.locator('.mtabs button',{hasText:'LINK'}).click();
  await click('[data-lk-tab=gallery]');
  const mid=page.locator('.gl-card.mid');
  const current=()=>mid.getAttribute('data-gl-card');
  const raw=page.locator('dialog.gl-view[open] img');
  const checkRaw=async()=>{
    await raw.evaluate(img=>img.decode());
    assert.equal(await raw.evaluate(img=>getComputedStyle(img).objectFit),'contain');
    const {width,height}=page.viewportSize();
    assert.deepEqual(await raw.boundingBox(),{x:0,y:0,width,height});
  };
  for(const [width,height] of [[844,390],[640,320],[667,375],[932,430],[1363,800]]){
    await page.setViewportSize({width,height});
    await mid.locator('img').evaluate(img=>img.decode());
    const stage=await page.locator('.gl-stage').boundingBox();
    const card=await mid.boundingBox();
    assert.ok(card.width>200&&card.height>140&&card.height>=stage.height*.89,JSON.stringify(card));
    assert.ok(card.y>=stage.y&&card.y+card.height<=stage.y+stage.height);
    assert.equal(await page.locator('.gl-card').count(),3);
    await click('.gl-card.mid .gl-open');
    await checkRaw();
    if(width===1363){await page.setViewportSize({width:844,height:390});await checkRaw()}
    await click('.gl-view footer button:last-child');
    await checkRaw();
    await click('.gl-view header button');
    await page.waitForTimeout(300);
    assert.equal(await current(),'live:T02');
    await click('.gl-arrow.prev');
    await page.waitForTimeout(300);
    assert.equal(await current(),'live:T01');
    console.log(width,height,card.width,card.height);
  }
  const box=await mid.boundingBox();
  await page.mouse.move(box.x+box.width*.75,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.3,box.y+box.height/2,{steps:6});
  await page.mouse.up();
  await page.waitForTimeout(300);
  assert.equal(await current(),'live:T02');
  assert.equal(await raw.count(),0);
  await click('.gl-arrow.prev');
  await page.waitForTimeout(300);
  await click('[data-gl-heart]');
  await click('[data-gl-filter=heart]');
  assert.equal(await page.locator('.gl-card').count(),1);
  await click('[data-gl-heart]');
  await page.locator('[data-gl-empty]').waitFor();
  await click('[data-gl-filter=all]');
  await page.locator('select.gl-chip').selectOption('group');
  assert.equal(await current(),'party:T01');
  await page.locator('select.gl-chip').selectOption('T03');
  assert.equal(await current(),'live:T03');
  await click('.gl-card.mid .gl-open');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  assert.equal(await current(),'live:cat:T03');
  assert.equal(await page.locator('select.gl-chip').inputValue(),'T03');
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
