// TEAM 하나로(DEC-201): 「멤버」 「관계」 「지나온 길」 · 「나와 회사」. 옛 수첩 메뉴는 여기로 옮겼고, 설정은 톱니 한 곳.
import { useBack } from './navigation';
import { useTabs } from './kit';
import { useState, useLayoutEffect, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { R } from '../game';
import { AgeGate } from './AgeGate';
import { Settings, type SettingsTab } from './Settings';
import { useShellRequest } from './shell-nav';
import { available } from '../core/studio';
import { firstWeekend } from '../core/first-week08';
import { personalDay } from '../core/week-plan';
import { followBadge } from './badges';
import { BadgeMark } from './BadgeMark';
import { portraitUrl,cssUrl} from './Face';
import { MemberCards, MemberBig, TeamWear, TeamTakes, TeamProfile } from './TeamMembers';
import { TeamRelMap, TeamPair, TeamMgr, TeamCo, TeamRelList } from './TeamRel';
import { TeamPath, TeamSceneBig, TeamRecords, TeamScripts, TeamWorks } from './TeamRoad';
import { TeamWork, type WorkTab } from './TeamWork';
import { ManagerSky, ManagerRoad } from './ManagerSky';
import { ManagerCard } from './ManagerCard';
import { Office, Growth, Facility, Dorm } from './TeamOffice';
import { clearReturn, takeReturn } from './return-nav';
import { COMPARE_START, TeamStar, type CompareView } from './TeamStar';
import { TEAM, type TeamNav, type TeamPage, type TeamView, type TeamWant } from './team-view';
import './notebook.css';
import './team-board.css';
import './office.css';
import './team-one.css';
import './team-band.css';
import { ROOM_ART } from './new-art';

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
    case 'manager': return at('company', 'desk');
    case 'company': return at('company');
    case 'facility': case 'growth': case 'dorm': return at('company', w.to); // DEC-239 회사 통장 「열기」
    default: return at('members');
  }
}

