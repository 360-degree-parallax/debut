import assert from 'node:assert/strict';
import {throughIntro,toSunHome} from './intro-check.mjs';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
  const page=await browser.newPage({viewport:{width:1897,height:850}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(new URL('?seed=12345',process.argv[2]).href);
  const game=page.frameLocator('iframe[title=DEBUT]');
  await game.locator('.start-photo').evaluate(img=>img.decode());
  async function fit(width,height){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>{
      const f=document.querySelector('iframe'), r=f.getBoundingClientRect();
      const scale=Math.min(1,innerWidth/932,innerHeight/430);
      const stage=getComputedStyle(f.parentElement);
      return parseFloat(stage.borderTopLeftRadius)>0 && stage.overflow==='hidden' &&
        Math.abs(r.width-932*scale)<1 && Math.abs(r.height-430*scale)<1 &&
        Math.abs(r.left+r.right-innerWidth)<1 && Math.abs(r.top+r.bottom-innerHeight)<1 &&
        getComputedStyle(document.querySelector('#app')).backgroundColor==='rgb(36, 23, 71)' &&
        Math.abs(r.width/f.contentWindow.innerWidth-r.height/f.contentWindow.innerHeight)<0.01;
    });
  }
  await fit(1363,800);
  assert.equal(await game.locator('.pro-gender, .hire-pass').count(),0);
  assert.ok(await game.locator('.start-go').isEnabled());
  await game.locator('.start-go').click();
  await throughIntro(game,()=>fit(1897,850));
  await toSunHome(page,game);
  for(const [w,h] of [[1897,850],[1920,1080],[1363,800],[2560,1080],[768,1024],[844,390]]){
    await fit(w,h);
    await game.locator('[data-home-weekly]').click();
    // 주간 A+B(DEC-173): 블록 화면이 먼저 뜨고 확정 버튼이 한 화면 안. 요일마다 오전 · 오후 고르기(DEC-340).
    await game.locator('.wb-overview').waitFor();
    assert.ok(await game.locator('.wb-overview .wb-cta').evaluate(el=>innerWidth<=innerHeight||el.getBoundingClientRect().bottom<=innerHeight+1));
    await game.locator('.wb-overview .wkd-card:enabled').first().click();
    await game.locator('.wb-pick .wkd-span button').filter({hasText:/^오전/}).click();
    assert.ok(await game.locator('.wb-pick .wkd-put .wb-cta').evaluate(el=>innerWidth<=innerHeight||el.getBoundingClientRect().bottom<=innerHeight+1));
    await game.locator('.wb-pick .wb-back').click(); // 고르기 화면에는 아래 탭이 없음
    await game.locator('.wb-overview').waitFor();
    await game.locator('.mtabs button').first().click();
    await game.locator('.sun-home').waitFor();
    console.log('PC',w+'×'+h,'OK');
  }
  await fit(1920,1080);
  for(const tab of ['LINK','PULSE','POST','TEAM','HOME']){ // 유료판은 STORE가 없음(DEC-202)
    await game.locator('.mtabs button',{hasText:tab}).click();
    await game.locator('.mtabs button[aria-current=page]',{hasText:tab}).waitFor();
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
