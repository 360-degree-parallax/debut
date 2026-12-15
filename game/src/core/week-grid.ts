import type {GameState} from './model';
import type {Rules} from './config';
import type {Job,StudioState} from './studio';
import {taskDef,taskMinutes} from './tasks';

export type Half='am'|'pm';
export function timetable(jobs:Job[],R:Rules){
  let end=0;
  return jobs.map((job,index)=>{
    const start=job.half==='pm'?Math.max(end,R.hand.slotMinutes.am):end;
    end=start+taskMinutes(job);
    const half:Half=start<R.hand.slotMinutes.am?'am':'pm';
    return {job,index,start,end,half};
  });
}
export function dayJobs(w:StudioState,d:number){
  if(w.day===w.week*7+d)return w.jobs;
  const am=w.calendar[d],pm=w.afternoons?.[d];
  return [...(am?[am]:[]),...(pm?[{...pm,half:'pm' as const}]:[])];
}
export function replaceJob(w:StudioState,d:number,half:Half,index:number,job:Job|null,R:Rules){
  const next=structuredClone(w);
  if(w.day===w.week*7+d){
    const pos=index>=0?index:half==='pm'?w.jobs.length:0;
    // 오전 업무를 줄이거나 삭제해도 오후에 넣은 업무는 오후에 남긴다.
    next.jobs=timetable(w.jobs,R).map(row=>({...row.job,half:row.half}));
    next.jobs.splice(pos,index>=0?1:0,...(job?[{...job,half}]:[]));
  }else{
    const target=half==='am'?next.calendar:(next.afternoons??={});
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
  if(j.task==='practice_group')return '그룹 연습';
  return (j.task==='train_solo'&&({dance:'댄스 연습',weak:'약점 보완',rap:'랩 연습',vocal:'보컬 연습'} as Record<string,string>)[j.approach])||taskDef(j.task)?.name||j.task;
}
