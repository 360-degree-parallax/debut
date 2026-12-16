import { firstDepositScene } from './milestones';
import { DepositStage } from './Milestones';
import { WeeklyTakes } from './MemberTakes';
import { careerCalendar } from '../core/calendar';
import { Still } from './StoryStill';
import { firstTeam, storyPath, depositArt } from './StoryArt';
import pairs from '../../data/settlement-scenes.json';
import {missionName,missionEvidence} from '../core/mission-flow';
import { activeBrand, brandOffer } from '../core/project-brand';
import { assigned, castingEncounter, interveneCasting, contractKey, bookedDate, castingBrief, castingPlan, dates } from '../core/project-casting';
import { useState } from 'preact/hooks';
import { projectAvailability, firstPaid, offersFor, quote, bookedMember, bookProject } from '../core/personal-settlement';
import { personalLines, longWaitLines, depositStories, teamKeys } from '../core/review';
import type { GameState, MonthReport, ReportStamp, WeekReport } from '../core/model';
import { cashSummary, reviewScenes } from '../core/review';
import { weeklyProgress } from '../core/studio';
import { planScore } from '../core/week-plan';
import { fixedPerMonth } from '../core/company';
import { GrowthSheet } from './WeekGrowth';
import { R } from '../game';
import { Money } from './num';
import { portraitUrl, MemberFace } from './Face';
import { growthReport } from '../core/week-growth';
import { OPENING_TEXT } from '../core/opening';
import './report-a.css';
import './monthreport.css';

function Meter({ label, value, max, cash = false }: { label: string; value: number; max: number; cash?: boolean }) {
  return <div class="rv-meter"><span>{label}</span>
    <i aria-hidden="true"><i style={{width: (max ? value/max*100 : 0)+'%'}} /></i>
    <b>{cash ? <Money v={value}/> : value+' / '+max}</b>
  </div>;
}

export function FirstCounts({ counts }: Pick<WeekReport,'counts'>) {
  return <div class="rv-counts">{['연습','휴식','카드'].map((label,i) =>
    <span key={label}>{label} <b>{[counts.practice,counts.rest,counts.cards][i]}회</b></span>)}</div>;
}

