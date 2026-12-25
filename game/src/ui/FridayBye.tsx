// DEC-226 금요일 퇴근길(시안 D3): ① 한 명씩 인사 ② 가끔 아직 안 간 한 명 ③ 밀어서 불 끄기 ④ 다음 주 메모.
// 고르는 것 · 저장은 core/friday-bye.ts. 좌표는 시안(993×459) 값 — CSS의 --x · --y · --u로 화면에 맞춘다.
import { memberImg, memberBg, FILL } from './member-art';
import {useEffect,useRef,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {R} from '../game';
import type {GameState} from '../core/model';
import {advanceBye,answerStay,byeScenes,keptShot,nextWeekMemo,pickShot,stayStory,topGain,weekSummary,type FridayByeState,type StayOption} from '../core/friday-bye';
import {given} from '../core/talk';
import {hasArt} from '../art';
import {dress} from './wear';
import {cssUrl,portraitUrl} from './Face';
import {memberColor} from './vn-logic';
import {relFxPlan,type RelFxPlan} from './rel-fx';
import {RelLights} from './ResultRel';
import {readResultLines} from './result-pref';
import {play} from './sfx';
import {claimLights,lightFans,LIGHTS} from '../core/first-week-lights';
import {FirstWeekPhoto} from './FirstWeekPhoto';
import {shotCut,shotDay,shotName} from '../core/album';
import {SEEN} from '../core/seen';
import {Snap} from './Snap';
import './friday-bye.css';

type Run=(f:(x:GameState)=>unknown)=>void;
const CODE:Record<string,string>={T01:'sj',T02:'tg',T03:'dh',T20:'jh'};
export const byeArt=(id:string,face:string)=>dress(`roster/pixel/vn-v21/${CODE[id]}-${face}.webp`);
const ROOM='scene/portrait/practice-room.webp',SMALL='scene/portrait/practice-small-night.webp';
const color=(id:string)=>memberColor(id)?.bg??'#9B7BF0';
const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 시안 좌표 */
const at=(x:number,y:number,more:Record<string,string|number>={})=>({'--x':x,'--y':y,...more}) as never;
const num=(n:number,d=0)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('ko-KR',{maximumFractionDigits:d});

/** 화면이 바뀐 직후의 누름(연타)은 버림 */
function useGate(key:unknown,ms=250){
  const open=useRef(0);
  useEffect(()=>{open.current=performance.now()+ms},[key]);
  return {ready:()=>performance.now()>=open.current&&open.current>0,shut:()=>{open.current=Infinity},reopen:(wait=ms)=>{open.current=performance.now()+wait}};
}

function Beam({d,fill,o}:{d:string;fill:string;o:number}){
  return <svg class="fb-beam" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true"><path d={d} style={{fill}} opacity={o}/></svg>;
}
/** 먼지(늘 같은 자리) */
const Dust=()=><svg class="fb-dust" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">{Array.from({length:20},(_,i)=>
  <circle key={i} cx={(i*263+71)%993} cy={20+(i*181+43)%500} r={[1,1.4,2,2.6][i%4]} opacity={.25+((i*37)%55)/100}/>)}</svg>;
const Bars=()=><><i class="fb-bar top" aria-hidden="true"/><i class="fb-bar bottom" aria-hidden="true"/></>;
const Bg=({art,pos,shade}:{art:string;pos:string;shade:string})=><i class="fb-bg" aria-hidden="true" style={{backgroundImage:shade+','+cssUrl(art),backgroundPosition:'center,'+pos}}/>;

