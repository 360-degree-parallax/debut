// 아침 세부(DEC-319, 09-handoff/seen-moments 시안 14 · 15 · 16): 월요일에 정한 활동은 그대로 두고 종목 · 집중할 한 명 · 찾아갈 방만 고른다.
// 추천이 이미 골라져 있어 「하루 시작」 한 번이면 된다. 규칙은 core/morning-detail.ts, 하늘 · 길 · 사람은 하루 화면(DayArc)의 것.
import {useMemo,useRef,useState} from 'preact/hooks';
import {F,R} from '../game';
import type {GameState} from '../core/model';
import {draft,participants} from '../core/studio';
import {lights} from '../core/day-flow';
import {FOCI,FOCUS_LABEL,type Focus} from '../core/week-blocks';
import {dayDetail,roomsOf,rowLabel,setLesson,setPair,setSolo,setWay,soloRows,visitRooms,type HalfDetail,type Room} from '../core/morning-detail';
import {PAIR_TEXT,memoOf,pairMorning,setPairWay} from '../core/pair-practice';
import {pairKey} from '../core/model';
import {promiseDay,SEEN} from '../core/seen';
import {morningPromise,type MorningPromise} from '../core/seen-night';
import {timetable,type Half} from '../core/week-grid';
import {MemberScreen,standing,type Standing} from './member-art';
import {Back,Men,Panel,bustArt,codeArt,placeArt} from './DayArc';
import {bustsOf,pickArt} from './day-arc-art';
import type {Spot} from './day-arc-stand';
import {People} from './People';
import {H,W,clockOf,px,skyOf,tx} from './day-arc-view';
import {hasArt} from '../art';
import {cssUrl} from './Face';
import {MenuButton} from './SunHome';
import {SwapAll,SwapSheet,lessonNow} from './MorningSwap';
import {swapToday} from '../core/today-swap';
import {THEME_TEXT} from '../core/week-theme';
import {DeskStay} from './DeskStay';
import {Sheet} from './kit';
import {Face,UI,given,say} from './week-lights';
import {signed} from './week-delta';
import {startMorning} from './week-run';
import {useHomeChips} from './home-chips';
import './day-arc.css';
import './morning-detail.css';

type Run=(f:(x:GameState)=>void)=>void;
const T=UI.morning,CUT=535,SLANT=74,DAY='월화수목금토일';
const PLACE={practice:'scene/portrait/practice-room.webp',studio:'scene/portrait/recording-booth.webp',small:'scene/portrait/practice-small.webp'} as const;
type Place=keyof typeof PLACE;
/** 춤이 있는 짝이 연습실, 다른 짝이 녹음실. 둘 다 춤이면 연습실 둘 */
export const placesOf=(rooms:Room[]):Place[]=>{
  const body=(f:Focus)=>f==='dance';
  if(rooms.length<2)return rooms.map(r=>body(r.focus)?'practice':'studio');
  const [a,b]=rooms.map(r=>body(r.focus));
  return a&&b?['practice','small']:b?['studio','practice']:['practice','studio'];
};
const busts=(ids:string[])=>(bustsOf(ids)??[]).map(b=>standing(b,'home')).filter((x):x is Standing=>!!x);

/** 오른쪽 줄 옆에 서는 자리. 글과 단추가 왼쪽에 있어 그 오른쪽만 쓴다 */
const SPOTS:Record<Half,Spot[][]>={
  am:[[],[{x:372,head:132,face:112}],[{x:305,head:150,face:82},{x:425,head:138,face:82}],[{x:285,head:146,face:66},{x:362,head:178,face:66},{x:452,head:140,face:66}],
    [{x:277,head:142,face:58},{x:341,head:190,face:58},{x:422,head:180,face:58},{x:474,head:140,face:58}]],
  pm:[[],[{x:862,head:130,face:112}],[{x:800,head:150,face:82},{x:915,head:150,face:82}],[{x:792,head:148,face:64},{x:866,head:184,face:64},{x:940,head:156,face:64}],
    [{x:782,head:146,face:56},{x:838,head:190,face:56},{x:898,head:178,face:56},{x:951,head:160,face:56}]],
};

