import {epilogue} from '../core/life/legacy'
// DEC-222 마무리 화면(시안 QC1 · QB1 · QB2 · QA2 · QA3 · QB4 · QA4, 993×459). 순서 · 저장은 core/finale.ts, 글은 data/finale.json.
// 모양은 DEC-302(1040×480 「화면 가득 네 사람」). 좌표는 시안 값 — CSS의 --x · --y · --w · --h · --u로 화면에 맞춘다.
import {geomOf,halfFile} from './member-art';
import {PxFace} from './pixel';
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
import {cssUrl,portraitUrl} from './Face';
import {memberColor} from './vn-logic';
import {roadGroups} from './team-road-groups';
import {sceneArt} from './scene-art';
import {TutScene} from './TutScene';
import {useBack} from './navigation';
import './finale.css';

type Run=(f:(x:GameState)=>unknown)=>void;
type Place=Exclude<keyof typeof T.place,'_about'|'together'>;
const P=T.place;
const fill=(t:string,v:Record<string,string|number>)=>t.replace(/\{([\w가-힣]+)\}/g,(_,k)=>String(v[k]));
/** 시안 좌표(1040×480) */
const at=(x:number,y:number,w?:number,h?:number,more:Record<string,string|number>={})=>
  ({'--x':x,'--y':y,...(w?{'--w':w}:{}),...(h?{'--h':h}:{}),...more}) as never;
const color=(id:string)=>memberColor(id)?.bg??'#9B7BF0';
const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer=(art:string,pos='50% 50%')=>({backgroundImage:cssUrl(sceneArt(art)),backgroundPosition:pos});
const Bg=({place,pos,cls=''}:{place:Place;pos?:string;cls?:string})=><i class={'fn-pic '+cls+(P[place]===P.stage?' fn-lit':'')} style={layer(P[place],pos)}/>;

/** 화면이 바뀐 직후의 누름(연타)은 버림 */
function useGate(){
  const open=useRef(Infinity);
  useEffect(()=>{open.current=performance.now()+300},[]);
  return (f:()=>void)=>()=>{if(performance.now()<open.current)return;open.current=performance.now()+600;f()};
}

// ── 새 멤버 그림 세우기 ─────────────────────────────────
/** 겹쳐 그리는 순서: 도하 팔이 태건 얼굴을 가리지 않게. */
const ORDER=['T01','T03','T02','T20'];
/**
 * 얼굴 가운데를 (x, y)에 놓음. x = 칸 너비의 몫, y = 칸 높이의 몫, iw = 그림 너비 ÷ 기준 높이.
 * 기준 높이 = min(칸 높이, 칸 너비 × cap).
 */
function Crew({ids,xs,y,iw,cap=10}:{ids:string[];xs:number[];y:number;iw:number;cap?:number}){
  return <span class="fn-crew" aria-hidden="true">{ids.map((id,i)=>({id,x:xs[i]!})).sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id)).map(({id,x})=>{
    if(!ORDER.includes(id))return null;
    const g=geomOf(id,'base','A0');
    return <img key={id} data-member={id} src={portraitUrl(halfFile(id,'base','A0'))} alt="" draggable={false}
      style={{'--cx':x,'--cy':y,'--iw':iw,'--cap':cap,'--ix':g.cx/g.w,'--iy':(g.top+g.chin)/2/g.w} as never}/>;})}</span>;
}
/** 화면 전체: 가운데에서 step씩 벌려 세움. 그림 너비는 480 높이 화면의 w. */
const spread=(n:number,step:number)=>Array.from({length:n},(_,i)=>.5+(i-(n-1)/2)*step);
const Scene=({ids,w,y,step}:{ids:string[];w:number;y:number;step:number})=><Crew ids={ids} xs={spread(ids.length,step)} y={y/480} iw={w/480} cap={480/830}/>;
/** 사진 한 장 속 자리. vis = 옆 사진에 가리지 않는 왼쪽 몫. */
const CARD_X:number[][]=[[],[.5],[.3,.7],[.2,.5,.8],[.14,.38,.62,.86]];
function Shot({ids,place,z=.62,vis=1}:{ids:string[];place:Place;z?:number;vis?:number}){
  return <span class="fn-photo"><Bg place={place}/><Crew ids={ids} xs={(CARD_X[ids.length]??[]).map(x=>x*vis)} y={.4} iw={(ids.length>=3||vis<1?z:Math.max(z,.62))*1.5}/><i class="fn-shade card"/></span>;
}
/** 마지막 사진: 4인이고 새 단체 그림이 있으면 그 한 장 */
function LastShot({s}:{s:GameState}){
  const one=fullTeam(s)?P.together as string|null:null;
  return one?<span class="fn-photo"><i class="fn-pic" style={layer(one)}/></span>:<Shot ids={s.members.map(m=>m.id)} place="room"/>;
}
const Glow=({ids,h,a=.3}:{ids:string[];h:number;a?:number})=><i class="fn-glow" aria-hidden="true" style={{height:h/4.8+'%',opacity:a,
  backgroundImage:ids.map((id,i)=>`radial-gradient(30% 100% at ${Math.round((i+.5)/ids.length*100)}% 100%,${color(id)},transparent)`).join(',')}}/>;
