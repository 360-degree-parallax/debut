import {duoSig} from './duo-practice';
import {offerCards} from './post';
import {prepName,sameAir,type Air,type Prep} from './ending';
import type {GameState} from './model';
import type {Rules} from './config';
import {bundle,dayJobs,jobName,timetable,replaceJob,type Half} from './week-grid';
import {project} from './plan-tools';
import {editCost} from './week-plan';
import {blockOfferTask,programsFor} from './hand';
import {taskDef,approachOpen} from './tasks';
import {isCare} from './care';
import {weeklyPrograms,offerList,fanOffers,issue,firstJoint,dilemma,route,jobCost,rest,routine,type StudioState,type Job} from './studio';

export const periods=Array.from({length:10},(_,key)=>{
 const day=key%5,half:Half=key<5?'am':'pm';
 return {key,day,half,label:'월화수목금'[day]+(key<5?' 오전':' 오후')};
});
export function board(s:GameState,w:StudioState,R:Rules){
 return periods.map(p=>{
  const {day,half}=p,t=project(s,day,R),past=t.day<s.day;
  const jobs=past?w.actual?.[day]??[]:dayJobs(w,day);
  const rows=timetable(jobs,R).filter(x=>x.half===half),job=rows[0]?.job;
  const fixed=past||!!job?.card&&s.post?.cases[job.card]?.status==='booked'||!!firstJoint(t,R)||dilemma(t,w,R)||day===3&&route(w)===0||
    !!w.pinned?.includes(day+'-'+half)||rows.length>1||
    !!job&&(job.card?!blockOfferTask(R,job.task)&&!isCare(job.task):!job.ending&&!['practice_group','rest_dorm','train_solo','co_report','care_talk','rel_meal','pr_fan','train_variety','sched_rest','pr_monitor','care_clinic','lesson_ext','care_dinner','train_team4','train_open','song_rehearsal','rest_out','care_leave','rel_mediate'].includes(job.task)||
    job.task==='co_report'&&job.approach!=='plain'||job.approach==='weak');
  return {...p,job,index:rows[0]?.index??-1,fixed,past};
 });
}
export type Choice='dance'|'vocal'|'rap'|'group'|'rest'|'watch'|'report'|'clear';
export const categories=['연습','콘텐츠','케어','매니저'] as const;
export function category(j:Job){
 if(/^(train|lesson|practice|song)/.test(j.task))return 0;
 if(/^(care|rest|rel|sched_rest)/.test(j.task))return 2;
 return /^(field|fan|concert|variety|pr_fan|ad_small|overseas)/.test(j.task)?1:3;
}
export function scheduleName(j:Job){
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
 return [...standard,...weeklyPrograms(t,R).map(p=>({...p,members:[]})),
  ...(t.day===s.day?offerList(s,R).filter(o=>!offerCards(s).some(c=>c.uid===o.job.card)).map(o=>o.job):[]),...fanOffers(t,R).filter(o=>!o.block).map(o=>o.job)];
}
export function describe(s:GameState,j?:Job){
 return j?bundle(j).map(x=>[s.members.find(m=>m.id===x.members[0])?.name,scheduleName(x)].filter(Boolean).join(' ')).join(' · ')+(j.watch?' · 참관':''):'빈칸';
}
function compose(old:Job|undefined,who:string,choice:Choice,pair:boolean):Job|null|string{
 if(who==='all')return choice==='group'?routine():choice==='rest'?rest():null;
 const manager=who==='manager';
 if(old&&['practice_group','rest_dorm'].includes(old.task)&&(manager||choice==='clear'))return '전체에서 단체 일정을 먼저 변경해 주세요.';
 if(old&&!['train_solo','co_report','practice_group','rest_dorm'].includes(old.task)){
  if(manager&&choice==='watch')return '참관할 개인 연습이 필요해요.';
  if(choice==='clear')return old.members.includes(who)||manager&&!old.members.length?null:'선택한 인물의 배정이 없어요.';
 }
 const jobs=(old?bundle(old):[]).filter(x=>x.task==='train_solo'||x.task==='co_report')
   .map(({task,approach,members})=>({task,approach,members}));
 const personal=jobs.filter(j=>j.task==='train_solo'&&!(choice==='clear'&&j.members.includes(who)));
 if(!manager&&choice!=='clear'){
  const assigned=personal.find(j=>j.members.includes(who));
  if(assigned)assigned.approach=choice;
  else personal.push({task:'train_solo',approach:choice,members:[who]});
 }
 const watch=manager?choice==='watch':pair||!!old?.watch;
 if(manager&&watch&&!personal.length)return '참관할 개인 연습이 필요해요.';
 if(manager?choice==='report':!watch&&jobs.some(j=>j.task==='co_report'))personal.push({task:'co_report',approach:'plain',members:[]});
 const [main,...alongside]=personal;
 return main?{...main,...(alongside.length?{alongside}:{}),...(watch?{watch:true}:{})}:null;
}
export function arrange(s:GameState,w:StudioState,R:Rules,keys:number[],who:string,choice:Choice|Job|null,pair=false){
 let next=w;
 const edits:string[]=[],skipped:string[]=[];
 const fail=(error:string)=>({next:w,edits,skipped,error,cost:''});
 if(choice&&typeof choice!=='string'&&choice.ending){
  const e=choice.ending;
  if(keys.length!==1||board(s,w,R).some(c=>c.key!==keys[0]&&c.job?.ending&&sameAir(c.job.ending,e)))
    return fail('같은 방송에는 한 번만 준비할 수 있어요.');
 }
 // 제안 카드는 한 칸에만. 보통은 오늘 칸만, 블록용 제안(DEC-178)은 이번 주 남은 날 칸에도 넣을 수 있다.
 if(choice&&typeof choice!=='string'&&choice.card&&(keys.length!==1||(blockOfferTask(R,choice.task)?keys[0]!%5<s.day%7:keys[0]!%5!==s.day%7)))return fail('제안 카드는 오늘 한 칸에만 넣을 수 있어요.');
 for(const cell of board(s,w,R)){
  const {day,half,job,label}=cell;
  if(!keys.includes(cell.key))continue;
  if(cell.fixed){skipped.push(label+' 고정');continue}
  const j=typeof choice==="string"?compose(job,who,choice,pair):choice;
  if(typeof j==='string'){skipped.push(label+' '+j);continue}
  const from=describe(s,job),to=describe(s,j??undefined);
  if(from===to&&job?.card===j?.card&&job?.approach===j?.approach&&!!job?.shortform===!!j?.shortform&&duoSig(job)===duoSig(j)){skipped.push(label+' 동일');continue}
  const i=timetable(dayJobs(next,day),R).find(r=>r.half===half)?.index??-1;
  next=replaceJob(next,day,half,i,j,R);
  edits.push(label+'　'+from+' → '+to);
 }
 if(!edits.length)return fail(skipped[0]??'시간대를 골라 주세요.');
 // 같은 제안을 이번 주 두 날에 넣지 않는다(실행하는 날 손패에서 빠지므로 둘째 날은 막힘).
 const seen=new Set<string>();
 for(let day=s.day%7;day<5;day++)for(const j of dayJobs(next,day)){
  if(!j.card)continue;
  if(seen.has(j.card))return fail(R.weekBlocks.text.offerUsed);
  seen.add(j.card);
 }
 const c=editCost(s,w,next,R);
 if(c.error)return fail(c.error);
 let cash=s.company.balance-c.fee;
 for(let day=s.day%7;day<5;day++){
  const t=project(s,day,R),jobs=dayJobs(next,day);
  if(jobs.length&&keys.some(k=>k%5===day)){
   const problem=issue(t,{...next,day:t.day,jobs},R);
   if(problem)return fail('월화수목금'[day]+'요일 · '+problem);
  }
  for(const j of jobs)cash-=jobCost(t,j,R);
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
   const result=arrange(s,w,R,[c.key],'all',job,false);
   if(result.error)return [];
   const day=dayJobs(result.next,c.day);
   if(!timetable(day,R).some(x=>x.job.ending&&sameAir(x.job.ending,air)&&x.half===c.half))return [];
   return [{cell:c,result,change:editCost(s,w,result.next,R)}];
 }).sort((a,b)=>Number(!!a.cell.job)-Number(!!b.cell.job)||
   b.cell.day-a.cell.day||b.cell.key-a.cell.key);
}
