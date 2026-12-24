// DEC-222 마무리 화면(시안 QC1 · QB1 · QB2 · QA2 · QA3 · QB4 · QA4, 993×459). 순서 · 저장은 core/finale.ts, 글은 data/finale.json.
// 좌표는 시안 값 — CSS의 --x · --y · --w · --h · --u로 화면에 맞춘다.
import { memberImg, memberBg, FILL } from './member-art';
import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {useSceneMusic} from './scene-music';
import {useCrowd} from './crowd';
import {R} from '../game';
import type {GameState} from '../core/model';
import {compareRows,dateBubbles,dateSeen,FINALE as T,fullTeam,roadEvents,stayBlank,takePhoto,toPhoto,toStage,yearShown,yearView,type GradStep} from '../core/finale';
import {concert} from '../core/group-level';
import {dayLabel} from '../core/calendar';
import {given} from '../core/talk';
import {tutScene,tutView} from '../core/tutscene';
import {hasArt} from '../art';
import {cssUrl,portraitUrl} from './Face';
import {memberColor} from './vn-logic';
import {vnBust} from './vn-art';
import {roadGroups} from './team-road-groups';
import {sceneArt} from './scene-art';
import {TutScene} from './TutScene';
import {useBack} from './navigation';
import { takeArt } from './new-art';
import './finale.css';

type Run=(f:(x:GameState)=>unknown)=>void;
type Art=keyof typeof T.art;
const A=T.art;
const fill=(t:string,v:Record<string,string|number>)=>t.replace(/\{([\w가-힣]+)\}/g,(_,k)=>String(v[k]));
/** 시안 좌표 */
const at=(x:number,y:number,w?:number,h?:number,more:Record<string,string|number>={})=>
  ({'--x':x,'--y':y,...(w?{'--w':w}:{}),...(h?{'--h':h}:{}),...more}) as never;
const color=(id:string)=>memberColor(id)?.bg??'#9B7BF0';
const BYE:Record<string,string>={T01:'sj',T02:'tg',T03:'dh',T20:'jh'};
const bust=(id:string)=>BYE[id]&&hasArt(`roster/pixel/vn-v21/${BYE[id]}-A1.webp`)?`roster/pixel/vn-v21/${BYE[id]}-A1.webp`:vnBust(id,undefined,undefined,undefined,'finale')?.src;
const layer=(art:string,pos='50% 50%',shade?:string)=>({backgroundImage:(shade?shade+',':'')+cssUrl(sceneArt(art)),backgroundPosition:(shade?'center,':'')+pos});

/** 화면이 바뀐 직후의 누름(연타)은 버림 */
function useGate(){
  const open=useRef(Infinity);
  useEffect(()=>{open.current=performance.now()+300},[]);
  return (f:()=>void)=>()=>{if(performance.now()<open.current)return;open.current=performance.now()+600;f()};
}

/** 네 사람 그림은 4인 확정 구성일 때만. 아니면 배경 위에 남아 있는 사람의 상반신. */
function Picture({s,art,fallback='room',pos='50% 30%',shade,cls=''}:{s:GameState;art:Art;fallback?:Art;pos?:string;shade?:string;cls?:string}){
  const four=fullTeam(s);
  return <i class={'fn-pic '+cls} style={layer(four?A[art]:A[fallback],four?pos:'50% 60%',shade)}>
    {!four&&<span class="fn-busts">{s.members.map(m=>{const src=bust(m.id);return src&&<img key={m.id} data-member={m.id} {...memberImg(portraitUrl(src), 'chest')} alt=""/>})}</span>}
  </i>;
}
const Screen=({id,children}:{id:string;children:ComponentChildren})=><div class={'fn fn-'+id} data-finale={id} role="dialog" aria-modal="true">{children}</div>;
const Safe=({children}:{children:ComponentChildren})=><div class="fn-safe">{children}</div>;

