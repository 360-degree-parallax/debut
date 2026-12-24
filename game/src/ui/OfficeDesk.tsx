import type {GameState} from '../core/model';
import {companySummary} from '../core/company-growth';
import {ensureOps} from '../core/company';
import {won} from '../core/ledger';
import {R} from '../game';

export type DeskProps={s:GameState;run:(f:(x:GameState)=>void)=>void};
export const ranks={manager:'매니저',senior:'선임 매니저',chief:'실장'};
export const outcomes={accepted:'인상안 승인',partial:'일부 인상',refused:'인상안 반려',offended:'협상 결렬',closed:'협상 마감'};
/** 회사 장부에 딸린 것: 외부 투자 유치 · 누적 영업이익 · 컴백별 제작비(시설 사기는 TeamOffice 「시설」) */
export function CompanyExtra({s,run}:DeskProps){
  const book=companySummary(s);
  return <section class="od">
    {s.career?.rank==='chief'&&!s.ops?.invested&&!s.ops?.offer&&<button onClick={()=>run(x=>{
      const ops=ensureOps(x);
      if(x.career?.rank==='chief'&&!ops.invested&&!ops.offer)ops.offer={kind:'invest'};
    })}>외부 투자 유치 제안 · {won(R.company.finance.invest.amount)}</button>}
    <details><summary>누적 영업이익 {won(book.totals.net,true)}</summary>
      <p>투자 유입 {won(book.totals.investment)} · 대출 유입 {won(book.totals.loan)}</p>
      {book.months.map(m=><p>{m.month}월 · 매출 {won(m.income)} · 지출 {won(m.spend)} · 손익 {won(m.net,true)}</p>)}
      {book.comebacks.map(a=><p>{a.cycle}차 활동 · 제작비 {won(a.production)} · 매출 {won(a.revenue)}</p>)}
    </details>
  </section>
}
