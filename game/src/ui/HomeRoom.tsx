import { memberColor } from './vn-logic';
import {useState,useEffect,useRef} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import type {GameState} from '../core/model';
import {band3} from '../core/relations';
import {targets} from './week-goal';
import {draft} from '../core/studio';
import {missionName,missionHint} from '../core/mission-flow';
import {todayGoal} from '../core/today';
import {R} from '../game';
import {cast,conversation,yesterday,solo,readiness,type Line} from './home-room';
import {portraitUrl} from './Face';
import {bodyMotionPath,bodyStillPath} from './bodyPath';
import {Sheet} from './kit';
import type {SchedSlot} from './home-view';
import './home-room.css';
import { ROOM_ART } from './new-art';

type Props={s:GameState;slots:SchedSlot[];weekly:()=>void;open:(x:SchedSlot)=>void;
  duo?:ComponentChildren;art:string[];urgent?:ComponentChildren;preview:boolean;paused:boolean};

function StudioTalk({s,paused}:{s:GameState;paused:boolean}){
 const intro=yesterday(s);
 const script=conversation(s,R,intro);
 // 전날 화제는 한 번만 꺼내고 이후에는 오늘 대화만 순환한다.

 const [index,set]=useState(0);
 const [line,override]=useState<Line|null>(null);
 const [pose,react]=useState(false);
 const [reduced,reduce]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [hidden,hide]=useState(document.hidden);
 const [id,speech]=line??script[index%script.length]!;
 const pos=cast.indexOf(id);

 useEffect(()=>{
   const media=matchMedia('(prefers-reduced-motion: reduce)');
   const sync=()=>{hide(document.hidden);reduce(media.matches)};
   document.addEventListener('visibilitychange',sync);
   media.addEventListener('change',sync);
   return ()=>{document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync)};
 },[]);
 function next(){if(line)override(null);else set(n=>n+1>=script.length?intro.length:n+1)}
 useEffect(()=>{
   if(paused||hidden)return;
   react(true);
   const end=setTimeout(()=>react(false),1000);
   const timer=setInterval(()=>{if(!document.querySelector('dialog[open]')&&!reduced)next()},5500);
   return ()=>{clearTimeout(end);clearInterval(timer)};
 },[index,line,paused,hidden,reduced]);
 const x=pos*24+14;
 const motion=(actor:string)=>{
   const m=s.members.find(m=>m.id===actor);
   if(m&&band3(m.state.stamina,R.bandEdges)==='낮음')return 'rest';
   return actor===id&&pose?'signature':'idle';
 };
 const hour=Math.floor(s.minute/60);
 const clock=[hour,s.minute%60].map(n=>String(n).padStart(2,'0')).join(':');
 return <section class="h6-room" style={{backgroundImage:'url('+portraitUrl(ROOM_ART[hour>=16?'night':'day']!)+')'}}>
   <small class={pos<2?'right':''}><span>연습실　</span>{clock}</small>
   <button class="h6-talk" onClick={next} aria-label={s.members.find(m=>m.id===id)?.name+' · '+speech+' · 다음 대화'}
     style={{'--x':x+'cqw'}}>{speech}</button>
   <div class="h6-cast">{cast.map(actor=><button key={actor} onClick={()=>override(solo(s,actor,R))}>
     <img alt={s.members.find(m=>m.id===actor)?.name} src={portraitUrl(reduced?bodyStillPath(actor):bodyMotionPath(actor,motion(actor)))}/>
   </button>)}</div>

 </section>
}

