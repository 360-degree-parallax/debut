// 아침 「바꾸기」(DEC-338): 오늘 이 칸에서 되는 것 셋까지(추천 · 다른 방법 · 여유 두기) + 「전체 활동」. 규칙은 core/today-swap.ts.
import {useMemo} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {draft} from '../core/studio';
import {THEME_TEXT as T} from '../core/week-theme';
import {openPlan,swapOptions,swapToday} from '../core/today-swap';
import {actArt,actOf} from '../core/week-blocks';
import type {Half} from '../core/week-grid';
import {Sheet} from './kit';
import {WeekPick} from './WeekPick';
import {art} from './WeekBlocks';
import {Face,UI,given,say} from './week-lights';
import type {HalfDetail} from '../core/morning-detail';
import {useBack} from './navigation';
import './goal-monday.css';

type Set=(f:(x:GameState)=>string)=>void;
const lessonLine=(s:GameState,o:{cost:string;lesson?:{who:string;left:number}})=>o.lesson?[given(s,o.lesson.who),o.cost,say(T.lesson,{n:o.lesson.left})].join(' · '):'';
/** detail = 지금 활동의 세부(레슨 받을 사람 · 연습 방법), focus = 종목 고르기를 연다 */
export function SwapSheet({s,half,set,all,close,detail:d,focus,way}:{s:GameState;half:Half;set:Set;all:()=>void;close:()=>void;detail?:HalfDetail;focus?:()=>void;way?:(id:string)=>void}){
  const list=useMemo(()=>swapOptions(s,R,half),[s.day,half,JSON.stringify(s.studio?.jobs)]);
  const title=say(T.sheet,{날:'월화수목금'[s.day%7]!,칸:UI.half[half]});
  return <Sheet class="sun-sheet md-sheet ms-sheet" label={title+' '+T.swap} onDismiss={close}>
    <header><b>{title}</b><button type="button" data-close onClick={close}>{T.close}</button></header>
    <section class="ms-list">{list.map(o=><button key={o.id} type="button" class="ms-card" data-swap={o.kind} data-act={o.id} aria-pressed={o.on}
      onClick={()=>{if(!o.on)set(x=>swapToday(x,R,o.id,undefined,undefined,o.whole?{}:{half}));close()}}>
      <i aria-hidden="true" style={{backgroundImage:art(actArt(actOf(o.id)!,s,R))}}/>
      <small>{T[o.kind]}</small><b>{o.name}</b><span>{lessonLine(s,o)||[o.whole?T.wholeNote:'',o.cost].filter(Boolean).join(' · ')}</span></button>)}</section>
    <div class="ms-foot">
      {d?.kind==='lesson'&&d.lead&&<div class="md-pupils" role="radiogroup" aria-label={d.name}>{s.members.map(m=><button key={m.id} type="button" role="radio" aria-checked={d.lead===m.id} aria-label={given(s,m.id)} data-pupil={m.id}
        onClick={()=>{if(d.lead!==m.id)set(x=>swapToday(x,R,'lesson',undefined,undefined,{half,who:[m.id]}))}}><Face id={m.id}/></button>)}</div>}
      {!!d?.ways.length&&<div class="md-ways" role="radiogroup" aria-label={UI.morning.way}>{d.ways.map(a=><button key={a.id} type="button" role="radio" aria-checked={d.way===a.id} data-way={a.id} onClick={()=>{if(d.way!==a.id)way?.(a.id)}}>{a.label}</button>)}</div>}
      {d&&(d.kind==='solo'||d.kind==='duo'||d.kind==='lesson')&&<button type="button" class="ms-all" data-focus-open aria-haspopup="dialog" onClick={focus}>{UI.morning.focus}　›</button>}
      <button type="button" class="ms-all" data-swap-all onClick={all}>{T.all}　›</button>
    </div>
  </Sheet>;
}
/** 「전체 활동」: 주간 화면의 활동 고르기를 오늘 칸에 그대로 씀 */
export function SwapAll({s,set,back}:{s:GameState;set:Set;back:()=>void}){
  const w=useMemo(()=>openPlan(draft(s,R)),[s.day,JSON.stringify(s.studio?.jobs)]);
  useBack('today',back,3);
  const go=(id:string,duo?:Parameters<typeof swapToday>[3],focus?:Parameters<typeof swapToday>[4],opts?:Parameters<typeof swapToday>[5])=>{
    let e='';set(x=>e=swapToday(x,R,id,duo,focus,opts));if(!e)back();return e;
  };
  return <div class="home-a df-week"><WeekPick s={s} w={w} b={s.day%7} back={back} assign={go} clear={half=>go('free',undefined,undefined,half?{half}:{})}/></div>;
}