function Strip({s}:{s:GameState}){
  const meet=promiseDay(s); // LINK에서 잡은 약속(#368). 추천은 그대로 두고 표시만 한다
  return <ol class="md-week" aria-label={T.week}>{lights(s,R,draft(s,R)).map((d,i)=><li key={d.label} class={'is-'+d.state} data-promise-day={i===meet?'':undefined} aria-current={d.state==='today'?'date':undefined}><b>{d.label}</b> <span>{i===meet?SEEN.promise.mark:d.name}</span></li>)}</ol>;
}
export function MorningDetail({s,run,goRoom,note}:{s:GameState;run:Run;goRoom:(room:string)=>void;/** 어젯밤 답 · 바꾼 연습에서 온 한 줄. 약속이 있으면 약속이 먼저 */note?:string}){
  const [error,setError]=useState('');
  const [more,setMore]=useState<Half|null>(null);
  const [swap,setSwap]=useState<Half|null>(null),[all,setAll]=useState(false);
  const once=useRef(0);
  const w=draft(s,R),rooms=visitRooms(s,w,R),pairs=roomsOf(s,w,R);
  const promise=morningPromise(s,R),line=promise?.line??note;
  const set=(f:(x:GameState)=>string)=>{let e='';run(x=>{e=f(x)});setError(e)};
  const start=(room?:number)=>{
    if(once.current===s.day+1)return; // 같은 날 두 번 누름
    once.current=s.day+1;setError('');
    startMorning(run,room,e=>{once.current=0;setError(e)});
  };
  const key=s.day+JSON.stringify([w.jobs,w.detail]);
  const details=useMemo(()=>dayDetail(s,w,R),[key]);
  const chips=useHomeChips(s,goRoom,run).slice(0,1);
  const whole=details.every(d=>d.kind==='duo')&&pairs.length===2;
  const change=swap&&<SwapSheet s={s} half={swap} set={set} all={()=>{setSwap(null);setAll(true)}} close={()=>setSwap(null)}/>;
  if(all)return <SwapAll s={s} set={set} back={()=>setAll(false)}/>;
  const talk=chips.map(c=><button key={c.key} type="button" class="arc-chip md-chip" data-chip={c.kind} onClick={c.open}>{c.short}</button>);
  if(whole)return <Rooms s={s} run={run} rooms={pairs} visit={rooms.length===2} start={start} set={set} error={error} promise={promise} line={line} talk={talk} swap={()=>setSwap('am')} change={change}/>;

  const at=timetable(w.jobs,R),hour=(half:Half)=>{const r=at.find(x=>x.half===half);const c=r?.job.company?.time.match(/^(\d{1,2}):(\d{2})/);return c?+c[1]!+ +c[2]!/60:(R.dayStartMinute+(half==='pm'?R.hand.slotMinutes.am:0))/60};
  const orb=Math.min(tx(hour('am')),CUT-60);
  const art=(d:HalfDetail)=>{
    const job=d.job;
    if(!job)return {src:placeArt(undefined),men:[] as Standing[]};
    const ids=d.kind==='solo'?d.lead?[d.lead]:s.members.map(m=>m.id):job.members.length?job.members:participants(s,job);
    const pick=d.kind==='company'?pickArt(job.task,job.approach,ids,s.members.length,hasArt):null;
    const men=busts(ids);
    if(men.length!==ids.length&&pick?.code)return {src:codeArt(pick.code),men:[]};
    return {src:placeArt(d.kind==='solo'?'train_team4':job.task,job.approach),men:men.length?men:bustArt([],PLACE.practice).people??[]};
  };
  const cells=details.map(d=>({d,...art(d)}));
  return <MemberScreen.Provider value="home"><section class="arc md" data-morning="detail">
    <div class="arc-canvas">
      <Back sky={skyOf(hour('am'))} orb={orb} ray white={orb} node={{x:CUT,on:true}} cuts={[CUT]} slant={SLANT}
        men={cells.map(({d,men})=>men.length>0&&<Men key={d.half+(d.lead??'')} a={d.half==='am'?0:CUT} b={d.half==='am'?CUT:W} slant={SLANT} list={men} at={{spots:SPOTS[d.half][men.length]??[]}}/>)}>
        {cells.map(({d,src})=><Panel key={d.half} a={d.half==='am'?0:CUT} b={d.half==='am'?CUT:W} slant={SLANT} src={src} shade="bot"/>)}
      </Back>
      <Strip s={s}/>
      {line&&<p class="md-line" data-promise>{line}</p>}
      {talk.length>0&&<div class="md-talk">{talk}</div>}
      <MenuButton s={s}/>
      {cells.map(({d})=><Side key={d.half} s={s} d={d} time={clockOf(hour(d.half))} pairs={pairs} set={set} more={()=>setMore(d.half)} swap={()=>setSwap(d.half)}/>)}
      <div class="md-foot">
        <DeskStay s={s} run={run}/>
        <button type="button" class="arc-go md-go" data-morning-start onClick={()=>start()}>{T.start}</button>
      </div>
      {error&&<p class="md-error" role="alert">{error}</p>}
    </div>
    {more&&details.find(d=>d.half===more)?.kind==='solo'&&<Each s={s} d={details.find(d=>d.half===more)!} set={set} close={()=>setMore(null)}/>}
    {change}
  </section></MemberScreen.Provider>;
}

