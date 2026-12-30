import {schedule} from './schedule';
import {duoSig} from './duo-practice';
import {offerCards} from './post';
import {prepName,sameAir,type Air,type Prep} from './ending';
import type {GameState} from './model';
import type {Rules} from './config';
import {bundle,dayJobs,jobName,timetable,replaceJob,type Half} from './week-grid';
import {project} from './plan-tools';
import {editCost} from './week-plan';
import {blockOfferTask,programsFor,lessonOver,SUPPORT_TEXT} from './hand';
import {taskDef,approachOpen} from './tasks';
import {isCare} from './care';
import {weeklyPrograms,offerList,fanOffers,issue,firstJoint,dilemma,route,jobCost,type StudioState,type Job} from './studio';

const usageKey=(task:string,who:string[])=>['slot_walk','slot_sleep'].includes(task)?task+who[0]:task;
export const periods=Array.from({length:15},(_,key)=>{
 const day=key%5,half:Half=key<5?'am':key<10?'pm':'eve';
 return {key,day,half,label:'월화수목금'[day]+(key<5?' 오전':key<10?' 오후':' 저녁')};
});
export function board(s:GameState,w:StudioState,R:Rules){
 return periods.map(p=>{
  const {day,half}=p,t=project(s,day,R),past=t.day<s.day;
  const jobs=past?w.actual?.[day]??[]:dayJobs(w,day);
  const rows=timetable(jobs,R).filter(x=>x.half===half),job=rows[0]?.job;
  const fixed=past||!!job?.company||!!job?.card&&s.post?.cases[job.card]?.status==='booked'||!!firstJoint(t,R)||dilemma(t,w,R)||day===3&&route(w)===0||
    !!w.pinned?.includes(day+'-'+half)||rows.length>1||
    !!job&&(job.card?!blockOfferTask(R,job.task)&&!isCare(job.task):!job.ending&&!job.task.startsWith('slot_')&&!['free_time','practice_group','rest_dorm','train_solo','co_report','co_ceo','care_talk','rel_meal','pr_fan','train_variety','sched_rest','pr_monitor','care_clinic','lesson_ext','care_dinner','train_team4','train_open','song_rehearsal','rest_out','care_leave','rel_mediate'].includes(job.task)||
    job.task==='co_report'&&job.approach!=='plain'||job.approach==='weak');
  return {...p,job,index:rows[0]?.index??-1,fixed,past};
 });
}
export const categories=['연습','콘텐츠','케어','매니저'] as const;
export function category(j:Job){
 if(/^(slot_warm|slot_sound|slot_extra|slot_demo|train|lesson|practice|song)/.test(j.task))return 0;
 if(/^(slot_(meal|check|snack|walk|film|sleep|talk|out|letter)|care|rest|rel|sched_rest)/.test(j.task))return 2;
 return /^(slot_(photo|hello|dance|listen|radio|sign|local|live|edit|audition)|field|fan|concert|variety|pr_fan|ad_small|overseas)/.test(j.task)?1:3;
}
export function scheduleName(j:Job){
 if(j.company)return j.company.label;
 if(j.ending)return prepName[j.ending.kind];
 if(j.task==='sched_rest'&&j.approach==='half')return '개인 휴식';
 if(j.task==='train_variety'&&j.approach==='camera')return '카메라 연습';
 if(j.task==='pr_fan'&&j.approach==='letter')return '영상 편지';
 if(j.task==='pr_monitor'&&j.approach==='quick')return '여론 모니터링';
 if(j.task==='field_shoot')return '단체 촬영';
 if(j.task==='rest_dorm')return '함께 휴식';
 return jobName(j);
}
export function scheduleOptions(s:GameState,day:number,R:Rules):Job[]{
 const t=project(s,day,R);
 const standard=programsFor(t,R).flatMap(p=>{
  if(p.task!=='train_solo')return [{task:p.task,approach:p.approach,members:[]} as Job];
  return taskDef(p.task)!.approaches.filter(a=>approachOpen(t,a,R)).map(a=>({task:p.task,approach:a.id,members:[]} as Job));
 });
 const offer=s.schedule?.stock.offer;
 const audition:Job[]=offer&&t.day>offer-7&&t.day<=offer?s.members.filter(m=>s.schedule?.stock['audition'+m.id]===offer).map(m=>({task:'field_escort',approach:taskDef('field_escort')!.approaches[0]!.id,members:[m.id]})):[];
 return [...standard,...audition,...weeklyPrograms(t,R).map(p=>({...p,members:[]})),
  ...(t.day===s.day?offerList(s,R).filter(o=>!offerCards(s).some(c=>c.uid===o.job.card)).map(o=>o.job):[]),...fanOffers(t,R).filter(o=>!o.block).map(o=>o.job)];
}
export function describe(s:GameState,j?:Job){
 return j?bundle(j).map(x=>[s.members.find(m=>m.id===x.members[0])?.name,scheduleName(x)].filter(Boolean).join(' ')).join(' · ')+(j.watch?' · 참관':''):'빈칸';
}
/** 고른 칸에 일 하나를 넣는다(null이면 비움). 고정 칸은 건너뛰고, 비용 · 잔고 · 겹침을 함께 본다. */
export function arrange(s:GameState,w:StudioState,R:Rules,keys:number[],j:Job|null){
 let next=w;
 const edits:string[]=[],skipped:string[]=[];
 const fail=(error:string)=>({next:w,edits,skipped,error,cost:''});
 if(j?.ending){
  const e=j.ending;
  if(keys.length!==1||board(s,w,R).some(c=>c.key!==keys[0]&&c.job?.ending&&sameAir(c.job.ending,e)))
    return fail('같은 방송에는 한 번만 준비할 수 있어요.');
 }
 // 제안 카드는 한 칸에만. 보통은 오늘 칸만, 블록용 제안(DEC-178)은 이번 주 남은 날 칸에도 넣을 수 있다.
 if(j?.card&&(keys.length!==1||(blockOfferTask(R,j.task)?keys[0]!%5<s.day%7:keys[0]!%5!==s.day%7)))return fail('제안 카드는 오늘 한 칸에만 넣을 수 있어요.');
 for(const cell of board(s,w,R)){
  const {day,half,job,label}=cell;
  if(!keys.includes(cell.key))continue;
  if(cell.fixed){skipped.push(label+' 고정');continue}
  const from=describe(s,job),to=describe(s,j??undefined);
  if(JSON.stringify(job?.individual)===JSON.stringify(j?.individual)&&from===to&&job?.card===j?.card&&job?.approach===j?.approach&&!!job?.shortform===!!j?.shortform&&duoSig(job)===duoSig(j)){skipped.push(label+' 동일');continue}
  const i=timetable(dayJobs(next,day),R).find(r=>r.half===half)?.index??-1;
  next=replaceJob(next,day,half,i,j,R);
  edits.push(label+'　'+from+' → '+to);
 }
 if(!edits.length)return fail(skipped[0]??'시간대를 골라 주세요.');
 // 같은 제안을 이번 주 두 날에 넣지 않는다(실행하는 날 손패에서 빠지므로 둘째 날은 막힘).
 const seen=new Set<string>();
 for(let day=s.day%7;day<5;day++)for(const j of dayJobs(next,day)){
  if(!j.card){
    if(j.task==='field_escort'&&!j.company&&!j.ending&&s.schedule?.stock.offer){
      if(seen.has('audition'))return fail(R.weekBlocks.text.offerUsed);
      seen.add('audition');
    }
    continue;
  }
  if(seen.has(j.card))return fail(R.weekBlocks.text.offerUsed);
  seen.add(j.card);
 }
 if(j?.task==='lesson_ext'){
  const remaining=Array.from({length:5-s.day%7},(_,i)=>dayJobs(next,s.day%7+i)).flat();
  if(lessonOver(s,R,remaining))return fail(SUPPORT_TEXT.ui.lessonLimit);
 }
 const c=editCost(s,w,next,R);
 if(c.error)return fail(c.error);
 const uses=new Map<string,number>();
 for(const x of s.schedule?.history??[]){
   if(Math.floor(x.day/7)!==w.week)continue;
   const k=usageKey(x.task,x.who);uses.set(k,(uses.get(k)??0)+1);
 }
 let cash=s.company.balance-c.fee;
 for(let day=s.day%7;day<5;day++){
  const t=project(s,day,R),jobs=dayJobs(next,day);
  if(jobs.length&&keys.some(k=>k%5===day)){
   const problem=issue(t,{...next,day:t.day,jobs},R);
   if(problem)return fail('월화수목금'[day]+'요일 · '+problem);
  }
  for(const j of jobs){
    const k=usageKey(j.task,j.members),limit=schedule[j.task]?.limit;
    uses.set(k,(uses.get(k)??0)+1);
    if(limit&&uses.get(k)!>limit)return fail(schedule[j.task]!.name+' · 주 '+limit+'회까지 가능해요.');
    cash-=jobCost(t,j,R);
  }
 }
 if(cash<s.company.balance&&cash<R.support.minBalance)return fail('남은 일정 비용이 부족해요.');
 return {next,edits,skipped,error:'',cost:c.text};
}

