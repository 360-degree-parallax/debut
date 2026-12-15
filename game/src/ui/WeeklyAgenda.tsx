import type {GameState} from '../core/model';
import {agenda} from '../core/weekly-agenda';
import {dayLabel} from '../core/calendar';
import {offerDetail} from '../core/post';

import {R} from '../game';
import {WeeklyRecord} from './WeeklyRecord';

export function WeeklyAgenda({s}:{s:GameState}){
  const rows=agenda(s,R);
  return <article class="nb-leaf weekly-details">
    <details><summary>오늘부터 4주　{rows.length}건</summary>
    {!rows.length&&<p>등록된 일정이 없어요.</p>}
    {[...new Set(rows.map(r=>r.day))].map(day=>{
      const items=rows.filter(r=>r.day===day);
      return <details key={day}><summary>{dayLabel(day)}　{items[0]?.title}{items.length>1?' 외 '+(items.length-1)+'건':''}</summary>
        {items.map(r=>{
          const src=r.uid&&offerDetail(s,R,r.uid);
          return <details><summary>{r.planned?'예정':'확정'}　{r.title}</summary>
            {src?<>{src.senderName}{src.history.map(h=><p>{h.text}</p>)}</>:<p>{r.detail}</p>}</details>;
        })}</details>;
    })}</details>
    <WeeklyRecord s={s}/>
  </article>;
}