// ── 1 · 한 명씩 인사 ────────────────────────────────────
function Bye({s,b,index,done}:{s:GameState;b:FridayByeState;index:number;done:()=>void}){
  const row=b.byes[index]!,m=s.members.find(x=>x.id===row.id);
  const [leaving,setLeaving]=useState(false);
  const gate=useGate(index);
  useEffect(()=>{setLeaving(false)},[index]);
  const next=()=>{
    if(!gate.ready())return;
    gate.shut();
    if(still()){done();return}
    setLeaving(true);setTimeout(done,350);
  };
  const c=color(row.id),gain=topGain(s,R,row.id),lines=row.line?.text??[],long=lines.some(t=>t.length>16);
  const rest=b.byes.slice(index+1);
  const name=given(m?.name??'');
  return <div class={'fb-scene fb-one'+(leaving?' is-leaving':'')+(long?' is-long':'')} role="button" tabIndex={0} data-member={row.id}
    aria-label={[name,...lines,gain?gain.label+' '+num(gain.by):'','다음'].filter(Boolean).join(' ')}
    onClick={next} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next()}}}>
    <Bg art={ROOM} pos="30% 66%" shade="linear-gradient(90deg,#120c2420,#120c24b0 58%,#120c24e4)"/>
    <Beam d="M160 -20H330L470 470H20Z" fill={c} o={.34}/><Dust/>
    <img key={row.id} class="fb-art left" src={memberImg(portraitUrl(byeArt(row.id,row.line?.face??'A1')),'chest',{screen:'story'}).src} style={{'--glow':c+'90',...memberImg(portraitUrl(byeArt(row.id,row.line?.face??'A1')),'chest',{screen:'story'}).style} as never} alt=""/>
    <Bars/>
    <div class="fb-safe">
      <i class="fb-stripe" style={at(474,96,{background:c})}/>
      <b class="fb-t fb-name" style={at(494,92)}>{name}</b>
      <p class="fb-t fb-when" style={at(494,130)}>금요일, 저녁 일곱 시</p>
      <div key={row.id} class="fb-say" style={at(474,long?166:180)}>
        <p class="fb-t fb-lines">{lines.map((t,i)=><span key={i}>{t}</span>)}</p>
        <p class="fb-gain">{gain&&<><em>{gain.label}</em><b>{num(gain.by)}</b></>}</p>
      </div>
      {rest.length>0&&<div class="fb-next" style={at(474,long?372:358)}>
        {rest.map(x=><span key={x.id} class="fb-face" style={{'--c':color(x.id)} as never}><i style={{backgroundImage:cssUrl(byeArt(x.id,x.line?.face??'A1')),...memberBg(byeArt(x.id,x.line?.face??'A1'),'face',{style:FILL,screen:'story'})}}/></span>)}
        <small>다음 차례</small></div>}
    </div>
  </div>;
}

// ── 2 · 아직 안 간 한 명 ────────────────────────────────
const ICON={stay:'M4 18V9l7-5 7 5v9M9 18v-5h4v5',car:'M3 14l2-5h12l2 5v4H3zM6 18v2M16 18v2M6 14h1M15 14h1',moon:'M17 13A7 7 0 1 1 10 4a5.5 5.5 0 0 0 7 9z'};
function Stay({s,b,run,done}:{s:GameState;b:FridayByeState;run:Run;done:()=>void}){
  const story=stayStory(b),id=b.stay!.id,picked=b.stay!.picked;
  const opt:StayOption|undefined=picked===undefined?undefined:story?.options[picked];
  const [fx,setFx]=useState<RelFxPlan|null>(null);
  const gate=useGate(picked,350);
  const name=given(s.members.find(m=>m.id===id)?.name??'');
  const pick=(i:number)=>{
    if(!gate.ready())return;
    gate.shut();
    let plan:RelFxPlan|null=null;
    run(x=>{
      const r=answerStay(x,R,i);
      if(r&&readResultLines()){const {before:p,after:q}=r;plan=relFxPlan([{id,name,c:q.c-p.c,r:q.r-p.r,g:q.g-p.g,from:p.n,to:q.n,was:p.name,now:q.name}])}
    });
    setFx(plan);
  };
  const next=()=>{if((opt||!story)&&!fx&&gate.ready()){gate.shut();done()}};
  const lines=opt?opt.reply:story?.text??[];
  return <div class={'fb-scene fb-stay'+(opt?' is-answered':'')+(lines.some(t=>t.length>16)?' is-long':'')} data-member={id}
    {...(opt||!story?{role:'button',tabIndex:0,'aria-label':[...lines,'다음'].join(' '),onClick:next,
      onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next()}}}:{})}>
    <Bg art={SMALL} pos="60% 60%" shade="linear-gradient(270deg,#120c2410,#120c24a0 56%,#120c24e8)"/>
    <Beam d="M700 -20H860L1010 470H520Z" fill={color(id)} o={.22}/>
    <img class="fb-art right" src={memberImg(portraitUrl(byeArt(id,opt?.face??story?.face??'A0')),'chest',{screen:'story'}).src} style={{'--glow':color(id)+'80',...memberImg(portraitUrl(byeArt(id,opt?.face??story?.face??'A0')),'chest',{screen:'story'}).style} as never} alt=""/>
    <Bars/>
    <div class="fb-safe">
      <div class="fb-ask" style={at(48,64)}>
        <p class="fb-title">{story?.title??name}</p>
        <p class="fb-t fb-lines">{lines.map((t,i)=><span key={i}>{t}</span>)}</p>
      </div>
      {!opt&&<div class="fb-options" style={at(48,214)}>{story?.options.map((o,i)=>
        <button key={i} type="button" class="fb-option choice" onClick={()=>pick(i)}>
          <svg viewBox="0 0 22 22" aria-hidden="true"><path d={ICON[o.icon]}/></svg><b>{o.label}</b></button>)}</div>}
    </div>
    {fx&&<RelLights plan={fx} onDone={()=>{setFx(null);gate.reopen()}}/>}
  </div>;
}