const Screen=({id,children}:{id:string;children:ComponentChildren})=><div class={'fn fn-'+id} data-finale={id} role="dialog" aria-modal="true">{children}</div>;
const Safe=({children}:{children:ComponentChildren})=><div class="fn-safe">{children}</div>;

// ── 1주년 ① 거리 화면 ───────────────────────────────────
function Street({s,next,label}:{s:GameState;next:()=>void;label:string}){
  const v=yearView(s,R),go=useGate(),ids=s.members.map(m=>m.id);
  return <Screen id={'street'}>
    <div class={'fn-bg-wrap is-'+v.place} data-place={v.place}>
      <Bg place={v.place==='street'?'street':v.place}/>
      <Scene ids={ids} w={500} y={176} step={.25}/>
      <i class="fn-shade street"/>
      <Glow ids={ids} h={140}/>
    </div>
    <Safe>
      <h2 class="fn-p fn-t h3" style={at(32,20)}>{T.year.title}</h2>
      <div class="fn-p fn-yearlines" style={at(32,310,700)}>
        <p class="fn-t h1">{T.year.place[v.place]}</p>
        {v.fans!=null&&<p class="fn-t body">{fill(T.year.fans,{n:v.fans.toLocaleString('ko-KR')})}</p>}
        {(v.best!=null||v.prizes.length>0)&&<p class="fn-t soft">{[v.best!=null?fill(T.year.best,{n:v.best}):'',...v.prizes].filter(Boolean).join(' · ')}</p>}
      </div>
      <button type="button" class="fn-p fn-cta" style={at(768,408,240,44)} onClick={go(next)}>{label}</button>
    </Safe>
  </Screen>;
}