// 고정 방송일에는 손패 화면으로 전환된다. 주간표에서 실제 실행할 수 있는 앞선 날만 쓴다.
export function prepOptions(s:GameState,w:StudioState,R:Rules,air:Air,kind:Prep['kind']){
 const cells=board(s,w,R);
 const scheduled=cells.find(c=>c.job?.ending&&sameAir(c.job.ending,air));
 const ending:Prep={kind,day:air.day,cycle:air.cycle,show:air.show};
 const job:Job=kind==='duo'?{task:'train_joint',approach:'free',members:['T20','T02'],ending}:
   {task:'train_solo',approach:'dance',members:['T02'],ending};
 return cells.flatMap(c=>{
   if(c.fixed||c.job?.alongside?.length||c.job?.watch||w.week*7+c.day>=air.day||
     scheduled&&scheduled.key!==c.key||c.job?.ending&&!sameAir(c.job.ending,air))return [];
   const result=arrange(s,w,R,[c.key],job);
   if(result.error)return [];
   const day=dayJobs(result.next,c.day);
   if(!timetable(day,R).some(x=>x.job.ending&&sameAir(x.job.ending,air)&&x.half===c.half))return [];
   return [{cell:c,result,change:editCost(s,w,result.next,R)}];
 }).sort((a,b)=>Number(!!a.cell.job)-Number(!!b.cell.job)||
   b.cell.day-a.cell.day||b.cell.key-a.cell.key);
}
