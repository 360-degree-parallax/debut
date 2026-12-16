// 실제 앱을 임시 브라우저 저장으로 실행한다. npm run build 후 node tools/pulse-stories-check.mjs
import { createServer, preview } from 'vite';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
let chromium;
try { ({chromium}=require('playwright')); }
catch { ({chromium}=require(execSync('npm root -g').toString().trim()+'/playwright')); }
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
const app=await preview({build:{outDir:process.env.PULSE_DIST||'dist'},preview:{host:'127.0.0.1',port:4197}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  const {newGame}=await server.ssrLoadModule('/src/core/setup.ts');
  const {F,R}=await server.ssrLoadModule('/src/game.ts');
  const {serialize}=await server.ssrLoadModule('/src/core/save.ts');
  const {ensureFeed}=await server.ssrLoadModule('/src/core/feed.ts');
  const {postOfficial,feedRelease}=await server.ssrLoadModule('/src/core/feed.ts');
  const s=newGame(8,['T01','T02','T03','T20'],R,F);
  s.group.name='OVERTIME';
  s.day=10;s.minute=490;
  ensureFeed(s,R);
  s.results.push({day:s.day,title:'합동',work:{task:'train_joint'}});
  assert.equal(postOfficial(s,R,'clip:mirror','plain','evening'),null);
  s.minute=1260;
  feedRelease(s,R);
  s.day++;s.minute=490;s.results=[];
  for(const [width,height] of [[1180,740],[390,844],[667,375],[844,390],[320,568],[375,667],[430,932],[768,1024],[1363,800]]){
    const p=await browser.newPage({viewport:{width,height}});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    await p.addInitScript(raw=>{if(!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',raw)},serialize(s));
    const click=sel=>p.locator(sel+':visible').first().click();
    const shot=async name=>{
      if(process.env.PULSE_SHOTS)await p.screenshot({path:process.env.PULSE_SHOTS+'/'+name+'-'+width+'.png'});
      const overflow=await p.locator('.pu-bar:visible,.pu-scroll:visible,.pu-scrollbox:visible,.ps-foot:visible,.ps-body:visible').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>e.className));
      assert.deepEqual(overflow,[],width+': '+name+' overflow '+overflow);
    };
    try{
      await p.goto(app.resolvedUrls.local[0]+'?dev');
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await click('.mtabs button:has-text("PULSE")');
      await p.locator('.ot-body').first().waitFor();
      await shot('list');
      assert.equal(await p.locator('.pu-bar button').count(),3);
      await click('.ot-scope button:has-text("우리 팀")');
      await click('.ot-body');
      await click('.pu-layer .ot-scope button:has-text("인용")');
      assert.equal(await p.locator('.pu-layer .ot-body:visible').count(),2);
      await click('.pu-layer .pu-back');
      await click('.ot-scope button:has-text("전체")');
      await click('.ot-body:has-text("가방끈")');
      await shot('post');
      await click('button:has-text("수첩 스크랩")');
      await click('.pu-layer .pu-who2');
      await shot('profile');
      assert.equal(await p.locator('.pu-av76 .pu-av-f:visible').evaluate(el=>el.clientWidth),76);
      await click('.pu-layer .pu-switch');
      await click('.pu-layer .pu-back');
      await click('.pu-layer .pu-back');
      await click('.ot-scope button:has-text("관심 팬")');
      assert.equal(await p.locator('.ot-body:visible').count(),1);
      await click('.ot-scope button:has-text("스크랩")');
      assert.equal(await p.locator('.ot-body:visible').count(),1);
      await click('[data-pulse-write]');
      await shot('write');
      await click('.ps-grid button');
      await click('.ps-group:nth-child(2) .ps-opt');
      await click('.ps-foot .ps-opt');
      await shot('preview');
      await click('[data-reserve]');
      await click('[data-pulse-write]');
      await shot('reserved');
      assert.equal(await p.locator('.pu-reserved:visible').count(),1);
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
    }catch(e){
      console.log(errors,await p.locator('body').innerText().then(x=>x.slice(-240)));
      throw e;
    }finally{await p.close()}
  }
}finally{await browser.close();await app.close();await server.close()}
