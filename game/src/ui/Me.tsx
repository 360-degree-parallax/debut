import {TeamResources} from './Home';
import {resView} from './home-view';
import {StudioMeter} from './Studio';
import {ShowDesk} from './ShowDesk';
import {CareerDesk,CompanyDesk,ranks} from './OfficeDesk';
import {upkeepPerMonth} from '../core/company-growth';
import {Collection} from './ReleaseDesk';
import { useBack } from './navigation';
import { useTabs } from './kit';
import { MemberTakes } from "./MemberTakes";
import { useState, useLayoutEffect, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import {cashFlow} from '../core/cash-flow';
import {CashFlow} from './CashFlow';
import { CompanyBook, CompanyPanel } from './Company';
import { DormPanel } from './Dorm';
import { PlayLogBox } from './PlayLogBox';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import { SpeedPicker } from './SpeedPicker';
import { paidMode } from './edition-store';
import { SHOP_UI } from './Attendance';
import { AgeGate } from './AgeGate';
import { freeChatAllowed } from '../core/aichat';
import { useWallet } from './wallet-store';
import { areaViews, goalViews, memberDetail, moneyView } from './notebook-view';
import './notebook.css';

import { SKILL_GROUPS, SKILLS } from '../core/model';
import { SKILL_LABEL } from '../core/labels';
import { todayGoal } from '../core/today';
import { isDebuted } from '../core/notebook';
import { tierNow, RECOG_TEXT } from '../core/recognition-state';
import { firstWeekend } from '../core/first-week08';
import { studies, personalDay } from '../core/week-plan';
import { fixedPerMonth } from '../core/company';
import { FaceCrop } from './DayParts';

import { portraitUrl } from './Face';
import {available} from '../core/studio';
import {growth} from '../core/team-growth';
import './team-board.css';
import {TeamGrowth} from './TeamGrowth';
import { skillDetail } from './practice-result';
import { Money } from './num';
import './office.css';

type Run = (f:(s:GameState)=>void)=>void;
type PickMember = (id:string)=>void;
const tabs = ['그룹','멤버','매니저','회사'] as const;
type Page = typeof tabs[number];
const pct = (v:number,max:number) => Math.max(0,Math.min(100,100*v/Math.max(1,max)));
function Rail({value,max=100}:{value:number;max?:number}) {
  return <span class="tm-rail" aria-hidden="true"><i style={{width:pct(value,max)+'%'}}/></span>;
}
export function MePane({resourceFrom,leaveResources,s,run,load,dev,reset,goMember,goHome,openWeek}:{resourceFrom?:object|null;leaveResources?:()=>void;openWeek:()=>void;s:GameState;run:Run;load:(g:GameState,manual?:boolean)=>void;dev:boolean;reset:()=>void;goMember:PickMember;goHome:()=>void}) {
  const [tab,select]=useState<Page>('그룹');
  const [resources,display]=useState(!!resourceFrom);
  const change=(page:Page)=>{display(false);select(page)};
  const teamTabs=useTabs<Page>(tabs,tab,change);
  const backResources=()=>{display(false);if(resourceFrom)leaveResources?.()};
  const [settings,show]=useState(false);
  const [section,chooseSection]=useState(0);
  const groups=['소리와 진동','화면과 연출','기타'];
  const [age,verify]=useState(false);
  const [mode,setMode]=useState('컨디션');
  const [detail,open]=useState<string|null>(null);
  const [focus,pick]=useState<string|null>(null);
  const body=useRef<HTMLDivElement>(null);
  const position=useRef(0);
  const current=s.members.find(m=>m.id===detail);
  useLayoutEffect(()=>{
    if(resourceFrom){show(false);verify(false);open(null);select('그룹');display(true)}
  },[resourceFrom]);
  useLayoutEffect(()=>{
    if(!detail && tab==='멤버' && body.current)body.current.scrollTop=position.current;
  },[detail,tab]);
  useBack('me', current ? ()=>{pick(current.id);open(null)} : age ? ()=>verify(false) : settings ? ()=>show(false) : resources ? backResources : undefined);
  if(current)return <MemberTakes s={s} m={current} note={goMember} home={goHome} pick={open}
    back={skill=>{if(skill)setMode(SKILL_LABEL[skill]);pick(current.id);open(null)}}/>;
  return <section class="mgr pane pane-me me nb tm">
    {age ? <AgeGate back={()=>verify(false)}/> : <>
      <div class={settings?"office-brand pref-head":"office-brand"} role="group" aria-label={settings?'설정':'TEAM'}><small>{s.company.name}</small>
        {!settings&&available(s,R)&&!personalDay(s)&&!firstWeekend(s)&&<button class="team-week" onClick={openWeek}>주간표</button>}
        <button class="tm-gear" aria-label={settings?'설정 닫기':'설정'} onClick={()=>{chooseSection(0);show(!settings)}}>
          <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" aria-hidden="true">
            {settings?<path d="M15 4L7 12L15 20"/>:<><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>}
          </svg>
        </button>
      </div>
      {!settings&&<nav class="nb-tabs" role="tablist" aria-label="TEAM">{tabs.map(t=><button key={t} {...teamTabs.button(t)} class={tab===t?'on':''}>{t}</button>)}</nav>}
      <div {...(!settings && teamTabs.panel())} ref={body} class={settings?"nb-body pref-layout":"nb-body"} key={settings?'settings':tab}>
        {settings ? <>
          <nav aria-label="설정 분류">
            {groups.map((name,i)=><button key={name} aria-pressed={i===section} onClick={()=>chooseSection(i)}>{name}<span aria-hidden="true">›</span></button>)}
            <small>✓　자동 저장</small>
          </nav>
          <div class="pref-panel" key={section}>
            <h2>{groups[section]}</h2>
            {section!==2?<>{paidMode()&&section===0&&<SpeedPicker/>}<ThemeSwitch audio={section===0}/></>:<>
              {!paidMode()&&<AgeEntry open={()=>verify(true)}/>}
              <details class="transfer"><summary>데이터 이전</summary><SaveBox s={s} load={load} dev={dev}/></details>
          {/iPhone|iPod/.test(navigator.userAgent) && <details class="savebox">
            <summary>아이폰 홈 화면에서 플레이하기</summary>
            <p>기존 기록은 브라우저에서 ‘파일로 받기’로 먼저 저장해 주세요.</p>
            <p>Safari에서 공유 → 홈 화면에 추가 → 웹 앱으로 열기를 켜고 추가하세요.</p>
            <p>홈 화면의 표승재 아이콘으로 실행한 뒤 이곳에서 ‘파일 불러오기’를 선택하세요.</p>
          </details>}
              {dev&&<details class="diagnostics"><summary>테스트 기록</summary><PlayLogBox s={s} dev={dev}/></details>}
              <details class="restart"><summary>처음부터 다시</summary><ResetBox reset={reset}/></details>
            </>}
          </div>
        </> : tab==='그룹'&&resources?<><TeamResources s={s} res={resView(s,R)} back={backResources} company={()=>change('회사')} members={()=>change('멤버')} manager={()=>change('매니저')}/>{available(s,R)&&<StudioMeter s={s}/>}</>:tab==='그룹'?<Group resources={()=>display(true)} s={s} run={run} goMember={id=>{pick(id);select('멤버')}} compare={()=>select('멤버')}/>:
          tab==='멤버'?<Members s={s} run={run} goMember={goMember} mode={mode} setMode={setMode} focus={focus} choose={pick}
            pick={id=>{position.current=body.current?.scrollTop??0;open(id)}}/>:tab==='매니저'?<Manager s={s} run={run} goHome={goHome}/>:<CompanyPage s={s} run={run}/>}
      </div>
    </>}
  </section>;
}
function Group({s,goMember,compare,run,resources}:{resources:()=>void;s:GameState;run:Run;goMember:PickMember;compare:()=>void}) {
  const g=todayGoal(s,R), debuted=isDebuted(s);
  const rank=tierNow(s,R), next=R.recognition.gates[rank+1];
  const goals=goalViews(s,R), visible=goals.filter(x=>!x.locked);
  return <>
    <div class="tm-overview group-board">
    <div class="group-stage">
      <div><small>{debuted?'활동 중':'데뷔 준비 중'}　·　{s.members.length}명</small><strong>{s.group.name||'담당 그룹'}</strong></div>
      <div class="tm-cast">{s.members.map(m=><button key={m.id} onClick={()=>goMember(m.id)} aria-label={m.name+' 멤버 비교'}><img src={portraitUrl('roster/pixel/portrait/'+m.id+'.webp')} alt=""/>
          <b>{m.name}</b><small>체력　{Math.round(m.state.stamina)}</small>
          <progress aria-label={m.name+' 체력'} value={m.state.stamina} max={100}/></button>)}</div>
    </div>
    <div>
    <div class="tm-line tm-heading"><b>그룹 현황</b><button onClick={resources}>재화와 능력치 ›</button><button onClick={compare}>멤버 비교　›</button></div>
    <div class="tm-data">
      <span>인기<b>{Math.round(s.group.popularity)}</b></span>
      <span>팬덤<b>{Math.round(s.group.fandom)}</b></span>
      <span>인지도<b>{rank+1}<small> / {R.recognition.gates.length}단계</small></b></span>
    </div>
    {!debuted&&<div class="tm-paper">
      <div class="tm-line"><b>데뷔 준비도</b><em>{g.done?'평가 완료':'D−'+Math.max(0,g.left)}</em></div>
      <p>{g.name}</p>
      {g.avg!==null&&g.target!==null?<><div class="tm-line"><small>본업 평균</small><b>{g.avg} / {g.target}</b></div><Rail value={g.avg} max={g.target}/></>:<small>평가 기준 공개 전</small>}
      {g.popTarget!==null&&<><div class="tm-line"><small>인기</small><b>{g.pop} / {g.popTarget}</b></div><Rail value={g.pop??0} max={g.popTarget}/></>}
    </div>}
    <div class="tm-line tm-heading"><b>목표 장부</b><small>{visible.filter(x=>x.done).length} / {visible.length}</small></div>
    {visible.map(x=><div key={x.id} class="tm-goal"><em>{x.done?'✓':'○'}</em>{x.label}</div>)}
    {visible.length<goals.length&&<p class="tm-muted">데뷔 후 목표 {goals.length-visible.length}개가 열려요.</p>}
    </div></div>
    <div class="tm-work">
    <ShowDesk s={s} run={run}/>
    <Collection s={s}/>
    {s.naming?.fandomName&&<p>팬덤명　{s.naming.fandomName}</p>}
    <p class="tm-muted">{next?'인기 '+next.at+' 달성 시　'+RECOG_TEXT.doors[next.id]:RECOG_TEXT.allOpen}</p>
    </div>
  </>;
}

function Members({s,run,goMember,mode,setMode,focus,pick,choose}:{choose:PickMember;run:Run;s:GameState;goMember:PickMember;mode:string;setMode:(m:string)=>void;focus:string|null;pick:PickMember}) {
  const chosen=SKILLS.find(id=>SKILL_LABEL[id]===mode);
  const member=s.members.find(m=>m.id===focus)??s.members[0];
  if(!member)return <p>담당 멤버가 정해지면 볼 수 있어요.</p>;

  const bars=memberDetail(s,member.id,R,SKILL_GROUPS)!.card.bars;
  const modes=['컨디션',...SKILLS.map(k=>SKILL_LABEL[k])];
  return <div class="team-board">
    <section class="compare-list">
      <div class="compare-head"><b>멤버 비교</b>
        <select aria-label="비교할 항목" value={mode} onChange={e=>setMode(e.currentTarget.value)}>
          {modes.map(name=><option key={name}>{name}</option>)}
        </select>
      </div>
      <div class="tm-roster">
        {s.members.map(m=>{
          const skill=chosen&&skillDetail(m.skills[chosen]);
          const delta=chosen?growth(s,m.id,chosen,R)[0]:null;
          const state=memberDetail(s,m.id,R,SKILL_GROUPS)!.card.bars;
          return <button key={m.id} class="tm-member" aria-pressed={member.id===m.id} onClick={()=>choose(m.id)}>
            <FaceCrop id={m.id} size={34} round/>
            <span><span class="tm-line"><b>{m.name}</b>
              {skill?<span>{skill.grade}　{skill.score}　<em>{delta==null?'—':delta>0?'+'+delta:delta}</em></span>:<small>{state[0]?.label} {Math.round(state[0]?.pct??0)}</small>}
            </span><Rail value={skill?skill.progress*100:state[0]?.pct??0}/></span>
          </button>;
        })}
      </div>
    </section>
    <section class="compare-detail">
      <div class="compare-head"><b>{member.name}</b><button onClick={()=>pick(member.id)}>상세 보기 ›</button>
      <button onClick={()=>goMember(member.id)}>멤버 수첩 ›</button></div>
      <div class="compare-modes">{modes.map(name=><button key={name} aria-pressed={name===mode} onClick={()=>setMode(name)}>{name}</button>)}</div>
      {chosen?<TeamGrowth key={member.id+chosen} s={s} k={chosen} id={member.id} run={run}/>:
        <div class="compare-bars">{bars.map(v=><div key={v.label}>
          <div class="tm-line">{v.label}<b>{Math.round(v.pct)}</b></div><Rail value={v.pct}/>
        </div>)}</div>}
    </section>
  </div>;
}

const vertex = (i:number,r:number) => {
  const a=i*2*Math.PI/5;
  return {x:100+Math.sin(a)*r,y:100-Math.cos(a)*r};
};
function Manager({s,goHome,run}:{s:GameState;run:Run;goHome:()=>void}) {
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
function CompanyPage({s,run}:{s:GameState;run:Run}){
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
function ResetBox({ reset }: { reset: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <section class="savebox resetbox">

      <p class="small muted">지금까지의 진행 기록이 삭제돼요. 보관하려면 먼저 데이터 이전에서 파일을 받아 주세요.</p>
      {ask
        ? <div class="row">
            <button class="danger" onClick={() => { setAsk(false); reset(); }}>지우고 새로 시작</button>
            <button class="ghost" onClick={() => setAsk(false)}>그만두기</button>
          </div>
        : <div class="row"><button class="ghost" onClick={() => setAsk(true)}>초기화</button></div>}
    </section>
  );
}

function AgeEntry({ open }: { open: () => void }) {
  const w = useWallet();
  const T = SHOP_UI.me;
  return (
    <button class="me-entry" onClick={open}>
      <span><b>{T.ageRow}</b><span class="sub">{w.age === null ? T.ageSubNone : freeChatAllowed(w, R.aiChat) ? T.ageSubOk : T.ageSubNo}</span></span>
    </button>
  );
}
