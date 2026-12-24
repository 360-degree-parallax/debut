import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState, MonthReport } from '../core/model';
import { R } from '../game';
import { fanNotice, fanTotal, firstDepositScene } from './milestones';
import { storyPath } from './StoryArt';
import { BLACKED, sceneArt } from './scene-art';
import { prefersReduced } from './fx-core';
import './milestones.css';
import { depositArt } from './StoryArt';
import { isScene, scenePos } from './scene-focus';

export function useFanNotice(start:GameState) {
  const [initial] = useState(()=>fanTotal(start,R));
  const previous = useRef({game:start, total:initial});
  const [notice,set] = useState<{group:string;total:number}>();
  function observe(game:GameState) {
    const total = fanTotal(game,R);
    const same = previous.current.game===game;
    if (!same) set(undefined);
    if (fanNotice(game,same ? previous.current.total : total,total)) set({group:game.group.name,total});
    previous.current = {game,total};
  }
  return {observe, banner:notice && <FanBanner {...notice} end={()=>set(undefined)}/>};
}

export function FanBanner({group,total,end}:{group:string;total:number;end:()=>void}) {
  const [still] = useState(prefersReduced);
  const [count,set] = useState(still ? total : 10000);
  useEffect(()=>{
    let frame=0;
    const start=performance.now();
    const tick=(now:number)=>{
      const t=Math.max(0,Math.min(1,(now-start-440)/1220));
      set(Math.round(total-(total-10000)*(1-t)**3));
      if(t<1) frame=requestAnimationFrame(tick);
    };
    if(!still) frame=requestAnimationFrame(tick);
    const timer=setTimeout(end,3200);
    return ()=>{clearTimeout(timer);cancelAnimationFrame(frame)};
  },[]);
  return <div class={'ms-fan'+(still?' ms-still':'')} role="status">
    <svg viewBox="-55 -55 110 110" aria-hidden="true">
      <defs><linearGradient id="ms-heart" x2="0" y2="1">
        {['#fffaff','#f5b2ef','#b0abff','#88eeff'].map((color,i)=><stop offset={i/3} stop-color={color}/>)}
      </linearGradient></defs>
      <path fill="url(#ms-heart)" stroke="white" stroke-width="2" d="M0 42L-38 5C-71 -35 -16 -58 0 -29C17 -58 70 -35 38 5Z"/>
      <path fill="white" d="M25 -44l4 13 13 4-13 4-4 13-4-13-13-4 13-4z"/>
    </svg>
    <div><strong>팬 1만 명 돌파</strong><small><span>{group}</span> · {count.toLocaleString('ko-KR')}명</small></div>
  </div>;
}

function Stage({label,children,close,still}:{label:string;children:ComponentChildren;close:()=>void;still:boolean}) {
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} aria-label={label} class={'ms-stage'+(still?' ms-still':'')} onClose={close}>
    {children}
    <button type="button" class="ms-x" aria-label="닫기" onClick={close}>×</button>
  </dialog>;
}

function Emblem() {
  return <svg class="ms-v" viewBox="-173 -125 346 240" aria-hidden="true">
    <defs><linearGradient id="ms-gold" x2="1" y2=".3">
      {['#c88641','#fff6d1','#d3994e','#ffefb2','#b37630'].map((color,i)=><stop offset={i/4} stop-color={color}/>)}
    </linearGradient></defs>
    <g fill="url(#ms-gold)">
      {[-1,1].map(k=><g transform={'scale('+k+' 1)'}>{Array.from({length:11},(_,i)=>{
        const t=i*Math.PI/20;
        return <path transform={`translate(${32+108*Math.sin(t)} ${94-110*(1-Math.cos(t))}) rotate(${-9*i})`}
          d="M0 0Q6 -24 28 -27Q24 -5 0 0M4 1Q25 1 37 14Q14 18 4 1"/>;
      })}</g>)}
      <path d="M-100 -78H-40L5 25L57 -78H97L17 85H-16Z" stroke="#fff6d4"/>
    </g>
    <path fill="#fff3b655" d="M-100 -78L-16 85L-22 -9Z M17 85L57 -78H97Z"/>
    <path class="ms-star" fill="white" d="M6 -114l6 37 36 6-36 6-6 36-6-36-36-6 36-6z"/>
  </svg>;
}