export function WeeklyReview({ s }: { s: GameState }) {
  const [detail,setDetail]=useState(false);
  const w = s.studio;
  if (!w || s.phase !== 'night' || w.week !== Math.floor(s.day/7)) return null;
  if(s.day%7!==6)return null;
  const plan = w.plan && planScore(w.plan);
  const reached=weeklyProgress(w).reached;
  const hasGoal=w.week>0&&(!w.mission||w.mission.selected);
  const rows=growthReport(s,w,R,true).map(row=>({...row,gain:row.estimated.every(x=>x.start!=null)
    ?row.estimated.reduce((sum,x)=>sum+x.now-x.start!,0):null}));
  const statusWord=(id:string)=>{
    const m=s.members.find(m=>m.id===id);
    if(!m)return '—';
    const v=Math.min(m.state.stamina,m.state.mental,m.state.motivation);
    const bands=R.opening.weekReport.stateBands;
    return OPENING_TEXT.weekReport.state[v<bands.low?'low':v>=bands.high?'high':'mid'];
  };
  const gains=(n:number|null)=>n===null?'—':(n>0?'+':'')+n.toLocaleString('ko-KR');
  return <section class={'rv-panel rv-week-a'+(detail?' ra-expanded':'')} aria-label="주간 평가">
    {!detail?<div class="ra-grid">
      <section class="ra-panel" aria-label="주간 멤버 성장">
        <div class="ra-caption"><b>멤버별 성장</b><span>상태 / 주요 실력 합계</span></div>
        <div class="ra-member-list">{rows.map(row=><div key={row.id} class="ra-member ra-week-member">
          <MemberFace id={row.id} size={32}/><b>{row.name}</b><span>{statusWord(row.id)}</span>
          <strong class={row.gain===null?'':row.gain<0?'ra-down':'ra-up'}>{gains(row.gain)}</strong>
        </div>)}
        {!rows.length&&<p class="ra-empty">등록된 멤버 없음</p>}</div>
      </section>
      <section class="ra-panel ra-week-panel" aria-label="주간 목표 및 실행">
        <div class="ra-caption"><b>주간 평가</b><span>{careerCalendar(s,R).label}</span></div>
        {hasGoal?<div class="ra-objective"><small>주간 목표</small><div><b>{missionName(w)}</b><strong class={reached?'ra-up':'ra-down'}>{reached?'달성':'미달성'}</strong></div>
          {w.mission?.selected&&<small>{missionEvidence(w)}</small>}</div>:<div class="ra-objective"><small>{w.week===0?'첫 주 활동':'주간 목표'}</small><b>{w.week===0?'첫 주 업무 기록':'선택한 목표 없음'}</b></div>}
        <div class="ra-line"><span>완료한 업무</span><b>{w.receipts.length}건</b></div>
        {plan&&plan.total>0&&<div class="ra-line"><span>원안 이행</span><b>{plan.done} / {plan.total}건</b></div>}
        {!s.reports?.some(r=>r.day===s.day)&&<div class="ra-line"><span>회사 잔고</span><b><Money v={s.company.balance}/></b></div>}
        <button class="ra-line ra-subtle" onClick={()=>setDetail(true)}>평가 상세 보기 <b>›</b></button>
      </section>
    </div>:<div class="ra-review-detail">
      <div class="rv-head"><b>주간 평가　{careerCalendar(s,R).label}</b><button class="ra-tab" onClick={()=>setDetail(false)}>요약으로 돌아가기</button></div>
      {firstTeam(s.members.map(m=>m.id)) && <Still src={storyPath('weekly-'+(w.week===0?'pass':reached?'great':'retry'))}/>}
      {hasGoal&&<p>{missionName(w)} · {reached ? '달성' : '미달성'}{w.mission?.selected&&<small>　{missionEvidence(w)}</small>}</p>}
      {plan && plan.total > 0 && <Meter label="원안 이행" value={plan.done} max={plan.total}/>}
      <details open><summary>멤버별 성장 상세</summary><GrowthSheet s={s} w={w} final/></details>
      {!s.reports?.some(r=>r.day===s.day)&&<><div class="rv-head"><span>회사 잔고</span><Money v={s.company.balance}/></div>
      <div class="rv-head"><span>월 고정비</span><Money v={fixedPerMonth(s.company.tier,R,s.ops?.cuts)}/></div></>}
      <WeeklyTakes s={s} from={w.week*7}/>
      {w.week===0 && <Still src={storyPath('w1-36')} wide/>}
    </div>}
  </section>;
}

export function CashReview({ book }: Pick<MonthReport,'book'>) {
  const { income, expense, net, max } = cashSummary(book);
  return <section class="rv-panel" aria-label="이달 회사 장부">
    <div class="rv-head"><b>이달 입출금 차액</b><Money v={net} sign/></div>
    <Meter label="수입" value={income} max={max} cash/>
    <Meter label="지출" value={expense} max={max} cash/>
    <div class="rv-head"><span>월초 → 마감</span><span>{book.start.toLocaleString()} → {book.end.toLocaleString()}원</span></div>
  </section>;
}

export function Signature({ stamp, memo }: { stamp:ReportStamp; memo:string }) {
  const face = {ok:'smile', hold:'pensive', no:'stern'}[stamp];
  return <div class="rv-sign mr-memo" role="status">
    <img width="64" height="64" alt="대표" src={portraitUrl('roster/pixel/npc-bust/ceo/'+face+'.webp')}/>
    <span>{memo}</span>
  </div>;
}

export function SettlementNotes({s,rep}: {s:GameState;rep:MonthReport}) {
  if (!rep.sheets?.length) return null;
  const done = rep.sheets.filter(r=>r.done).length;
  return <section class="rv-panel" aria-label="멤버 정산">
    <Meter label="정산 완료" value={done} max={rep.sheets.length}/>
    {reviewScenes(s, rep.month).filter(x=>x.key!=='paid' && !teamKeys.has(x.key)).map(({key,lines})=>
      <article class="rv-story" key={key}><b>{lines[0]}</b>
        {lines.slice(1).map(line=><p key={line}>{line}</p>)}
      </article>)}
  </section>;
}

