import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState, ResultCard, Roll } from '../core/model';
import { SKILL_LABEL } from '../core/labels';
import { IDOL_TYPES, idolBadge } from '../core/idol';
import { GRADE_NAME } from '../core/judge';
import { SKILL_NAME } from '../core/manager';
import { toggleHeart } from '../core/gallery';
import { RECORD_PHOTO } from '../core/first-takes';
import { portraitUrl, MemberFace } from './Face';
import { memberCards } from './notebook-view';
import { R } from '../game';
import { ResultBody, ResultTop } from './ResultCard';
import { useBack } from './navigation';
import { reviewBadge, type Review } from './reveal-flow';
import './reveal-fx.css';
import { OFFICE_BG, takeArt } from './new-art';
import { halfFile } from './member-art';
import { play } from './sfx';

function Stage({children,kind,label,close}:{children:ComponentChildren;kind:string;label:string;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useBack('overlay',close,50);
  useEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  return <dialog class={'dbx-stage '+kind} ref={ref} aria-label={label}
    onCancel={e=>{e.preventDefault();close()}}>{children}</dialog>;
}

const cast:Record<string,[string,number,string,string,string]>={
  T01:['SEUNGJAE',34,'#fa4167','#ffbac3','#650b32'],
  T02:['TAEGEON',69,'#ae74fb','#e2c2ff','#471684'],
  T03:['DOHA',72,'#e7a345','#ffe2aa','#673700'],
  T20:['JUNHEE',55,'#568ff5','#a2eaff','#153e91'],
};

function Medal({star,side}:{star:boolean;side:string}) {
  return <svg viewBox="0 0 140 92" aria-hidden="true">
    <defs><linearGradient id={side} x1=".1" x2=".8" y2="1">
      {['white','#868eae','white','#bdc4dc','white','#757a9b'].map((c,i)=><stop offset={[0,.22,.39,.63,.7,1][i]} stop-color={c}/>)}
    </linearGradient></defs>
    <g fill={'url(#'+side+')'}>
      {['','translate(140) scale(-1 1)'].map(z=><g transform={z}><path d="M0 17L47 30 50 55 17 40 10 32 38 41 7 29Z"/><path d="M15 45L48 58 52 68 25 55Z"/><path d="M30 61L55 71 49 76Z"/></g>)}
      <path d="M70 0L87 13 109 18 109 49 99 68 70 92 41 68 31 49 31 18 53 13Z"/>
    </g>
    <path d="M70 9L101 24 101 48 70 82 39 48 39 24Z" fill="var(--dark)"/>
    <path fill={'url(#'+side+')'} d={star?'M70 22l6 15 17 1-13 11 4 16-14-9-14 9 4-16-13-11 17-1Z':'M70 20Q74 41 91 45Q74 49 70 70Q66 49 49 45Q66 41 70 20'}/>
  </svg>;
}

export function IdolReveal({s,rows,finish}:{s:GameState;rows:Review[];finish:()=>void}) {
  const [index,setIndex]=useState(0);
  const [profile,setProfile]=useState(false);
  const [skip,setSkip]=useState(false);
  const row=rows[index]!;
  const badge=reviewBadge(row)!;
  const id=row.member;
  const name=s.members.find(m=>m.id===id)?.name??id;
  const [en,x,accent,light,dark]=cast[id]??[name,50,'#ae74fb','#e2c2ff','#471684'];
  const labels=(p:Review['after'])=>Object.values(p).map(k=>k&&idolBadge(k)?.name).filter(Boolean).join(' · ');
  const detail=profile?memberCards(s,R).find(m=>m.id===id):null;
  const axes=IDOL_TYPES.find(t=>t.name===badge.name)?.conds.flatMap(c=>c.axes)??[];
  const strengths=[...new Set(axes)].map(k=>SKILL_LABEL[k]).join(' · ');
  const prev=labels(row.before);
  const last=index===rows.length-1;
  useEffect(()=>{const t=setTimeout(()=>play('shine'),reduced()?0:350);return ()=>clearTimeout(t)},[index]); // 카드가 앞면으로 도는 때
  const next=()=>{setProfile(false);setSkip(false);if(last)finish();else setIndex(index+1)};
  return <Stage kind="dbx-review" label="이달의 아이돌" close={()=>profile?setProfile(false):next()}>
    <div key={index} class={'dbx-idol'+(badge.top?' special':'')+(prev?' compare':'')+(skip?' dbx-skip':'')}
      onClick={e=>{if(!(e.target as Element).closest('button')) setSkip(true)}}
      style={{'--accent':accent,'--light':light,'--dark':dark,'--x':x+'%'}}>
      <div class="stage"/><div class="sceneInner">
        <div class="display">
          <div class="disc"/><div class="particles" aria-hidden="true">{Array.from({length:30},(_,i)=>
            <i style={{left:(i*39+9)%98+'%',top:(i*17+4)%94+'%',fontSize:[.6,1.4,.5,.7,.92][i%5]+'em',animationDelay:-(i%9)*.35+'s'}}>✦</i>)}</div>
          <div class="card"><div class="reverse"><Medal star={badge.top} side="dbx-back"/></div>
            <div class="cardFace"><div class="portrait">
              {cast[id]?<img src={portraitUrl(halfFile(id,'base','A0'))} alt={name}/>:<MemberFace id={id} size={132}/>}
              <div class="inset"/><div class="cat"><span>DEBUT</span><span>{index+1} / {rows.length}</span></div>
              <div class="ribbon"/><div class="sig">{en}<small>{name}</small></div>
            </div></div>
          </div>
        </div>
        <div class="info">
          <div class="row"><strong>MONTHLY REVIEW</strong> ✦ {prev?'유형 변화':'새 유형 발견'}</div>
          <div class="idTitle"><div class="who">{name}<span>{badge.top?'★ ':''}{badge.family}</span></div>
            <h1><span class="ribbonIcon"><Medal star={badge.top} side="dbx-front"/><i class="wash"/></span>{badge.name}</h1>
          </div>
          <div class="reason"><small>{prev?'이전　'+prev:strengths?'강점으로 드러난 역량':'이번 달 성장 기록'}</small>
            <p>{prev||!strengths?labels(row.after):strengths}</p>
            {!prev&&[row.after.sub,row.after.growth].map(k=>k&&idolBadge(k)&&idolBadge(k)?.name!==badge.name&&<span class="dbx-tag">{idolBadge(k)?.name}</span>)}
            {detail&&<p>{detail.position}　{detail.profileLine}</p>}{row.note&&<p>{row.note}</p>}
          </div>
          <div class="actions"><button onClick={()=>setProfile(!profile)}>{profile?'돌아가기':'프로필 보기'}</button>
            <button onClick={next}>{last?'확인':'다음 멤버　›'}</button></div>
        </div>
      </div>
    </div>
  </Stage>
}

export function PhotoReward({s,run,leave}:{s:GameState;run:(f:(x:GameState)=>void)=>void;leave:(album:boolean)=>void}) {
  const [zoom,setZoom]=useState(false);
  const entry=s.gallery![RECORD_PHOTO]!;
  const day=Math.floor(entry.at/1440)+1;
  const name=s.members.find(m=>m.id==='T01')?.name??'표승재';
  useEffect(()=>play('shine'),[]);
  return <Stage kind={'dbx-photo'+(zoom?' zoom':'')} label="첫 녹음" close={()=>zoom?setZoom(false):leave(false)}>
    <button class="fullPic" onClick={()=>setZoom(!zoom)} aria-label={zoom?'원본 닫기':'원본 감상'}>
      <img src={portraitUrl(takeArt('T01'))} alt="첫 녹음"/></button>
    <div class="photoCorners"><i/><i/><i/><i/></div><div class="lightLeak"/>
    <div class="photoTop"><span>▧　새 사진을 얻었어요</span><small>STORY　/　01</small></div>
    <div class="picBottom"><div><span>{name}<i/>DAY {day}</span><h1>첫 녹음</h1></div>
      <div class="photoBtns"><button class="lovePic" aria-pressed={entry.heart} aria-label="좋아요"
        onClick={()=>run(x=>toggleHeart(x,RECORD_PHOTO))}>{entry.heart?'♥':'♡'}</button>
        <button onClick={()=>leave(true)}>LINK 사진첩　›</button></div>
    </div>
    <button class="dbx-close" aria-label="닫기" onClick={()=>zoom?setZoom(false):leave(false)}>×</button>
  </Stage>
}

const grades={great:['#ffd482','-12deg','M50 2 Q57 41 97 50 Q58 55 50 98 Q42 58 3 50 Q42 42 50 2'],
  success:['#91f4dc','-5deg','M12 50L24 38 42 56 77 20 89 33 42 81Z'],
  fail:['#b6bef5','7deg','M14 43H86V57H14Z'],
  botch:['#ff92a2','17deg','M15 26L26 15 50 39 74 15 85 26 61 50 85 74 74 85 50 61 26 85 15 74 39 50Z']};
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
export function DiceFX({roll,ms,onDone,card,s}:{roll:Roll;ms:number;onDone:()=>void;card?:ResultCard;s?:GameState}) {
  const [landed,land]=useState(reduced);
  const [detail,showDetail]=useState(false);
  const cb=useRef(onDone);
  cb.current=onDone;
  useEffect(()=>{
    const t=setTimeout(()=>land(true),ms);
    const leave=card?undefined:setTimeout(()=>cb.current(),reduced()?0:ms+420);
    return ()=>{clearTimeout(t);clearTimeout(leave)};
  },[ms,card]);
  const [color,z,mark]=grades[roll.grade];
  const good=roll.grade==='success'||roll.grade==='great';
  const label=roll.skill?(SKILL_NAME[roll.skill]??roll.skill)+' 판정':'판정';
  return <div class={'dbx-die '+(card?'major':'inline')+(landed?(good?' won':' lost'):' rolling')}
      style={{'--c':landed?color:'#c9c6ff','--z':z,'--ms':ms+'ms',backgroundImage:card?'linear-gradient(90deg,#131125ce,#151429fa 78%),url('+portraitUrl(OFFICE_BG)+')':undefined}}>
    {!landed&&<button class="dbx-jump" aria-label="판정 결과 바로 보기" onClick={()=>card?land(true):onDone()}/>}
    <div class="scene" aria-hidden="true"><div class="ring"/>
      <div class="cube">{['rotateY(0deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(90deg)','rotateY(180deg)'].map((r,j)=>
        <div class="face" style={{'--r':r}}><div><svg viewBox="0 0 100 100"><path fill-rule="evenodd" fill="var(--c)" d={!j&&landed?mark:j%2?grades.great[2]:'M50 7L88 50 50 93 12 50Z M50 28L31 50 50 72 69 50Z'}/></svg></div></div>)}</div>
      {landed&&good&&<div class="halo"/>}
      {landed&&Array.from({length:good?22:8},(_,i)=><i style={{'--a':i*137+'deg','--t':510+i%6*86+'ms'}}>✦</i>)}
    </div>
    <article><small>{label}</small>
      {card&&<h2>{card.title}</h2>}
      <h1 aria-live="polite">{landed?GRADE_NAME[roll.grade]:'판정 중…'}</h1>
      {card&&landed&&s&&<>
        {card.approach&&<p>{card.approach}</p>}
        {detail?<div class="die-detail"><ResultBody c={card} s={s}/></div>:
          <ResultTop c={card} s={s}/>}
        <footer>
          <button class="die-more" aria-expanded={detail} onClick={()=>showDetail(!detail)}>{detail?'요약 보기':'결과 상세'}</button>
          <button autoFocus onClick={onDone}>확인　›</button>
        </footer></>}
    </article>
  </div>;
}
