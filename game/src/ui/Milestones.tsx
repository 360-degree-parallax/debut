import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GameState, MonthReport } from '../core/model';
import { R } from '../game';
import { fanNotice, fanTotal, firstDepositScene } from './milestones';
import { prefersReduced } from './fx-core';
import './milestones.css';
import { portraitUrl } from './Face';
import { PxFace } from './pixel';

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

type Scene=NonNullable<ReturnType<typeof firstDepositScene>>;
const presented = new WeakSet<MonthReport>();
export function DepositStage({scene,rep}:{scene:Scene;rep:MonthReport}) {
  const [open,set]=useState(()=>!presented.has(rep));
  useEffect(()=>{presented.add(rep)},[rep]);
  return open ? <Closeup {...scene} close={()=>set(false)}/> :
    <button class="ms-again" onClick={()=>set(true)}>첫 정산 다시 보기</button>;
}

/** 새 그림(paid-T0x, 1216×832) 속 얼굴 가운데와 이름 색. */
const FACE:Record<string,[number,number]> = {T01:[.48,.31],T02:[.5,.33],T03:[.49,.35],T20:[.5,.4]};
const TONE:Record<string,string> = {T01:'#dccfff',T02:'#a5f0b8',T03:'#bcd8ff',T20:'#ffe3a6'};
const TILT = [-4,-1.4,1.4,4];
const TEAM_TALK = '단체 대화'; // _todo codex
const NOTI = 350, COUNT = 700;
const faceVars = (id:string) => ({'--fx':FACE[id]?.[0] ?? .5,'--fy':FACE[id]?.[1] ?? .33,'--tone':TONE[id] ?? '#dccfff'}) as never;
const money = (n:number) => '+' + n.toLocaleString('ko-KR');

function Noti({id,name,where,text}:{id:string;name:string;where:string;text:string}) {
  return <div class="ms-noti" style={faceVars(id)}>
    <PxFace id={id} />
    <p><b>{name}</b><small>{where}</small><span>{text}</span></p>
  </div>;
}

/** 첫 입금: 알림이 울리는 순간. 처음 받은 사람을 한 명씩, 전원이 받은 달은 마지막에 네 장과 단체 톡. */
function Closeup({cast,message,from,close}:Scene & {close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const next=useRef<HTMLButtonElement>(null);
  const [still]=useState(prefersReduced);
  const solo=cast.filter(m=>m.amount!==undefined);
  const pages=solo.length+(message?1:0);
  const [page,set]=useState(0);
  const [done,finish]=useState(still);
  const [count,tick]=useState(0);
  const who=solo[page];
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    next.current?.focus({preventScroll:true});
    return ()=>dialog.close();
  },[]);
  useEffect(()=>{
    if(done) return;
    const start=performance.now(), length=who ? NOTI+COUNT : 1400;
    let frame=0;
    const run=(now:number)=>{
      const t=now-start;
      if(who) tick(Math.round(who.amount!*(1-(1-Math.max(0,Math.min(1,(t-NOTI)/COUNT)))**3)));
      if(t<length) frame=requestAnimationFrame(run); else finish(true);
    };
    frame=requestAnimationFrame(run);
    return ()=>cancelAnimationFrame(frame);
  },[page,done]);
  // 움직이는 중에 누르면 먼저 끝까지, 다 된 뒤에 누르면 다음 장
  const step=()=>{
    if(!done) return finish(true);
    if(page>=pages-1) return close();
    tick(0); finish(still); set(page+1);
  };
  const talk=who ? who.dm ?? who.chat : message;
  const speaker=cast.find(m=>m.id===from) ?? cast[0]!;
  const spoken=who ? [`${who.name} 첫 입금 ${money(who.amount!)}원.`,talk].filter(Boolean).join(' ')
    : [...cast.map(m=>m.amount===undefined ? m.name : `${m.name} ${money(m.amount)}원`),`${speaker.name}: ${message}`].join('. ');
  return <dialog ref={ref} aria-label={who ? '첫 입금' : '멤버 전원 첫 정산'} class={'ms-stage '+(who?'is-solo':'is-team')+(done?' is-done':'')+(still?' ms-still':'')} onClose={close} onClick={step}>
    <div class="ms-scene" key={page} aria-hidden="true">
      {who ? <>
        {who.src && <div class="ms-fp-pic"><img src={portraitUrl(who.src)} alt="" draggable={false} style={faceVars(who.id)} /></div>}
        <i class="ms-fp-shade" />
        {talk && <Noti id={who.id} name={who.name} where="LINK" text={talk} />}
        <div class="ms-sum"><span>{who.name} · 첫 입금</span><strong>{money(done ? who.amount! : count)}<small>원</small></strong></div>
      </> : <>
        <ul class="ms-cards">{cast.map((m,i)=>
          <li key={m.id} style={{'--i':i,'--r':(TILT[i+(cast.length<3?1:0)] ?? 0)+'deg'} as never}>
            <span style={faceVars(m.id)}>{m.src && <img src={portraitUrl(m.src)} alt="" draggable={false} />}</span>
            <p style={faceVars(m.id)}><b>{m.name}</b>{m.amount!==undefined && <em>{money(m.amount)}원</em>}</p>
          </li>)}</ul>
        <Noti id={speaker.id} name={speaker.name} where={TEAM_TALK} text={message!} />
      </>}
    </div>
    <p class="ms-sr" role="status">{spoken}</p>
    <button type="button" ref={next} class="ms-next px-btn-main">다음</button>
  </dialog>;
}