// ── 이번 주 사진(DEC-343): 직접 본 장면이 둘 이상일 때만. 하나면 묻지 않고 메모 옆에 붙는다 ──
function Album({s,b,run,done}:{s:GameState;b:FridayByeState;run:Run;done:()=>void}){
  const on=keptShot(b)!,gate=useGate('album',300);
  return <div class="fb-scene fb-album">
    <Bg art={ROOM} pos="50% 70%" shade="linear-gradient(#120c24e0,#120c24e0)"/>
    <div class="fb-safe">
      <h2 class="fb-t fb-album-head" style={at(48,44)}>이번 주에 남길 사진</h2>
      <div class="fb-shots" style={at(48,92)} role="group" aria-label="이번 주에 남길 사진">
        {b.shots!.map(p=><button key={p.day} type="button" class="fb-shot" data-day={p.day} aria-pressed={p.day===on.day} aria-label={shotDay(p)+' '+shotName(s,p)} onClick={()=>run(x=>pickShot(x,p.day))}>
          <i><Snap p={p}/></i><b>{shotName(s,p)}</b></button>)}
      </div>
      <div class="fb-cut" style={at(48,318)} aria-live="polite"><p>{shotDay(on)} · 월말에 담을 동작</p><b>{shotCut(s,on)}</b></div>
      <button type="button" class="fb-go" onClick={()=>{if(!gate.ready())return;gate.shut();done()}}>다음</button>
    </div>
  </div>;
}

// ── 3 · 불 끄기 ─────────────────────────────────────────
function useCount(to:number,digits:number){
  const [v,setV]=useState(still()?to:0);
  useEffect(()=>{
    if(still()){setV(to);return}
    let id=0;const from=performance.now();
    const step=(t:number)=>{const k=Math.min(1,Math.max(0,(t-from)/500));const p=10**digits;setV(Math.round(to*k*p)/p);if(k<1)id=requestAnimationFrame(step)};
    id=requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(id);
  },[to]);
  return v;
}
function Lights({s,done}:{s:GameState;done:()=>void}){
  const sum=weekSummary(s,R),skill=useCount(sum.skill,0),pop=useCount(sum.popularity,1);
  const [p,setP]=useState(0);
  const [drag,setDrag]=useState(false);
  const [off,setOff]=useState(false);
  const from=useRef<{x:number;p:number;moved:boolean}|undefined>(undefined),once=useRef(false);
  const value=useRef(0);
  const move=(v:number)=>{value.current=Math.max(0,Math.min(1,v));setP(value.current)};
  const gate=useGate('lights',300);
  const finish=()=>{
    if(once.current||!gate.ready())return;
    once.current=true;move(1);setOff(true);play('toggleOff');
    if(still())done();else setTimeout(done,1100);
  };
  const stat=(label:string,v:number,now:number,x:number,cls:string,digits=0)=><>
    <p class="fb-t fb-label" style={at(x+4,186)}>{label}</p>
    <p class={'fb-num '+cls} style={at(x,208)} aria-label={label+' '+(v?num(v,digits):'그대로')}>{v?num(now,digits):<small>그대로</small>}</p></>;
  return <div class={'fb-scene fb-lights'+(off?' is-off':'')+(drag?' is-drag':'')} style={{'--p':p} as never}>
    <Bg art={ROOM} pos="50% 70%" shade="linear-gradient(90deg,#120c24d0,#120c2480 38%,#ff9a7a18 62%)"/>
    <i class="fb-dark" aria-hidden="true"/>
    <div class="fb-safe">
      <h2 class="fb-t fb-done" style={at(52,44)}>이번 주도<br/>잘 끝났다.</h2>
      {stat('실력',sum.skill,skill,50,'is-skill')}
      {stat('인기',sum.popularity,pop,314,'is-pop',1)}
      {sum.result&&<p class="fb-t fb-mission" data-week-result style={at(54,284)}><b>{sum.result.title}</b><br/>{sum.result.line}</p>}
      {sum.mission&&<p class="fb-t fb-mission" style={at(54,294)}>{sum.mission}</p>}
      <button type="button" class="fb-slide" style={at(52,342)} role="slider" aria-label="밀어서 불 끄기" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p*100)}
        data-sfx="tap"
        onPointerDown={e=>{if(once.current||!gate.ready())return;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);from.current={x:e.clientX,p:value.current,moved:false}}}
        onPointerMove={e=>{const f=from.current;if(!f)return;const dx=e.clientX-f.x;if(!f.moved&&Math.abs(dx)<6)return;f.moved=true;setDrag(true);
          const box=e.currentTarget as HTMLElement,scale=box.getBoundingClientRect().width/box.offsetWidth||1;move(f.p+dx/scale/(box.offsetWidth-box.offsetHeight))}}
        onPointerUp={()=>{const f=from.current;from.current=undefined;setDrag(false);if(!f)return;if(!f.moved||value.current>=.92)finish();else move(0)}}
        onPointerCancel={()=>{from.current=undefined;setDrag(false);if(!once.current)move(0)}}
        onClick={e=>{if(e.detail===0)finish()}}
        onKeyDown={e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();finish()}
          else if(e.key==='ArrowRight'){e.preventDefault();if(once.current)return;if(value.current+.25>=1)finish();else move(value.current+.25)}
          else if(e.key==='ArrowLeft'){e.preventDefault();if(!once.current)move(value.current-.25)}
        }}>
        <i class="fb-fill"/><i class="fb-knob"/><b>밀어서 불 끄기　›</b></button>
    </div>
    <i class="fb-edge" aria-hidden="true"/>
  </div>;
}

