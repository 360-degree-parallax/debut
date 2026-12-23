import { linkContact } from './link-contacts';
import {useLayoutEffect,useRef,useState,useEffect} from 'preact/hooks';
import type {GameState} from '../core/model';
import {activeScript,callOptions,liveCall,ringing,roomName,type ChatCall} from '../core/chat';
import {callCards,CARD_TEXT,type CallCard} from '../core/call-cards';
import {actFor,actOf} from '../core/week-blocks';
import {activityArt} from '../core/activity-art';
import {REL_LABEL} from '../core/labels';
import {SKILL_NAME} from '../core/manager';
import {isTutCall} from '../core/tutscene';
import {earlyAnswer,onPause,scriptId,question,workLine} from '../core/call-work';
import {hasArt} from '../art';
import {R,act} from '../game';
import {portraitUrl,MemberFace,cssUrl} from './Face';
import {useStillArt} from './Illust';
import {memberColor} from './vn-logic';
import {FEEDBACK_CHANNEL,signalFeedbackHost} from '../feedback-rail';
import './call.css';

type Props={s:GameState;run:(f:(s:GameState)=>unknown)=>void;onEnd?:(id:string)=>void;onNote?:()=>void};
const icons={
 phone:'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1Q5 18 3 6Q2 3 4 3Z',
 off:'M2 15v-3q10-9 20 0v3l-5 1-1-4q-4-2-8 0l-1 4Z',
 heart:'M12 20S3 14.5 3 8.5C3 4 9 3 12 7c3-4 9-3 9 1.5 0 6-9 11.5-9 11.5Z',
 lock:'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
 book:'M5 3h15v18H5zM3 7h4M3 12h4M3 17h4M10 8h6'
};
function Icon({id}:{id:keyof typeof icons}){
 return <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d={icons[id]}/></svg>;
}
const pad=(n:number)=>String(n).padStart(2,'0');
function duration(t:number){return pad(Math.floor(t/60))+':'+pad(t%60)}
function Wave(){
 return <div class="ph-wave" aria-hidden="true">{Array.from({length:34},(_,i)=>{
  const size=Math.max(12,100*(Math.sin(i/34*9)**4*.7+.2)*(Math.sin(i*12.73)+1.4)*.42);
  return <i key={i} style={{height:size+'%',animationDelay:-(i%13)/8+'s'}}/>;
 })}</div>;
}
type Hand={id:string;label:string;card?:CallCard};

/** 손에 든 카드: 기본 답 → 활동 → 능력 → 잠긴 카드. 급한 전화 · 첫 주 전화에는 쓰지 않음. */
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
 const block=actOf(actFor(s,R,{task:card.task,approach:card.approach!,members:card.members}));
 const tag=(card.today?CARD_TEXT.ui.today:CARD_TEXT.ui.yesterday).replace('{업무}',block?.name??card.title);
 return {...card,tag,actArt:block?.art} as Act&{actArt?:string};
}
function cardArt(card:CallCard){
 if(card.kind!=='activity')return;
 return activityArt(card.task,card.approach,hasArt)??(card as Act&{actArt?:string}).actArt;
}
function Face({card}:{card?:CallCard}){
 if(!card)return null;
 const art=cardArt(card);
 return <>
  {card.kind==='activity'&&art&&<i class="ph-art" style={{backgroundImage:cssUrl(art)}}/>}
  <b class="ph-tag">{card.tag}</b>
  {card.kind==='ability'&&<span class="ph-emblem"><Icon id="heart"/></span>}
 </>;
}
/** SA1: 오늘 한 일이 카드로 떠올라 손의 활동 카드 자리로 들어감(1.5초, 누르면 바로 끝). 끝나면 폰이 울림. */
function Intro({card,done}:{card:CallCard&{kind:'activity'};done:()=>void}){
 const box=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const el=box.current!,fly=el.querySelector<HTMLElement>('.ph-card')!;
  const slot=el.parentElement!.querySelector<HTMLElement>('.ph-hand [data-card="'+card.id+'"]');
  const from=fly.getBoundingClientRect(),to=slot?.getBoundingClientRect();
  const flat=to&&!matchMedia('(orientation:portrait)').matches;
  const land=flat?'translate('+(to.left+to.width/2-from.left-from.width/2)+'px,'+(to.top+to.height/2-from.top-from.height/2)+'px) scale('+to.width/from.width+')':'translateY(40cqh) scale(.6)';
  fly.animate([{transform:'translateY(30cqh) scale(.8) rotate(-8deg)',opacity:0,offset:0},{transform:'none',opacity:1,offset:.25},{transform:'none',opacity:1,offset:.65},{transform:land,opacity:1,offset:1}],{duration:INTRO_MS,easing:'ease-in-out',fill:'forwards'});
  const id=setTimeout(done,INTRO_MS);
  return ()=>clearTimeout(id);
 },[]);
 const art=cardArt(card);
 return <button type="button" class="ph-intro" ref={box} data-phone="intro" aria-label={card.tag+' '+card.label} onClick={done}
   style={art?{'--scene':cssUrl(art)} as Record<string,string>:undefined}>
  <span class="ph-card activity"><Face card={card}/><span class="ph-say">{card.label}</span></span>
 </button>;
}
const INTRO_MS=1500;
function Level({have,need}:{have:number;need:number}){
 return <span class="ph-level" aria-hidden="true">{Array.from({length:need},(_,i)=><i key={i} class={i<have?'on':''}/>)}</span>;
}