function Chips({label,now,pick}:{label:string;now?:Focus;pick:(f:Focus)=>void}){
  return <div class="md-chips" role="radiogroup" aria-label={label}>{FOCI.map(f=><button key={f} type="button" role="radio" aria-checked={now===f} data-focus={f} onClick={()=>{if(now!==f)pick(f)}}>{FOCUS_LABEL[f]}</button>)}</div>;
}
/** 반나절 한 칸: 시각 · 이름, 그 아래 고를 것(없으면 이름만) */
function Side({s,d,time,pairs,set,more,swap}:{s:GameState;d:HalfDetail;time:string;pairs:Room[];set:(f:(x:GameState)=>string)=>void;more:()=>void;swap:()=>void}){
  const fee=d.kind==='lesson'?lessonNow(s,d.half):'';
  const rows=useMemo(()=>d.kind==='solo'?soloRows(s,R,F,d.half):[],[s.day,d.half,JSON.stringify([s.studio?.jobs,s.studio?.detail])]);
  const pupil=d.lead?given(s,d.lead):'';
  return <div class={`md-side is-${d.half} k-${d.kind}`} data-half={d.half} data-kind={d.kind}>
    <time>{time}</time>
    <h2>{d.kind==='company'?d.name:d.kind==='solo'?`${T.half[d.half]} ${T.practice}`:`${T.half[d.half]} ${d.name||T.none}`}</h2>
    {rows.length>0&&<button type="button" class="md-more" data-more={d.half} aria-haspopup="dialog" onClick={more}>{T.more}</button>}
    {d.kind!=='company'&&<button type="button" class={'md-swap'+(rows.length?' is-under':'')} data-swap-open={d.half} aria-haspopup="dialog" aria-label={`${T.half[d.half]} ${THEME_TEXT.swap}`} onClick={swap}>{THEME_TEXT.swap}</button>}
    {rows.length>0&&<div class="md-rows" role="radiogroup" aria-label={`${T.half[d.half]} ${T.practice}`}>{rows.map(r=>
      <button key={r.lead??'even'} type="button" role="radio" aria-checked={r.on} data-lead={r.lead??''} onClick={()=>{if(!r.on)set(x=>setSolo(x,R,d.half,r.lead))}}>
        <span>{r.lead?rowLabel(s,r):T.even}</span><b>{signed(r.by)}</b></button>)}</div>}
    {d.kind==='lesson'&&d.lead&&<><div class="md-pupils" role="radiogroup" aria-label={d.name}>{s.members.map(m=><button key={m.id} type="button" role="radio" aria-checked={d.lead===m.id} aria-label={given(s,m.id)} data-pupil={m.id} onClick={()=>{if(d.lead!==m.id)set(x=>swapToday(x,R,'lesson',undefined,undefined,{half:d.half,who:[m.id]}))}}><Face id={m.id}/></button>)}</div><Chips label={`${pupil} ${T.focus}`} now={d.foci[d.lead]} pick={f=>set(x=>setLesson(x,R,d.half,f))}/>{fee&&<p class="md-fee">{fee}</p>}</>}
    {d.kind==='duo'&&pairs.map(r=><div key={r.ids.join()} class="md-pair"><p>{r.ids.map(id=>given(s,id)).join(' · ')}</p><Chips label={r.ids.map(id=>given(s,id)).join(' · ')} now={r.focus} pick={f=>set(x=>setPair(x,R,r.ids,f))}/></div>)}
    {d.ways.length>0&&<div class="md-rows" role="radiogroup" aria-label={T.way}>{d.ways.map(a=>
      <button key={a.id} type="button" role="radio" aria-checked={d.way===a.id} data-way={a.id} onClick={()=>{if(d.way!==a.id)set(x=>setWay(x,R,d.half,a.id))}}><span>{a.label}</span></button>)}</div>}
  </div>;
}
/** 「더 보기」: 네 명의 종목과 더 봐줄 한 사람 */
function Each({s,d,set,close}:{s:GameState;d:HalfDetail;set:(f:(x:GameState)=>string)=>void;close:()=>void}){
  return <Sheet class="sun-sheet md-sheet" label={`${T.half[d.half]} ${T.practice}`} onDismiss={close}>
    <header><b>{T.half[d.half]} {T.practice}</b><button type="button" onClick={()=>set(x=>setSolo(x,R,d.half,null))}>{T.reset}</button><button type="button" data-close onClick={close}>{T.close}</button></header>
    <div class="md-four">{s.members.map(m=><section key={m.id} class={d.lead===m.id?'is-lead':''} aria-label={m.name}>
      <p><Face id={m.id}/><b>{given(s,m.id)}</b>
        <button type="button" class="md-lead" aria-pressed={d.lead===m.id} data-lead-of={m.id} onClick={()=>set(x=>setSolo(x,R,d.half,d.lead===m.id?null:m.id,d.foci))}>{T.lead}</button></p>
      <Chips label={`${given(s,m.id)} ${T.focus}`} now={d.foci[m.id]} pick={f=>set(x=>setSolo(x,R,d.half,d.lead??null,{...d.foci,[m.id]:f}))}/>
    </section>)}</div>
  </Sheet>;
}

