// Studio mixed-offer policy from tests/studio-order.test.ts. No edits to saves or fixtures.
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try{
const {scheduleFocus,focusPrompt,resolveFocus,rememberShoot}=await server.ssrLoadModule('/src/core/week-choice.ts')

const {act,newStoryGame,R}=await server.ssrLoadModule('/src/game.ts');
const {ensureHand}=await server.ssrLoadModule('/src/core/hand.ts');
const {serialize,deserialize}=await server.ssrLoadModule('/src/core/save.ts');
const {openEval,closeWeekReport}=await server.ssrLoadModule('/src/core/opening.ts');
const {openIncidents,incidentDef,optionOpen}=await server.ssrLoadModule('/src/core/incidents.ts');
const {declineCall}=await server.ssrLoadModule('/src/core/chat.ts');
const {finishPersonalDay,personalDay}=await server.ssrLoadModule('/src/core/week-plan.ts');
const {prepareMissions,chooseMission,finishIntro}=await server.ssrLoadModule('/src/core/mission-flow.ts');
const {draft,launch,available,issue,chooseRoute,proposals,solo,routine,rest,answerCheckIn,pendingCheckIn}=await server.ssrLoadModule('/src/core/studio.ts');
const {openStory,answerStory}=await server.ssrLoadModule('/src/core/studio-events.ts');

const {dueReviews}=await server.ssrLoadModule('/src/core/wordReview.ts');
function run(seed,style){
 let s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';
 s.calendar={comebacks:[],day0Weekday:0};s.firstWeek08={personal:[]};
 const respond=()=>{
   for(const i of openIncidents(s)){
     const o=incidentDef(i.id)?.options.find(x=>optionOpen(s,x,R));
     if(o)act.choose(s,i.uid,o.id);
   }
   if(s.chat?.call)declineCall(s,R);
 };
 const focus=[];
 for(let day=7;day<84;day++){
   if(s.day!==day)throw Error('day '+day+' '+s.day);
   respond();
   if(s.opening?.weekReport&&!s.opening.weekReport.closed)closeWeekReport(s);
   while(openEval(s))act.closeEval(s);
   ensureHand(s,R);
   if(personalDay(s)){
     if(!finishPersonalDay(s,R,day))throw Error('weekend '+day);
   }else if(available(s,R)){
     prepareMissions(s,R);
     const m=s.studio?.mission;
     if(day%7===0&&m){
       const ids=m.slate.ids.filter(x=>!m.blocked.includes(x));
       if(ids.length&&!chooseMission(s,ids[(seed+day)%ids.length ],R))throw Error('mission '+day);
       finishIntro(s.studio);
     }
     const w=draft(s,R);
     const ids=s.members.map(x=>x.id);
     const id=ids[(seed+day)%ids.length ];
     const pick=solo(id);
     if(id==='T20')pick.approach='dance';
     const talk={task:'care_talk',approach:'listen',members:[id]};
     const joint={task:'train_joint',approach:'order',members:['T01','T02']};
     const mixed=[talk,routine(),pick,rest(),joint,solo('T03'),{task:'rel_meal',approach:'store',members:['T01','T20']}];
     const offers=proposals(s,R).map(o=>o.job);
     const a=mixed[(seed+day+Math.floor(day/7))%mixed.length ];
     const plans=style===0?[w.jobs]:style===1?[[pick,talk],[pick],[solo('T03')]]:
       [...offers.map(j=>[j,a]),[a,pick],[a],...offers.map(j=>[j])];
     if(day===9)chooseRoute(s,w,seed%3,R);
     else w.jobs=[...plans,w.jobs,[routine()],[rest()]].find(jobs=>!issue(s,{...w,jobs},R))??w.jobs;
     if(!launch(s,w,R,true))throw Error('launch '+day+' '+issue(s,w,R));
     act.start(s); scheduleFocus(s,R);
   }else if(!act.hand.start(s))throw Error('hand '+day+' '+s.mode);
   for(let i=0;i<25&&s.phase==='running';i++){
     respond();
     const f=focusPrompt(s,R);
     if(f){
       if(resolveFocus(s,R,f.options[0]?.id))focus.push(f.week);
     }else if(pendingCheckIn(s))answerCheckIn(s,R,false);
     act.finishAll(s);
   }
   if(s.phase!=='night')throw Error('phase '+day+' '+s.phase+' '+s.mode+' '+s.chat?.call?.status);
   respond();
   if(!personalDay(s)&&!dueReviews(s).length&&s.studio?.mission){
     const e=openStory(s,R);
     if(e?.options)answerStory(s,e.id,e.source,(seed+day)%2);
   }
   rememberShoot(s);
   act.endDay(s);
   if(day%7===6)s=deserialize(serialize(s));
 }
 return focus;
}

const rows=Array.from({length:48},(_,i)=>run(100+7*i,2));
for(const weeks of rows){
  assert(weeks.length<=3);
  weeks.forEach((w,i)=>assert([4,7,10].includes(w)&&w-(weeks[i-1]??1)>=3));
}
console.log('FOCUS',JSON.stringify(rows));
}finally{await server.close()}