/** 카드 한 장. 누르거나 폰으로 끌어 올리면 바로 답(확인 단계 없음). */
function Card({h,n,i,ready,onPick,phone}:{h:Hand;n:number;i:number;ready:boolean;onPick:(id:string)=>void;phone:{current:HTMLDivElement|null}}){
 const drag=useRef<{x:number;y:number;moved:boolean}|null>(null);
 const dragged=useRef(false);
 const style={'--tilt':((i-(n-1)/2)*4)+'deg','--drop':(Math.abs(i-(n-1)/2)*1.2)+'cqh'} as Record<string,string>;
 const kind=h.card?.kind??'basic';
 if(h.card?.kind==='locked')return <div class="ph-card locked" style={style} aria-label={CARD_TEXT.ui.locked+' · '+h.card.tag}>
   <b class="ph-tag">{h.card.tag}</b><span class="ph-emblem"><Icon id="lock"/></span><Level have={h.card.have} need={h.card.need}/>
  </div>;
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
     d.moved=true;e.currentTarget.classList.add('dragging');e.currentTarget.style.translate=x+'px '+y+'px'}}
   onPointerUp={end} onPointerCancel={end}
   onClick={e=>{if(dragged.current&&e.detail){dragged.current=false;return}onPick(h.id)}}>
   <Face card={h.card}/><span class="ph-say">{h.label}</span>
  </button>;
}
export function IncomingCall(props:Props){
 const s=props.s, c=ringing(s)??liveCall(s)??(s.chat?.call?.receipt?s.chat.call:null);
 return c?<Phone key={c.id} {...props} c={c}/>:null;
}
function Phone({s,c,run,onEnd,onNote}:Props&{c:ChatCall}){
 const box=useRef<HTMLDialogElement>(null);
 const phone=useRef<HTMLDivElement>(null);
 const [sec,tick]=useState(c.seconds??0);
 const [failed,fail]=useState<string|null>(null);
 // 답한 뒤 손에서 사라질 카드를 폰에 붙여 두려고 고른 카드를 기억
 const [used,use]=useState<Hand|null>(null);
 const still=useStillArt();
 const ring=c.status==='ring',done=c.status==='done',live=!ring&&!done,scripted=isTutCall(c.script);
 const name=roomName(s,c.member);
 const thread=s.chat?.threads.find(t=>t.id===c.thread);
 const lines=thread?.lines.filter(l=>l.kind!=='note'&&l.kind!=='result')??[];
 const index=Math.min(c.cursor??0,Math.max(0,lines.length-1));
 const current=lines[index],prev=index>0?lines[index-1]:undefined,last=index>=lines.length-1;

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
 const made=ring&&own&&!c.urgent&&!c.intro&&!still?hand.find(h=>h.card?.kind==='activity')?.card as (CallCard&{kind:'activity'})|undefined:undefined;
 function seen(){run(x=>{if(x.chat?.call?.id===c.id)x.chat.call.intro=true})}
 const answerAt=lines.map(l=>l.from).lastIndexOf('manager');
 const said=done&&answerAt>=0?lines[answerAt]!.text:'';
 const reply=done?lines.slice(answerAt+1).filter(l=>l.from!=='system').map(l=>l.text).join(' '):'';
 const stamp=(thread?.at??c.at)%1440;
 const time=pad(Math.floor(stamp/60))+':'+pad(stamp%60);
 const title=ring?(c.urgent?'긴급 전화':'전화가 왔어요'):current?.from==='manager'?'내가 할 말':'통화 중';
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
     if(scripted&&redial)return;
     if(scripted)onEnd?.(at.member);
     else {at.receipt=true;at.seconds=sec;}
   });
 }
 function close(note=false){
   run(x=>{if(x.chat?.call?.id===c.id)delete x.chat.call.receipt});
   if(note)onNote?.();
 }
 const art=CARD_TEXT.art[c.member]?.[done?1:0];
 // art/link-live는 그림 목록(virtual:art) 밖이라 이름으로 씀(team-view.ts와 같음)
 const pic=art&&(art.startsWith('art/link-live/')||hasArt(art))?art:linkContact(c.member);
 const gain=c.gain;
 const bits=gain?([[REL_LABEL.chemi,gain.c,false],[REL_LABEL.rapport,gain.r,false],[REL_LABEL.guard,gain.g,true]] as const).filter(x=>x[1]):[];
 const level=gain?.skill?R.skillLevels.filter(x=>x<=gain.skill!.to).length:0;
 const bar=(xp:number)=>{const from=R.skillLevels[level-1]??0,to=R.skillLevels[level]??R.skillLevels.at(-1)!;return to>from?Math.min(100,Math.max(0,(xp-from)/(to-from)*100)):100};
 const heard=lines.length?(index+1)/lines.length:0;
 const colors={'--who':memberColor(c.member)?.bg??'#9B7BF0','--heard':(done?1:heard)*360+'deg'} as Record<string,string>;
 return <dialog class={'call-modal ph-phone'+(c.urgent?' urgent':'')} ref={box} style={colors} aria-label={name+' 전화'} onCancel={e=>{e.preventDefault();if(done)close()}}>
   <div class="ph-screen" data-state={c.status} data-intro={made?'yes':undefined} data-moving={!still&&!done&&!pause?'yes':'no'} style={{'--room':cssUrl(hasArt('weekend/room-night.webp')?'weekend/room-night.webp':'weekend/room.webp')} as Record<string,string>}
     onClick={e=>{if(live&&!last&&!(e.target as HTMLElement).closest('button'))advance()}}>
    <div class="ph-device" ref={phone}><div class="ph-face">
     <time>{time}</time>
     <div class="ph-photo">{pic&&failed!==pic?<img alt="" src={portraitUrl(pic)} onError={()=>fail(pic)}/>:<MemberFace id={c.member} size={86}/>}</div>
     <div class="ph-who"><strong>{name}</strong>{!ring&&<small>{duration(sec)}</small>}</div>
     {live&&<Wave/>}
     {ring&&<div class="ph-actions ph-ring">
       {!scripted&&<button type="button" data-phone="decline" class="ph-round no" aria-label={CARD_TEXT.ui.decline} onClick={()=>run(x=>act.chat.decline(x))}><Icon id="off"/><span>{CARD_TEXT.ui.decline}</span></button>}
       <button type="button" data-phone="answer" class="ph-round yes" aria-label={CARD_TEXT.ui.answer} onClick={()=>run(x=>act.chat.answer(x))}><Icon id="phone"/><span>{CARD_TEXT.ui.answer}</span></button>
       {!scripted&&<button type="button" data-phone="later" class="ph-later" onClick={()=>run(x=>act.chat.later(x))}>{CARD_TEXT.ui.later}</button>}
      </div>}
     {done&&used&&<div class={'ph-stuck '+(used.card?.kind??'basic')}><Face card={used.card}/><span class="ph-say">{used.label}</span></div>}
     {done&&!used&&said&&<div class="ph-stuck basic"><span class="ph-say">{said}</span></div>}
    </div></div>

    <div class="ph-side">
     {!done&&<div class="ph-state">{title}</div>}
     {ring&&<>
       <div class="ph-line">{name}</div>
       <div class="ph-sub">{scripted?'멤버 전화':'다음 일정 시작 전까지 다시 걸 수 있어요.'}</div>
     </>}
     {live&&<>
       <div class="ph-talk">
        <div class="ph-prev">{prev&&prev.from!=='system'?prev.text:''}</div>
        <div class="ph-line" aria-live="polite">{current?.text??''}</div>
       </div>
       <div class="ph-sub">{redial?'스피커 너머로 누가 작게 웃는다.':pause?'잠깐 말이 끊겼다.':''}</div>
       {!last&&!redial&&<div class="ph-actions ph-listen">
         {onPause(c)&&<button type="button" data-phone="choice" class="ph-soft" onClick={()=>commit(earlyAnswer.id)}>고글 챙겨 준다고 말하기</button>}
         <button type="button" data-phone="next" class="ph-soft" onClick={advance}>{pause?CARD_TEXT.ui.longer:CARD_TEXT.ui.more}<small>{index+1} / {lines.length}</small></button>
        </div>}
       {c.urgent&&!scripted&&<div class="ph-actions ph-urgent">{options.map(o=><button type="button" key={o.id} data-phone="choice" onClick={()=>commit(o.id)}>{o.label}</button>)}</div>}
       {scripted&&last&&!redial&&<div class="ph-actions ph-bye"><button type="button" class="ph-hang" data-phone="end" onClick={()=>commit('end')}><Icon id="off"/>{CARD_TEXT.ui.hang}</button></div>}
     </>}
     {done&&<>
       <div class="ph-reply" aria-live="polite">{reply||'통화를 마쳤어요.'}</div>
       {bits.length>0&&<div class={'ph-lights '+(bits.some(x=>x[2]?x[1]>0:x[1]<0)&&!bits.some(x=>x[2]?x[1]<0:x[1]>0)?'down':'up')}>
         <span class="ph-orbs" aria-hidden="true"><i/><em/><i/></span>
         {bits.map(([label,n,low])=><span key={label} class={'ph-bit'+((low?n<0:n>0)?'':' bad')}>{label}<b>{n>0?'+'+n:n}</b></span>)}
        </div>}
       {gain?.card==='ability'&&gain.skill&&<div class="ph-skill">
         <span>{SKILL_NAME[gain.skill.id]} {level}단계</span>
         <span class="ph-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar(gain.skill.to))}><i style={{'--was':bar(gain.skill.from)+'%',width:bar(gain.skill.to)+'%'} as Record<string,string>}/></span>
         <small>{level<R.skillLevels.length?level+1+'단계':''}</small>
        </div>}
       {work&&<div class="ph-sub">수첩에 기록 · {workLine(s,work)}</div>}
       <div class="ph-actions ph-bye">
         {work&&onNote&&<button type="button" class="ph-soft" onClick={()=>close(true)}><Icon id="book"/>TEAM에서 확인</button>}
         <button type="button" class="ph-hang" data-phone="close" onClick={()=>close()}>{CARD_TEXT.ui.hang}</button>
       </div>
     </>}
    </div>

    {!done&&hand.length>0&&<div class={'ph-hand'+(ready?' ready':'')} data-count={hand.length} aria-hidden={ring?'true':undefined}>
      {hand.map((h,i)=><Card key={h.id} h={h} i={i} n={hand.length} ready={ready} onPick={commit} phone={phone}/>)}
     </div>}
    {made&&<Intro card={made} done={seen}/>}
   </div>
 </dialog>;
}
