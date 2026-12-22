// TEAM 하나로(DEC-201): 「멤버」 「관계」 「지나온 길」 · 「나와 회사」. 옛 수첩 메뉴는 여기로 옮겼고, 설정은 톱니 한 곳.
import { useBack } from './navigation';
import { useTabs } from './kit';
import { useState, useLayoutEffect, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { PlayLogBox } from './PlayLogBox';
import { SaveBox } from './SaveBox';
import { ThemeSwitch } from './ThemeSwitch';
import { SpeedPicker } from './SpeedPicker';
import { paidMode } from './edition-store';
import { SHOP_UI } from './Attendance';
import { AgeGate } from './AgeGate';
import { freeChatAllowed } from '../core/aichat';
import { useWallet } from './wallet-store';
import { available } from '../core/studio';
import { firstWeekend } from '../core/first-week08';
import { personalDay } from '../core/week-plan';
import { followBadge } from './badges';
import { BadgeMark } from './BadgeMark';
import { portraitUrl } from './Face';
import { MemberCards, MemberBig, TeamTakes, TeamProfile, TeamCompare, TeamGoals, TeamRes } from './TeamMembers';
import { TeamRelMap, TeamPair, TeamMgr, TeamCo, TeamRelList } from './TeamRel';
import { TeamPath, TeamSceneBig, TeamRecords, TeamScripts, TeamWorks } from './TeamRoad';
import { TeamWork, type WorkTab } from './TeamWork';
import { Office, Desk, Skills, Career, Growth, CompanyLedger, Facility, MoneyScreen, Dorm } from './TeamOffice';
import { TEAM, type TeamNav, type TeamPage, type TeamView, type TeamWant } from './team-view';
import './notebook.css';
import './team-board.css';
import './office.css';
import './team-one.css';

type Run = (f:(s:GameState)=>void)=>void;
const PAGES: TeamPage[] = ['members', 'rel', 'road', 'company'];
const root = (page: TeamPage): TeamView => ({ page, k: 'root' });
/** 밖에서 온 요청 → 화면 더미(맨 아래는 늘 그 갈래의 첫 화면) */
function stackFor(w: TeamWant): TeamView[] {
  const at = (page: TeamPage, k?: string, id?: string) => k ? [root(page), { page, k, id }] : [root(page)];
  switch (w.to) {
    case 'member': return at('members', w.id ? 'big' : undefined, w.id);
    case 'profile': return at('members', w.id ? 'profile' : undefined, w.id);
    case 'rel': return at('rel');
    case 'road': return at('road');
    case 'records': return at('road', 'records');
    case 'work': return at('company', 'work');
    case 'goals': return at('members', 'goals');
    case 'company': return at('company');
    default: return at('members');
  }
}

export function MePane({resourceFrom,leaveResources,s,run,load,dev,reset,goHome,openWeek,openPost,goRoom,want}:{resourceFrom?:object|null;leaveResources?:()=>void;openWeek:()=>void;openPost?:(id:string)=>void;goRoom?:(id:string)=>void;want?:TeamWant|null;s:GameState;run:Run;load:(g:GameState,manual?:boolean)=>void;dev:boolean;reset:()=>void;goHome:()=>void}) {
  const [stack,setStack]=useState<TeamView[]>([root('members')]);
  const [work,setWork]=useState<WorkTab>('tasks');
  const [settings,show]=useState(false);
  const [section,chooseSection]=useState(0);
  const groups=['소리와 진동','화면과 연출','기타'];
  const [age,verify]=useState(false);
  const [focus,choose]=useState<string|null>(null);
  const view=stack[stack.length-1]!;
  const frame=useRef<HTMLDivElement>(null);
  // 읽던 자리: 화면을 옮길 때 적어 두고 돌아오면 되돌림
  const spots=useRef(new Map<string,[number,number]>());
  const restore=useRef(false);
  const keyOf=(v:TeamView)=>[v.page,v.k,v.id??''].join(':');
  const remember=()=>frame.current?.querySelectorAll<HTMLElement>('[data-scroll]').forEach(el=>spots.current.set(keyOf(view)+':'+el.dataset.scroll,[el.scrollLeft,el.scrollTop]));
  useLayoutEffect(()=>{
    if(!restore.current)return;
    restore.current=false;
    frame.current?.querySelectorAll<HTMLElement>('[data-scroll]').forEach(el=>{
      const at=spots.current.get(keyOf(view)+':'+el.dataset.scroll);
      if(at){el.scrollLeft=at[0];el.scrollTop=at[1];}
    });
  },[stack]);
  const go=(k:string,id?:string,page:TeamPage=view.page)=>{
    remember();
    show(false);
    setStack(page===view.page?[...stack,{page,k,id}]:[root(page),{page,k,id}]);
  };
  const back=()=>{
    if(resourceFrom&&view.k==='resources'){setStack([root('members')]);leaveResources?.();return;}
    restore.current=true;
    setStack(stack.length>1?stack.slice(0,-1):[root(view.page)]);
  };
  const replace=(id:string)=>setStack([...stack.slice(0,-1),{...view,id}]);
  const nav:TeamNav={go,back};
  const change=(page:TeamPage)=>{remember();show(false);verify(false);setStack([root(page)])};
  const tabs=useTabs<TeamPage>(PAGES,view.page,change);
  useLayoutEffect(()=>{
    if(!resourceFrom)return;
    show(false);verify(false);setStack([root('members'),{page:'members',k:'resources'}]);
  },[resourceFrom]);
  useLayoutEffect(()=>{
    if(!want)return;
    show(false);verify(false);setStack(stackFor(want));
  },[want?.n]);
  const deep=stack.length>1||view.k!=='root';
  useBack('me', age ? ()=>verify(false) : settings ? ()=>show(false) : deep ? back : goHome);
  const planning=available(s,R)&&!personalDay(s)&&!firstWeekend(s);
  const page=()=>{
    const id=view.id??'';
    switch(view.page+':'+view.k){
      case 'members:root': return <MemberCards s={s} nav={nav}/>;
      case 'members:big': return <MemberBig key={id} s={s} id={id} run={run} nav={nav} pick={replace}/>;
      case 'members:takes': return <TeamTakes s={s} id={id} nav={nav} pick={replace} home={goHome}/>;
      case 'members:profile': return <TeamProfile key={id} s={s} id={id} run={run} nav={nav} goRoom={goRoom}/>;
      case 'members:compare': return <TeamCompare s={s} run={run} nav={nav} focus={focus} choose={choose}/>;
      case 'members:goals': return <TeamGoals s={s} nav={nav} openWeek={openWeek}/>;
      case 'members:resources': return <TeamRes s={s} back={back} company={()=>change('company')} members={()=>change('members')} manager={()=>go('desk',undefined,'company')}/>;
      case 'rel:root': return <TeamRelMap s={s} nav={nav} openCompany={()=>go('co')}/>;
      case 'rel:pair': return <TeamPair key={id} s={s} id={id} openWeek={openWeek}/>;
      case 'rel:mgr': return <TeamMgr s={s} id={id} nav={nav}/>;
      case 'rel:co': return <TeamCo s={s}/>;
      case 'rel:list': return <TeamRelList s={s} nav={nav}/>;
      case 'road:root': return <TeamPath s={s} nav={nav}/>;
      case 'road:scene': return <TeamSceneBig key={id} s={s} id={id}/>;
      case 'road:records': return <TeamRecords s={s} run={run} openWeek={openWeek} openPost={openPost}/>;
      case 'road:scripts': return <TeamScripts s={s} run={run}/>;
      case 'road:works': return <TeamWorks s={s} run={run}/>;
      case 'company:desk': return <Desk s={s} run={run} nav={nav} goHome={goHome}/>;
      case 'company:skills': return <Skills s={s} goHome={goHome}/>;
      case 'company:career': return <Career s={s} run={run}/>;
      case 'company:growth': return <Growth s={s} run={run} nav={nav}/>;
      case 'company:ledger': return <CompanyLedger s={s} run={run}/>;
      case 'company:facility': return <Facility s={s} run={run}/>;
      case 'company:money': return <MoneyScreen s={s}/>;
      case 'company:dorm': return <Dorm s={s} run={run}/>;
      case 'company:work': return <TeamWork s={s} run={run} nav={nav} tab={work} select={setWork} openWeek={openWeek} openPost={openPost}/>;
      default: return <Office s={s} nav={nav}/>;
    }
  };
  return <section class="mgr pane pane-me me nb tm t1" data-team={view.page} data-view={view.k} style={{'--t1-back':'url('+portraitUrl('studio/night.webp')+')'}}>
    {age ? <AgeGate back={()=>verify(false)}/> : <>
      <div class={settings?"office-brand pref-head":"office-brand"} role="group" aria-label={settings?TEAM.common.settings:TEAM.title}>
        {!settings&&deep&&<button class="t1-back" aria-label={TEAM.common.back} onClick={back}>‹</button>}
        {!settings&&<b class="t1-title">{TEAM.title}</b>}
        <small>{s.group.name||s.company.name}</small>
        {!settings&&planning&&view.k==='root'&&view.page==='members'&&<button class="team-week" onClick={openWeek}>주간표</button>}
        <button class="tm-gear" aria-label={settings?TEAM.common.closeSettings:TEAM.common.settings} onClick={()=>{chooseSection(0);show(!settings)}}>
          <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" aria-hidden="true">
            {settings?<path d="M15 4L7 12L15 20"/>:<><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>}
          </svg>
        </button>
      </div>
      {!settings&&<nav class="nb-tabs" role="tablist" aria-label={TEAM.title}>{PAGES.map(p=><button key={p} {...tabs.button(p)} class={(view.page===p?'on':'')+(p==='company'?' t1-apart':'')}>{TEAM.tabs[p]}{p==='road'&&<BadgeMark b={followBadge(s)}/>}</button>)}</nav>}
      {settings ? <div class="nb-body pref-layout">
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
        </div> : <div {...tabs.panel()} ref={frame} class="t1-frame" key={keyOf(view)}>{page()}</div>}
    </>}
  </section>;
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
