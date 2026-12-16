import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {calOf, weekday} from '../core/calendar';
import {chatTotal} from '../core/wallet';
import {F, R} from '../game';
import {portraitUrl} from './Face';
import {bodyMotionPath,bodyStillPath} from './bodyPath';
import {weekTitle} from './week-header';
import {requestShell,rewardAlertsOn} from './shell-nav';
import {attendBadge,useWallet} from './wallet-store';
import {requestMePage} from './me-nav';
import {GiftIcon} from './GiftIcon';
import {VigorChip} from './VigorGate';
import {Sheet} from './kit';
import {solo} from './home-room';
import type {SchedSlot} from './home-view';
import './photo-home.css';

const actors=['T01','T02','T20','T03'] as const;
type Actor=typeof actors[number];
const modeKey='debut.home.room';
function readRoom(){
  try{return localStorage.getItem(modeKey)==='1'}catch{return false}
}
const paths={
  week:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h3m4 0h3',
  note:'M5 3h15v18H5ZM2 8h6m-6 8h6m6-13v8l2-1 2 1V3',
  wallet:'M3 7h18v13H3zM7 7V4l10-2v5m4 5h-5v4h5',
  ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM14 5v2m0 4v2m0 4v2',
  menu:'M4 6h16M4 12h16M4 18h16',arrow:'M3 12h18m-7-7 7 7-7 7',go:'m9 5 7 7-7 7'
};
function Icon({id}:{id:keyof typeof paths}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={paths[id]}/></svg>
}

type Props={s:GameState;slots:SchedSlot[];weekly:()=>void;note:()=>void;overview:()=>void;proceed:()=>void;label:string;disabled?:boolean;alert:boolean};
export function PhotoHome({s,slots,weekly,note,overview,proceed,label,disabled,alert}:Props){
  const [room,setRoom]=useState(readRoom);
  const [actor,pick]=useState<Actor|null>(null);
  const [met,meet]=useState(s.day===0);
  const wallet=useWallet();
  const member=s.members.find(x=>x.id===actor);
  const name=(id:Actor)=>s.members.find(x=>x.id===id)!.name;
  const clock=[Math.floor(s.minute/60),s.minute%60].map(v=>String(v).padStart(2,'0')).join(':');
  const day='월화수목금토일'[weekday(s.day,calOf(s,F))];
  // 배포 빌드의 CSS는 assets/ 안에 있으므로 문서 위치를 기준으로 경로를 확정한다.
  const location=new URL(portraitUrl(room?'studio/day.webp':'first-takes/T20.webp'),document.baseURI).href;
  function toggle(){
    setRoom(!room);
    try{localStorage.setItem(modeKey,room?'0':'1')}catch{/* 저장 제한 환경에서도 현재 화면 전환 */}
  }
  return <div class={'photo-home'+(room?' is-room':'')} style={{'--ph-art':'url("'+location+'")'}}>
    <div class="ph-top">
      <button class="ph-glass ph-date" onClick={overview}><b>{clock}</b>{day}요일　·　연습실 <Icon id="go"/></button>
      <div class="ph-glass ph-wallet">
        <button aria-label="회사 자금과 자원" onClick={()=>requestShell('resources')}><Icon id="wallet"/>₩{Math.round(s.company.balance).toLocaleString('ko-KR')}</button>
        <VigorChip/>
        <button aria-label="대화권" onClick={()=>requestMePage('tickets')}><Icon id="ticket"/>{chatTotal(wallet)}장</button>
      </div>
      <button class="ph-glass ph-icon" aria-label="출석 보상" onClick={()=>requestMePage('attend')}>
        <GiftIcon/>{rewardAlertsOn(s)&&attendBadge(wallet)&&<i/>}
      </button>
      <button class="ph-glass ph-icon" aria-label="전체 메뉴" onClick={()=>requestShell('menu')}><Icon id="menu"/></button>
    </div>
    <div class="ph-row">
      <button class="ph-ink ph-goal" onClick={overview}><b>{s.group.name||'우리 팀'}</b><span>{weekTitle(s)}　·　{slots.find(x=>x.title)?.title||'오늘의 업무'}</span>{alert&&<i/>}<Icon id="go"/></button>
      <button class="ph-ink ph-switch" onClick={toggle}>{room?'인물 보기':'연습실 보기'}</button>
    </div>
    {room?<div class="ph-cast">{actors.map(id=>
      <button key={id} onClick={()=>pick(id)} data-id={id}>
        {id==='T20'&&!met&&<em>매니저님, 잠깐만요!</em>}
        <span>{name(id)}</span>
        <picture><source media="(prefers-reduced-motion: reduce)" srcSet={portraitUrl(bodyStillPath(id))}/>
          <img src={portraitUrl(bodyMotionPath(id,'idle'))} alt=""/></picture>
      </button>)}</div>:<>
      <button class="ph-hello" onClick={()=>pick('T20')}><small>{name('T20')}</small>{met?solo(s,'T20',R)[1]:'매니저님, 어제 찍은 거 보셨어요?'}</button>
      <strong class="ph-caption">JUNHEE</strong>
    </>}
    <div class="ph-dock">
      <div class="ph-glass"><button data-home-weekly onClick={weekly}><Icon id="week"/>주간표</button><button onClick={note}><Icon id="note"/>수첩</button></div>
      <button class="ph-start mainbtn go" disabled={disabled} onClick={proceed}>{label}<Icon id="arrow"/></button>
    </div>
    {member&&actor&&<Sheet class="ph-sheet" label={member.name} onDismiss={()=>pick(null)}>
      <b>{member.name}</b>
      {actor==='T20'&&!met?<><p>매니저님, 어제 찍은 거 잠깐만 봐 주세요. 저만 좀 빠르죠?</p>
        <button onClick={()=>meet(true)}>응, 같이 보자.</button>
        <button onClick={()=>{meet(true);pick(null)}}>연습 끝나고 보자.</button></>:<>
        <p>{solo(s,actor,R)[1]}</p>
        <p>체력 {Math.round(member.state.stamina)}　·　멘탈 {Math.round(member.state.mental)}</p>
        {slots.map(x=><p key={x.slot}>{x.time}　{x.ids.includes(actor)?x.title:'참여 일정 없음'}</p>)}
        <button onClick={weekly}>주간표 확인</button><button onClick={()=>pick(null)}>닫기</button>
      </>}
    </Sheet>}
  </div>
}