// ── 1주년 ① 거리 화면 ───────────────────────────────────
function Street({s,next,label}:{s:GameState;next:()=>void;label:string}){
  const v=yearView(s,R),go=useGate();
  return <Screen id={'street'}>
    <div class={'fn-bg-wrap is-'+v.place} data-place={v.place}>
      {v.place==='street'?<Picture s={s} art="screen" pos="50% 40%"/>:<>
        <i class="fn-pic" style={layer(A.cafe,'50% 50%')}/>
        <div class={v.place==='poster'?'fn-poster':'fn-cup'}><Picture s={s} art="screen" pos="50% 42%"/></div></>}
      <i class="fn-shade street"/>
    </div>
    <Safe>
      <h2 class="fn-p fn-t h1" style={at(40,26)}>{T.year.title}</h2>
      {/* 상반신을 늘어세운 화면에서는 말풍선이 얼굴을 덮어 뺌 */}
      {(fullTeam(s)||v.place!=='street')&&<>
        <p class="fn-p fn-comment" style={at(44,250)}>{T.year.comments[0]}</p>
        <p class="fn-p fn-comment" style={at(720,236)}>{T.year.comments[1]}</p></>}
      <div class="fn-p fn-yearlines" style={at(40,326,660)}>
        <p class="fn-t h2">{T.year.place[v.place]}</p>
        {v.fans!=null&&<p class="fn-t mint">{fill(T.year.fans,{n:v.fans.toLocaleString('ko-KR')})}</p>}
        {(v.best!=null||v.prizes.length>0)&&<p class="fn-t soft">{[v.best!=null?fill(T.year.best,{n:v.best}):'',...v.prizes].filter(Boolean).join('　')}</p>}
      </div>
      <button type="button" class="fn-p fn-cta" style={at(724,376,234,56)} onClick={go(next)}>{label}</button>
    </Safe>
  </Screen>;
}

// ── 1주년 ② 첫날과 오늘 ─────────────────────────────────
function Days({s,done}:{s:GameState;done:()=>void}){
  const rows=compareRows(s),go=useGate();
  const [id,pick]=useState(rows[rows.length-1]!.id);
  const [p,setP]=useState(50);
  const box=useRef<HTMLDivElement>(null),drag=useRef(false);
  const row=rows.find(r=>r.id===id)??rows[0]!,name=given(row.name);
  const move=(v:number)=>setP(Math.max(8,Math.min(92,v)));
  const point=(x:number)=>{const r=box.current!.getBoundingClientRect();
    // 세로로 돌려 보여 주는 가로 창에서도 화면 좌표의 긴 변이 가로
    move((x-r.left)/r.width*100)};
  const date=(label:string,d?:number)=>d==null?'':label+' '+dayLabel(d);
  return <Screen id="days">
    <div ref={box} class="fn-compare" style={{'--p':p+'%'} as never}
      onPointerDown={e=>{drag.current=true;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);point(e.clientX)}}
      onPointerMove={e=>{if(drag.current)point(e.clientX)}} onPointerUp={()=>{drag.current=false}} onPointerCancel={()=>{drag.current=false}}>
      {([['today',row.today,row.faceToday],['first',takeArt(row.id),row.faceFirst]] as const).map(([side,art,face])=><div key={side} class={'fn-half '+side}>
        <i style={layer(art,'50% 20%')}/>
        {/* 얼굴이 그 쪽 가운데에 오게 */}
        <img key={id} src={portraitUrl(art)} alt="" draggable={false} style={{'--face':face+'%'} as never}/></div>)}
      <i class="fn-shade days"/>
      <i class="fn-divider" aria-hidden="true"/>
      <button type="button" class="fn-handle" role="slider" aria-label={T.year.handle} aria-valuemin={8} aria-valuemax={92} aria-valuenow={Math.round(p)}
        onClick={e=>{if(e.detail===0)move(p>50?15:p<50?50:85)}}
        onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(p-10)}else if(e.key==='ArrowRight'){e.preventDefault();move(p+10)}}}>
        <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true"><path d="M8 3L2 10l6 7M20 3l6 7-6 7"/></svg></button>
    </div>
    <Safe>
      <h2 class="fn-p fn-t h3" style={at(40,24)}>{T.year.daysTitle}</h2>
      <div class="fn-p fn-faces" style={at(958,20)} role="group">{rows.map(r=>
        <button type="button" key={r.id} class="fn-face" data-face={r.id} aria-pressed={r.id===row.id} aria-label={given(r.name)} style={{'--c':color(r.id)} as never} onClick={()=>pick(r.id)}>
          {bust(r.id)&&<i style={{backgroundImage:cssUrl(bust(r.id)!),...memberBg(bust(r.id)!,'face',{style:FILL})}}/>}</button>)}</div>
      <div class={'fn-p fn-side'+(p<30?' is-hidden':'')} style={at(40,326,380)}>
        <p class="fn-t h2 dim">{fill(T.year.first,{name})}</p>
        <p class="fn-t soft">{date('첫 연습',row.practice)}</p>
      </div>
      <div class={'fn-p fn-side'+(p>68?' is-hidden':'')} style={at(536,326,220)}>
        <p class="fn-t h2">{fill(T.year.today,{name})}</p>
        <p class="fn-t mint">{date('첫 공개 무대',row.stage)}</p>
        <p class="fn-t mint">{date('첫 등급 상승',row.rise)}</p>
      </div>
      <button type="button" class="fn-p fn-cta" style={at(760,388,200,50)} onClick={go(done)}>{T.year.done}</button>
    </Safe>
  </Screen>;
}

