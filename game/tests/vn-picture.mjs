// VN에서 보이는 그림(DEC-301 · 348): 키우거나 자르지 않고 통째로. 화면 높이에 맞춰 가운데, 넓은 그림은 너비에 맞춤. 답을 고를 때는 오른쪽 끝. 장소 배경은 그대로 화면을 채움.
// 실행(game/에서): node tests/vn-picture.mjs  (SHOT=폴더 를 주면 그림을 남김)
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {createServer} from 'vite';

const require=createRequire(import.meta.url);
const retired=Object.keys(require('../data/scene-stand.json').retired).map(k=>k.replace(/^scene\/ceo\/ceo-(.+)\.webp$/,'ceo=$1').replace(/^art\/story\/(.+)\.webp$/,'story=$1')); // 지금 빼 둔 그림
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),execSync('npm root -g').toString().trim()+'/..']}));
const server=await createServer({server:{host:'127.0.0.1',port:5198}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const cases=['bond=B02','story=w34','story=w12','story=w1-06b-seungjae-glance','story=w04-doha-phone','ceo=01-phone','ceo=03-cafe','ceo=04-tape','story=w1-03-taegon-mark','story=w1-04-doha-center','story=w02-seungjae-monitor','story=ceo-report','story=w1-00-taegon','story=w1-00-junhee','story=w1-09','story=w1-00-seungjae','story=w1-00-doha','story=week2/rest-1','story=week2/field-1','story=w1-02-junhee-chair','story=w05-ceo-photo','story=w08-seungjae-record','picture=weekend/meeting-0.webp','picture=activity-cards/A05.webp'];
  const check=async([width,height])=>{
    // 같은 탭을 수십 번 다시 열면 가끔 탭이 응답을 멈춰서 장면마다 새 탭을 씀
    let p;
    const fresh=async()=>{
      await p?.context().close();
      p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
      p.setDefaultTimeout(15000);
      p.on('pageerror',e=>{throw e;});
    };
    for(const c of cases) for(const pick of [false,true]){
      const at=`${width}x${height} ${c}${pick?' 답 줄':''}`;
      await fresh();
      await p.goto(new URL('tests/fixtures/vn-picture.html?'+c+(pick?'&pick':''),server.resolvedUrls.local[0]).href,{timeout:60000});
      await p.locator('.sl-stage[data-scene-art] .sl-insert img').waitFor({timeout:60000});
      if(pick) await p.locator('.vn-pick .vn-chwrap').waitFor();
      await p.waitForFunction(()=>document.querySelector('.sl-insert img').naturalWidth>0&&!document.querySelector('.sl-insert img').src.startsWith('data:'));
      const v=await p.evaluate(()=>{const i=document.querySelector('.sl-insert img'),r=i.getBoundingClientRect(),s=getComputedStyle(i);
        return {x:r.x,y:r.y,w:r.width,h:r.height,nat:i.naturalWidth/i.naturalHeight,smooth:s.imageRendering,fit:s.objectFit,mask:s.maskImage}});
      assert.equal(v.fit,'contain',at+' 자르지 않음');
      assert.equal(v.smooth,'auto',at+' 선이 깨지지 않게 매끈하게');
      assert.ok(v.x>=-1&&v.y>=-1&&v.x+v.w<=width+1&&v.y+v.h<=height+1,at+' 화면 안 '+JSON.stringify(v));
      assert.ok(Math.abs(v.w/v.h-v.nat)<.02,at+' 그림 비율 '+v.w/v.h+' '+v.nat);
      assert.ok(Math.abs(v.h-height)<=1||Math.abs(v.w-width)<=1,at+' 화면 높이나 너비에 맞춤');
      const left=pick?width-v.w:(width-v.w)/2;
      assert.ok(Math.abs(v.x-left)<=1,at+(pick?' 오른쪽 끝':' 가운데'));
      assert.match(v.mask,/linear-gradient/,at+' 부드러운 가장자리');
      if(process.env.SHOT) await p.screenshot({path:`${process.env.SHOT}/vn-picture-${width}-${c.replace(/[=/.]/g,'_')}${pick?'-pick':''}.png`});
    }
    // 장소 배경은 화면을 채움
    await fresh();
    await p.goto(new URL('tests/fixtures/vn-picture.html?bg=scene/portrait/practice-room.webp',server.resolvedUrls.local[0]).href);
    await p.locator('.sl-bgimg').waitFor();
    assert.equal(await p.locator('[data-scene-art]').count(),0);
    assert.equal(await p.locator('.sl-bgimg').evaluate(i=>getComputedStyle(i).objectFit),'cover');
    // 뺀 그림(DEC-386)은 새 그림이 올 때까지 뜨지 않고 장소가 화면을 채움. 새 그림을 넣어 data/scene-stand.json의 retired에서 지우면 위 cases에 더함
    for(const c of retired){
      await fresh();
      await p.goto(new URL('tests/fixtures/vn-picture.html?'+c,server.resolvedUrls.local[0]).href);
      await p.locator('.sl-stage').waitFor(); await p.waitForTimeout(150);
      assert.equal(await p.locator('.sl-insert img').count(),0,`${width}x${height} ${c} 그림 없음`);
      if(process.env.SHOT) await p.screenshot({path:`${process.env.SHOT}/vn-picture-${width}-${c.replace(/[=/.]/g,'_')}.png`});
    }
    await p.context().close();
  };
  // 화면 크기 셋씩 동시에
  const sizes=[[667,375],[720,406],[844,390],[932,430],[1024,768],[1363,800]];
  for(let i=0;i<sizes.length;i+=3) await Promise.all(sizes.slice(i,i+3).map(check));
  console.log('vn picture verified');
} finally {
  await browser?.close();
  await server.close();
}