// ── 4 · 다음 주 메모 ────────────────────────────────────
const FACE_SHIFT:Record<string,number>={T01:14,T03:20,T20:10};
function Memo({s,b,go,next}:{s:GameState;b:FridayByeState;go:()=>void;next?:()=>void}){
  const memo=nextWeekMemo(s,R);
  // 멤버가 오른쪽에 크게: 얼굴이 왼쪽에 있는 그림은 그만큼 오른쪽으로 밂
  const shift=memo.member?FACE_SHIFT[memo.member]??0:0;
  const gate=useGate('memo',300);
  return <div class="fb-scene fb-memo">
    {hasArt(memo.art)&&<i class="fb-bg" aria-hidden="true" style={{backgroundImage:cssUrl(memo.art),backgroundPosition:memo.member?'60% 24%':'50% 50%',transform:shift?`translateX(${shift}%)`:undefined}}/>}
    <i class="fb-bg" aria-hidden="true" style={{backgroundImage:'linear-gradient(90deg,#120c24f4 24%,#120c2490 46%,transparent 66%),linear-gradient(transparent 64%,#120c24d0)'}}/>
    <Bars/>
    <div class="fb-safe">
      <div class={'fb-note'+(memo.rows.length?'':' is-short')} style={at(48,72)}>
        <i class="fb-tape" aria-hidden="true"/>
        <p class="fb-note-head">나가는 길에 붙어 있던 메모</p>
        <p class="fb-note-day">{memo.day}</p>
        <h2>{memo.title}</h2>
        {memo.rows.length>0&&<dl>{memo.rows.map((r,i)=><div key={i}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}</dl>}
      </div>
      {b.shots?.length===1&&<figure class="fb-kept" style={at(430,262)}><Snap p={b.shots[0]!}/><figcaption>{shotName(s,b.shots[0]!)}</figcaption></figure>}
      <button type="button" class="fb-go" onClick={()=>{if(!gate.ready())return;gate.reopen(800);(next??go)()}}>{next?'다음':'주말로'}</button>
    </div>
  </div>;
}

// ── 5 · 첫 주 단체 사진(DEC-214 · 237) ────────────────────
function Photo({s,run,go}:{s:GameState;run:Run;go:()=>void}){
  const gate=useGate('photo',600);
  const claimed=!!s.lights?.claimed;
  return <div class="fb-scene fb-photo fw1 fw1-final">
    <FirstWeekPhoto s={s} fans={lightFans(s,R)} talk={claimed?<div class="fw1-talk">{SEEN.photoTalk.map(([who,text],i)=><p key={i}><b>{s.members.find(m=>m.id===who)?.name}</b>{text as string}</p>)}</div>:undefined}/>
    <button type="button" class="fw1-go" onClick={()=>{if(!gate.ready())return;gate.reopen(800);if(claimed)go();else run(x=>{claimLights(x,R)})}}>{claimed?'주말로':LIGHTS.text.keep}</button>
  </div>;
}

export function FridayBye({s,run,go}:{s:GameState;run:Run;go:()=>void}){
  const b=s.fridayBye!,scene=byeScenes(b)[b.at]??{kind:'memo' as const};
  const done=()=>run(x=>advanceBye(x,b.at));
  let body:ComponentChildren;
  if(scene.kind==='bye')body=<Bye s={s} b={b} index={scene.index} done={done}/>;
  else if(scene.kind==='stay')body=<Stay s={s} b={b} run={run} done={done}/>;
  else if(scene.kind==='album')body=<Album s={s} b={b} run={run} done={done}/>;
  else if(scene.kind==='lights')body=<Lights s={s} done={done}/>;
  else if(scene.kind==='photo')body=<Photo s={s} run={run} go={go}/>;
  else body=<Memo s={s} b={b} go={go} next={b.photo?done:undefined}/>;
  return <div class="fb" role="dialog" aria-label="금요일 퇴근길" data-scene={scene.kind}>{body}</div>;
}
