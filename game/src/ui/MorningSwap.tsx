// 아침 「오늘 일 바꾸기」(DEC-379, DEC-338의 창을 한 장으로): 네 사람이 서고, 아래 세 칸을 누르면 잇는 선과 숫자가 바뀐다.
// 오른쪽 아래 단추를 눌러야 실제로 바뀐다. 규칙은 core/today-swap.ts, 숫자는 「전체 활동」과 같은 previewWeek. 성공 확률은 내지 않는다.
import type {ComponentChildren} from 'preact';
import {useMemo,useState} from 'preact/hooks';
import {R,F} from '../game';
import type {GameState} from '../core/model';
import {draft,type StudioState} from '../core/studio';
import {THEME_TEXT as T} from '../core/week-theme';
import {openPlan,swapOptions,swapToday,trySwap,type SwapOption} from '../core/today-swap';
import {actOf,halfViews} from '../core/week-blocks';
import {bundle,type Half} from '../core/week-grid';
import {previewWeek} from '../core/week-preview';
import {PRACTICE_BG} from './new-art';
import {WeekPick} from './WeekPick';
import {art} from './WeekBlocks';
import {Back,Face,Lines,Man,UI,given,places,say,stander} from './week-lights';
import {dayFacts,memberRow,signed,skillGain,staminaGain,type Delta} from './week-delta';
import type {HalfDetail} from '../core/morning-detail';
import {useBack} from './navigation';
import './morning-swap.css';

type Set=(f:(x:GameState)=>string)=>void;
interface Props{s:GameState;half:Half;set:Set;all:()=>void;close:()=>void;/** 지금 활동의 세부(레슨 받을 사람 · 연습 방법) */detail?:HalfDetail;/** 종목 고르기를 연다 */focus?:()=>void;way?:(id:string)=>void;/** 이 화면 위에 여는 창 */children?:ComponentChildren}

/** 한 칸을 골랐을 때의 편성과 「평소대로 했을 때」 앞뒤 값. 지금 일정은 지금 편성 그대로. */
export function swapPreview(s:GameState,w:StudioState,o:SwapOption,half:Half,who?:string){
  const opts={...(o.whole?{}:{half}),...(who?{who:[who]}:{})};
  const next=o.on&&!who?w:trySwap(s,w,R,o.id,undefined,undefined,opts).next;
  return {next,d:previewWeek(s,next,R,F).blocks[s.day%7]??null};
}
/** 선: 둘이 연습은 두 짝, 넷이 하는 일은 하나, 나머지는 각자(선 없음) */
function linesOf(s:GameState,next:StudioState,id:string,half:Half):string[][]{
  if(id==='duo'){
    const job=halfViews(s,next,R,s.day%7).find(h=>h.half===half)?.job;
    return (job?bundle(job):[]).flatMap(j=>j.duoSync&&j.members[0]!<j.duoSync.with?[[j.members[0]!,j.duoSync.with]]:[]);
  }
  return actOf(id)?.cat===1?[s.members.map(m=>m.id)]:[];
}
/** 칸에 적는 것: 연습은 실력 · 체력(「전체 활동」의 아래 줄과 같음), 나머지는 그 화면 오른쪽 칸과 같은 값 */
function factsOf(id:string,d:Delta){
  if((actOf(id)?.cat??9)<2){
    const st=staminaGain(d),skill=skillGain(d);
    return [{key:'skill',label:UI.skill,value:signed(skill),down:skill<0},...(st?[{key:'stamina',label:UI.stamina,value:signed(st),down:st<0}]:[])];
  }
  return dayFacts(d,5).map(f=>({...f,down:!!f.down}));
}
const lessonLine=(s:GameState,o:SwapOption)=>o.lesson?[given(s,o.lesson.who),o.cost,say(T.lesson,{n:o.lesson.left})].filter(Boolean).join(' · '):o.cost;
const SPANS=['day','am','pm'] as const;

