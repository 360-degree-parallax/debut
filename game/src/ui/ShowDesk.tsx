// 공연 티켓(결산 · 지난 공연 · STORE 판). 공연 준비 · 당일 · 결산 화면은 ui/big/Concert*(DEC-221).
import {R} from '../game';
import {crowdStep} from '../core/crowd';
import type {ConcertResult,ConcertPlan} from '../core/concert';
import {won} from '../core/ledger';
import type {GameState} from '../core/model';
import {songName as song,hall,C} from './big/concert-text';
const concert=(p:ConcertPlan|ConcertResult)=>C.kind[p.kind];

export function Ticket({s,r}:{s:GameState;r:ConcertResult}){
  return <article class="od-ticket"><small>DAY {r.day+1}　/　{hall(r.tier)}</small>
    <strong>{s.group.name} · {concert(r)} {r.cancelled?'취소':''}</strong>
    {!r.cancelled&&<span>{r.seatsSold.toLocaleString()} / {r.seats.toLocaleString()}석 · 팬덤 {r.fandom>0?'+':''}{crowdStep(r.fandom,R)}</span>}
    {r.goods&&<span>한정 굿즈 {r.goods.sold}/{r.goods.quantity}개 · 매출 {won(r.goods.revenue)} · 제작비 {won(r.goods.cost)}</span>}
    <span>매출 {won(r.revenue)} · 비용 {won(r.cost.total)}</span>
    <span>멤버 정산 {won(r.memberPool)} · 회사 손익 {won(r.companyNet,true)}</span>
    <details><summary>비용과 멤버별 정산</summary>
      <p>대관 {won(r.cost.rent)} · 제작 {won(r.cost.production)} · 인건비 {won(r.cost.labor)} · 의상 {won(r.cost.costume)}</p>
      {s.members.map(m=><span>{m.name} {won(r.memberShares[m.id]??0)}　</span>)}
      {r.program?.map(t=><p>{song(s,t.song)} · {s.members.filter(m=>t.members.includes(m.id)).map(m=>m.name).join(' / ')}</p>)}
    </details>
  </article>
}