// ── 1주년 ② 첫날과 오늘 ─────────────────────────────────
function Days({s,done}:{s:GameState;done:()=>void}){
  const rows=compareRows(s),go=useGate();
  const [id,pick]=useState<string|undefined>(undefined);
  const [p,setP]=useState(50);
  const box=useRef<HTMLDivElement>(null),drag=useRef<{x:number;moved:boolean;member:boolean}|undefined>(undefined);
  const row=rows.find(r=>r.id===id),shown=row?[row]:rows;
  const move=(v:number)=>setP(Math.max(8,Math.min(92,v)));
  const point=(x:number)=>{const r=box.current!.getBoundingClientRect();
    // 세로로 돌려 보여 주는 가로 창에서도 화면 좌표의 긴 변이 가로
    move((x-r.left)/r.width*100)};
  const first=(k:'practice'|'stage')=>{const d=shown.flatMap(r=>r[k]??[]);return d.length?Math.min(...d):undefined};
  const date=(label:string,d?:number)=>d==null?'':label+' '+dayLabel(d);
  const step=.25,xs=spread(rows.length,step);
  const up=(e:PointerEvent)=>{const d=drag.current;drag.current=undefined;if(d&&!d.moved&&!d.member)point(e.clientX)};
  return <Screen id="days">
    <div ref={box} class="fn-compare" style={{'--p':p+'%'} as never}
      onPointerDown={e=>{const t=e.target as HTMLElement,member=!!t.closest('.fn-who');drag.current={x:e.clientX,moved:false,member};
        if(!member)(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{const d=drag.current;if(!d)return;if(!d.moved&&Math.abs(e.clientX-d.x)<8)return;
        if(!d.moved){d.moved=true;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)}point(e.clientX)}}
      onPointerUp={up} onPointerCancel={()=>{drag.current=undefined}}>
      {(['first','today'] as const).map(side=><div key={side} class={'fn-half '+side}>
        <Bg place={side==='today'?'stage':'first'}/>
        <span class="fn-crew" aria-hidden="true">{[...shown].sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id)).map(r=>{
          const g=geomOf(r.id,'base','A0'),i=shown.indexOf(r);
          return <img key={r.id} data-member={r.id} src={portraitUrl(r[side])} alt="" draggable={false}
            style={{'--cx':spread(shown.length,step)[i]!,'--cy':(row?170:180)/480,'--iw':(row?700:480)/480,'--cap':480/830,'--ix':g.cx/g.w,'--iy':(g.top+g.chin)/2/g.w} as never}/>;})}</span>
      </div>)}
      <i class="fn-shade days"/>
      <i class="fn-divider" aria-hidden="true"/>
      {rows.map((r,i)=>(!row||row.id===r.id)&&<button type="button" key={r.id} class={'fn-who'+(row?' one':'')} data-face={r.id} aria-pressed={r.id===row?.id} aria-label={given(r.name)}
        style={{'--cx':row?.5:xs[i]!} as never} onClick={()=>{if(!drag.current?.moved)pick(row?undefined:r.id)}}/>)}
      <button type="button" class="fn-handle" role="slider" aria-label={T.year.handle} aria-valuemin={8} aria-valuemax={92} aria-valuenow={Math.round(p)}
        onClick={e=>{if(e.detail===0)move(p>50?15:p<50?50:85)}}
        onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(p-10)}else if(e.key==='ArrowRight'){e.preventDefault();move(p+10)}}}>‹ ›</button>
    </div>
    <Safe>
      <h2 class="fn-p fn-t h2" style={at(32,20)}>{T.year.daysTitle}</h2>
      {row&&<button type="button" class="fn-p fn-ghost" data-all style={at(888,14,120,44)} onClick={()=>pick(undefined)}>{T.year.all}</button>}
      <div class={'fn-p fn-side'+(p<30?' is-hidden':'')} style={at(32,346,440)}>
        <p class="fn-t h2">{row?fill(T.year.today,{name:given(row.name)}):T.year.todayAll}</p>
        <p class="fn-t soft">{date('첫 공개 무대',first('stage'))}</p>
        {row&&<p class="fn-t soft">{date('첫 등급 상승',row.rise)}</p>}
      </div>
      <div class={'fn-p fn-side'+(p>70?' is-hidden':'')} style={at(552,346,200)}>
        <p class="fn-t h2">{row?fill(T.year.first,{name:given(row.name)}):T.year.firstAll}</p>
        <p class="fn-t soft">{date('첫 연습',first('practice'))}</p>
      </div>
      <button type="button" class="fn-p fn-cta" style={at(808,408,200,44)} onClick={go(done)}>{T.year.done}</button>
    </Safe>
  </Screen>;
}

export function YearFinale({s,run,done}:{s:GameState;run:Run;done:()=>void}){
  const days=s.finale?.year==='days',rows=compareRows(s);
  useSceneMusic('year');
  if(days&&rows.length)return <Days key="days" s={s} done={done}/>;
  return <><Collection s={s}/><Street key="street" s={s} label={rows.length?T.year.show:T.year.done} next={()=>rows.length?run(yearShown):done()}/></>;
}

