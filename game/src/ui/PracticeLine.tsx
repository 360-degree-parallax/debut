// 멤버가 고른 연습(T1): 월요일 주간표 머리 줄 바로 아래 한 줄. 고르면 편성기를 그 날 · 그 종목으로 열 뿐, 넣고 확정하는 것은 플레이어다.
// 규칙은 core/member-practice.ts. 이미 넣었거나 이번 주는 그대로 두면 사라진다.
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {PRACTICE_TEXT,carryLine,givenOf,keepWeek,offerLine,type Preset} from '../core/member-practice';
import {FOCUS_LABEL} from '../core/week-blocks';
import {PAIR_TEXT,loadLabel,minePair,pairLine} from '../core/pair-practice';
import {colorOf} from './WeekBlocks';
import {Face} from './week-lights';
import './practice-line.css';

const T=PRACTICE_TEXT.ui,P=PAIR_TEXT.ui;
export function PracticeLine({s,w,run,open}:{s:GameState;w:StudioState;run:(f:(x:GameState)=>void)=>void;open:(to:Preset)=>void}){
  const d=pairLine(s,w,R);
  if(d)return <section class="mp-line is-pair" data-pair-line={d.kind} aria-label={P.label} style={{'--c':colorOf(d.ids[0])}}>
    {d.ids.map(id=><Face key={id} id={id}/>)}<p>{d.kind==='load'?<b>{P.own}</b>:<><b>{d.name}</b>{d.to?FOCUS_LABEL[d.focus]:P.none}</>}</p>
    {d.to&&<div>{d.kind==='load'?<button data-way="load" onClick={()=>open(d.to!)}>{loadLabel(s,d)}</button>
      :<><button data-way="see" onClick={()=>open(d.to!)}>{P.see}</button><button data-way="mine" onClick={()=>run(x=>minePair(x))}>{P.mine}</button></>}</div>}
  </section>;
  const o=offerLine(s,w,R),c=o?null:carryLine(s,w,R);
  if(o)return <section class="mp-line" data-practice={o.who} aria-label={T.label} style={{'--c':colorOf(o.who)}}>
    <Face id={o.who}/><p><b>{givenOf(s,o.who)}</b>{o.text}</p>
    <div>{(['solo','pair'] as const).map(way=>o.ways[way]&&<button key={way} data-way={way} onClick={()=>open(o.ways[way]!)}>{T[way]}</button>)}
      <button data-way="keep" onClick={()=>run(x=>keepWeek(x))}>{T.keep}</button></div>
  </section>;
  return c&&<section class="mp-line is-load" data-practice-load aria-label={T.label}><div><button data-way="load" onClick={()=>open(c.to)}>{c.label}</button></div></section>;
}
