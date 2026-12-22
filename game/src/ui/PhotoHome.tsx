import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {calOf, weekday} from '../core/calendar';
import {chatTotal} from '../core/wallet';
import {F, R} from '../game';
import {portraitUrl} from './Face';
import {bodyMotionPath,bodyStillPath} from './bodyPath';
import {weekTitle} from './week-header';
import {requestShell,useShellRequest,rewardAlertsOn} from './shell-nav';
import {attendBadge,useWallet} from './wallet-store';
import {requestMePage} from './me-nav';
import {GiftIcon} from './GiftIcon';
import {VigorChip} from './VigorGate';
import {paidMode} from './edition-store';
import {Sheet} from './kit';
import {solo} from './home-room';
import type {SchedSlot} from './home-view';
import './photo-home.css';
import './home-a.css';
import {galleryItems,homePhoto,setHomePhoto,syncGallery} from './gallery-defs';
import {PRACTICE_GROUP_VN_ART} from './StoryArt';
import { PRACTICE_BG } from './new-art';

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

type Props={s:GameState;slots:SchedSlot[];weekly:()=>void;run:(f:(x:GameState)=>unknown)=>void;month:()=>void;urgent?:{label:string;open:()=>void};proceed:()=>void;label:string;disabled?:boolean;};
export function PhotoHome({s,slots,weekly,run,month,urgent,proceed,label,disabled}:Props){
  const [room,setRoom]=useState(readRoom);
  useShellRequest(['showPhoto'],()=>setRoom(false));
  const [actor,pick]=useState<Actor|null>(null);
  const wallet=useWallet();
  const [choosing,setChoosing]=useState(false);
  const [broken,markBroken]=useState('');
  const photo=homePhoto(s);
  const current=slots.find(x=>x.title && x.slot===(s.minute<720?'am':'pm'))??slots.find(x=>x.title);
  const pictures=choosing?galleryItems(s):[];
  const member=s.members.find(x=>x.id===actor);
  const name=(id:Actor)=>s.members.find(x=>x.id===id)!.name;
  const clock=[Math.floor(s.minute/60),s.minute%60].map(v=>String(v).padStart(2,'0')).join(':');
  const day='월화수목금토일'[weekday(s.day,calOf(s,F))];
  // 배포 빌드의 CSS는 assets/ 안에 있으므로 문서 위치를 기준으로 경로를 확정한다.
  const location=new URL(portraitUrl(room?PRACTICE_BG:broken===photo.id?'art/story/w1-10.webp':photo.image),document.baseURI).href;
  function toggle(){
    setRoom(!room);
    try{localStorage.setItem(modeKey,room?'0':'1')}catch{/* 저장 제한 환경에서도 현재 화면 전환 */}
  }
  const phArt='url("'+location+'")'; // location = 문서 기준 절대 주소
  return <div class={'photo-home'+(room?' is-room':'')} style={{'--ph-art':phArt,'--ph-y':!room&&broken!==photo.id&&photo.image===PRACTICE_GROUP_VN_ART?'0%':undefined}}>
    <div class="ph-top">
      <div class="ph-date"><b>{clock}</b> {day}요일 · 연습실　<small>{weekTitle(s)}</small></div>
      <div class="ph-glass ph-wallet">
        <button aria-label="회사 자금과 자원" onClick={()=>requestShell('resources')}><Icon id="wallet"/>₩{Math.round(s.company.balance).toLocaleString('ko-KR')}</button>
        <VigorChip/>
        {!paidMode()&&<button aria-label="대화권" onClick={()=>requestMePage('tickets')}><Icon id="ticket"/>{chatTotal(wallet)}장</button>}
      </div>
      <button class="ph-switch" onClick={toggle}>{room?'사진 보기':'연습실 보기'}</button>
      <button class="ph-glass ph-change" onClick={()=>{run(x=>syncGallery(x));setChoosing(true)}}>사진 변경</button>
      {!paidMode()&&<button class="ph-glass ph-icon" aria-label="출석 보상" onClick={()=>requestMePage('attend')}>
        <GiftIcon/>{rewardAlertsOn(s)&&attendBadge(wallet)&&<i/>}
      </button>}
      <button class="ph-glass ph-icon" aria-label="전체 메뉴" onClick={()=>requestShell('menu')}><Icon id="menu"/></button>
    </div>
    {!room&&<img hidden src={location} alt="" onError={()=>markBroken(photo.id)}/>}
    {room?<div class="ph-cast">{actors.map(id=>
      <button key={id} onClick={()=>pick(id)} data-id={id}>
        <span>{name(id)}</span>
        <picture><source media="(prefers-reduced-motion: reduce)" srcSet={portraitUrl(bodyStillPath(id))}/>
          <img src={portraitUrl(bodyMotionPath(id,'idle'))} alt=""/></picture>
      </button>)}</div>:null}
    <div class="photo-brief">
      <div class="ph-task"><b>{current?.title||'오늘의 업무'}</b>　{current?.who}　{current?.focus}</div>
      <div class="ph-stamina">{s.members.map(m=><span key={m.id}>{m.name.slice(1)} {Math.round(m.state.stamina)}<i style={{width:Math.max(0,Math.min(100,m.state.stamina))+'%'}}/></span>)}</div>
      {urgent&&<button onClick={urgent.open}>{urgent.label}　›</button>}
    </div>
    {choosing&&<Sheet class="ph-album" label="HOME 사진 변경" onDismiss={()=>setChoosing(false)}>
      <header><b>LINK 사진첩　·　HOME 사진 변경</b><button onClick={()=>setChoosing(false)}>닫기</button></header>
      {!pictures.length&&<p>첫 합동 연습을 마치면 단체 사진을 소장할 수 있어요.</p>}
      <div>{pictures.map(it=><button key={it.id} aria-pressed={it.id===photo.id} onClick={()=>{
        run(x=>setHomePhoto(x,it.id));markBroken('');if(room)toggle();setChoosing(false);
      }}><img loading="lazy" alt="" src={portraitUrl(it.image)}/>{it.title}<small>{it.id===photo.id?'✓ HOME 사용 중':'HOME으로 지정'}</small></button>)}</div>
    </Sheet>}
    <div class="ph-dock">
      <div class="ph-glass"><button onClick={month}>월간 목표</button><button data-home-weekly onClick={weekly}><Icon id="week"/>주간표</button></div>
      <button class="ph-start mainbtn go" disabled={disabled} onClick={proceed}>{label}<Icon id="arrow"/></button>
    </div>
    {member&&actor&&<Sheet class="ph-sheet" label={member.name} onDismiss={()=>pick(null)}>
      <b>{member.name}</b>
        <p>{solo(s,actor,R)[1]}</p>
        <p>체력 {Math.round(member.state.stamina)}　·　멘탈 {Math.round(member.state.mental)}</p>
        {slots.map(x=><p key={x.slot}>{x.time}　{x.ids.includes(actor)?x.title:'참여 일정 없음'}</p>)}
        <button onClick={weekly}>주간표 확인</button><button onClick={()=>pick(null)}>닫기</button>
    </Sheet>}
  </div>
}
