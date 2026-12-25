// 멤버가 고른 연습(T1): 월요일 주간표 머리 줄 바로 아래 한 줄. 고르면 편성기를 그 날 · 그 종목으로 열 뿐, 넣고 확정하는 것은 플레이어다.
// 규칙은 core/member-practice.ts. 이미 넣었거나 이번 주는 그대로 두면 사라진다.
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {PRACTICE_TEXT,carryLine,givenOf,keepWeek,offerLine,type Preset} from '../core/member-practice';
import {colorOf} from './WeekBlocks';
import {Face} from './week-lights';
import './practice-line.css';

const T=PRACTICE_TEXT.ui;
export function PracticeLine({s,w,run,open}:{s:GameState;w:StudioState;run:(f:(x:GameState)=>void)=>void;open:(to:Preset)=>void}){
  const o=offerLine(s,w,R),c=o?null:carryLine(s,w,R);
  if(o)return <section class="mp-line" data-practice={o.who} aria-label={T.label} style={{'--c':colorOf(o.who)}}>
    <Face id={o.who}/><p><b>{givenOf(s,o.who)}</b>{o.text}</p>
    <div>{(['solo','pair'] as const).map(way=>o.ways[way]&&<button key={way} data-way={way} onClick={()=>open(o.ways[way]!)}>{T[way]}</button>)}
      <button data-way="keep" onClick={()=>run(x=>keepWeek(x))}>{T.keep}</button></div>
  </section>;
  return c&&<section class="mp-line is-load" data-practice-load aria-label={T.label}><div><button data-way="load" onClick={()=>open(c.to)}>{c.label}</button></div></section>;
}
