import {prepName} from './ending';
import type {GameState} from './model';
import type {Rules} from './config';
import type {Job,StudioState} from './studio';
import {taskDef,taskMinutes} from './tasks';

export type Half='am'|'pm'|'eve';
export const sideUid=(uid:string,index:number)=>uid+"-"+index;
export function bundle(j:Job):Job[]{
  return [j,...(j.alongside??[]).map(x=>({...x,watch:j.watch,concurrent:true}))];
}
export function timetable(jobs:Job[],R:Rules){
  let end=0;
  return jobs.map((job,index)=>{
    const start=Math.max(end,job.half==='eve'?R.hand.slotMinutes.am+R.hand.slotMinutes.pm:job.half==='pm'?R.hand.slotMinutes.am:0);
    end=start+taskMinutes(job);
    const half:Half=start<R.hand.slotMinutes.am?'am':start<R.hand.slotMinutes.am+R.hand.slotMinutes.pm?'pm':'eve';
    return {job,index,start,end,half};
  });
}
/** 오후 칸의 긴 일정이 하루 안에 안 들어가면 그 일정을 오전으로 올리고 오전 일정은 뒤(오후)로 보낸다 (DEC-171). 들어가는 순서가 없으면 null. */
export function morningFirst(jobs:Job[],R:Rules,limit:number):Job[]|null{
  const rows=timetable(jobs,R);
  if((rows.at(-1)?.end??0)<=limit)return null;
  for(const row of rows){
    if(row.half!=='pm'||row.job.half!=='pm')continue;
    const next:Job[]=[{...row.job,half:'am'},...jobs.filter(j=>j!==row.job).map(j=>({...j,half:'pm' as const}))];
    const t=timetable(next,R);
    if((t.at(-1)?.end??0)<=limit&&t[0]!.half==='am')return next;
  }
  return null;
}
export function dayJobs(w:StudioState,d:number){
  if(w.day===w.week*7+d)return w.jobs;
  const am=w.calendar[d],pm=w.afternoons?.[d],eve=w.evenings?.[d];
  return [...(am?[am]:[]),...(pm?[{...pm,half:'pm' as const}]:[]),...(eve?[{...eve,half:'eve' as const}]:[])];
}
export function replaceJob(w:StudioState,d:number,half:Half,index:number,job:Job|null,R:Rules){
  const next=structuredClone(w);
  if(w.day===w.week*7+d){
    const pos=index>=0?index:half==='eve'?w.jobs.length:half==='pm'?w.jobs.filter(j=>j.half!=='eve').length:0;
    // 오전 업무를 줄이거나 삭제해도 오후에 넣은 업무는 오후에 남긴다.
    next.jobs=timetable(w.jobs,R).map(row=>({...row.job,half:row.half}));
    next.jobs.splice(pos,index>=0?1:0,...(job?[{...job,half}]:[]));
  }else{
    const target=half==='am'?next.calendar:half==='eve'?(next.evenings??={}):(next.afternoons??={});
    if(job)target[d]={...job,half};else delete target[d];
  }
  return next;
}
export function endOfDay(s:GameState,R:Rules){
  let end=s.running?.endsAt??s.minute;
  for(const q of s.queue)end=Math.max(end,s.studio?.starts?.[q.uid]??0)+taskMinutes(q);
  return end;
}

export function jobName(j:Job){
  if(j.company)return j.company.label;
  if(j.ending)return prepName[j.ending.kind];
  if(j.task==='practice_group')return '그룹 연습';
  return (j.task==='train_solo'&&({dance:'댄스 연습',weak:'약점 보완',rap:'랩 연습',vocal:'보컬 연습',charm:'매력 연습'} as Record<string,string>)[j.approach])||taskDef(j.task)?.name||j.task;
}