export function RookieStage({award,prize,group}:{award:string;prize:string;group:string}) {
  const [open,set]=useState(true);
  const [still]=useState(prefersReduced);
  if(!open) return <button class="ms-again" onClick={()=>set(true)}>{prize} 다시 보기</button>;
  return <Stage label={prize} close={()=>set(false)} still={still}>
    <div class="ms-bow"><img src={sceneArt(storyPath('monthly-pass'))} alt={BLACKED.has(storyPath('monthly-pass'))?'':'무대에서 인사하는 멤버들'}/></div>
    <div class="ms-honour">
      <Emblem/>
      <div><span>{award}</span><strong>{prize}</strong><b>{group}</b></div>
    </div>
    {!still && <div class="ms-dust" aria-hidden="true">{Array.from({length:48},(_,i)=>
      <i style={{left:(i*37%101)+'%',animationDelay:-(i*17%60)/10+'s',animationDuration:5+i%4+'s'}}/>)}</div>}
  </Stage>;
}

type Scene=NonNullable<ReturnType<typeof firstDepositScene>>;
const presented = new WeakSet<MonthReport>();
export function DepositStage({scene,rep,group}:{scene:Scene;rep:MonthReport;group:string}) {
  const [open,set]=useState(()=>!presented.has(rep));
  useEffect(()=>{presented.add(rep)},[rep]);
  return open ? <Closeup {...scene} group={group} close={()=>set(false)}/> :
    <button class="ms-again" onClick={()=>set(true)}>첫 정산 다시 보기</button>;
}

function Closeup({cast,message,group,close}:Scene & {group:string;close:()=>void}) {
  const [still]=useState(prefersReduced);
  const [index,set]=useState(still ? cast.length-1 : 0);
  const [picked,pick]=useState(false);
  const [showLink,show]=useState(still);
  useEffect(()=>{
    if(still || picked) return;
    const timers=cast.slice(1).map((_,i)=>setTimeout(()=>set(i+1),930*(i+1)));
    if(message) timers.push(setTimeout(()=>show(true),930*(cast.length-1)+390));
    return ()=>timers.forEach(t=>clearTimeout(t));
  },[picked,still]);
  const current=cast[index]!;
  const text=message?.replace('. ','.\n') ?? current.dm;
  const title=message?'멤버 전원 첫 정산':'첫 입금';
  return <Stage label={title} close={close} still={still}>
    <div class="ms-photo">
      {cast.map((m,i)=>m.src && <img key={m.id} src={m.src} alt="" class={i===index?'is-on':''} style={isScene(depositArt(m.id,'paid'))?{objectPosition:scenePos(depositArt(m.id,'paid'),1.15)}:undefined}/>)}
      <div><small>0{index+1}　/　0{cast.length}</small><strong>{current.name}<i>✓</i></strong></div>
    </div>
    <div class="ms-pay">
      <small>MONTHLY　SETTLEMENT</small><strong>{title}</strong>
      <div class="ms-people">{cast.map((m,i)=>
        <button type="button" key={m.id} aria-pressed={i===index} onClick={()=>{pick(true);set(i);show(true)}}>
          {m.src && <img src={m.src} alt="" style={isScene(depositArt(m.id,'paid'))?{objectPosition:scenePos(depositArt(m.id,'paid'),1)}:undefined}/>}{m.name}
        </button>)}</div>
      {text && (!message || showLink) && <div class={'ms-link'+(message?'':' ms-dm')} key={message?'group':current.id}>
        LINK　·　{message ? group : current.name}<p>{text}</p>
      </div>}
    </div>
  </Stage>;
}
