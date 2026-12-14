import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';
import {serialize,deserialize} from '../src/core/save';
import {openEval,closeWeekReport} from '../src/core/opening';
import {openIncidents,incidentDef,optionOpen} from '../src/core/incidents';
import {declineCall} from '../src/core/chat';
import {finishPersonalDay,personalDay} from '../src/core/week-plan';
import {prepareMissions,chooseMission,finishIntro} from '../src/core/mission-flow';
import {draft,launch,available,issue,chooseRoute,proposals,solo,routine,rest,answerCheckIn,pendingCheckIn,type Job} from '../src/core/studio';
import {candidates,openStory,answerStory,limits,storyTone,type Entry} from '../src/core/studio-events';

import {dueReviews} from '../src/core/wordReview';
import {drawStory} from '../src/core/weekly-missions';

// 같은 업무 한 번으로 두 경로를 비교한다. 두 번째 경로에는 원래 가중치와 별도 열람 기록만 쓴다.
function baseline(s:ReturnType<typeof newStoryGame>,events:Entry[],log:Entry[]){
 const w=s.studio!,m=w.mission!;
 const counts=new Map<string,number>();
 for(const e of log)counts.set(e.lead,(counts.get(e.lead)??0)+1);
 const key=[m.slate.seed,w.week,m.selected,s.day,...events.map(e=>e.source)].join('/');
 const winner=drawStory(key,events.map(e=>({id:e.id,lead:e.lead,eligible:true,followUp:!!e.parent})),
   new Set(log.map(e=>e.id)),counts,log.at(-1)?.lead);
 return events.find(e=>e.id===winner?.id);
}
const summary=()=>({read:0,follow:0,dated:0,days:0,transitions:0,repeated:0,alternatives:0});
function run(seed:number,style:number){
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
 const prior:Entry[]=[];
 const trace=[[] as string[],[] as string[]];
 const totals=[summary(),summary()];
 const record=(side:number,pool:Entry[],e:Entry)=>{
   const log=side===0?prior:s.studio!.stories!;
   const t=totals[side]!;
   t.read++;
   if(e.parent){
     t.follow++;
     const first=log.find(x=>x.id===e.parent);
     if(first){t.dated++;t.days+=e.day-first.day;}
   }
   const prev=log.at(-2);
   if(prev&&(prev.parent??prev.id)!==(e.parent??e.id)){
     t.transitions++;
     if(storyTone(prev)===storyTone(e)){
       t.repeated++;
       if(!e.parent&&pool.some(x=>storyTone(x)!==storyTone(e)))t.alternatives++;
     }
   }
   trace[side]!.push([e.day,e.id,pool.map(x=>x.id).join(',')].join(':'));
 };
 for(let day=7;day<91;day++){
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
       if(ids.length&&!chooseMission(s,ids[(seed+day)%ids.length]!,R))throw Error('mission '+day);
       finishIntro(s.studio!);
     }
     const w=draft(s,R);
     const ids=s.members.map(x=>x.id);
     const id=ids[(seed+day)%ids.length]!;
     const pick=solo(id);
     if(id==='T20')pick.approach='dance';
     const talk={task:'care_talk',approach:'listen',members:[id]};
     const joint={task:'train_joint',approach:'order',members:['T01','T02']};
     const mixed:Job[]=[talk,routine(),pick,rest(),joint,solo('T03'),{task:'rel_meal',approach:'store',members:['T01','T20']}];
     const offers=proposals(s,R).map(o=>o.job);
     const a=mixed[(seed+day+Math.floor(day/7))%mixed.length]!;
     const plans:Job[][]=style===0?[w.jobs]:style===1?[[pick,talk],[pick],[solo('T03')]]:
       [...offers.map(j=>[j,a]),[a,pick],[a],...offers.map(j=>[j])];
     if(day===9)chooseRoute(s,w,seed%3,R);
     else w.jobs=[...plans,w.jobs,[routine()],[rest()]].find(jobs=>!issue(s,{...w,jobs},R))??w.jobs;
     if(!launch(s,w,R,true))throw Error('launch '+day+' '+issue(s,w,R));
     act.start(s);
   }else if(!act.hand.start(s))throw Error('hand '+day+' '+s.mode);
   for(let i=0;i<25&&s.phase==='running';i++){
     respond();
     if(pendingCheckIn(s))answerCheckIn(s,R,false);
     act.finishAll(s);
   }
   if(s.phase!=='night')throw Error('phase '+day+' '+s.phase+' '+s.mode+' '+s.chat?.call?.status);
   respond();
   if(!personalDay(s)&&!dueReviews(s).length&&s.studio?.mission){
     const shadow={...s,studio:{...s.studio,stories:prior}};
     const oldPool=candidates(shadow,R);
     const original=baseline(shadow,oldPool,prior);
     if(original){
       prior.push(original);
       if(original.options&&!answerStory(shadow,original.id,original.source,(seed+day)%2))throw Error('baseline answer');
       record(0,oldPool,original);
     }
     const pool=candidates(s,R);
     const rng=s.rng;
     const e=openStory(s,R);
     if(e){
       if(e.options&&!answerStory(s,e.id,e.source,(seed+day)%2))throw Error('answer');
       if(pool.some(x=>x.parent)&&!e.parent)throw Error('follow-up');
       record(1,pool,e);
     }
     if(rng!==s.rng)throw Error('rng');
   }
   act.endDay(s);
   if(day%7===6)s=deserialize(serialize(s));
 }
 const current=s.studio?.stories??[];
 for(const log of [prior,current]){
   expect(log.length).toBeGreaterThan(0);
   expect(new Set(log.map(x=>x.id)).size).toBe(log.length);
   log.forEach((e,i)=>{
     expect(storyTone(e)).toBeTruthy();
     if(i)expect(e.day-log[i-1]!.day).toBeGreaterThan(limits.cooldownDays);
     const week=log.filter(x=>Math.floor(x.day/7)===Math.floor(e.day/7));
     expect(week.length).toBeLessThanOrEqual(limits.weekly);
     expect(week.filter(x=>x.options).length).toBeLessThanOrEqual(limits.choices);
   });
 }
 return {trace,totals};
}
const runs=Number(import.meta.env.VITE_STORY_SEEDS??1);
it('2~13주차 기본·개인·혼합 편성에서 실제 업무와 정산, 주말 저장 후 추첨 순서를 비교한다',()=>{
 const result=[summary(),summary()];
 for(let seed=1;seed<=runs;seed++)for(let style=0;style<3;style++){
   const {trace,totals}=run(seed,style);
   totals.forEach((t,i)=>{
     for(const key of Object.keys(t) as (keyof typeof t)[])result[i]![key]+=t[key];
   });
   if(runs>1)trace.forEach((row,i)=>console.log(i?'CURRENT':'PRIOR',style,seed,row.join(' ')));
 }
 if(runs>1)console.log('보정 전후',result);
},240000);
