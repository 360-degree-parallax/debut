import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {ensureCareer,canNegotiate,raiseSalary,promote,promotionCheck,trustBand,influenceBand,tenureMonths} from '../core/manager-career';
import {companySummary} from '../core/company-growth';
import {ensureOps} from '../core/company';
import {won} from '../core/ledger';
import rules from '../../config/rules.json';
import {R} from '../game';

export type DeskProps={s:GameState;run:(f:(x:GameState)=>void)=>void};
export const ranks={manager:'매니저',senior:'선임 매니저',chief:'실장'};
const outcomes={accepted:'인상안 승인',partial:'일부 인상',refused:'인상안 반려',offended:'협상 결렬',closed:'협상 마감'};
export function CareerDesk({s,run,reviewOnly=false}:DeskProps&{reviewOnly?:boolean}){
  const [note,tell]=useState('');
  const view={...s};
  const c=ensureCareer(view),next=promotionCheck(view,R),review=c.review;
  const missing={tier:'회사 성장',months:'근속 기간',performance:'1위 또는 수상 실적',trust:'대표 신임'};
  return <section class="od">
    <header><b>인사 기록 · {ranks[c.rank]}</b><strong>연봉 {won(c.salary*12)}</strong></header>
    <p>현 직급 {tenureMonths(view)}개월 · 대표 신임 {['위험','불만','보통','만족','아주 만족'][trustBand(s)]} · 영향력 {['낮음','보통','높음','매우 높음'][influenceBand(view)]}</p>
    {review&&!review.promoted?<button class="od-go" disabled={!next.ok} onClick={()=>run(x=>tell(promote(x)?'승진이 반영됐어요.':'조건을 다시 확인해 주세요.'))}>{ranks[review.to]} 승진 수락</button>
      :review?.promoted&&canNegotiate(s)?<article>
        <b>연봉 협상 · 이번 평가에서 한 번만 선택</b>
        <div class="od-row">{rules.showOperations.value.raiseOptions.map(pct=><button key={pct} onClick={()=>run(x=>tell(pct===0?(raiseSalary(x,0)==='accepted'?'기본 연봉 확정':outcomes.closed):outcomes[raiseSalary(x,pct)]))}>{pct?'+'+pct+'% 요구':'기본안 수락'}</button>)}</div>
      </article>:next.to&&<p>다음 직급 · {ranks[next.to]} — {next.ok?'월말 평가 대기':next.missing.map(k=>missing[k]).join(' · ')+' 필요'}</p>}
    <span role="status">{note}</span>
    {!reviewOnly&&<>
      <details><summary>인사 이력</summary>{c.history.map(h=><p>DAY {h.day+1} · {ranks[h.rank]} · 월 {won(h.salary)}</p>)}</details>
    </>}
  </section>
}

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