export function YearFinale({s,run,done}:{s:GameState;run:Run;done:()=>void}){
  const days=s.finale?.year==='days',rows=compareRows(s);
  useSceneMusic('year');
  if(days&&rows.length)return <Days key="days" s={s} done={done}/>;
  return <Street key="street" s={s} label={rows.length?T.year.show:T.year.done} next={()=>rows.length?run(yearShown):done()}/>;
}

// ── 졸업 날: 걸어온 길 ──────────────────────────────────
interface Card {key:string;label:string;art:string;day:number;note:string;scene?:string;today?:boolean}
const SLOTS=[[44,248,170,122,-4],[236,166,170,122,2],[424,152,170,122,-2],[606,226,170,122,3]] as const;
const TODAY=[768,46,190,150,2] as const;
const PICK:number[][]=[[],[1],[0,2],[0,1,3],[0,1,2,3]];
function roadCardsOf(s:GameState):Card[]{
  const four=fullTeam(s);
  const art:Record<string,Art>={debut:'debut',win:'win',prize:'prize',dinner:'dinner',annual:'screen'};
  const cards:Card[]=[];
  const first=roadGroups(s)[0];
  if(first)cards.push({key:'scene',label:first.from===1?T.road.week1:fill(T.road.week,{n:first.from}),art:first.image,day:-1,note:first.title,scene:first.scenes[0]!.id});
  for(const e of roadEvents(s))cards.push({key:e.key,label:T.road[e.key],art:A[four?art[e.key]!:e.key==='win'||e.key==='prize'?'backstage':'room'],day:e.day,note:e.note});
  const most=Math.min(SLOTS.length,R.finale.roadPhotos-1);
  return cards.slice(0,most).sort((a,b)=>a.day-b.day);
}
function Road({s,run}:{s:GameState;run:Run}){
  const cards=useMemo(()=>roadCardsOf(s),[s.day,s.book?.seen.length]);
  const c=concert(s,R)!,go=useGate();
  const [open,set]=useState<Card>();
  useBack('note',open?()=>set(undefined):undefined,3);
  const slots=PICK[cards.length]!.map(i=>SLOTS[i]!);
  const scene=open?.scene?tutScene(open.scene):undefined;
  // 네 명이 아니면 4인 그림 대신 지금 남은 멤버를 방 위에 세움
  const card=(k:Card,y:string)=>fullTeam(s)||k.key==='scene'?<i class="fn-pic" style={layer(k.art,y)}/>
    :<Picture s={s} art="stage" fallback={k.key==='win'||k.key==='prize'?'backstage':'room'}/>;
  const pos=(k:readonly number[])=>at(k[0]!,k[1]!,k[2]!,k[3]!,{'--r':k[4]!+'deg'});
  return <Screen id="road">
    <i class="fn-pic" style={layer(A.road,'50% 40%','linear-gradient(#120c24b8,#120c24e4)')}/>
    <svg class="fn-path" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="fn-rd"><stop stop-color="#7142ca"/><stop offset="1" stop-color="#bafffc"/></linearGradient></defs>
      <path d="M-10 400C160 392 200 300 340 286S520 280 600 208 800 116 1000 96"/></svg>
    <Safe>
      <div class="fn-p" style={at(40,28,600)}>
        <h2 class="fn-t h1">{fullTeam(s)?T.road.titleFour:T.road.title}</h2>
        <p class="fn-t soft">{T.road.hint}</p>
        <p class="fn-t mint" data-level>{fill(T.road.level,{n:c.level,무대:T.road.venue[c.venue]})}</p>
      </div>
      {cards.map((k,i)=><button type="button" key={k.key} class="fn-p fn-shot" data-road={k.key} style={pos(slots[i]!)} onClick={()=>set(k)}>
        {card(k,'50% 30%')}<span>{k.label}</span></button>)}
      <button type="button" class="fn-p fn-shot is-today" data-road="today" style={pos(TODAY)} onClick={()=>set({key:'today',label:T.road.today,art:'',day:s.day,note:s.group.name,today:true})}>
        <Picture s={s} art="stage"/><span>{T.road.today}</span></button>
      <button type="button" class="fn-p fn-cta" style={at(752,376,206,56)} onClick={go(()=>run(x=>toStage(x,R)))}>{T.road.next}</button>
    </Safe>
    {open&&!scene&&<div class="fn-detail" role="dialog" aria-label={open.label}>
      {open.today?<Picture s={s} art="stage"/>:card(open,'50% 26%')}
      <i class="fn-shade last-photo"/>
      <Safe>
        <div class="fn-p" style={at(40,330,700)}>
          <p class="fn-t mint">{dayLabel(open.day)}</p>
          <p class="fn-t h1">{open.label}</p>
          <p class="fn-t soft">{open.note}</p>
        </div>
        <button type="button" class="fn-p fn-ghost" style={at(800,376,158,56)} onClick={()=>set(undefined)}>{T.road.close}</button>
      </Safe>
    </div>}
    {scene&&<TutScene s={s} v={tutView(s,R,scene)} run={()=>{}} replay={()=>set(undefined)} modal/>}
  </Screen>;
}

