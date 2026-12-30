import {bundle,dayJobs,timetable,replaceJob,jobName,type Half} from './week-grid';
import {issue,offerList,rest,routine,solo,dilemma,route,jobCost,type Job,type StudioState} from './studio';
import {taskDef} from './tasks';
import {blockOfferTask} from './hand';
import {editCost} from './week-plan';
import type {GameState,HandState} from './model';
import {companySlots,type Ahead} from './company-slots';
import type {Rules} from './config';

export const presets=['지난주 복사','연습 집중','외부 활동','균형 운영','회복 집중'] as const;
export type Preset=typeof presets[number];
const external=(j:Job)=>['현장','대외'].includes(taskDef(j.task)?.area??'');
export function canCopy(w:StudioState){
 return Object.values(w.priorJobs??{}).some(list=>list.some(j=>!j.card));
}
/** 앞날 손패의 칸: 그날 회사가 잡을 칸만 고정으로(오늘 칸을 앞날로 옮기지 않음) */
function companyHand(s:GameState,d:number,R:Rules):HandState['slots']{
 const c=companySlots(s,d,R),pick=(j?:Job)=>j?{type:'fixed' as const,task:j.task,approach:j.approach,members:j.members,time:j.company!.time,label:j.company!.label}:null;
 return {am:pick(c.am),pm:pick(c.pm),eve:pick(c.eve)};
}
export function project(s:GameState,d:number,R:Rules):GameState{
 const day=s.day-s.day%7+d;
 // 앞날 손패는 비운다. 다만 블록용 제안(DEC-178)은 시한 안이면 그날에도 남아 있으므로 그대로 둔다(앞날 칸 검사용).
 return day===s.day?s:{...s,ahead:true,day,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day,slots:companyHand(s,d,R),cards:s.hand.cards.filter(c=>c.kind==='chance'&&c.expires>=day&&blockOfferTask(R,c.task))}:null} as GameState&Ahead;
}
export function propose(s:GameState,w:StudioState,R:Rules,mode:Preset,locked=(d:number)=>false){
 let next=structuredClone(w);
 const edits:string[]=[],skipped:string[]=[];
 const off=mode==='외부 활동',copy=mode==='지난주 복사';
 const options=offerList(s,R).map(o=>o.job).filter(external);
 const names=(job:Job)=>bundle(job).map(j=>jobName(j)+' '+j.members.map(id=>s.members.find(m=>m.id===id)?.name).join('·')).join(' + ')+(job.watch?' + 참관':'');
 const today=s.day%7;
 for(let d=today;d<5&&(w.week>0||!!s.firstWeek08?.free);d++){
   const t=project(s,d,R);
   if(locked(d)||dilemma(t,w,R)||(d===3&&route(w)===0))continue;
   const previous=timetable(w.priorJobs?.[d]??[],R);
   for(const half of ['am','pm'] as Half[]){
     const label='월화수목금'[d]+(half==='am'?' 오전':' 오후');
     const current=timetable(dayJobs(next,d),R).filter(row=>row.half===half);
     const old=current[0];
     if(w.pinned?.includes(d+'-'+half)||current.length>1||old?.job.card||old?.job.company||old?.job.task==='care_leave')continue;
     const before=previous.filter(r=>r.half===half&&!r.job.ending);
     const member=[...s.members].sort((a,b)=>b.state.stamina-a.state.stamina)[d%s.members.length];
     const training=member&&member.state.stamina>R.studio.lowStamina?solo(member.id):rest();
     const free=options.find(o=>!dayJobs(next,d).some(j=>j.card===o.card));
     const jobs=copy?before.map(r=>r.job):off?(d===today&&free?[free]:[]):
       mode==='회복 집중'?[rest()]:mode==='균형 운영'&&half==='pm'?[...(d===today&&free?[free]:[]),rest()]:
       half==='am'?[routine()]:[training,routine()];
     if(!jobs.length)continue;
     if(copy&&(jobs.length!==1||jobs[0]?.card)){skipped.push(label+' · 전용 카드 또는 복수 일정');continue}
     let why='';
     for(const job of jobs){
       const candidate=replaceJob(next,d,half,old?.index??-1,job,R);
       const list=dayJobs(candidate,d);
       why=issue(t,{...candidate,day:t.day,jobs:list},R);
       if(why)continue;
       if(!old||names(old.job)!==names(job)||old.job.approach!==job.approach||old.job.card!==job.card){
         next=candidate;
         edits.push(label+' · '+(old?names(old.job):'빈칸')+' → '+names(job));
       }
       break;
     }
     if(why)skipped.push(label+' · '+why);
   }
 }
 const cost=editCost(s,w,next,R);
 let balance=s.company.balance-cost.fee;
 for(let d=today;d<5;d++)for(const j of dayJobs(next,d))balance-=jobCost(s,j,R);
 const error=cost.error||(balance<R.support.minBalance&&balance<s.company.balance?'주간 비용이 부족해요.':'');
 if(off&&!edits.length)skipped.push('이번 주에 바로 배치할 수 있는 외부 제안이 없어요.');
 return {next,edits,skipped,error,price:cost.text};
}