export function MePane({openBank,openPlan,s,run,load,dev,reset,goHome,openWeek,openPost,goRoom,want}:{openBank:()=>void;openPlan:()=>void;openWeek:()=>void;openPost?:(id:string)=>void;goRoom?:(id:string)=>void;want?:TeamWant|null;s:GameState;run:Run;load:(g:GameState,manual?:boolean)=>void;dev:boolean;reset:()=>void;goHome:()=>void}) {
  const [stack,setStack]=useState<TeamView[]>([root('members')]);
  const [work,setWork]=useState<WorkTab>('tasks');
  const [settings,show]=useState(false);
  const [section,chooseSection]=useState<SettingsTab>('look');
  const [age,verify]=useState(false);
  const [focus,choose]=useState<string|null>(null);
  const [seen,look]=useState<string|null>(null); // 멤버 첫 화면에서 열어 둔 사람(DEC-248)
  const [compare,setCompare]=useState<CompareView>(COMPARE_START);
  useShellRequest(['settings'],()=>{verify(false);chooseSection('data');show(true)});
  const view=stack[stack.length-1]!;
  const big=view.page==='members'&&view.k==='big'; // 크게 보기는 이름 줄을 화면 안에서 그림
  useLayoutEffect(()=>{if(view.page==='members'&&view.id)look(view.id)},[view.page,view.id]);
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
    if(k==='goals'){openPlan();return} // DEC-225 「이번 달 목표」는 팀 기록의 일정으로
    remember();
    show(false);
    setStack(page===view.page?[...stack,{page,k,id}]:[root(page),{page,k,id}]);
  };
  const back=()=>{
    if(takeReturn(view.page+':'+view.k)){setStack([root(view.page)]);return}
    restore.current=true;
    setStack(stack.length>1?stack.slice(0,-1):[root(view.page)]);
  };
  const replace=(id:string)=>setStack([...stack.slice(0,-1),{...view,id}]);
  const nav:TeamNav={go,back};
  const change=(page:TeamPage)=>{clearReturn();remember();show(false);verify(false);setStack([root(page)])};
  const tabs=useTabs<TeamPage>(PAGES,view.page,change);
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
      case 'members:root': return <MemberCards s={s} nav={nav} seen={seen} look={look}/>;
      case 'members:big': return <MemberBig key={id} s={s} id={id} run={run} nav={nav} pick={replace}/>;
      case 'members:wear': return <TeamWear s={s} id={id} run={run} nav={nav}/>;
      case 'members:takes': return <TeamTakes s={s} id={id} nav={nav} pick={replace} home={goHome}/>;
      case 'members:profile': return <TeamProfile key={id} s={s} id={id} run={run} nav={nav} goRoom={goRoom}/>;
      case 'members:compare': return <TeamStar s={s} nav={nav} view={compare} set={setCompare}/>;
      case 'rel:root': return <TeamRelMap s={s} nav={nav} openCompany={()=>go('co')}/>;
      case 'rel:pair': return <TeamPair key={id} s={s} id={id} openWeek={openWeek}/>;
      case 'rel:mgr': return <TeamMgr s={s} id={id} nav={nav}/>;
      case 'rel:co': return <TeamCo s={s}/>;
      case 'rel:list': return <TeamRelList s={s} nav={nav}/>;
      case 'road:root': return <TeamPath s={s} nav={nav} home={goHome}/>;
      case 'road:scene': return <TeamSceneBig key={id} s={s} id={id}/>;
      case 'road:records': return <TeamRecords s={s} run={run} openWeek={openWeek} openPost={openPost}/>;
      case 'road:scripts': return <TeamScripts s={s} run={run} nav={nav} home={goHome}/>;
      case 'road:works': return <TeamWorks s={s} run={run}/>;
      case 'company:desk': return <ManagerSky s={s} nav={nav}/>;
      case 'company:stars': return <ManagerRoad key={id} s={s} id={id} nav={nav} goHome={goHome}/>;
      case 'company:career': return <ManagerCard s={s} run={run} nav={nav}/>;
      case 'company:growth': return <Growth s={s} run={run} openBank={openBank}/>;
      case 'company:facility': return <Facility s={s} run={run}/>;
      case 'company:dorm': return <Dorm s={s} run={run}/>;
      case 'company:work': return <TeamWork s={s} run={run} nav={nav} tab={work} select={setWork} openWeek={openWeek} openPost={openPost}/>;
      default: return <Office s={s} nav={nav} openBank={openBank}/>;
    }
  };
  // 설정(DEC-202)은 Settings.tsx가 화면을 모두 씀
  if(settings&&!age)return <section class="mgr pane pane-me me nb tm">
    <Settings s={s} load={load} dev={dev} reset={reset} tab={section} select={chooseSection} close={()=>show(false)} verify={()=>verify(true)}/>
  </section>;
  return <section class="mgr pane pane-me me nb tm t1" data-team={view.page} data-view={view.k} style={{'--t1-back':cssUrl(ROOM_ART.night!)}}>
    {age ? <AgeGate back={()=>verify(false)}/> : <>
      <div class={settings?"office-brand pref-head":"office-brand"} role="group" aria-label={settings?TEAM.common.settings:TEAM.title}>
        {!settings&&deep&&!big&&<button class="t1-back" aria-label={TEAM.common.back} onClick={back}>‹</button>}
        {!settings&&!big&&<b class="t1-title">{TEAM.title}</b>}
        <small>{s.group.name||s.company.name}</small>
        {!settings&&planning&&view.k==='root'&&view.page==='members'&&<button class="team-week" onClick={openWeek}>주간표</button>}
        <button class="tm-gear" aria-label={settings?TEAM.common.closeSettings:TEAM.common.settings} onClick={()=>{chooseSection('look');show(!settings)}}>
          <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" aria-hidden="true">
            {settings?<path d="M15 4L7 12L15 20"/>:<><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>}
          </svg>
        </button>
      </div>
      {!settings&&<nav class="nb-tabs" role="tablist" aria-label={TEAM.title}>{PAGES.map(p=><button key={p} {...tabs.button(p)} class={(view.page===p?'on':'')+(p==='company'?' t1-apart':'')}>{TEAM.tabs[p]}{p==='road'&&<BadgeMark b={followBadge(s)}/>}</button>)}</nav>}
      {!settings&&<div {...tabs.panel()} ref={frame} class="t1-frame" key={keyOf(view)}>{page()}</div>}
    </>}
  </section>;
}