/** 두 방으로 나뉘는 날. 종목 단추는 종목만 바꾸고, 그림 · 이름을 눌러야 그 방으로 가며 하루가 시작된다. */
function Rooms({s,run,rooms,visit,start,set,error,promise,line,talk,swap,change}:{s:GameState;run:Run;rooms:Room[];visit:boolean;start:(room?:number)=>void;set:(f:(x:GameState)=>string)=>void;error:string;promise:MorningPromise|null;line?:string;talk:unknown;swap:()=>void;change:unknown}){
  const places=placesOf(rooms),half=W/2,own=pairMorning(s,R),P=PAIR_TEXT.ui;
  const name=(r:Room)=>r.ids.map(id=>given(s,id)).join(' · ');
  return <MemberScreen.Provider value="home"><section class={'arc md md-rooms'+(visit?' is-visit':'')} data-morning="rooms">
    <div class="arc-canvas">
      {rooms.map((r,i)=>{
        const memo=r.ids.map(id=>memoOf(s,id,r.focus,draft(s,R))).find(Boolean); // 지난주에 짚어 준 곳
        const inner=<>
          <i class="md-bg" style={{backgroundImage:cssUrl(PLACE[places[i]!])}}/>
          <span class="md-men" aria-hidden="true"><People list={busts(r.ids)} w={half} h={H} spots={[{x:145,head:118,face:104},{x:345,head:112,face:104}]}/></span>
          <span class="md-name"><small>{T.room[places[i]!]}{memo&&<i data-memo> · {memo}</i>}</small><b>{name(r)}</b></span></>;
        return <div key={r.ids.join()} class="md-room" data-room={i} style={{left:px(half*i),width:px(half)}}>
          {visit?<button type="button" class="md-visit" data-visit={i} aria-label={`${T.room[places[i]!]} ${name(r)} · ${T.start}`} onClick={()=>start(i)}>{inner}</button>:<div class="md-visit">{inner}</div>}
          {visit&&promise?.room!==undefined&&<div class={'md-vow'+(promise.room===i&&promise.change?' is-change':'')}>
            {(promise.room!==i||promise.change)&&<p data-promise-miss>{SEEN.promise.miss}</p>}
            {promise.room===i&&(promise.change
              ?<button type="button" data-promise-change onClick={()=>{let e='';run(x=>{e=setPair(x,R,r.ids,'vocal')});if(!e)start(i)}}>{SEEN.promise.change}</button>
              :<p class="is-on" data-promise-room>{SEEN.promise.mark}</p>)}
          </div>}
          {own&&own.key===pairKey(...r.ids)&&<div class="md-way" role="radiogroup" aria-label={P.label}>{(['own','check'] as const).map(h=>
            <button key={h} type="button" role="radio" aria-checked={own.how===h} data-pair-way={h} aria-label={h==='own'?P.own:P.check+' · '+own.memo} onClick={()=>{if(own.how!==h)set(x=>setPairWay(x,R,h))}}>{h==='own'?P.own:own.how==='check'?own.memo:P.check}</button>)}</div>}
          <Chips label={`${name(r)} ${T.focus}`} now={r.focus} pick={f=>set(x=>setPair(x,R,r.ids,f))}/>
        </div>})}
      <div class="md-ask"><small>{say(T.date,{n:Math.floor(s.day/7)+1,날:DAY[s.day%7]!})}</small>{visit?<h2>{T.ask}</h2>:<h2>{lights(s,R,draft(s,R))[s.day%7]?.name}</h2>}{line&&<p data-promise>{line}</p>}</div>
      <div class="md-talk">{talk as never}</div>
      <div class="md-corner"><button type="button" class="md-swap" data-swap-open="day" aria-haspopup="dialog" onClick={swap}>{THEME_TEXT.swap}</button><DeskStay s={s} run={run}/><MenuButton s={s}/></div>
      {!visit&&<div class="md-foot"><button type="button" class="arc-go md-go" data-morning-start onClick={()=>start()}>{T.start}</button></div>}
      {error&&<p class="md-error" role="alert">{error}</p>}
    </div>
    {change as never}
  </section></MemberScreen.Provider>;
}
