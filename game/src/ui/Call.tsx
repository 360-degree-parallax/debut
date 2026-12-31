import {callCue} from './call-cue';
import { linkContact } from './link-contacts';
import {useLayoutEffect,useRef,useState,useEffect} from 'preact/hooks';
import type {GameState} from '../core/model';
import {play} from './sfx';
import {activeScript,callOptions,inRoomCall,liveCall,ringing,roomName,type ChatCall} from '../core/chat';
import {callCards,CARD_TEXT,type CallCard} from '../core/call-cards';
import {given} from '../core/talk';
import {actFor,actOf} from '../core/week-blocks';
import {activityArt} from '../core/activity-art';
import {REL_LABEL} from '../core/labels';
import {SKILL_NAME} from '../core/manager';
import {isTutCall} from '../core/tutscene';
import {earlyAnswer,onPause,scriptId,question,workLine} from '../core/call-work';
import {hasArt} from '../art';
import {R,act} from '../game';
import {MemberFace,cssUrl} from './Face';
import {MemberScreen} from './member-art';
import {useStillArt} from './Illust';
import {FEEDBACK_CHANNEL,signalFeedbackHost} from '../feedback-rail';
import './call.css';

type Props={s:GameState;run:(f:(s:GameState)=>unknown)=>void;onEnd?:(id:string)=>void;onNote?:()=>void};
// 확정 그림 SA1~SA4(993×459)의 값을 그대로 씀. 화면 크기에 맞춰 통째로 늘이고 줄임.
const icons={
 phone:'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1Q5 18 3 6Q2 3 4 3Z',
 heart:'M24 40Q6 28 7 17Q9 8 17 9Q22 10 24 16Q26 10 31 9Q39 8 41 17Q42 28 24 40Z',
 lock:'M8 11V8q0-4 4-4t4 4v3'
};
const Handset=()=><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons.phone}/></svg>;
const Heart=()=><svg class="ph-heart" viewBox="0 0 48 48" aria-hidden="true"><path d={icons.heart}/><path d="M14 22h6l3-6 4 12 3-6h5" stroke-linecap="round"/></svg>;
const Lock=()=><svg class="ph-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d={icons.lock}/></svg>;
const pad=(n:number)=>String(n).padStart(2,'0');
function duration(t:number){return pad(Math.floor(t/60))+':'+pad(t%60)}
/** 목소리 막대 20개(확정 그림의 wave(20,30)). */
function Wave(){
 return <div class="ph-wave" aria-hidden="true">{Array.from({length:20},(_,i)=>{
  const v=Math.max(.09,Math.abs(Math.sin(i*.55)*Math.sin(i*1.9+.6))*Math.sin(Math.PI*(i+.5)/20)**.7);
  return <i key={i} style={{height:Math.round(v*30)+'px',animationDelay:-(i%13)/8+'s'}}/>;
 })}</div>;
}
type Hand={id:string;label:string;card?:CallCard};
type Slot=[number,number,number,number,number,number];
// [x, y, 기울기, 폭, 높이, 겹침 순서] — 다섯 장 자리(SA2 · SA3)
const RING:Slot[]=[[392,150,-13,150,208,5],[494,122,-6,150,208,6],[602,108,0,154,214,7],[712,118,6,154,214,8],[822,152,13,146,200,6]];
const TALK:Slot[]=[[334,254,-8,146,200,6],[458,244,-4,146,200,7],[582,226,0,150,206,8],[710,206,4,156,214,9],[842,250,9,140,192,6]];
// 두 장(첫 주 갈래 답 · 답이 둘뿐인 전화): 오른쪽 가운데에 크게
const PAIR:Slot[]=[[548,190,-4,176,236,7],[748,184,4,176,236,8]];
/** 좁은 화면(568×320): 폰과 카드를 남는 세로만큼 키우고, 카드는 겹침을 줄여 한 줄로. H = 무대 높이. */
function narrowSlots(n:number,ring:boolean,H:number):Slot[]{
 const h=Math.min(284,H-200),y=ring?(H-h)/2:H-h-8;
 const left=312,room=974-left,step=Math.min(236,room/Math.max(1,n)),w=n<=2?220:Math.min(196,step+16);
 const x=left+(room-(step*(n-1)+w))/2+(n<=2?70:0);
 return Array.from({length:n},(_,i)=>{
  const t=(i-(n-1)/2)*3;
  return [x+step*i,y+Math.abs(t)*1.2,t,w,h,i===4?6:6+i] as Slot;
 });
}
function slotsOf(n:number,ring:boolean):Slot[]{
 if(n<=2)return PAIR.slice(0,n);
 const all=ring?RING:TALK;
 if(n>=5)return all;
 const from=n===3?1:0;
 return all.slice(from,from+n).map(([x,...r])=>[x+(n===4?56:0),...r] as Slot);
}
/** 다음 장에 가려지지 않는 말의 폭(글은 왼쪽 14px에서 시작). */
function openWidth(slots:Slot[],i:number,activity:boolean,narrow:boolean){
 const a=slots[Math.min(i,slots.length-1)]!,b=slots[i+1];
 if(!b||b[5]<a[5])return a[3]-(narrow?20:25);
 if(narrow)return Math.min(a[3]-20,b[0]-a[0]-12);
 // 겹치는 다음 장은 기울어져 아래쪽이 더 덮으므로 여유를 둠
 return Math.min(a[3]-25,b[0]-a[0]-4,activity?88:100);
}
/** 993×459 무대를 화면에 맞춤. 세로가 남으면 무대 높이를 늘려 위 · 아래에 붙임. */
function useStage(){
 const ref=useRef<HTMLDivElement>(null);
 const [size,set]=useState({k:1,w:993,h:459});
 useLayoutEffect(()=>{
  const el=ref.current!;
  const fit=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;const k=Math.min(w/993,h/459);set({k,w:w/k,h:h/k})};
  fit();
  const ro=new ResizeObserver(fit);ro.observe(el);
  return ()=>ro.disconnect();
 },[]);
 const {k,w,h}=size;
 return {ref,k,h,dy:h-459,narrow:k<.85,style:{width:'993px',height:h+'px',left:((w-993)/2*k)+'px',transform:'scale('+k+')'} as Record<string,string>};
}