export function SwapPage({s,half,set,all,close,detail:d,focus,way,children}:Props){
  const jobs=JSON.stringify([s.studio?.jobs,s.studio?.detail]);
  const w=useMemo(()=>openPlan(draft(s,R)),[s.day,jobs]);
  const list=useMemo(()=>swapOptions(s,R,half),[s.day,half,jobs]);
  const [chosen,choose]=useState(()=>(list.find(o=>o.on)??list[0])?.id??'');
  const [pupil,setPupil]=useState<string>();
  const [error,setError]=useState('');
  useBack('today',close,3);
  const pick=list.find(o=>o.id===chosen)??list[0];
  const lead=pick?.lesson?.who;
  const who=pick?.id==='lesson'&&pupil&&pupil!==lead?pupil:undefined;
  const views=useMemo(()=>Object.fromEntries(list.map(o=>[o.id,swapPreview(s,w,o,half,o.id===pick?.id?who:undefined)])),[s,w,list,half,pick?.id,who]);
  const view=pick&&views[pick.id];
  const changed=!!pick&&(!pick.on||!!who);
  const groups=pick&&view?linesOf(s,view.next,pick.id,half):[];
  const day='월화수목금'[s.day%7]!;
  const apply=()=>{
    if(!pick||!changed)return close();
    let e='';set(x=>e=swapToday(x,R,pick.id,undefined,undefined,{...(pick.whole?{}:{half}),...(who?{who:[who]}:{})}));
    if(e)setError(e);else close();
  };
  const mine=!!pick?.on&&!who?d:undefined;
  const {rows}=places(s);
  return <section class="arc sw" data-swap-page aria-label={say(T.sheet,{날:day,칸:({ ...UI.half,eve:'저녁' })[half]})+' '+T.swap}>
    <div class="sw-bg" style={{backgroundImage:art(PRACTICE_BG)}} aria-hidden="true"/>
    {rows.map(r=>stander(r.id)?<Man key={r.id} id={r.id} x={r.x} face={110} head={64}/>:<span key={r.id} class="wl-solo" style={{'--x':r.x}}><Face id={r.id}/></span>)}
    <div class="sw-veil" aria-hidden="true"/>
    {groups.length>0&&<div class="sw-lines" data-lines={groups.map(g=>g.join('+')).join(' ')}><Lines s={s} groups={groups} dips={[26,22]}/></div>}
    {rows.map(r=>{
      const m=s.members.find(x=>x.id===r.id)!,x=view?.d,row=x&&memberRow(x,r.id);
      const st=x?Math.round((x.after.members.find(a=>a.id===r.id)?.stamina??0)-(x.before.members.find(a=>a.id===r.id)?.stamina??0)):0;
      return <p key={r.id} class="sw-name" style={{'--x':r.x}} data-member={r.id}><b>{m.name.slice(1)}</b><i class={!row&&st<0?'is-down':''}>{row?`${row.label} ${signed(row.by)}`:st?`${UI.stamina} ${signed(st)}`:'—'}</i></p>;
    })}
    <header class="sw-head">
      <button type="button" class="sw-back" data-close aria-label={T.close} onClick={close}><Back/></button>
      <h2>{day}요일 {T.swap}</h2>
      <p class="sw-span" data-span={pick?.whole?'day':half}>{SPANS.map((x,i)=>{const on=(pick?.whole?'day':half)===x;return <span key={x}>{i>0&&' · '}<span class={on?'is-on':''} aria-current={on?'true':undefined}>{({ ...UI.half,eve:'저녁' })[x]}</span></span>})}</p>
      <span class="sw-space"/>
      {pick?.id==='lesson'&&lead&&<div class="sw-pupils" role="radiogroup" aria-label={pick.name}>{s.members.map(m=><button key={m.id} type="button" role="radio" aria-checked={(who??lead)===m.id} aria-label={given(s,m.id)} data-pupil={m.id}
        onClick={()=>{setPupil(m.id);setError('')}}><Face id={m.id}/></button>)}</div>}
      {!!mine?.ways.length&&<div class="sw-ways" role="radiogroup" aria-label={UI.morning.way}>{mine.ways.map(a=><button key={a.id} type="button" role="radio" aria-checked={mine.way===a.id} data-way={a.id} onClick={()=>{if(mine.way!==a.id)way?.(a.id)}}>{a.label}</button>)}</div>}
      {mine&&(mine.kind==='solo'||mine.kind==='duo'||mine.kind==='lesson')&&<button type="button" class="sw-link" data-focus-open aria-haspopup="dialog" onClick={focus}>{UI.morning.focus} ›</button>}
      <button type="button" class="sw-link" data-swap-all onClick={all}>{T.more} ›</button>
    </header>
    <div class="sw-bottom">
      {list.map(o=>{
        const x=views[o.id]?.d,line=lessonLine(s,o),facts=x?factsOf(o.id,x).filter(f=>!(o.cost&&f.key==='money')):[];
        return <button key={o.id} type="button" class="sw-opt" data-swap={o.kind} data-act={o.id} aria-pressed={pick?.id===o.id} onClick={()=>{choose(o.id);setPupil(undefined);setError('')}}>
          <small>{o.on?T.now:T[o.kind]}{o.whole&&<span> · {T.wholeNote}</span>}</small>
          <b>{o.name}</b>
          <span class="sw-facts">{facts.map(f=><span key={f.key} data-fact={f.key}>{f.label} <i class={f.down?'is-down':''}>{f.value}</i></span>)}</span>
          {line&&<em>{line}</em>}
        </button>;
      })}
      <button type="button" class="sw-go px-btn-main" data-swap-go onClick={apply}>{changed&&pick?say(T.apply,{이름:pick.name}):T.keep}</button>
    </div>
    {error&&<p class="sw-error" role="alert">{error}</p>}
    {children}
  </section>;
}
/** 「전체 활동」: 주간 화면의 활동 고르기를 오늘 칸에 그대로 씀 */
export function SwapAll({s,set,back,care,done=back}:{s:GameState;set:Set;back:()=>void;/** 이 멤버를 챙기기부터 연다 */care?:string;/** 넣은 뒤 갈 곳 */done?:()=>void}){
  const w=useMemo(()=>openPlan(draft(s,R)),[s.day,JSON.stringify(s.studio?.jobs)]);
  useBack('today',back,3);
  const go=(id:string,duo?:Parameters<typeof swapToday>[3],focus?:Parameters<typeof swapToday>[4],opts?:Parameters<typeof swapToday>[5])=>{
    let e='';set(x=>e=swapToday(x,R,id,duo,focus,opts));if(!e)done();return e;
  };
  return <div class="home-a df-week"><WeekPick s={s} w={w} b={s.day%7} back={back} {...(care?{start:5,want:'talk',whom:care}:{})} assign={go} clear={half=>go('free',undefined,undefined,half?{half}:{})}/></div>;
}