// ── 졸업 날: 걸어온 길 ──────────────────────────────────
interface Card {key:string;label:string;place:Place;day:number;note:string;scene?:string;today?:boolean}
const SLOTS=[[30,190,200,190,-9],[180,156,214,204,-6],[338,130,222,212,-3],[500,108,230,220,0]] as const;
const TODAY=[660,66,348,290,3] as const;
const PICK:number[][]=[[],[3],[1,3],[1,2,3],[0,1,2,3]];
/** 사진마다 나오는 사람(4인 기준 자리). 작은 사진은 한두 명만 크게 세워 옆 사진에 얼굴이 가리지 않게 함 */
const WHO:Record<string,number[]>={week:[1],dinner:[2,3],win:[0],prize:[0],annual:[3]};
const whoIn=(ids:string[],place:string)=>{const w=(WHO[place]??[]).map(i=>ids[i]).filter((x):x is string=>!!x);return w.length?w:ids};
function roadCardsOf(s:GameState):Card[]{
  const cards:Card[]=[];
  const first=roadGroups(s)[0];
  if(first)cards.push({key:'scene',label:first.from===1?T.road.week1:fill(T.road.week,{n:first.from}),place:'week',day:-1,note:first.title,scene:first.scenes[0]!.id});
  for(const e of roadEvents(s))cards.push({key:e.key,label:T.road[e.key],place:e.key,day:e.day,note:e.note});
  const most=Math.min(SLOTS.length,R.finale.roadPhotos-1);
  return cards.slice(0,most).sort((a,b)=>a.day-b.day);
}
function Road({s,run}:{s:GameState;run:Run}){
  const cards=useMemo(()=>roadCardsOf(s),[s.day,s.book?.seen.length]);
  const c=concert(s,R)!,go=useGate(),ids=s.members.map(m=>m.id);
  const [open,set]=useState<Card>();
  useBack('note',open?()=>set(undefined):undefined,3);
  const slots=PICK[cards.length]!.map(i=>SLOTS[i]!);
  const scene=open?.scene?tutScene(open.scene):undefined;
  const pos=(k:readonly number[])=>at(k[0]!,k[1]!,k[2]!,k[3]!,{'--r':k[4]!+'deg'});
  return <Screen id="road">
    <Bg place="road"/>
    <i class="fn-shade road"/>
    <Safe>
      <div class="fn-p" style={at(32,20,600)}>
        <h2 class="fn-t h2">{fullTeam(s)?T.road.titleFour:T.road.title}</h2>
        <p class="fn-t soft">{T.road.hint}</p>
        <p class="fn-t soft" data-level>{fill(T.road.level,{n:c.level,무대:T.road.venue[c.venue]})}</p>
      </div>
      {cards.map((k,i)=>{const slot=slots[i]!,next=slots[i+1]??TODAY,vis=Math.min(1,(next[0]-slot[0])/slot[2]);
        return <button type="button" key={k.key} class="fn-p fn-shot" data-road={k.key} style={pos(slot)} onClick={()=>set(k)}>
          <Shot ids={whoIn(ids,k.place)} place={k.place} z={vis*slot[2]/slot[3]*(whoIn(ids,k.place).length>2?.5:.8)} vis={vis*.95}/><span>{k.label}</span></button>})}
      <button type="button" class="fn-p fn-shot is-today" data-road="today" style={pos(TODAY)} onClick={()=>set({key:'today',label:T.road.today,place:'today',day:s.day,note:s.group.name,today:true})}>
        <Shot ids={ids} place="today"/><span>{T.road.today}</span></button>
      <button type="button" class="fn-p fn-cta" style={at(788,408,220,44)} onClick={go(()=>run(x=>toStage(x,R)))}>{T.road.next}</button>
    </Safe>
    {open&&!scene&&<div class="fn-detail" role="dialog" aria-label={open.label}>
      <Bg place={open.place}/>
      <Scene ids={ids} w={480} y={180} step={.25}/>
      <i class="fn-shade last-photo"/>
      <Safe>
        <div class="fn-p" style={at(32,340,700)}>
          <p class="fn-t soft">{dayLabel(open.day)}</p>
          <p class="fn-t h1">{open.label}</p>
          <p class="fn-t soft">{open.note}</p>
        </div>
        <button type="button" class="fn-p fn-ghost" style={at(848,408,160,44)} onClick={()=>set(undefined)}>{T.road.close}</button>
      </Safe>
    </div>}
    {scene&&<TutScene s={s} v={tutView(s,R,scene)} run={()=>{}} replay={()=>set(undefined)} modal/>}
  </Screen>;
}

// ── 마지막 무대: 객석 ───────────────────────────────────
/** 객석에서 보는 무대(남은 멤버 · 아래 멤버 색 빛). 〈한 곡만요〉 객석 장면의 배경으로도 씀. */
export function StageScene({s}:{s:GameState}){
  const ids=s.members.map(m=>m.id);
  return <div class="fn-scenery" aria-hidden="true">
    <Bg place="stage"/>
    <Scene ids={ids} w={460} y={150} step={.222}/>
    <i class="fn-shade stage"/>
    <Glow ids={ids} h={230} a={.44}/>
    <i class="fn-shade floor"/>
  </div>;
}
function Stage({s,run}:{s:GameState;run:Run}){
  const go=useGate();
  useCrowd('big','grad',300);
  return <Screen id="stage">
    <StageScene s={s}/>
    <Safe>
      <p class="fn-p fn-t h2 center" style={at(0,360,1040)}>{T.stage.caption}</p>
      <button type="button" class="fn-p fn-cta" style={at(848,408,160,44)} onClick={go(()=>run(x=>toPhoto(x,R)))}>{T.stage.next}</button>
    </Safe>
  </Screen>;
}