export function FirstDeposits({s,rep}: {s:GameState;rep:MonthReport}) {
  if (!rep.sheets?.length) return null;
  const stories = rep.sheets.flatMap(row=>{
    const name = s.members.find(m=>m.id===row.member)?.name;
    if (!name) return [];
    const paid = row.done && row.paid>0 && firstPaid(s,rep,row.member);
    const waiting = s.processed.includes(`review:longWait:${rep.month}:${row.member}`);
    return paid || waiting ? [{name, row, paid, lines:paid ? personalLines(row.member) : longWaitLines}] : [];
  });
  const team = depositStories(s,rep);
  const scene = firstDepositScene(s,rep);
  if (!stories.length && !team.length) return null;
  return <section class="rv-panel" aria-label="정산 후 이야기">
    <b>정산 후 이야기</b>
    {scene && <DepositStage key={rep.month} scene={scene} rep={rep} group={s.group.name}/>}
    {stories.some(x=>x.paid) && <Still src={storyPath('ceo-pay')}/>}
    {stories.map(({name,row,paid,lines})=><details key={row.member} class="rv-story" open={stories.length===1}>
      <summary><b>{name} · {lines[0]}</b>
        {row.paid>0 && <small>첫 입금　{row.paid.toLocaleString('ko-KR')}원</small>}
      </summary>
      {paid && <Still src={depositArt(row.member,'paid')}/>}
      {lines.slice(1).map((line,i)=><p key={i}>{line}</p>)}
      {paid && <Still src={depositArt(row.member,'settle')}/>}
    </details>)}
    {team.map(({names,lines})=><article key={lines[0]} class="rv-story rv-team">
      <small>{names}</small><h3>{lines[0]}</h3>
      {Object.entries(pairs.together).map(([key,story])=>story===lines && key.split('+').length===2
        ? <Still key={key} src={storyPath('pair-'+key.replaceAll('T','').replace('+','-'))}/> : null)}
      {lines.slice(1).map((line,i)=><p key={i}>{line}</p>)}
    </article>)}
  </section>;
}

