// 날짜별 내역: 통장의 흐름에서 여는 전체 판(DEC-239 · 376).
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {cashFlow} from '../../core/cash-flow';
import {available} from '../../core/studio';
import {cashToday} from '../work-summary';
import {StudioMeter} from '../Studio';
import {StatusBand} from '../HomeBits';
import type {Flow} from './money-view';
import {T,fill} from './common';

const M=T.money;
const won=(v:number)=>v.toLocaleString('ko-KR')+M.won;

export function Days({s,f,current,close}:{s:GameState;f:Flow;current:boolean;close:()=>void}){
  const plan=cashFlow(s,R),today=cashToday(s);
  // 기간은 고른 보기를 따름. 달은 4주라 주 경계와 맞음
  const first=f.from;
  const weeks=Array.from({length:4},(_,i)=>{
    const start=first+(3-i)*7,rows=f.rows.filter(r=>r.day>=start&&r.day<start+7);
    return {start,rows,income:rows.reduce((n,r)=>n+Math.max(0,r.by),0),spent:rows.reduce((n,r)=>n+Math.max(0,-r.by),0)};
  }).filter(w=>w.rows.length);
  const line=(label:string,value:string,down=false)=><p class="tr-line" key={label}><span>{label}</span><b class={down?'is-down':''}>{value}</b></p>;
  return <div class="mn-days" data-money-days>
    <div class="mn-days-head"><h3>{M.days} · {fill(M.month,{n:f.month+1})}</h3><button type="button" class="mn-close" onClick={close}>{M.close}</button></div>
    <div class="mn-days-body tr-scroll">
      <section>
        {current&&<>
          {line(M.start,won(today.start))}
          {today.entries.map((e,i)=><p class="tr-line" key={'e'+i}><span>{e.label}</span><b class={e.by<0?'is-down':'is-up'}>{e.by>0?'+':''}{won(e.by)}</b></p>)}
          {line(M.change,(today.total>0?'+':'')+won(today.total),today.total<0)}
          <p class="tr-muted">{M.fixedNote}</p>
          {line(M.fixedLeft,won(plan.fixed))}
          {line(M.booked,won(plan.booked))}
          {plan.production>0&&line('앨범 제작비 (매출 반영 전)',won(plan.production))}
          {line(M.expected,won(plan.remaining),plan.remaining<0)}
          <p class="tr-muted">{M.note}</p>
          {available(s,R)&&<StudioMeter s={s}/>}
          <StatusBand s={s} line/>
        </>}
        {!current&&<>{line(M.monthStart,won(f.start))}{line(M.income,'+'+won(f.income))}{line(M.spent,'−'+won(f.spent),f.spent>0)}{line(M.monthEnd,won(f.end))}</>}
      </section>
      <section>
        {!weeks.length&&<p>{M.none}</p>}
        {weeks.map((w,i)=><details key={w.start} open={i===0}>
          <summary>{fill(M.weekNo,{n:w.start/7+1})}　{(w.income-w.spent>0?'+':'')+won(w.income-w.spent)}</summary>
          <p class="tr-muted">{M.income} {won(w.income)} · {M.spent} {won(w.spent)}</p>
          {[...w.rows].reverse().map((r,j)=><p class="tr-line" key={j}><span>DAY {r.day+1}　{r.label}</span><b class={r.by<0?'is-down':'is-up'}>{r.by>0?'+':''}{won(r.by)}</b></p>)}
        </details>)}
      </section>
    </div>
  </div>;
}
