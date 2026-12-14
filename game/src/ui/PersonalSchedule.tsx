import { appointments } from '../core/fandom-promise';
import { calOf, weekday, weekStartOf } from '../core/calendar';
import { TEST_FIXTURE as F } from '../core/config';
import type { GameState } from '../core/model';
import { assignmentAt } from '../core/personal-settlement';
import './monthreport.css';

export function currentDays(s:GameState) {
  const start=weekStartOf(s.day,calOf(s,F));
  return Array.from({length:7},(_,i)=>start+i);
}

export function PersonalSchedule({s,days}:{s:GameState;days:number[]}) {
  const jobs=days.flatMap(day=>assignmentAt(s,day)??[]);
  const plans=appointments(s).filter(p=>days.includes(p.day));
  if (!jobs.length && !plans.length) return null;
  return <div class="rv-schedule" aria-label="멤버 개인 일정">
    {jobs.map(job=>{
      const done=s.processed.includes('personal:work:'+job.day);
      const today=job.day===s.day;
      return <div key={job.day} class={today?'is-today':''}>
        <span>DAY {job.day+1} · {'월화수목금토일'[weekday(job.day,calOf(s,F))]}</span>
        <b>{job.name}　{job.title}</b>
        <small>{done?'완료':today?'오늘':'확정'}</small>
      </div>;
    })}
    {plans.map(p=><div key={p.key} class={p.day===s.day?'is-today':''}>
      <span>DAY {p.day+1} · {'월화수목금토일'[weekday(p.day,calOf(s,F))]}</span>
      <b>{p.name}　{p.story.title}</b>
      <small>{p.result==='keep'?'이행':p.result==='cancel'?'취소':p.shifted?'변경':'약속'}</small>
    </div>)}
  </div>;
}