type Run = (f:(x:GameState)=>unknown)=>void;
type ProjectProps={s:GameState;rep:MonthReport;run:Run};
export function ProjectOffer(props:ProjectProps) {
  const {s,rep}=props;
  if(!rep.sheets?.length || rep.sheets.some(row=>!row.done)) return null;
  const offers=offersFor(s,rep.month);
  return <>{s.members.map(m=>{
    const deal=activeBrand(s,rep.month,m.id);
    return deal && <p key={m.id} class="rv-advice">{m.name} · 의류 전속 {deal.end===rep.month?'이번 달 만료':deal.end+'개월 차 말까지'} · 다른 분야는 참여 가능</p>;
  })}
    {offers.length>1 && <p class="rv-advice">제안이 두 건 왔어요. 날짜를 나눠 둘 다 맡거나 한 건만 확정해도 돼요.</p>}
    {offers.map((offer,i)=><OfferCard {...props} key={offer.id} offer={offer} extra={i===1}/>)}</>;
}
function OfferCard({s,rep,run,offer,extra}:ProjectProps & {offer:ReturnType<typeof offersFor>[number];extra:boolean}) {
  const [pick,setPick] = useState('');
  const [exclusive,setExclusive] = useState(false);
  const [preferred,setDay] = useState(dates[0]!);
  const booked=bookedMember(s,rep.month,extra);
  const taken=bookedMember(s,rep.month,!extra)?bookedDate(s,rep.month,!extra):undefined;
  const day=preferred===taken?dates.find(d=>d!==taken)!:preferred;
  const member = s.members.find(m=>m.id===(booked??pick));

  const brief = castingBrief(s,rep.month,offer.id);
  const asked = s.members.find(m=>m.id===brief.request);
  const advert=offer.id==='advert';
  const candidate=member?.id??brief.request;
  const deal=advert?brandOffer(s,rep.month,candidate):undefined;
  const renew=advert && brandOffer(s,rep.month,brief.request)?.renewal;
  const single=quote(s,rep.month,offer,candidate);
  const fee=deal && (booked?deal.signed:exclusive)?deal.fee:single;
  const share=Math.round(fee*R.notebook.split.member);
  const applicant = s.members.find(m=>m.id===brief.volunteer);
  const plan = member && castingPlan(s,rep.month,offer.id,member.id);
  const message = s.inbox.find(m=>m.id===contractKey(rep.month,extra)+booked+':reply');
  const sender = s.members.find(m=>m.id===message?.from);
  const scene=booked && castingEncounter(s,rep.month,extra);
  const dateLabel = (d:number) => 'DAY '+(rep.month*R.idol.monthDays+d);
  const available = member && !booked ? projectAvailability(s,rep.month,member.id,day,extra) : undefined;
  const alternative = available?.hard && member ? dates.find(d => d !== day && !projectAvailability(s,rep.month,member.id,d,extra).hard) : undefined;
  const reason = available?.hard === 'fixed' ? '고정 방송' : available?.hard === 'comeback_live' ? '컴백 활동'
    : available?.hard === 'comeback_prep' ? '컴백 준비' : '기존 개인 일정';
  const terms=<>
    {deal && (!booked || deal.signed) && <article class="rv-brief">
      <b>{deal.months}개월 의류 전속{deal.renewal?' 재계약':''} · 총 <Money v={deal.fee}/></b>
      <p>{rep.month+1}~{deal.end}개월 차에는 다른 의류 광고를 받을 수 없어요. 촬영은 다음 달 한 번, 계약금은 촬영한 달에 전액 정산해요.</p>
      {!booked && (member ? <div class="rv-project" role="group" aria-label="광고 계약 방식">
        <button aria-pressed={!exclusive} onClick={()=>setExclusive(false)}>단건<small><Money v={single}/></small></button>
        <button aria-pressed={exclusive} onClick={()=>setExclusive(true)}>{deal.renewal?'재계약':'전속'}<small><Money v={deal.fee}/></small></button>
      </div> : <small>멤버를 선택하면 단건과 전속 중 고를 수 있어요.</small>)}
    </article>}
    <p>개인 몫 <Money v={share}/> − 경비 <Money v={offer.cost}/> {offer.expense && ' ('+offer.expense+')'}</p>
    <p>다음 달 정산에 <Money v={share-offer.cost} sign/> 반영 · 이월액과 공제에 따라 입금액은 달라져요.</p>
  </>;
  return <section class="rv-panel" aria-label="다음 달 개인 활동">
    <div class="rv-head"><b>{renew?'의류 전속 재계약 제안':brief.repeat?'재섭외':extra?'추가 섭외':'다음 달 개인 활동'}</b><small>{booked?'확정':'선택 사항'}</small></div>
    <p><b>{offer.title}</b> · {member?member.name:asked?.name} 기준 <Money v={fee}/></p>
    <article class="rv-brief"><b>{brief.client}</b>
      {asked && <small>제작진 희망　{asked.name}</small>}
      <p>“{renew?'지난번 룩북을 보고 매장에 같은 점퍼를 찾으러 오신 분들이 많았어요. 다음 시즌도 같은 분과 촬영하고 싶은데, 일정이 어떠세요?':brief.brief}{brief.reason && ' '+brief.reason}”</p>
      {applicant && <p><b>{applicant.name}</b>　{brief.pitch}</p>}
    </article>
    {booked ? <>
      {terms}
      <b>{member?.name} · 참여 확정</b>　{dateLabel(bookedDate(s,rep.month,extra))}
      {message && sender && <p class="rv-brief"><b>{sender.name}</b>　{message.text}</p>}
      {scene && <details class="rv-story" open>
        <summary><small>일정 확정 후 · {member?.name} × {s.members.find(m=>m.id===scene.peer)?.name}</small>
          <b>{scene.title}</b></summary>
        {scene.lines.map(dialogueLine)}
        {scene.chosen ? <div class="rv-response" role="status">
          <p><b>내 선택</b>　{scene.chosen.label}</p>
          {scene.chosen.lines.map(dialogueLine)}
        </div> : !rep.closed && <div class="rv-intervene" role="group" aria-label="매니저의 선택">
          <b>어떻게 할까?</b>
          {scene.options.map(o=><button key={o.id} onClick={()=>run(x=>interveneCasting(x,rep.month,extra,o.id))}>{o.label}</button>)}
          <small>한 번만 선택할 수 있어요. 선택 없이 닫아도 일정은 그대로예요.</small>
        </div>}
      </details>}
    </> : <>
      <b>참여일 선택</b><p class="hint">확정하면 해당 주 일정표에 개인 일정으로 표시돼요.</p>
      <div class="rv-dates">{dates.map(d=><button key={d} disabled={taken===d} aria-pressed={d===day} onClick={()=>setDay(d)}>{dateLabel(d)}{taken===d && ' · 마감'}</button>)}</div>
      <b>누구에게 맡길까요?</b>
      <div class="rv-project">{s.members.map(m=>{
        const lock=advert?activeBrand(s,rep.month+1,m.id):undefined;
        const option=advert?brandOffer(s,rep.month,m.id):undefined;
        if(lock) return <button key={m.id} disabled>{m.name}<small>{lock.end}개월 차까지 의류 전속</small></button>;
        return <button key={m.id} aria-pressed={pick===m.id} onClick={()=>{setPick(m.id);if(pick!==m.id)setExclusive(false)}}>
        {option && <small>{option.months}개월 {option.renewal?'재계약':'전속'} 가능</small>}
        {m.name}<small>{m.id===asked?.id?'제작진 희망':m.id===applicant?.id?'직접 지원':'매니저 추천'}</small>
        <small>{option?'단건':'계약'} <Money v={quote(s,rep.month,offer,m.id)}/></small><small>기존 배정 {assigned(s,rep.month,m.id)+(bookedMember(s,rep.month,!extra)===m.id?1:0)}회</small><small>이월 <Money v={Math.max(0,-(s.settle?.[m.id]?.pnl??0))}/></small>
      </button>;})}</div>
      {terms}
      {plan && !available?.hard && <p role="status" class="rv-advice">{plan.hint}</p>}
      {available?.hard ? <div class="rd-conflict" role="group" aria-label="섭외 일정 충돌">
        <b>{member?.name} · {dateLabel(day)}</b>
        <p role="status">{reason}과 겹쳐요. {alternative ? '다른 참여일을 선택해 주세요.' : '제작진이 제시한 날짜가 모두 찼어요.'}</p>
        {alternative && <button type="button" onClick={()=>setDay(alternative)}>{dateLabel(alternative)}로 변경</button>}
        <button type="button" onClick={()=>{setPick('');setExclusive(false)}}>이 배정 취소</button>
      </div> : <>
      {available?.practice && <div class="rd-conflict">
        <p>{member?.name}의 자유 연습이 잡혀 있어요. 다른 멤버의 연습은 그대로 진행돼요.</p>
        <button type="button" onClick={()=>{setPick('');setExclusive(false)}}>기존 연습 유지</button>
      </div>}
      <button class="primary wide" disabled={!member} onClick={()=>run(x=>bookProject(x,rep.month,pick,day,extra,exclusive))}>
        {member ? member.name+(available?.practice?' 연습 대신 참여 확정':exclusive?' 전속 계약 확정':' 참여 확정') : '참여할 멤버 한 명 선택'}</button></>}
      <p class="hint">확정 후에는 바꿀 수 없어요. 건너뛰려면 확정하지 않고 노트북을 닫으세요.</p>
    </>}
  </section>;
}

function dialogueLine(line:string,i:number) {
  const split=line.indexOf('　');
  return <p key={i}>{split<0?line:<><b>{line.slice(0,split)}</b>{line.slice(split)}</>}</p>;
}