/** 손에 든 카드: 기본 답 → 활동 → 능력 → 잠긴 카드. 급한 전화에는 쓰지 않음. */
function handOf(s:GameState,c:ChatCall):Hand[]{
 const def=activeScript(c);
 if(!def||c.urgent)return [];
 const base:Hand[]=def.choices.map((r,i)=>({id:r.id??'r'+i,label:r.label}));
 return [...base,...callCards(s,c,R).map(x=>named(s,x)).map(card=>({id:card.id,label:card.kind==='locked'?'':card.label,card}))];
}
type Act=CallCard&{kind:'activity'};
/** 주간표의 블록 이름(「라이브 연습」)으로 꼬리표를 고치고 그 블록의 그림을 예비로 둠. */
function named(s:GameState,card:CallCard):CallCard{
 if(card.kind!=='activity')return card;
 const block=actOf(actFor(s,R,{task:card.task,approach:card.approach!,members:card.members,...(card.duo?{duoSync:card.duo}:{})}));
 const tag=(card.today?CARD_TEXT.ui.today:CARD_TEXT.ui.yesterday).replace('{업무}',block?.name??card.title);
 return {...card,tag,actArt:block?.art} as Act&{actArt?:string};
}
function cardArt(card:CallCard){
 if(card.kind!=='activity')return;
 return activityArt(card.task,card.approach,hasArt)??(card as Act&{actArt?:string}).actArt;
}
/** 카드 겉면(손 · 폰에 걸친 카드 · SA1에서 같이 씀). */
function Front({card,label}:{card?:CallCard;label:string}){
 const art=card&&cardArt(card);
 return <>
  {card?.kind==='activity'&&art&&<i class="ph-art" style={{'--art':cssUrl(art)} as Record<string,string>}/>}
  {card?.kind==='ability'&&<span class="ph-emblem"><Heart/></span>}
  {card?.kind==='locked'&&<><span class="ph-emblem"><Lock/></span><span class="ph-level" aria-hidden="true">{Array.from({length:card.need},(_,i)=><i key={i} class={i<card.have?'on':''}/>)}</span></>}
  {card&&<b class="ph-tag">{card.tag}</b>}
  <span class="ph-say">{label}</span>
 </>;
}
const place=([x,y,rot,w,h,z]:Slot,dy:number)=>({left:x+'px',top:y+dy+'px',width:w+'px',height:h+'px',zIndex:String(z),'--tilt':rot+'deg'} as Record<string,string>);