// ── 끝 ① 사진 ──────────────────────────────────────────
const FLASH_MS=320;
function Photo({s,run}:{s:GameState;run:Run}){
  const go=useGate();
  const [flash,set]=useState(false),timer=useRef(0);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const take=(pick:'together'|'shoot')=>go(()=>{
    const done=()=>run(x=>takePhoto(x,R,pick));
    if(still()){done();return}
    set(true);timer.current=window.setTimeout(done,FLASH_MS);
  });
  return <Screen id="photo">
    <Bg place="backstage" cls="fn-blur"/>
    <i class="fn-shade photo"/>
    <Safe>
      <figure class="fn-p fn-print" style={at(52,36,640,404,{'--r':'-2deg'})}><LastShot s={s}/><figcaption>{T.photo.road}</figcaption></figure>
      <h2 class="fn-p fn-t h1" style={at(748,130,170)}>{T.photo.title}</h2>
      <button type="button" class="fn-p fn-cta" data-sfx="shutter" data-photo="together" disabled={flash} style={at(748,276,250,44)} onClick={take('together')}>{T.photo.together}</button>
      <button type="button" class="fn-p fn-ghost" data-sfx="shutter" data-photo="shoot" disabled={flash} style={at(748,340,250,44)} onClick={take('shoot')}>{T.photo.shoot}</button>
    </Safe>
    {flash&&<i class="fn-flash" aria-hidden="true"/>}
  </Screen>;
}

// ── 끝 ② 퇴사 예정일 ────────────────────────────────────
function Leave({s,run}:{s:GameState;run:Run}){
  const go=useGate(),seen=dateSeen(s),bubbles=dateBubbles(s),pick=s.finale?.photo;
  return <Screen id="date">
    <Bg place="road"/>
    <i class="fn-shade date"/>
    <Safe>
      <figure class="fn-p fn-print fn-keep" style={at(44,60,420,300,{'--r':'-4deg'})}><LastShot s={s}/>{pick&&<figcaption>{T.photo.record[pick]}</figcaption>}</figure>
      <h2 class="fn-p fn-t h1" style={at(560,48,440)}>{T.date.title}</h2>
      <div class="fn-p fn-blank" aria-hidden="true" style={at(560,104,440,60)}><i/></div>
      <div class="fn-p fn-note" data-seen={seen} style={at(560,174,440,226)}>
        <p class="fn-t soft">{T.date[seen].join(' ')}</p>
        {bubbles.map(b=><div key={b.id} class="fn-bubble" data-member={b.id}><PxFace id={b.id}/><p>{b.line}</p></div>)}
      </div>
      <p class="fn-p fn-t soft" style={at(44,420,440)}>{T.date.next}</p>
      <button type="button" class="fn-p fn-cta" style={at(560,408,440,44)} onClick={go(()=>run(x=>stayBlank(x,R)))}>{T.date.stay}</button>
    </Safe>
  </Screen>;
}

export function GradFinale({s,run,step}:{s:GameState;run:Run;step:GradStep}){
  useSceneMusic(step==='road'?'grad-road':step==='stage'?'grad-stage':step==='photo'?'grad-photo':step==='date'?'grad-date':null);
  return <>{step==='date'&&<Collection s={s}/>}{step==='road'?<Road key="road" s={s} run={run}/>:step==='stage'?<Stage key="stage" s={s} run={run}/>
    :step==='photo'?<Photo key="photo" s={s} run={run}/>:step==='date'?<Leave key="date" s={s} run={run}/>:null}</>;
}

function Collection({s}:{s:GameState}){
 const [open,set]=useState(false)
 const current=epilogue(s).join('\\n')
 const [history,remember]=useState<string[]>([])
 useEffect(()=>{
  try{
   const key='debut.epilogues.v1'
   const old:unknown=JSON.parse(localStorage.getItem(key)??'[]')
   const all=[current,...(Array.isArray(old)?old.filter(x=>typeof x==='string'&&x!==current):[])].slice(0,24)
   remember(all);localStorage.setItem(key,JSON.stringify(all))
  }catch{remember([current])}
 },[current])
 return <><button type="button" class="life-open" style={{position:'absolute',top:'3%',right:'4%',zIndex:100}} onClick={()=>set(true)}>결말 도감</button>
 {open&&<dialog class="life-box" ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>set(false)}>
 <header><b>이 기기에 남긴 결말</b><button onClick={()=>set(false)}>닫기</button></header>
 {history.map((x,i)=><details key={x} open={!i}><summary>{i?'이전 기록 '+i:'이번 기록'}</summary><p style={{whiteSpace:'pre-line'}}>{x}</p></details>)}
 </dialog>}</>
}