// ── 마지막 무대: 객석 ───────────────────────────────────
const CROWD=[[-10,350,74],[110,372,66],[222,356,72],[344,378,64],[596,374,66],[706,354,74],[826,370,68],[930,352,74]] as const;
/** 객석에서 보는 무대(화면 · 응원봉 · 앞사람들). 〈한 곡만요〉 객석 장면의 배경으로도 씀. */
export function StageScene({s}:{s:GameState}){
  return <div class="fn-scenery" aria-hidden="true">
    <div class="fn-screen"><Picture s={s} art="stage" fallback="backstage" pos="50% 26%"/></div>
    <i class="fn-shade stage"/>
    {Array.from({length:38},(_,i)=>{const c=color(s.members[i%s.members.length]?.id??'');return <i key={i} class="fn-stick" style={{
      left:(i*993/38+(i*37)%13-8)/9.93+'%',top:(392+(i*53)%46)/4.59+'%',height:(40+(i*29)%22)/4.59+'%',transform:`rotate(${(i*41)%34-17}deg)`,background:c,boxShadow:`0 0 16px 3px ${c}`}}/>})}
    {CROWD.map(([x,y,w],i)=><i key={i} class="fn-head" style={{left:x/9.93+'%',top:y/4.59+'%',width:w/9.93+'%'}}/>)}
  </div>;
}
function Stage({s,run}:{s:GameState;run:Run}){
  const go=useGate();
  useCrowd('big','grad',300);
  return <Screen id="stage">
    <StageScene s={s}/>
    <Safe>
      <p class="fn-p fn-t h1 center" style={at(0,394,993)}>{T.stage.caption}</p>
      <button type="button" class="fn-p fn-ghost" style={at(840,392,118,48)} onClick={go(()=>run(x=>toPhoto(x,R)))}>{T.stage.next}</button>
    </Safe>
  </Screen>;
}

