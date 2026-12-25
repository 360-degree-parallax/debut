// A saved, unanswered prerecording scene must remain accessible after reload.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=await createServer({server:{host:'127.0.0.1',port:5241}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const p=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultNavigationTimeout(120000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('?dev&layoutProbe&freeze&seed=31',server.resolvedUrls.local[0]).href);
  await p.locator('.start-photo').waitFor({timeout:60000});
  const seed=await p.evaluate(async()=>{
    const {act,newStoryGame,R}=await import('/src/game.ts');
    const {serialize}=await import('/src/core/save.ts');
    const {ensureHand}=await import('/src/core/hand.ts');
    const {prepareMissions,chooseMission}=await import('/src/core/mission-flow.ts');
    const s=newStoryGame(3);
    act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');
    act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
    s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
    ensureHand(s,R);prepareMissions(s,R);chooseMission(s,s.studio.mission.slate.ids[0],R);
    s.studio.mission.intro=null;
    s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};s.mode='active';
    s.phase='night';s.minute=1260;s.chat=null;s.incidents=[];s.hand=null;
    s.afterBroadcast={visits:{},aired:{},seen:{intro:s.day},
      moment:{day:s.day,id:'intro',kind:'prerec',lines:['인사']}};
    return serialize(s);
  });
  await p.addInitScript(()=>{
    const s=sessionStorage.getItem('ux1-seed');
    if(s){sessionStorage.removeItem('ux1-seed');localStorage.setItem('debut-save',s)}
  });
  for(const [width,height] of [[568,320],[667,375],[844,390],[932,430],[1024,768],[1363,800]]){
    await p.setViewportSize({width,height});
    await p.evaluate(s=>sessionStorage.setItem('ux1-seed',s),seed);
    await p.reload();
    const game=()=>p.frames().find(f=>f!==p.mainFrame())??p.mainFrame();
    for(let n=0;n<100&&!await game().locator('.sun-night').isVisible().catch(()=>false);n++)await p.waitForTimeout(100);
    const frame=game();
    await frame.addStyleTag({content:'.devdock{display:none!important}'});
    const resume=frame.locator('.sun-todo button').filter({hasText:'이어서 보기'});
    await resume.waitFor({timeout:10000}).catch(async e=>{console.error(errors,await frame.locator('body').innerText().then(t=>t.slice(0,380)));throw e});
    const box=await resume.boundingBox();
    assert.ok(box&&box.width>=44&&box.height>=44);
    await resume.click({timeout:4000});
    const scene=frame.locator('[data-after-detail="prerec"]');
    await scene.locator('button').first().click({timeout:4000});
    await scene.locator('button').first().waitFor({state:'detached'});
    await p.reload();
    for(let n=0;n<100&&!await game().locator('.sun-night').isVisible().catch(()=>false);n++)await p.waitForTimeout(100);
    await game().locator('.sun-night').waitFor({timeout:4000});
    assert.equal(await game().locator('.sun-todo button').filter({hasText:'이어서 보기'}).count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,height,'복귀와 응답 완료');
  }
} finally {
  await browser?.close();
  await server.close();
}
