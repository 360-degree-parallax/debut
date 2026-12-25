// 저녁 반응(DEC-338): 오늘 실제로 끝낸 일에서 나온 말 하나. 내일이 바뀔 때만 단추가 있고, 답하면 그 자리에서 결과를 보여 준다.
import {F,R} from '../game';
import type {GameState} from '../core/model';
import {answerEve,EVE_TEXT,type EveView} from '../core/evening';
import {signed as signedWon} from '../core/settle-fmt';
import {Sheet} from './kit';
import {Face,given} from './week-lights';
import './goal-monday.css';

export const eveChip=(s:GameState,v:EveView)=>v.who?given(s,v.who)+' · '+v.name:v.name;
export function EveTrace({s,v,run,close}:{s:GameState;v:EveView;run:(f:(x:GameState)=>void)=>void;close:()=>void}){
  const place=EVE_TEXT.place[v.place as keyof typeof EVE_TEXT.place]??'';
  const picked=v.pick===undefined?undefined:v.options[v.pick]??v.options.find(o=>o.label);
  return <Sheet class="sun-sheet ev-sheet" label={v.name} onDismiss={close}>
    <header><b>{place}<small>{v.name}</small></b><button type="button" data-close onClick={close}>닫기</button></header>
    <section class="ev-talk">{v.who&&<p class="ev-who"><Face id={v.who}/><b>{given(s,v.who)}</b></p>}
      {v.lines.map(t=><p key={t} class="ev-line">{t}</p>)}
      {picked&&<p class="ev-line is-me">{picked.label}</p>}
      {v.reply&&<p class="ev-line">{v.reply}</p>}
      {v.to&&<p class="ev-to" role="status" data-eve-to>{v.to}</p>}</section>
    {v.pick===undefined&&v.options.length>0&&<section class="ev-picks">{v.options.map(o=>
      <button key={o.act} type="button" data-eve={o.act||'none'} onClick={()=>run(x=>{answerEve(x,R,F,o.act)})}>{o.label}{!!o.cost&&<small>{signedWon(-o.cost)}</small>}</button>)}</section>}
  </Sheet>;
}