// ── 끝 ① 사진 ──────────────────────────────────────────
function Photo({s,run}:{s:GameState;run:Run}){
  const go=useGate();
  return <Screen id="photo">
    <Picture s={s} art="photo" pos="50% 26%"/>
    <i class="fn-shade last-photo"/>
    <Safe>
      {(['tl','tr','bl','br'] as const).map(k=><i key={k} class={'fn-corner '+k} aria-hidden="true"/>)}
      <p class="fn-p fn-chip" style={at(66,24)}><i/>{T.photo.chip}</p>
      <h2 class="fn-p fn-t h1 center" style={at(0,330,993)}>{T.photo.title}</h2>
      <button type="button" class="fn-p fn-cta" data-sfx="shutter" data-photo="together" style={at(300,388,190,50)} onClick={go(()=>run(x=>takePhoto(x,R,'together')))}>{T.photo.together}</button>
      <button type="button" class="fn-p fn-ghost" data-sfx="shutter" data-photo="shoot" style={at(506,388,190,50)} onClick={go(()=>run(x=>takePhoto(x,R,'shoot')))}>{T.photo.shoot}</button>
    </Safe>
  </Screen>;
}

// ── 끝 ② 퇴사 예정일 ────────────────────────────────────
function Leave({s,run}:{s:GameState;run:Run}){
  const go=useGate(),seen=dateSeen(s),bubbles=dateBubbles(s);
  return <Screen id="date">
    <i class="fn-pic" style={layer(A.desk,'50% 50%','linear-gradient(#120c24b8,#120c24e0)')}/>
    <Safe>
      <div class="fn-p fn-memo" style={at(60,40,430,380)} data-seen={seen}>
        <p class="fn-memo-head">{T.date.calendar}</p>
        <h2>{T.date.title}</h2>
        <div class="fn-blank" aria-hidden="true"><i/></div>
        <p class="fn-memo-text">{T.date[seen].map((l,i)=><span key={i}>{l}</span>)}</p>
      </div>
      {bubbles.map((b,i)=><div key={b.id} class="fn-p fn-bubble" data-member={b.id} style={at(540,54+i*68,420)}>
        <span class="fn-face" style={{'--c':color(b.id)} as never}>{bust(b.id)&&<i style={{backgroundImage:cssUrl(bust(b.id)!),...memberBg(bust(b.id)!,'face',{style:FILL})}}/>}</span>
        <p>{b.line}</p></div>)}
      <button type="button" class="fn-p fn-cta big" style={at(540,288,404,62)} onClick={go(()=>run(x=>stayBlank(x,R)))}>{T.date.stay}</button>
      <p class="fn-p fn-t soft center" style={at(540,366,404)}>{T.date.next}</p>
    </Safe>
  </Screen>;
}

export function GradFinale({s,run,step}:{s:GameState;run:Run;step:GradStep}){
  useSceneMusic(step==='road'?'grad-road':step==='stage'?'grad-stage':step==='photo'?'grad-photo':step==='date'?'grad-date':null);
  return step==='road'?<Road key="road" s={s} run={run}/>:step==='stage'?<Stage key="stage" s={s} run={run}/>
    :step==='photo'?<Photo key="photo" s={s} run={run}/>:step==='date'?<Leave key="date" s={s} run={run}/>:null;
}
