// Run against the preview build. CHROMIUM_PATH allows a system browser.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
function playwright(){
  try {return require('playwright')}
  catch {return require(execFileSync('npm',['root','-g'],{encoding:'utf8'}).trim()+'/playwright')}
}
const {chromium}=playwright();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const url=process.argv[2]||'http://localhost:4173/';
async function verify(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1024});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const el=s=>page.locator(s).first();
  const tap=async s=>el(s).tap();
  const visible=s=>el(s).waitFor();
  const gone=s=>el(s).waitFor({state:'hidden'});
  const back=async()=>{
    await page.waitForFunction(()=>history.state?.debutLayer===true);
    await page.goBack();
  };
  const tab=name=>page.locator('.mtabs button',{hasText:name}).tap();
  const wallet='.sh-shop .wallet';
  const noRing=async()=>assert(await el(wallet).evaluate(e=>{
    const css=getComputedStyle(e);
    return css.outlineStyle==='none' && css.boxShadow==='none';
  }), '대화권 터치 잔상');
  try {
    await page.goto(url+'?dev&seed=12345');
    await tap('.devdock > summary');
    await page.getByRole('button',{name:'빠른 시작(시험 멤버)'}).first().click();
    await tap('.devdock > summary');
    await tab('HOME');
    await tap('[data-home-shop]');
    await visible(wallet);
    await noRing();
    assert(await el('[data-store-title]').evaluate(e=>e===document.activeElement));
    await page.keyboard.press('Tab');
    assert(await el(wallet).evaluate(e=>e===document.activeElement && getComputedStyle(e).outlineStyle!=='none'));
    await tap(wallet);
    await noRing();
    await visible('.sh-shop .ds-info');
    await tap('.pass.gold');
    await tap('.wardrobe');
    assert.equal(await page.locator('.sh-shop .ds-info').count(),1);
    assert(await el('.sh-shop .sh-back').evaluate(e=>e.getBoundingClientRect().top>=0));
    await tap('.sh-shop .scene');
    await tap('.attgo');
    await visible('.sh-ad');
    await page.keyboard.press('Escape');
    await gone('.sh-ad');
    await visible('.sh-att');
    await tap('.attgo');
    await visible('.sh-ad');
    await back();
    await gone('.sh-ad');
    await visible('.sh-att');
    await back();
    await visible(wallet);
    await noRing();
    await back();
    await gone('.office-store');
    await visible('.tab-today');
    await tap('[data-home-res]');
    await tap('.hm-sheet .sb-vg');
    await visible('.vg-card');
    await back();
    await gone('.vg-card');
    await visible('.hm-sheet');
    await tap('.hm-sheet .sb-ct');
    await visible(wallet);
    assert.equal(await page.locator('dialog[open]').count(),1);
    await tap('.sh-back');
    await gone('.office-store');
    await tab('LINK');
    await tap('[data-lk-tab=friends]');
    await tap('.lk-friend');
    await tap('[data-lk-act=talk]');
    await visible('.chat-back');
    await tap('.chat-title-btn');
    await visible('.lkc-x');
    await back();
    await gone('.lkc-x');
    await visible('.chat-back');
    await back();
    await visible('.lk-tabs');
    await tab('PULSE');
    await tap('[data-pulse-hub]');
    await visible('.pu-layer');
    await tap('[data-home-shop]');
    await visible(wallet);
    await page.keyboard.press('Escape');
    await gone('.office-store');
    await visible('.pu-layer');
    await back();
    await gone('.pu-layer');
    await tab('POST');
    await tap('.po-top button');
    await el('.po-search input').fill('없는메일검색');
    await visible('.po-empty');
    await back();
    await gone('.po-search');
    await tap('.po-row');
    await visible('.po-back');
    await back();
    await visible('.po-list');
    await tab('TEAM');
    await tap('.tm-gear');
    await visible('.savebox');
    await tap('.me-entry');
    await visible('.sh-age-go');
    await back();
    await visible('.savebox');
    await back();
    await visible('.tm .nb-tabs');
    await tap('.t1-card');
    await visible('.t1-big');
    await tap('.t1-name');
    await visible('.nb-detail');
    await back();
    await visible('.t1-big');
    await back();
    await visible('.t1-cards');
    await visible('.tab-me');
    await page.waitForFunction(()=>!history.state?.debutLayer);
    assert.deepEqual(errors,[]);
    console.log(width,'OK');
  } finally {await page.close()}
}
try {
  for (const [w,h] of [[390,844],[320,568],[1363,800],[375,667],[430,932],[768,1024]]) await verify(w,h);
} finally {await browser.close()}
