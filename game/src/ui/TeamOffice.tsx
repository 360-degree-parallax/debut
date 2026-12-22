// 매니저 역량 · 회사 화면(옛 TEAM 「매니저」 「회사」, DEC-201에서 「나와 회사」로 옮김).
import { useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { useBack } from './navigation';
import { CareerDesk, CompanyDesk, ranks } from './OfficeDesk';
import { upkeepPerMonth } from '../core/company-growth';
import { cashFlow } from '../core/cash-flow';
import { CashFlow } from './CashFlow';
import { CompanyBook, CompanyPanel } from './Company';
import { DormPanel } from './Dorm';
import { areaViews, moneyView } from './notebook-view';
import { isDebuted } from '../core/notebook';
import { firstWeekend } from '../core/first-week08';
import { studies, personalDay } from '../core/week-plan';
import { fixedPerMonth } from '../core/company';
import { portraitUrl } from './Face';
import { Money } from './num';
import './office.css';

type Run = (f:(s:GameState)=>void)=>void;
const pct = (v:number,max:number) => Math.max(0,Math.min(100,100*v/Math.max(1,max)));
function Rail({value,max=100}:{value:number;max?:number}) {
  return <span class="tm-rail" aria-hidden="true"><i style={{width:pct(value,max)+'%'}}/></span>;
}

const vertex = (i:number,r:number) => {
  const a=i*2*Math.PI/5;
  return {x:100+Math.sin(a)*r,y:100-Math.cos(a)*r};
};
export function Manager({s,goHome,run}:{s:GameState;run:Run;goHome:()=>void}) {
  const areas=areaViews(s,R);
  const [index,pick]=useState(0);
  const [career,showCareer]=useState(false);
  const area=areas[index]!;
  const polygon=(ring?:number)=>areas.map((a,i)=>{
    const {x,y}=vertex(i,(ring??a.level)*17);
    return x+','+y;
  }).join(' ');
  const canStudy=(firstWeekend(s)||personalDay(s))&&s.phase==='morning';
  const study=studies[index]!;
  return <div class="team-board office-board manager-all">
    <section class="office-menu">
      <b>매니저 역량</b>
      {areas.map((a,i)=><button class="me-area" key={a.id} aria-pressed={!career&&i===index}
        onClick={()=>{pick(i);showCareer(false)}}><b>{a.name}　{a.level}단계</b>
        <small>{a.skills.map(k=>k.name).join(' · ')}</small></button>)}
      <button aria-pressed={career} onClick={()=>showCareer(!career)}>사원증 · 커리어</button>
    </section>
    <section class={career?"career-info":"skill-info"} key={career?'career':index}>
    {career?<div>
    <div class="tm-paper tm-pass">
      <div class="tm-line"><small>{s.company.name}</small><em>STAFF</em></div>
      <strong>{s.manager.name||'매니저'}</strong>
      <div class="tm-line"><span>{ranks[s.career?.rank??"manager"]}　·　입사 {s.day+1}일째</span><i aria-hidden="true"/></div>
      <div class="tm-line"><small>{s.group.name||'담당 그룹'}</small></div>
    </div>
    <CareerDesk s={s} run={run}/>
    <div class="tm-chart">
      <svg viewBox="0 0 200 200" fill="none" stroke="#48484e" aria-hidden="true">
        {[1,2,3,4,5].map(r=><polygon key={r} points={polygon(r)}/>)}
        {areas.map((a,i)=><line key={a.id} x1="100" y1="100" x2={vertex(i,85).x} y2={vertex(i,85).y}/>)}
        <polygon points={polygon()} fill="var(--t-day-orange)" fill-opacity=".28" stroke="var(--t-day-orange)" stroke-width="2"/>
        {areas.map((a,i)=>{
          const v=vertex(i,a.level*17), left=vertex(i-.5,125), right=vertex(i+.5,125);
          return <g key={a.id}><circle cx={v.x} cy={v.y} r="3" fill="var(--t-day-orange)"/>
            <path d={'M100 100 L'+left.x+' '+left.y+' L'+right.x+' '+right.y+'Z'} fill="transparent" stroke="none" onClick={()=>{pick(i);showCareer(false)}}/></g>;
        })}
      </svg>
      <div>{areas.map(a=><p key={a.id}>{a.name}　{a.level}단계</p>)}</div>
    </div></div>:<>
    <div class="tm-line tm-heading"><b>{area.name}</b><small>기술별 경험치</small></div>
    {area.skills.map(k=><div key={k.id} class="me-skill">
      <div class="tm-line"><b>{k.name}　{ k.level }단계</b><small>{k.xp}{k.next===null?' XP · 최고 단계':' / '+k.next+' XP'}</small></div>
      <Rail value={k.xp} max={k.next??k.xp}/>
      <small>{k.unlock&&<>{k.unlock.task} · {k.unlock.approach} ({k.unlock.need})</>}</small>
      <b class="xp-left">{k.next===null?'최고 단계':'다음 단계까지 '+Math.max(0,k.next-k.xp)+' XP'}</b>
    </div>)}
    {s.firstWeek08&&!isDebuted(s)&&<div class="tm-line tm-heading"><b>주말 학습</b>{canStudy?<button onClick={goHome}>개인 일정 열기　›</button>:<small>주말 개인 일정에서 선택</small>}</div>}
    {s.firstWeek08&&!isDebuted(s)&&<p class="tm-muted">{study.label}　·　한 칸 완료 시 +{study.xp} XP</p>}
    </>}
    </section>
  </div>;
}
function CompanySummary({s}:{s:GameState}){
  const f=cashFlow(s,R);
  const week=f.weeks.find(w=>w.start===s.day-s.day%7);
  const months=(s.ops?.history??[]).slice(-6);
  const peak=Math.max(1,...months.map(m=>Math.abs(m.net)));
  const balance=s.company.balance;
  const won=(v:number)=>(v===0?0:v).toLocaleString('ko-KR')+'원';
  const cost=f.fixed+f.booked;
  return <div class="funds-overview">
    <section>
      <div><b>{s.company.name}</b><span>이번 주 지출 후 예상 잔고</span></div>
      <strong class={f.remaining<0?'shortfall':''}>{won(f.remaining)}</strong>
      <div>현재 잔고<b>{won(balance)}</b></div>
      <div>남은 고정비<b>{won(-f.fixed)}</b></div>
      <div>시작 전 일정비<b>{won(-f.booked)}</b></div>
      <small>변동 수입 · 레슨비 · 진행 중인 업무 제외</small>
    </section>
    <section>
      <div><b>{months.length?'월별 손익':'이번 주 거래'}</b><span>{months.length?'최근 '+months.length+'개월':(Math.floor(s.day/7)+1)+'주차'}</span></div>
      {months.length?<div class="fund-bars">{months.map(m=><span key={m.day} title={won(m.net)}>
        <i style={{height:Math.max(2,Math.abs(m.net)/peak*44)+'px',background:m.net<0?'#c64663':'#7950cc'}}/>
        {m.month}개월</span>)}</div>:<div class="fund-pair"><span>수입<b>{won(week?.income??0)}</b></span><span>지출<b>{won(week?.spent??0)}</b></span></div>}
      {months.length?<div>최근 월 손익<b>{won(months.at(-1)!.net)}</b></div>:<div>이번 주 순증감<b>{won(week?.net??0)}</b></div>}
      <div>잔고 대비 예정 지출<b>{balance>0?(100*cost/balance).toFixed(1)+'%':cost>0?'잔고 부족':'—'}</b></div>
      {f.remaining<0&&<strong class="fund-alert">예정 지출이 잔고를 초과해요.</strong>}
    </section>
  </div>;
}
export function CompanyPage({s,run}:{s:GameState;run:Run}){
  const funds=moneyView(s);
  const months=(s.ops?.history??[]).slice(-6);
  const peak=Math.max(1,...months.map(m=>Math.abs(m.net)));
  const report=s.reports?.filter(r=>r.closed&&r.sheets?.length).at(-1);
  const [page,setPage]=useState(-1);
  useBack('me',page>=0?()=>setPage(-1):undefined,2);
  return <div class="team-board office-board company-all">
    <section class="office-menu">
      <b>{s.company.name}　<Money v={funds.balance}/></b>
      {['장부 · 손익','승급 조건','멤버 정산','숙소 · 팬 행사','사옥 · 시설'].map((name,i)=>
        <button key={name} aria-pressed={page===i} onClick={()=>setPage(page===i?-1:i)}>{name}</button>)}
    </section>
    <section key={page}>
    {page===-1?<CompanySummary s={s}/>:<>
    <button class="fund-back" onClick={()=>setPage(-1)}>‹　회사 요약</button>
    {page===0?<div>
    <div class="tm-line tm-heading"><b>월별 손익</b><small>최근 6개월</small></div>
    {months.length?<div class="tm-months">{months.map(m=><div key={m.day}><small>{m.month}개월차</small>
      <span><i style={{width:Math.abs(m.net)/peak*50+'%',...(m.net<0?{right:'50%',background:'#8fbfea'}:{left:'50%'})}}/></span><Money v={m.net} sign/>
    </div>)}</div>:<p class="tm-muted">첫 월말 마감 후 손익이 표시돼요.</p>}
    <CashFlow s={s}/>
    </div>:page===1?<><CompanyBook s={s}/><CompanyPanel s={s} run={run}/></>:page===2?<div>
    {report?<details class="tm-more"><summary>멤버 정산　{report.month}개월차</summary>
      {report.sheets?.map(row=><div key={row.member} class="tm-line"><b>{s.members.find(m=>m.id===row.member)?.name??'이전 멤버'}</b>
        <small>{row.result<0?'이월':'지급'}　<Money v={row.result<0?-row.result:row.paid}/></small></div>)}
    </details>:<div class="tm-lock">멤버 정산<small>첫 정산 후</small></div>}
    </div>:page===3?<div>
    {isDebuted(s)?<DormPanel s={s} run={run}/>:<div class="tm-lock">숙소 개선 · 팬 행사<small>데뷔 후</small></div>}
    </div>:<div>
    <div class="tm-room tm-office" style={{backgroundImage:'url('+portraitUrl('studio/office.webp')+')'}}>
      <div><small>{funds.tier}　·　{s.group.name}</small><strong>{s.company.name}</strong></div>
    </div>
    <div class="tm-data">
      <span>잔고<b><Money v={funds.balance}/></b></span>
      <span>월 고정비<b><Money v={fixedPerMonth(funds.tier,R,s.ops?.cuts)+upkeepPerMonth(s)}/></b></span>
      <span>최근 손익<b>{funds.monthNet===null?'마감 전':<Money v={funds.monthNet} sign/>}</b></span>
    </div>
    <CompanyDesk s={s} run={run}/>
    </div>}</>}
    </section>
  </div>;
}