export function HomeRoom({s,slots,weekly,open,art,urgent,duo,preview,paused}:Props){
 const [sheet,show]=useState('');
 const [peek,select]=useState(false);
 const touch=useRef<number|null>(null);
 const rows=readiness(s,R);
 const pm=s.day===1&&s.firstWeek08?.day2==='plan';
 const initial=pm||(!slots[0]?.title&&slots[1]?.title)?1:0;
 const active=peek?1-initial:initial;
 const a=slots[active]!,b=slots[1-active]!;
 const current=s.members.find(m=>m.id===sheet);
 const goal=todayGoal(s,R);
 const target=targets(s,R);
 const week=target&&draft(s,R);
 const extra=(slot:SchedSlot)=>(slot.entries?.length??0)>1?' 외 '+(slot.entries!.length-1)+'건':'';
 const title=(slot:SchedSlot)=>slot.title?slot.title+extra(slot):'일정 고르기';
 const status=(slot:SchedSlot)=>pm&&slot.slot==='am'?'완료':preview&&slot.title?'추천':slot.name;
 const click=(slot:SchedSlot)=>pm&&slot.slot==='am'?show('am'):open(slot);
 const heading=sheet==='goal'?goal.name:current?.name??(sheet==='am'?'오전 연습 기록':'데뷔 준비도');
 return <>
   <StudioTalk s={s} paused={paused||!!sheet} />
   <div class="h6-crew">{cast.map(id=>{
     const m=s.members.find(m=>m.id===id)!;
     return <button key={id} onClick={()=>show(id)} class={a.ids.includes(id)?'in':''} aria-label={m.name+' 체력 '+Math.round(m.state.stamina)}>
       <span>{m.name}</span><b>{Math.round(m.state.stamina)}</b>
       <i><u style={{width:m.state.stamina+'%',background:memberColor(id)?.bg}}/></i></button>
   })}</div>
   <div class="h6-label"><span>현재 체력</span><span>이름을 눌러 일정 확인　›</span></div>
   {week&&target&&<section class="h7-week">
     <button onClick={weekly}><small>이번 주 목표　/　{week.week+1}주차</small><strong>{missionName(week)}　›</strong>
       <span>{missionHint(week)}</span></button>
     <button onClick={()=>show('goal')}><span>{goal.name} · D-{Math.max(0,goal.left)}</span><b>본업 {target.score} / {target.limit}　›</b></button>
   </section>}
   {urgent}
   {duo}
   <div class="h6-label"><strong>{week?'이번 주 · 오늘 일정':'오늘의 업무'}</strong><button data-home-weekly onClick={weekly}>주간 일정　›</button></div>
   <div class="hm-slots h6-agenda"><button class={'h6-card hm-hero hm-slot '+(a.title?'filled':'empty')} data-slot={a.slot} onClick={()=>click(a)}
     style={{backgroundImage:'url('+portraitUrl(art[active]!)+')'}}
     onTouchStart={e=>touch.current=e.touches[0]!.clientX}
     onTouchEnd={e=>{if(touch.current!=null&&Math.abs(touch.current-e.changedTouches[0]!.clientX)>45){e.preventDefault();select(!peek)}touch.current=null}}>
     <small>{status(a)}　{a.time}</small>
     <b>{title(a)}</b>
     <span>{a.who||(!a.title?'주간 일정에서 편성하기':'매니저')} {a.focus&&<em>　예상 성장　{a.focus}</em>}</span>
   </button>
   <div class="h6-next"><button class={'hm-slot '+(b.title?'filled':'empty')} data-slot={b.slot} onClick={()=>click(b)}>
     <img src={portraitUrl(art[1-active]!)} alt=""/><em>{pm&&b.slot==='am'?'완료':peek?'돌아가기':b.name}</em><strong>{b.time}</strong>{title(b)}
   </button><button aria-label="오전 오후 카드 전환" onClick={()=>select(!peek)}>⇄</button></div></div>
   {!week&&<button class="h6-goal" onClick={()=>show('goal')}><b>{goal.name}</b><span>{!goal.done&&'D-'+Math.max(0,goal.left)}　›</span></button>}
   <div class="h6-stats"><div><button onClick={()=>show('stats')}>데뷔 준비도</button></div>
    <button class="h6-bars" aria-label="데뷔 준비도와 이번 주 성장 보기" onClick={()=>show('stats')}>{rows.map(r=><span key={r.label}>{r.label}<b>{r.value}</b>
      <i><u style={{width:r.percent+'%'}}/></i></span>)}</button>
   </div>
   {sheet&&<Sheet class="hm-sheet" label={heading} onDismiss={()=>show('')}>
     <header class="hm-sheet-head"><b>{heading}</b><button class="hm-x" onClick={()=>show('')} aria-label="닫기">×</button></header>
     <div class="hm-sheet-body">{current?<><p>체력 {Math.round(current.state.stamina)}　멘탈 {Math.round(current.state.mental)}　의욕 {Math.round(current.state.motivation)}</p>
      {slots.map(slot=><p key={slot.slot}>{slot.name}　{slot.ids.includes(current.id)?title(slot):'참여 일정 없음'}</p>)}</>:sheet==='am'?slots[0]?.entries?.map(row=><p>{row.time}　{row.title}</p>):<>
       {sheet==='goal'&&<p>{goal.done?'평가 완료':goal.left+'일 남음'}</p>}
       {target&&<><p>다음 평가　본업 {target.score} / {target.limit}</p>
       <p>최종 데뷔 조건　본업 {target.score} / {target.final} · 인기 {target.stage.value} / {target.stage.target}</p></>}
       {rows.map(r=><p>{r.label}　{r.value} {r.gain>0?'　이번 주 +'+r.gain:''}</p>)}
       <p>보컬·댄스·랩은 네 명의 평균 점수예요. 합동 연습은 이번 주 함께 연습한 날을 세요.</p></>}</div>
   </Sheet>}
 </>
}
