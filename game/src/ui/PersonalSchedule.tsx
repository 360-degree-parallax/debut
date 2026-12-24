import { repairs } from '../core/fandom-repair';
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

/** 이 기간의 개인 일정 이름들(HOME 날짜 줄의 한 줄 요약). 없으면 빈 배열. */
export function personalRows(s:GameState,days:number[]):string[] {
  const all=appointments(s);
  return [
    ...days.flatMap(day=>assignmentAt(s,day)??[]).map(j=>`${j.name} ${j.title}`),
    ...all.filter(p=>days.includes(p.day)).map(p=>`${p.name} ${p.story.title}`),
    ...repairs(s,all).filter(r=>days.includes(r.day)).map(r=>`${r.p.name} ${r.p.story.title}`),
  ];
}

export function PersonalSchedule({s,days}:{s:GameState;days:number[]}) {
  const jobs=days.flatMap(day=>assignmentAt(s,day)??[]);
  const all=appointments(s);
  const talks=repairs(s,all).filter(r=>days.includes(r.day));
  const plans=all.filter(p=>days.includes(p.day));
  if (!jobs.length && !plans.length && !talks.length) return null;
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
    {talks.map(r=><div key={r.key} class={r.day===s.day?'is-today':''}>
      <span>DAY {r.day+1} · {'월화수목금토일'[weekday(r.day,calOf(s,F))]}</span>
      <b>{r.p.name}　{r.p.story.title} · 못다 한 얘기</b>
      <small>{r.stage==='acted'?'완료':r.stage==='skipped'?'지나감':r.stage==='open'?'대화':'사과'}</small>
    </div>)}
  </div>;
}
