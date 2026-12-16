import type {GameState} from './model';
import type {Rules} from './config';
import {bundle,dayJobs,jobName,timetable,replaceJob,type Half} from './week-grid';
import {project} from './plan-tools';
import {editCost} from './week-plan';
import {issue,firstJoint,dilemma,route,jobCost,rest,routine,type StudioState,type Job} from './studio';

export const periods=Array.from({length:10},(_,key)=>{
 const day=key%5,half:Half=key<5?'am':'pm';
 return {key,day,half,label:'월화수목금'[day]+(key<5?' 오전':' 오후')};
});
export function board(s:GameState,w:StudioState,R:Rules){
 return periods.map(p=>{
  const {day,half}=p,t=project(s,day,R),past=t.day<s.day;
  const jobs=past?w.actual?.[day]??[]:dayJobs(w,day);
  const rows=timetable(jobs,R).filter(x=>x.half===half),job=rows[0]?.job;
  const fixed=past||!!firstJoint(t,R)||dilemma(t,w,R)||day===3&&route(w)===0||
    !!w.pinned?.includes(day+'-'+half)||rows.length>1||jobs.some(x=>x.task==='care_leave')||
    !!job&&(!!job.card||!['practice_group','rest_dorm','train_solo','co_report'].includes(job.task)||
    job.task==='co_report'&&job.approach!=='plain'||job.approach==='weak');
  return {...p,job,index:rows[0]?.index??-1,fixed,past};
 });
}
export type Choice='dance'|'vocal'|'rap'|'group'|'rest'|'watch'|'report'|'clear';
export function describe(s:GameState,j?:Job){
 return j?bundle(j).map(x=>[s.members.find(m=>m.id===x.members[0])?.name,jobName(x)].filter(Boolean).join(' ')).join(' · ')+(j.watch?' · 참관':''):'빈칸';
}
function compose(old:Job|undefined,who:string,choice:Choice,pair:boolean):Job|null|string{
 if(who==='all')return choice==='group'?routine():choice==='rest'?rest():null;
 const manager=who==='manager';
 if(old&&['practice_group','rest_dorm'].includes(old.task)&&(manager||choice==='clear'))return '전체에서 단체 일정을 먼저 변경해 주세요.';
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
export function arrange(s:GameState,w:StudioState,R:Rules,keys:number[],who:string,choice:Choice,pair=false){
 let next=w;
 const edits:string[]=[],skipped:string[]=[];
 const fail=(error:string)=>({next:w,edits,skipped,error,cost:''});
 for(const cell of board(s,w,R)){
  const {day,half,job,label}=cell;
  if(!keys.includes(cell.key))continue;
  if(cell.fixed){skipped.push(label+' 고정');continue}
  const j=compose(job,who,choice,pair);
  if(typeof j==='string'){skipped.push(label+' '+j);continue}
  const from=describe(s,job),to=describe(s,j??undefined);
  if(from===to){skipped.push(label+' 동일');continue}
  const i=timetable(dayJobs(next,day),R).find(r=>r.half===half)?.index??-1;
  next=replaceJob(next,day,half,i,j,R);
  edits.push(label+'　'+from+' → '+to);
 }
 if(!edits.length)return fail(skipped[0]??'시간대를 골라 주세요.');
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
