// 실제 앱을 임시 브라우저 저장으로 실행한다. npm run build 후 node tools/proof-desk-check.mjs
import { createServer, preview } from 'vite';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
let chromium;
try { ({chromium}=require('playwright')); }
catch { ({chromium}=require(execSync('npm root -g').toString().trim()+'/playwright')); }
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
const app=await preview({preview:{host:'127.0.0.1',port:4196}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
  const {newGame}=await server.ssrLoadModule('/src/core/setup.ts');
  const {F,R}=await server.ssrLoadModule('/src/game.ts');
  const {serialize}=await server.ssrLoadModule('/src/core/save.ts');
  const {ensureFeed}=await server.ssrLoadModule('/src/core/feed.ts');
  const data=require('../data/feed.json');
  const s=newGame(8,['T01','T02','T03','T20'],R,F);
  s.day=10;
  const uid='draft:d9:T03';
  ensureFeed(s,R).tasks.push({uid,member:'T03',item:data.drafts.findIndex(d=>d.topic==='word:2'),day:11,kind:'draft',status:'open',chosen:null});
  s.inbox.push({id:'feed:'+uid,day:9,minute:1380,channel:'mail',from:'T03',to:'manager',text:'PULSE에서 검수',read:false});
  for(const [width,height] of [[667,375],[844,390],[1024,768],[1363,800],[390,844]]){
    const p=await browser.newPage({viewport:{width,height}});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(raw=>{if(!localStorage.getItem('debut-save'))localStorage.setItem('debut-save',raw)},serialize(s));
    const click=label=>p.locator('button:visible').filter({hasText:label}).first().click();
    const tab=label=>p.locator('.mtabs button').filter({hasText:label}).click();
    try{
      await p.goto(app.resolvedUrls.local[0]+'?dev');
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await tab('POST');
      await p.locator('[data-case="rv:'+uid+'"]').click();
      await click('낮잠 자는 사진을');
      await click('준희의 부탁');
      await click('팬들한텐');
      if(width>620)assert(await p.locator('.pd-book').evaluate(el=>el.getBoundingClientRect().left>el.previousElementSibling.getBoundingClientRect().left));
      if(process.env.DESK_SHOTS) await p.screenshot({path:process.env.DESK_SHOTS+'/desk-'+width+'.png'});
      await click('기록하고 대조');
      await click('수정 적용');
      await click('공개 미리보기');
      await p.locator('.pd [role=alert]').waitFor();
      await click('셀카로 교체');
      await click('보류');
      await p.reload();
      await p.addStyleTag({content:'.devdock{display:none!important}'});
      await tab('PULSE');
      await p.locator('[data-task="'+uid+'"] .primary').click();
      await click('공개 미리보기');
      assert.match(await p.locator('.pd-copy').innerText(),/일단 한 장/);
      assert(await p.locator('.pd-photo img').evaluate(img=>img.complete && img.naturalWidth>0));
      assert(await p.locator('.pd').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight+1));
      await click('게시하기');
      await p.locator('.pu-post').filter({hasText:'일단 한 장'}).first().waitFor();
      assert.equal(await p.locator('.pu-post').filter({hasText:'일단 한 장'}).count(),1);
      assert.deepEqual(errors,[]);
      console.log(width,height,'OK');

    }catch(e){if(process.env.DESK_SHOTS)await p.screenshot({path:process.env.DESK_SHOTS+"/failed.png"});console.error(errors,(await p.locator('body').innerText()).slice(0,520));throw e}
    await p.close();
  }
}finally{await browser.close();await app.close();await server.close()}
