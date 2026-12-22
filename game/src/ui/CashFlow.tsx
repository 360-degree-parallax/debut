import type {GameState} from '../core/model';
import {cashFlow} from '../core/cash-flow';
import {R} from '../game';

const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
export function CashFlow({s}:{s:GameState}){
 const f=cashFlow(s,R);
 return <section class="ws-cashflow" style={{fontSize:13,overflowWrap:'anywhere',marginBlock:12}}>
  <strong>이번 주 자금</strong>
  {([['현재 잔고',s.company.balance],['남은 고정비',f.fixed],['시작 전 일정 비용',f.booked],['지출 후 예상 잔고',f.remaining]] as const).map(([label,value])=>
   <div key={label} style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:6,paddingBlock:5}}>
    {label}<b style={{color:value<0?'var(--t-day-orange)':'inherit'}}>{won(value)}</b></div>)}
  {f.remaining<0&&<p>예정 지출이 잔고를 초과해요.</p>}
  <small>변동 수입·레슨비·진행 중인 업무 제외</small>
  <h3>최근 4주 거래</h3>
  {!f.weeks.length&&<p>기록된 거래가 없어요.</p>}
  {f.weeks.map(w=><details key={w.start}>
    <summary style={{paddingBlock:14,cursor:'pointer'}}>{w.start/7+1}주차　{won(w.net)} · {w.rows.length}건</summary>
    <p>수입 {won(w.income)} · 지출 {won(w.spent)}</p>
    {w.rows.map(e=><p>DAY {e.day+1}　{e.label}　{won(e.by)}</p>)}
  </details>)}
 </section>
}
