/* Approved weekly UX browser contract. Run against the DEV server:
 * CHROMIUM_PATH=/path/to/chromium node tests/weekly-approved-layout.mjs http://127.0.0.1:5174/
 * Fixture states are real serialized games created by production engine APIs.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const url=process.argv[2]??'http://127.0.0.1:5174/';
const shots=process.env.WEEKLY_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const viewports=process.env.WEEKLY_SIZE?[process.env.WEEKLY_SIZE.split('x').map(Number)]:[[734,373],[667,375],[844,390],[1363,800]];
async function seed(page,kind){
 await page.goto(new URL('/__weekly_seed__',url).href);
 await page.evaluate(async kind=>{
  const {newStoryGame,act,R}=await import('/src/game.ts');
  const {ensureHand}=await import('/src/core/hand.ts');
  const {prepareMissions,chooseMission,finishIntro}=await import('/src/core/mission-flow.ts');
  const {draft,launch,routine,solo,pendingCheckIn,answerCheckIn}=await import('/src/core/studio.ts');
  const {buildWeekReport}=await import('/src/core/opening.ts');
  const {serialize}=await import('/src/core/save.ts');
  const s=newStoryGame(1234);
  act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
  const day=kind==='first'?0:kind==='weekReview'?13:7;
  s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[],edition:'B'};
  ensureHand(s,R);
  if(day>=7){
    prepareMissions(s,R);const mission=s.studio?.mission;
    const id=mission?.slate.ids.find(i=>!mission.blocked.includes(i));
    if(id){chooseMission(s,id,R);finishIntro(s.studio);}
  }
  let w=draft(s,R);
  if(day>=7){w.calendar={1:solo('T01'),4:routine()};w.afternoons={0:solo('T02')};w.jobs=[routine(),{...solo('T02'),half:'pm'}];}
  s.studio=w;
  if(kind==='weekReport'){
   if(!buildWeekReport(s,R))throw Error('fixture: first-week report unavailable');
  }
  if(kind==='weekReview'){
   s.phase='night';s.minute=R.dayStartMinute+540;
  }
  if(kind==='run'||kind==='pending'||kind==='night'){
    if(!launch(s,w,R,true))throw Error('fixture: cannot launch');
    act.start(s);
    if(kind==='run'){s.studio.paused=true;}
    else if(kind==='pending'){
      for(let i=0;i<8&&!pendingCheckIn(s)&&s.phase==='running';i++)act.tick(s,30);
      if(!pendingCheckIn(s))throw Error('fixture: pending check-in unavailable');
    } else {
      for(let i=0;i<30&&s.phase==='running';i++){
        if(pendingCheckIn(s))answerCheckIn(s,R,false);
        else act.tick(s,1000);
      }
      if(s.phase!=='night')throw Error('fixture: day not finished '+s.phase);
      for(const row of s.results)if(row.work)row.work.viewed=true;
    }
  }
  localStorage.setItem('debut-save',serialize(s));
  localStorage.removeItem('debut-preflight-skip');
  localStorage.removeItem('debut-preflight-normal');
 },kind);
 await page.goto(new URL('?dev&seed=1234&layoutProbe',url).href);
 await page.addStyleTag({content:'.devdock{display:none!important}'});
 // The mobile frame can already exclude the notch while CSS reserves its safe area.
 if(page.viewportSize().width===734)await page.addStyleTag({content:`
   .wrap.app:not(.solo-wrap){padding-inline:59px!important}
   .wrap.app>nav.mtabs{padding-bottom:21px!important}
 `});
 await page.evaluate(()=>document.fonts.ready);
}
async function calendar(page,tag){
 // DEC-196: HOME 「주간표」 → 일주일 보기(.wb-overview). 칸별 편집(.week-a-overview)은 ☰ 메뉴 안에서 연다.
 if(!await page.locator('.week-a-overview:visible').count()){
  if(!await page.locator('.wkd.wb-overview:visible').count()){
   // DEC-197: 월요일 목표 화면에서는 「직접 바꾸기」가 주간표
   await page.locator('[data-home-weekly]:visible,.df-monday .df-manual:visible').first().click();
   await page.locator('.wkd.wb-overview:visible').waitFor();
   await checkWeek(page,tag);
  }
  const menu=page.locator('.wkd.wb-overview:visible .wkd-menu');
  await menu.locator('summary').click();
  await menu.locator('.wb-link').click();
 }
 await page.locator('.week-a-overview:visible').waitFor();
}
/** 화면 안 · 탭 위에 있고, 가운데를 누르면 자기 자신이 눌리는지(다른 것에 가리지 않음) */
async function reachable(locator,label,min=44){
 const n=await locator.count();
 assert.ok(n>0,label+': missing');
 for(let i=0;i<n;i++){
  const r=await locator.nth(i).evaluate(el=>{
   const b=el.getBoundingClientRect(),nav=document.querySelector('.mtabs')?.getBoundingClientRect();
   const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,vw:innerWidth,limit:nav&&nav.top>innerHeight/2?nav.top:innerHeight,hit:!!hit&&(el===hit||el.contains(hit))};
  });
  assert.ok(r.w>=min-.5&&r.h>=min-.5,label+' #'+i+': smaller than '+min+' '+JSON.stringify(r));
  assert.ok(r.x>=-1&&r.right<=r.vw+1&&r.y>=-1&&r.bottom<=r.limit+1,label+' #'+i+': clipped '+JSON.stringify(r));
  assert.ok(r.hit,label+' #'+i+': covered '+JSON.stringify(r));
 }
}
/** 서로 겹치지 않는지 */
async function apart(locator,label){
 const boxes=await locator.evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,r:b.right,b:b.bottom}}));
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
  const a=boxes[i],c=boxes[j];
  assert.ok(Math.min(a.r,c.r)-Math.max(a.x,c.x)<=1||Math.min(a.b,c.b)-Math.max(a.y,c.y)<=1,label+': overlap '+i+'/'+j+' '+JSON.stringify([a,c]));
 }
}
async function checkWeek(page,tag){
 const root=page.locator('.wkd.wb-overview:visible');
 assert.equal(await page.locator('.mtabs .mt-ico:visible').count(),5);
 assert.match(await root.locator('.wkd-head h2').innerText(),/^\d+주차 일정$/);
 // DEC-210: 돈 · 남은 날은 ☰ 메뉴, 목표 막대는 머리 줄, 멤버는 연습실 얼굴 표, 평일은 하루씩 다섯 장
 await root.locator('.wkd-menu summary').click();
 assert.ok(await root.locator('.wkd-money').isVisible(),tag+' money');
 await root.locator('.wkd-menu summary').click();
 assert.ok(await root.locator('.wkv-goals .wkv-goal').count()>=1,tag+' goal');
 const weekdays=root.locator('.wkd-card[data-block]');
 assert.equal(await weekdays.count(),5,tag+' five weekdays');
 assert.deepEqual(await weekdays.evaluateAll(els=>els.map(e=>e.getAttribute('data-day'))),['0','1','2','3','4'],tag+' 월~금 order');
 // DEC-203: 토 · 일 칸은 첫 주만
 const wk=await root.locator('.wkd-head h2').innerText();
 assert.equal(await root.locator('.wb-wcard').count(),/^1주차/.test(wk)?2:0,tag+' 토 · 일');
 const members=root.locator('.wl-stage .wl-tag');
 assert.equal(await members.count(),4,tag+' four members');
 await reachable(weekdays,tag+' weekday card');
 if(await root.locator('.wb-wcard:enabled').count())await reachable(root.locator('.wb-wcard:enabled'),tag+' weekend card');
 await reachable(root.locator('.wkd-go'),tag+' week CTA');
 await reachable(root.locator('.wkd-menu summary'),tag+' menu',40);
 await apart(root.locator('.wkd-card'),tag+' cards');
 await apart(root.locator('.wl-stage .wl-tag, .wkd-go, .wkd-card'),tag+' members · cards · CTA');
 await apart(root.locator(':scope > .wkd-head, :scope > .wkv-bottom'),tag+' rows');
 assert.ok(await members.evaluateAll(els=>els.every(e=>{const b=e.getBoundingClientRect();return b.x>=-1&&b.right<=innerWidth+1})),tag+' member tags unclipped');
 const back=page.locator('.pickback:visible');
 await reachable(back,tag+' back to HOME',40);
 assert.ok(await root.locator('.wkd-head h2').evaluate((h,b)=>h.getBoundingClientRect().x>=b-1,await back.evaluate(e=>e.getBoundingClientRect().right)),tag+' title clear of back');
 await fit(page,'.wkd.wb-overview',tag+'-week');
 // 평일 카드 → 고르기 화면 → 뒤로. DEC-210: 혼자 · 둘이 · 넷이는 불빛 화면, 콘텐츠부터는 활동 카드
 await root.locator('.wkd-card[data-block]:enabled').first().click();
 const pick=page.locator('.wkd.wb-pick:visible');
 await pick.waitFor();
 await reachable(pick.locator('.wb-back'),tag+' pick back',40);
 await reachable(pick.locator('.wkd-tabs [role=tab]'),tag+' pick tabs',40);
 for(const name of ['혼자','둘이','넷이']){
  await pick.getByRole('tab',{name:new RegExp('^'+name)}).click();
  await pick.locator('.wl-go .wb-cta').waitFor();
  await fit(page,'.wkd.wb-pick',tag+'-pick-'+name);
  await reachable(pick.locator('.wl-go .wb-cta'),tag+' '+name+' CTA');
  await apart(pick.locator('.wl-bottom > .wl-panel, .wl-bottom > .wl-go'),tag+' '+name+' panels');
 }
 await pick.getByRole('tab',{name:'콘텐츠'}).click();
 await fit(page,'.wkd.wb-pick',tag+'-pick');
 await reachable(pick.locator('.wkd-side .wb-cta'),tag+' pick CTA');
 await apart(pick.locator('.wkd-grid, .wkd-side'),tag+' pick columns');
 await pick.locator('.wb-back').click();
 await root.waitFor();
}
async function checkSlots(page){
 const grid=page.locator('.week-a-overview:visible');
 assert.equal(await grid.locator('.wa-slot').count(),10);
 assert.ok(await grid.evaluate(el=>el.classList.contains('wac')));
 assert.equal(await page.locator('.mtabs .mt-ico:visible').count(),5);
 if(await grid.getAttribute('data-first')){
   assert.equal(await page.locator('.hm-day b').innerText(),'데뷔 준비 1주차');
   assert.ok(await grid.locator('[data-day="0"][data-half="am"]').isEnabled());
   assert.ok(await grid.locator('[data-day="0"][data-half="pm"]').isDisabled());
 }
 assert.ok(await grid.evaluate(el=>{
   const footer=el.querySelector('.wa-footer').getBoundingClientRect();
   return [...el.querySelectorAll('.wa-slot')].every(slot=>{
     const r=slot.getBoundingClientRect();
     return r.height>=44 && r.bottom<=footer.top+1;
   });
 }),'all ten slots above footer '+JSON.stringify(await grid.evaluate(el=>({footer:el.querySelector('.wa-footer').getBoundingClientRect().top,h:innerHeight,slots:[...el.querySelectorAll('.wa-slot')].map(x=>[Math.round(x.getBoundingClientRect().height),Math.round(x.getBoundingClientRect().bottom)])}))));
}
async function dismissCall(page){
 const later=page.getByRole('button',{name:'나중에 걸기'});
 if(await later.waitFor({state:'visible',timeout:3000}).then(()=>true,()=>false)){
   await later.click();await later.waitFor({state:'detached'});
 }
}
// DEC-194: 밤에 뜨는 비주얼노벨 장면과 그 결과 창은 끝까지 넘겨 정산 화면을 봄
async function dismissScene(page){
 const modal=page.locator('.modal:visible');
 if(!await modal.first().waitFor({state:'visible',timeout:2000}).then(()=>true,()=>false))return;
 for(let i=0;i<60&&await modal.count();i++){
   const opt=modal.locator('button.opt:enabled:visible'),next=modal.locator('.vn-next:visible'),ok=modal.getByRole('button',{name:'확인',exact:true});
   if(await opt.count())await opt.last().click();
   else if(await next.count())await next.first().click();
   else if(await ok.count())await ok.first().click();
   await page.waitForTimeout(350);
 }
 assert.equal(await modal.count(),0,'night scene should close');
}
async function checkNight(page,tag){
 await dismissScene(page);
 const root=page.locator('.ws-night-a:visible');
 assert.equal(await root.locator('.ra-member').count(),4);
 assert.ok(await root.locator('.ra-panel').evaluateAll(panels=>panels.every(p=>
   p.scrollHeight<=p.clientHeight+1 && p.scrollWidth<=p.clientWidth+1
 )),tag+' summary panels should fit without scrolling');
 await root.locator('.ra-actions button').first().click();
 const sheet=root.locator('dialog.ws-sheet[open]');
 await sheet.evaluate(el=>el.scrollTop=el.scrollHeight);
 const close=sheet.getByRole('button',{name:'닫기'});
 assert.ok(await close.evaluate(el=>el.getBoundingClientRect().top>=el.closest('dialog').getBoundingClientRect().top-1),'close remains visible');
 await close.click();
 await root.locator('.ra-day-panel button.ra-line').last().click();
 const detail=root.locator('.ra-detail:visible');
 await detail.waitFor();
 assert.ok(await detail.evaluate(el=>{
   el.scrollTop=el.scrollHeight;
   return el.getBoundingClientRect().bottom<=el.parentElement.querySelector('.ra-actions').getBoundingClientRect().top+1
     && el.scrollTop+el.clientHeight>=el.scrollHeight-1;
 }),tag+' records clear of buttons');
 await root.getByText('정산으로 돌아가기').click();
}
async function fit(page,root,label){
 const el=page.locator(root).first();
 await el.waitFor();
 const bounds=await el.evaluate(e=>{
  const r=e.getBoundingClientRect(),nav=document.querySelector('.mtabs')?.getBoundingClientRect(),dialog=e.closest('[role="dialog"],dialog');
  return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,limit:dialog||!nav?.height?innerHeight:nav.top,vw:innerWidth,scroll:e.scrollHeight,client:e.clientHeight};
 });
 assert.ok(bounds.w>0&&bounds.h>0,label+': empty');
 assert.ok(bounds.x>=-1&&bounds.x+bounds.w<=bounds.vw+2,label+': horizontal clipping '+JSON.stringify(bounds));
 assert.ok(bounds.y>=-1&&bounds.bottom<=bounds.limit+2,label+': vertical clipping '+JSON.stringify(bounds));
 if(shots)await page.screenshot({path:path.join(shots,label+'.png')});
 console.log(label,JSON.stringify(bounds));
}
try{
 for(const [width,height] of viewports){
  const page=await browser.newPage({viewport:{width,height}});page.setDefaultTimeout(25000);
  const tag=width+'x'+height,errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/__weekly_seed__',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Weekly fixture</title>'}));
  try{
   await seed(page,'calendar');await calendar(page,tag);
   await checkSlots(page);
   await fit(page,'.week-a-overview',tag+'-calendar');
   if(width===734){
     await seed(page,'first');await calendar(page,tag);await checkSlots(page);
     await seed(page,'night');
     await dismissCall(page);
     await checkNight(page,tag);
     assert.deepEqual(errors,[]);
     continue;
   }
   await page.locator('.week-a-overview .wa-slot.empty:enabled').first().click();
   await fit(page,'.ac-editor',tag+'-editor');
   const repeat=page.locator('.wk-repeat-open:visible').first();
   assert.equal(await repeat.count(),1);
   {
    await repeat.click();
    await fit(page,'.wk-repeat-screen',tag+'-repeat');
   }
   await seed(page,'calendar');await calendar(page,tag);
   await page.getByRole('button',{name:'예상 성적표'}).first().click();
   await fit(page,'.wk-growth-report',tag+'-growth');
   const memberRows=page.locator('.wk-growth-report .team-scores button');
   assert.equal(await memberRows.count(),4);
   const rowBounds=await memberRows.evaluateAll(rows=>rows.map(row=>({row:row.getBoundingClientRect().bottom,panel:row.closest('.grow-summary-panel').getBoundingClientRect().bottom,h:row.offsetHeight})));
   assert.ok(rowBounds.every(b=>b.row<=b.panel+2),'all four member rows fit '+JSON.stringify(rowBounds));
   await seed(page,'calendar');await calendar(page,tag);
   await page.locator('.week-a-overview .st-go:enabled').click();
   // DEC-197: 2주차부터는 주를 확정하면 확인 창(.pf42) 없이 「오늘 일정 시작」으로 그날을 바로 진행
   const again=page.locator('.wkd.wb-overview:visible .wb-cta,button:visible:has-text("오늘 일정 시작")').last();
   const started=page.locator('.run.a2,.df.df-day');
   await again.or(started).first().waitFor();
   if(!await started.count())await again.click();
   await started.first().waitFor();
   assert.equal(await page.locator('.pf42').count(),0,tag+' no preflight in daily week');
   await seed(page,'run');
   await fit(page,'.run.a2',tag+'-run');
   assert.equal(await page.locator('.run.a2 .a2-next,.run.a2 .a2-confirm').count(),0);
   assert.equal(await page.getByText('이번 업무 건너뛰기',{exact:false}).count(),0);
   await seed(page,'pending');await page.locator('.a2-choices button:enabled').first().waitFor();await fit(page,'.run.a2',tag+'-pending');
   const options=page.locator('.a2-choices button:enabled');
   assert.ok(await options.count()>=2);
   await options.last().click();
   await page.locator('.a2-choices').waitFor({state:'detached'});
   assert.equal(await page.locator('.a2-confirm').count(),0);
   await seed(page,'night');
   await dismissCall(page);
   await fit(page,'.ws-night-a',tag+'-night');
   await checkNight(page,tag);
   await seed(page,'weekReview');await fit(page,'.rv-week-a:visible',tag+'-week-review');
   await seed(page,'weekReport');await fit(page,'.wbook-a',tag+'-week-report');
   await seed(page,'first');await calendar(page,tag);await fit(page,'.week-a-overview',tag+'-first-calendar');
   await checkSlots(page);
   assert.deepEqual(errors,[]);
  }catch(e){
    console.error(tag,errors,e);
    if(shots)await page.screenshot({path:path.join(shots,tag+'-error.png')});
    throw e;
  }finally{await page.close();}
 }
}finally{await browser.close();}
