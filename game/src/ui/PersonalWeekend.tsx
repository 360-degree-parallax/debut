import {weekday} from '../core/calendar';
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {personalChoices,editCost,saveEdit,finishPersonalDay} from '../core/week-plan';
import {WeekendResearch} from './pulse/WordReview';

export function PersonalWeekend({s,run}:{s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const [error,showError]=useState('');
  const w=draft(s,R),day=s.day,d=day%7;
  return <section class="fw8-card fw8-rest">
    <header><b>매니저 휴무</b><em>{weekday(day,s.calendar!)===5?'토요일':'일요일'}</em></header>
    <h2>오늘은 개인 일정만 있어요.</h2>
    <p>비워 둔 시간에는 쉬어요.</p>
    {(['am','pm'] as const).map(half=>{
      const slot=d+'-'+half;
      return <section key={slot}><b>{half==='am'?'오전':'오후'}</b>
        <div class="fw8-actions">{personalChoices(s,day,half).map(label=>{
          const next={...w,personal:{...w.personal,[slot]:label}};
          const c=editCost(s,w,next,R);
          return <button key={label} aria-pressed={(w.personal?.[slot]??'휴식')===label}
            onClick={()=>run(x=>showError(saveEdit(x,w,next,R)))}>{label}{c.text&&<small>{c.text}</small>}</button>;
        })}</div>
      </section>;
    })}
    {error&&<p role="alert">{error}</p>}
    <WeekendResearch s={s} run={run}/>
    <button class="primary" onClick={()=>run(x=>{finishPersonalDay(x,R,day)})}>오늘의 정산　›</button>
  </section>;
}