/** 카드 한 장. 누르거나 폰으로 끌어 올리면 바로 답(확인 단계 없음). */
function Card({h,style,ready,onPick,phone,k}:{h:Hand;style:Record<string,string>;ready:boolean;onPick:(id:string)=>void;phone:{current:HTMLDivElement|null};k:number}){
 const drag=useRef<{x:number;y:number;moved:boolean}|null>(null);
 const dragged=useRef(false);
 const kind=h.card?.kind??'basic';
 if(h.card?.kind==='locked')return <div class="ph-card locked" style={style} aria-label={CARD_TEXT.ui.locked+' · '+h.card.tag}><Front card={h.card} label=""/></div>;
 function end(e:PointerEvent&{currentTarget:EventTarget&HTMLButtonElement}){
  const d=drag.current,el=e.currentTarget;drag.current=null;
  el.style.translate='';el.classList.remove('dragging');
  if(!d?.moved)return;
  dragged.current=true;
  const box=phone.current?.getBoundingClientRect();
  if(e.type==='pointerup'&&box&&e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)onPick(h.id);
 }
 return <button type="button" class={'ph-card '+kind} style={style} disabled={!ready} data-phone="choice" data-card={h.id}
   onPointerDown={e=>{if(!ready)return;dragged.current=false;drag.current={x:e.clientX,y:e.clientY,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}}
   onPointerMove={e=>{const d=drag.current;if(!d||matchMedia('(orientation:portrait)').matches)return;
     const x=e.clientX-d.x,y=e.clientY-d.y;if(!d.moved&&Math.hypot(x,y)<14)return;
     d.moved=true;e.currentTarget.classList.add('dragging');e.currentTarget.style.translate=x/k+'px '+y/k+'px'}}
   onPointerUp={end} onPointerCancel={end}
   onClick={e=>{if(dragged.current&&e.detail){dragged.current=false;return}onPick(h.id)}}>
   <Front card={h.card} label={h.label}/>
  </button>;
}

const INTRO_MS=1500;
/** SA1: 오늘 한 일이 카드로 떠올라 손의 활동 카드 자리로 들어감(1.5초, 누르면 바로 끝). 끝나면 폰이 울림. */
function Intro({card,label,done,stage}:{card:Act;label:string;done:()=>void;stage:ReturnType<typeof useStage>}){
 const box=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const el=box.current!,fly=el.querySelector<HTMLElement>('.ph-card')!;
  const slot=el.parentElement!.querySelector<HTMLElement>('.ph-hand [data-card="'+card.id+'"]');
  const from=fly.getBoundingClientRect(),to=slot?.getBoundingClientRect();
  const flat=to&&!matchMedia('(orientation:portrait)').matches;
  const land=flat?'translate('+(to.left+to.width/2-from.left-from.width/2)/stage.k+'px,'+(to.top+to.height/2-from.top-from.height/2)/stage.k+'px) rotate(0deg) scale('+slot!.offsetWidth/fly.offsetWidth+')':'translateY(200px) rotate(0deg) scale(.6)';
  fly.animate([{transform:'translate(-374px,258px) rotate(-12deg) scale(.35)',opacity:0,offset:0},{transform:'rotate(6deg)',opacity:1,offset:.4},{transform:'translateY(-6px) rotate(6deg)',opacity:1,offset:.72},{transform:land,opacity:1,offset:1}],{duration:INTRO_MS,easing:'ease-in-out',fill:'forwards'});
  const id=setTimeout(done,INTRO_MS);
  return ()=>clearTimeout(id);
 },[]);
 const art=cardArt(card);
 const at=Math.max(0,stage.dy)/2;
 return <button type="button" class="ph-intro" ref={box} data-phone="intro" aria-label={card.tag+' '+label} onClick={done}
   style={art?{'--scene':cssUrl(art)} as Record<string,string>:undefined}>
  <i class="ph-scene"/>
  <span class="ph-stage" style={stage.style}>
   {([[186,344,7,.9],[262,330,7,.8],[338,306,8,.75],[410,276,8,.65],[484,240,9,.55]] as const).map(([x,y,s,o],i)=><i key={i} class="ph-spark" style={{left:x+'px',top:y+at+'px',width:s+'px',height:s+'px','--o':String(o),animationDelay:i*.09+'s'} as Record<string,string>}/>)}
   <span class="ph-card activity" style={stage.narrow?{left:'546px',top:(stage.h-290)/2+'px',width:'208px',height:'290px'}:{left:'560px',top:86+at+'px',width:'168px',height:'226px'}}><Front card={card} label={label}/></span>
  </span>
 </button>;
}
export function IncomingCall(props:Props){
 const s=props.s;
 // 대화방 안에서 다시 건 통화는 통화 창을 띄우지 않음(DEC-350, Chat.tsx)
 const c=inRoomCall(s)?null:ringing(s)??liveCall(s)??(s.chat?.call?.receipt?s.chat.call:null);
 return c?<Phone key={c.id} {...props} c={c}/>:null;
}
function Phone({s,c,run,onEnd,onNote}:Props&{c:ChatCall}){
 const box=useRef<HTMLDialogElement>(null);
 const phone=useRef<HTMLDivElement>(null);
 const stage=useStage();
 const [sec,tick]=useState(c.seconds??0);
 const [failed,fail]=useState<string|null>(null);
 // 답한 뒤 손에서 사라질 카드를 폰에 걸쳐 두려고 고른 카드를 기억
 const [used,use]=useState<Hand|null>(null);
 const [late,setLate]=useState(false);
 const still=useStillArt();
 const ring=c.status==='ring',done=c.status==='done',live=!ring&&!done,scripted=isTutCall(c.script);
 const name=roomName(s,c.member),short=given(name);
 const thread=s.chat?.threads.find(t=>t.id===c.thread);
 const lines=thread?.lines.filter(l=>l.kind!=='note'&&l.kind!=='result')??[];
 const index=Math.min(c.cursor??0,Math.max(0,lines.length-1));
 const current=lines[index],prev=index>0?lines[index-1]:undefined,last=index>=lines.length-1;

 const cue=callCue(c.script,index,last);
 const praise=c.script==='lk:ep04:b4' && index===3
   ? s.chat?.threads.find(t=>t.tpl==='first-praise' && t.room===c.member)?.lines.find(l=>l.from==='manager')?.text : undefined;
 const rice=c.script==='lk:rice:pot' && index===1
   ? thread?.lines.slice(1).find(l=>l.kind==='note')?.text : undefined;
 const doha=c.script===scriptId;
 const work=doha?question(s):undefined;
 const options=callOptions(s,R);
 const redial=scripted&&options.some(o=>o.id==='ride');
 const pause=onPause(c)&&!last;
 // 카드 손: 일상 전화는 기본 답 + 활동 · 능력 카드, LINK 관계 전화 · 첫 주 갈래 답은 그 답만
 const own=!scripted&&!c.script.startsWith('lk:')&&c.script!=='studio_frame';
 const hand:Hand[]=c.urgent?[]:ring?(own?handOf(s,c):[]):scripted?(redial?options:[]):
   own?handOf(s,c):options.map(o=>({id:o.id,label:doha?(o.id==='1'?'작가에게 순서 묻기':'도하가 직접 소개하기'):o.label}));
 const ready=live&&(last||redial);
 // SA1: 처음 울릴 때 · 활동 카드가 있을 때 · 한 번만. 급한 전화 · 첫 주 전화 · 다시 걸기에는 없음
 const made=ring&&own&&!c.urgent&&!c.intro&&!still?hand.find(h=>h.card?.kind==='activity'):undefined;
 function seen(){run(x=>{if(x.chat?.call?.id===c.id)x.chat.call.intro=true})}
 const answerAt=lines.map(l=>l.from).lastIndexOf('manager');
 const said=done&&answerAt>=0?lines[answerAt]!.text:'';
 const reply=done?lines.slice(answerAt+1).filter(l=>l.from!=='system').map(l=>l.text).join(' '):'';
 const stamp=(thread?.at??c.at)%1440;
 const time=pad(Math.floor(stamp/60))+':'+pad(stamp%60);
 useLayoutEffect(()=>{
   const dialog=box.current!;
   dialog.showModal();
   return ()=>dialog.close();
 },[]);
 useLayoutEffect(()=>{box.current!.focus({preventScroll:true})},[index,c.status]);
 useEffect(()=>{
   signalFeedbackHost(FEEDBACK_CHANNEL.cover);
   return ()=>signalFeedbackHost(FEEDBACK_CHANNEL.uncover);
 },[]);
 useEffect(()=>{
   if(c.status!=='live')return;
   const id=setInterval(()=>{if(!document.hidden)tick(n=>n+1)},1000);
   return ()=>clearInterval(id);
 },[c.status]);
 // 받지 않으면 책상 위에서 몇 번 더 떤다(첫 벨은 sfx-watch가 냄)
 useEffect(()=>{
   if(!ring)return;
   const ids=[2600,5200,7800,10400].map(ms=>setTimeout(()=>play('buzz'),ms));
   return ()=>ids.forEach(clearTimeout);
 },[ring]);
 // 「나중에 걸기」를 누르면 언제까지 걸 수 있는지 알리고 닫음
 useEffect(()=>{
   if(!late)return;
   const id=setTimeout(()=>run(x=>act.chat.later(x)),1400);
   return ()=>clearTimeout(id);
 },[late]);
 function advance(){
   run(x=>{
     const at=liveCall(x);
     if(at?.id!==c.id||last||(at.cursor??0)!==index)return;
     at.cursor=index+1;at.seconds=sec;
   });
 }
 function commit(id:string){
   use(hand.find(h=>h.id===id)??null);
   run(x=>{
     const at=liveCall(x);
     if(at?.id!==c.id||!act.chat.callChoose(x,id))return;
     if(at.status==='live'){use(null);return;}
     if(scripted)onEnd?.(at.member);
     else {at.receipt=true;at.seconds=sec;}
   });
 }
 function close(note=false){
   run(x=>{if(x.chat?.call?.id===c.id)delete x.chat.call.receipt});
   if(note)onNote?.();
 }
 // art/link-live는 그림 목록(virtual:art) 밖이라 이름으로 씀(team-view.ts와 같음)
 // 급한 전화 · 팬 걱정 전화는 처음부터 끝까지 웃지 않는 그림
 const grave=c.urgent||c.script==='call_urgent'||c.script==='call_fan_worry';
 const crop=CARD_TEXT.art[c.member]?.[grave?2:done?1:0];
 const found=crop&&(crop[0].startsWith('art/link-live/')||hasArt(crop[0]))?crop:undefined;
 const pic=found?.[0]??linkContact(c.member);
 const [,cx,cy,z]=found??['',.5,.5,420];
 const photo=pic&&failed!==pic?{'--pic':cssUrl(pic),'--px':104-cx*z+'px','--py':210-cy*z+'px','--pz':z+'px'} as Record<string,string>:undefined;
 useEffect(()=>{if(!pic)return;const img=new Image();img.onerror=()=>fail(pic);img.src=new URL(cssUrl(pic).slice(5,-2)).href},[pic]);
 const gain=c.gain;
 const bits=gain?([[REL_LABEL.chemi,gain.c,false],[REL_LABEL.rapport,gain.r,false],[REL_LABEL.guard,gain.g,true]] as const).filter(x=>x[1]):[];
 const level=gain?.skill?R.skillLevels.filter(x=>x<=gain.skill!.to).length:0;
 const bar=(xp:number)=>{const from=R.skillLevels[level-1]??0,to=R.skillLevels[level]??R.skillLevels.at(-1)!;return to>from?Math.min(100,Math.max(0,(xp-from)/(to-from)*100)):100};
 const heard=done?1:ring?0:lines.length?(index+1)/lines.length:0;
 // 저장을 다시 열었으면 고른 카드가 없으니, 남아 있는 기록(고른 답 · 오늘 한 일)으로 다시 만듦
 const picked=done&&!used?thread?.chosen.at(-1):undefined;
 const again=picked?callCards({...s,chat:{...s.chat!,cardLog:[]}},c,R).find(x=>x.id===picked):undefined;
 const stuck:Hand|null=done?used??(said?{id:'said',label:said,...(again?{card:named(s,again)}:{})}:null):null;
 const dy=stage.dy,mid=Math.max(0,dy)/2;
 const narrow=stage.narrow;
 const slots=narrow?narrowSlots(hand.length,ring,stage.h):slotsOf(hand.length,ring);
 // 폰 가운데와 크기
 const size=narrow?Math.min(1.18,stage.h/464):1,px=narrow?158:186,py=230+mid;
 const colors={'--heard':heard*360+'deg','--glow':30+50*heard+'px',
   '--room':cssUrl(hasArt('weekend/room-night.webp')?'weekend/room-night.webp':'weekend/room.webp')} as Record<string,string>;
 return <dialog class={'call-modal ph-phone'+(c.urgent?' urgent':'')} ref={box} style={colors} aria-label={(c.urgent?'긴급 ':'')+name+' 전화'} onCancel={e=>{e.preventDefault();if(done)close()}}>
   <div class="ph-screen" ref={stage.ref} data-state={c.status} data-intro={made?'yes':undefined} data-narrow={stage.narrow?'yes':undefined} data-moving={!still&&!done&&!pause?'yes':'no'}
     onClick={e=>{if(live&&!last&&!(e.target as HTMLElement).closest('button'))advance()}}>
    <div class="ph-stage" style={stage.style}>
     {ring&&[1,2,3].map(n=><i key={n} class="ph-ripple" style={{left:px-(116+n*13)*size+'px',top:py-(222+n*13)*size+'px',width:(232+n*26)*size+'px',height:(444+n*26)*size+'px',borderRadius:(40+n*13)*size+'px','--o':String(.7-n*.2)} as Record<string,string>}/>)}
     <div class="ph-device" ref={phone} style={{left:px-116+'px',top:py-222+'px',scale:String(size)}}><div class="ph-body"><div class="ph-face" style={photo}>
      {!photo&&<div class="ph-dot"><MemberScreen.Provider value="story"><MemberFace id={c.member} size={120}/></MemberScreen.Provider></div>}
      {ring&&<>
        <time class="ph-clock">{time}</time>
        <strong class="ph-name">{short}</strong>
        <div class={'ph-ring'+(scripted?' one':'')}>
         {!scripted&&<button type="button" data-phone="decline" class="ph-round no" aria-label={CARD_TEXT.ui.decline} onClick={()=>run(x=>act.chat.decline(x))}><Handset/></button>}
         <button type="button" data-phone="answer" class="ph-round yes" aria-label={CARD_TEXT.ui.answer} onClick={()=>run(x=>act.chat.answer(x))}><Handset/></button>
        </div>
      </>}
      {live&&cue&&<span class={'ph-cue'+(grave?' alert':'')}>{cue}</span>}
      {!ring&&<><Wave/><p class="ph-who">{short} <time>{duration(sec)}</time></p></>}
      <i class="ph-notch"/>
     </div></div></div>

     {ring&&!scripted&&<button type="button" data-phone="later" class="ph-later" onClick={()=>late?run(x=>act.chat.later(x)):setLate(true)}>{CARD_TEXT.ui.later}</button>}
     {late&&ring&&<p class="ph-note" role="status">{CARD_TEXT.ui.lateNote}</p>}

     {live&&<>
       {!last&&!redial&&<button type="button" data-phone="next" class="ph-next" aria-label={CARD_TEXT.ui.more} onClick={advance}/>}
       <div class="ph-talk">
        <p class={'ph-prev'+(rice||praise?' ph-aside':'')}>{praise??rice??(prev&&prev.from!=='system'?prev.text:'')}</p>
        <p key={index} class={'ph-line'+(current?.from==='manager'?' me':'')+(cue&&!still&&!grave?' ph-beat':'')+(current?.from==='system'?' ph-aside':'')} aria-live="polite">{current?.text??''}{index===0&&!last&&<i class="ph-more" aria-hidden="true">›</i>}</p>
        {(redial||pause)&&<p class="ph-sub">{redial?'스피커 너머로 누가 작게 웃는다.':'잠깐 말이 끊겼다.'}</p>}
        {onPause(c)&&!last&&<button type="button" data-phone="choice" class="ph-soft" onClick={()=>commit(earlyAnswer.id)}>고글 챙겨 준다고 말하기</button>}
       </div>
       {c.urgent&&!scripted&&<div class="ph-urgent">{options.map(o=><button type="button" key={o.id} data-phone="choice" onClick={()=>commit(o.id)}>{o.label}</button>)}</div>}
       {scripted&&last&&!redial&&<div class="ph-bye"><button type="button" class="ph-hang" data-phone="end" onClick={()=>commit('end')}>{CARD_TEXT.ui.hang}</button></div>}
     </>}

     {done&&<>
       <div class={'ph-answer'+(reply.length>28?' long':'')} style={{top:-6+mid+'px'}}><p class="ph-reply" aria-live="polite">{reply||'통화를 마쳤어요.'}</p></div>
       <div class="ph-after" style={{top:214+mid+'px'}}>
        {bits.length>0&&<div class={'ph-lights '+(bits.some(x=>x[2]?x[1]>0:x[1]<0)&&!bits.some(x=>x[2]?x[1]<0:x[1]>0)?'down':'up')}>
          <span class="ph-orbs" aria-hidden="true"><i/><em/><i/></span>
          <span class="ph-bits">{bits.map(([label,n,low])=><span key={label} class={(low?n<0:n>0)?'':'bad'}>{label}<b>{n>0?'+'+n:n}</b></span>)}</span>
         </div>}
        {gain?.card==='ability'&&gain.skill&&<div class="ph-skill">
          <span>{SKILL_NAME[gain.skill.id]} {level}단계</span>
          <span class="ph-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar(gain.skill.to))}><i style={{'--was':bar(gain.skill.from)+'%',width:bar(gain.skill.to)+'%'} as Record<string,string>}/></span>
          <b>{level<R.skillLevels.length?level+1+'단계':''}</b>
         </div>}
        {work&&<p class="ph-sub">기록 · {workLine(s,work)}</p>}
       </div>
       {stuck&&<div class={'ph-card stuck '+(stuck.card?.kind??'basic')} style={narrow?place([190,stage.h-292,-9,196,272,8],0):place([222,216,-9,160,216,8],mid)}><Front card={stuck.card} label={stuck.label}/></div>}
       <div class="ph-bye">
         {work&&onNote&&<button type="button" class="ph-soft" onClick={()=>close(true)}>할 일과 기록에서 확인</button>}
         <button type="button" class="ph-hang" data-phone="close" onClick={()=>close()}>{CARD_TEXT.ui.hang}</button>
       </div>
     </>}

     {!done&&hand.length>0&&<div class={'ph-hand'+(ready?' ready':'')} data-count={hand.length} aria-hidden={ring?'true':undefined}>
       {hand.map((h,i)=><Card key={h.id} h={h} style={{...place(slots[Math.min(i,slots.length-1)]!,narrow?0:ring?mid:dy),'--say':openWidth(slots,i,h.card?.kind==='activity',narrow)+'px'}} ready={ready} onPick={commit} phone={phone} k={stage.k}/>)}
      </div>}
    </div>
    {made&&<Intro card={made.card as Act} label={made.label} done={seen} stage={stage}/>}
   </div>
 </dialog>;
}
