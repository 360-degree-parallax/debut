import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {ensureCareer,delegate,takeBack,freedMinutes,canNegotiate,raiseSalary,promote,promotionCheck,trustBand,influenceBand,tenureMonths} from '../core/manager-career';
import {buyBlock,buyFacility,upkeepPerMonth,facilityCount,staffCount,officeStage,companySummary,type FacilityId} from '../core/company-growth';
import {ensureOps} from '../core/company';
import {won} from '../core/ledger';
import rules from '../../config/rules.json';
import {R} from '../game';

export type DeskProps={s:GameState;run:(f:(x:GameState)=>void)=>void};
export const ranks={manager:'매니저',senior:'선임 매니저',chief:'실장'};
const jobs:Record<string,string>={road:'동선 관리',trainer:'연습 지도',pr:'언론 대응',legal:'계약 협상'};
const outcomes={accepted:'인상안 승인',partial:'일부 인상',refused:'인상안 반려',offended:'협상 결렬',closed:'협상 마감'};
const skills=rules.managerCareer.delegation.value.minutes;
export function CareerDesk({s,run,reviewOnly=false}:DeskProps&{reviewOnly?:boolean}){
  const [note,tell]=useState('');
  const view={...s};
  const c=ensureCareer(view),next=promotionCheck(view,R),review=c.review;
  const missing={tier:'회사 성장',months:'근속 기간',performance:'1위 또는 수상 실적',trust:'대표 신임'};
  const maxJobs=Math.min(staffCount(s),rules.showOperations.value.delegation[c.rank]+(c.authority?1:0));
  return <section class="od">
    <header><b>인사 기록 · {ranks[c.rank]}</b><strong>연봉 {won(c.salary*12)}</strong></header>
    <p>현 직급 {tenureMonths(view)}개월 · 대표 신임 {['위험','불만','보통','만족','아주 만족'][trustBand(s)]} · 영향력 {['낮음','보통','높음','매우 높음'][influenceBand(view)]}</p>
    {review&&!review.promoted?<button class="od-go" disabled={!next.ok} onClick={()=>run(x=>tell(promote(x)?'승진이 반영됐어요.':'조건을 다시 확인해 주세요.'))}>{ranks[review.to]} 승진 수락</button>
      :review?.promoted&&canNegotiate(s)?<article>
        <b>연봉 협상 · 이번 평가에서 한 번만 선택</b>
        <div class="od-row">{rules.showOperations.value.raiseOptions.map(pct=><button key={pct} onClick={()=>run(x=>tell(pct===0?(raiseSalary(x,0)==='accepted'?'기본 연봉 확정':outcomes.closed):outcomes[raiseSalary(x,pct)]))}>{pct?'+'+pct+'% 요구':'기본안 수락'}</button>)}
        {!c.authority&&c.rank==='senior'&&<button onClick={()=>run(x=>{
          if(canNegotiate(x)&&x.career?.review?.promoted){x.career.authority=true;x.career.review.negotiated=true;tell('연봉을 유지하고 업무 한 가지를 더 맡길 수 있게 됐어요.')}
        })}>인상 대신 위임 한도 +1</button>}</div>
      </article>:next.to&&<p>다음 직급 · {ranks[next.to]} — {next.ok?'월말 평가 대기':next.missing.map(k=>missing[k]).join(' · ')+' 필요'}</p>}
    <span role="status">{note}</span>
    {!reviewOnly&&<>
      <header><b>업무 위임 · {c.delegated.length}/{maxJobs}</b><strong>하루 {freedMinutes(view)}분 확보</strong></header>
      <p>{c.rank==='manager'?'선임 승진 후 회사에서 채용한 스태프에게 일을 맡길 수 있어요.':'스태프 한 명당 한 가지 업무를 맡아요. 확보한 시간만큼 기력을 회복하고, 맡긴 업무의 기술 경험치는 쌓이지 않아요.'}</p>
      <div class="od-row">{Object.entries(skills).map(([id,min])=>{
        const on=c.delegated.includes(id);
        return <button key={id} aria-pressed={on} disabled={!on&&c.delegated.length>=maxJobs} onClick={()=>run(x=>on?takeBack(x,id):delegate(x,id))}>{jobs[id]} · {min}분 {on?'회수':'맡기기'}</button>
      })}</div>
      <details><summary>인사 이력</summary>{c.history.map(h=><p>DAY {h.day+1} · {ranks[h.rank]} · 월 {won(h.salary)}</p>)}</details>
    </>}
  </section>
}

const facilities=rules.companyGrowth.facilities.value;
const names={practice:'전용 연습실',booth:'녹음 부스',staff:'스태프'};
const effect={practice:'연습 성장 +10%',booth:'공연용 녹음 시간 −20%',staff:'매일 기력 +1 · 업무 위임 가능'};
function Building({stage}:{stage:number}){
  return <svg class="od-city" viewBox="0 0 160 74" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="#DBB6FF" d="M0 70V43H9V29H28V41H39V35H63V47H119V24H143V40H160V70Z"/>
    <path fill="#FFF3FD" d="M8 13h14v-3h8v3h8v3H8zm112 6h16v-4h9v4h9v2h-34z"/>
    {Array.from({length:stage>=3?3:1},(_,i)=>{
      const x=[56,14,102][i]!,y=50-stage*9+i*6;
      return <g transform={'translate('+x+' '+y+')'}><rect width="44" height={70-y} fill="#36235D"/>
        <rect x="34" width="10" height={70-y} fill="#7142CA"/>
        <path d="M3 0v-4h28v4" fill="#36235D"/>
        {Array.from({length:stage+1},(_,j)=>[0,1,2,3].map(k=><rect x={3+8*k} y={4+j*9} width="6" height="5" fill={(j+k)%3?'#BAFFFC':'#DBB6FF'}/>))}
        <rect x="13" y={61-y} width="10" height="9" fill="white"/></g>
    })}<rect y="70" width="160" height="4" fill="#36235D"/></svg>
}
export function CompanyDesk({s,run}:DeskProps){
  const [pick,set]=useState<FacilityId|null>(null);
  const stage=Number(officeStage(s).slice(1))-1;
  const book=companySummary(s),monthly=upkeepPerMonth(s);
  return <section class="od">
    <div class="od-office"><Building stage={stage}/><div><small>OFFICE / 0{stage+1}</small>
      <h3>{['상가 사무실','독립 사무실','전용 사옥','대형 사옥','사옥 단지'][stage]}</h3>
      <p>스태프 {staffCount(s)}명 · 월 유지비 {won(monthly)}</p></div></div>
    <div class="od-grid">{(Object.keys(names) as FacilityId[]).map(id=>{
      const item=facilities[id],block=buyBlock(s,id);
      return <article key={id}><strong>{names[id]} · {facilityCount(s,id)}</strong>
        <span>{effect[id]}</span><span>{item.price?won(item.price)+' · ':''}월 {won(item.upkeep)}</span>
        <button disabled={!!block} aria-pressed={pick===id} onClick={()=>set(id)}>{block==='full'?'보유 한도':block?'잔고 부족':id==='staff'?'채용 검토':'구매 검토'}</button></article>
    })}</div>
    {pick&&<article><b>{names[pick]} · 적용 후 잔고 {won(s.company.balance-facilities[pick].price)}</b>
      월 유지비 합계 {won(monthly+facilities[pick].upkeep)}
      <div class="od-row"><button onClick={()=>set(null)}>취소</button><button class="od-go" onClick={()=>run(x=>{if(buyFacility(x,pick))set(null)})}>{pick==='staff'?'한 명 채용':'구매하기'}</button></div></article>}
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
