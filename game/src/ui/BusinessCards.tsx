import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {amount,businessOffers,details,economicIndex,economicTasks,investStart,reliefStart,reserve,weekendOffer} from '../core/economy';
import {scheduleBusiness} from '../core/business-plan';
import {arrange,board} from '../core/week-ac';
import {money} from './num';

export function BusinessCards({s,w,put}:{s:GameState;w:StudioState;put:(w:StudioState)=>void}){
  const [open,select]=useState(-1);
  if(!w.week||s.day%7>=5)return null;
  const cards=businessOffers(s),offer=weekendOffer(s);
  const pending=board(s,w,R).filter(c=>!c.past&&c.job&&economicIndex(c.job.task)>=0);
  return <section class="st-box business-cards">
    <b>수익과 투자 · 보유 {money(s.company.balance)}</b>
    <small>평일 외부 업무는 주 2건까지, 병행 일정 교체는 주 1회까지예요.</small>
    {offer&&<small>토요일 외주 · {offer[0]} +{offer[2]}만 원 · 주말에 선택</small>}
    {pending.map(c=>{
      const i=economicIndex(c.job!.task),r=arrange(s,w,R,[c.key],null);
      return <button key={c.key} disabled={!!r.error} onClick={()=>put(r.next)}>{c.label} · {economicTasks[i]!.name} · 일정에서 빼기 {r.error||r.cost}</button>;
    })}
    {cards.filter(i=>!pending.some(c=>economicIndex(c.job!.task)===i)).map(i=>{
      const task=economicTasks[i]!,v=amount(s,i),r=open===i?scheduleBusiness(s,w,R,i):null;
      return <div key={i}>
        <button type="button" aria-expanded={!!r} onClick={()=>select(r?-1:i)}>
          {task.name} · {task.minutes}분 · {v>0?'+':''}{money(v)}
        </button>
        {r&&<div class="business-preview">
          <small>{details(i)} {i>=investStart&&i<reliefStart?'결제 후 '+money(reserve(s))+' 이상 유지':''}</small>
          <small>{r.error||r.label}</small>
          {!r.error&&<button onClick={()=>{put(r.next);select(-1)}}>일정에 넣기</button>}
        </div>}
      </div>;
    })}
  </section>;
}
