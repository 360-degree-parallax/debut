import {useState} from 'preact/hooks';
import type {GameState} from '../core/model';
import {weekendShelf,type WeekendLine} from '../core/weekend';
import {Sheet} from './kit';
import './weekend-shelf.css';

function Read({lines}:{lines:WeekendLine[]}){
  return <>{lines.map((line,i)=><p key={i}>{line.who&&<b>{line.name??'나'}　</b>}{line.text}</p>)}</>;
}
export function WeekendShelf({s,night=false}:{s:GameState;night?:boolean}){
  const [open,show]=useState(false);
  const items=weekendShelf(s);
  if(!items.length)return null;
  const fresh=night&&items.some(i=>Math.floor(i.day/7)===Math.floor(s.day/7));
  return <>
    <button class={night?'ra-tab':'weekend-box'} onClick={()=>show(true)}>
      {fresh?'새 물건':'보관함'} {items.length}/8</button>
    {open&&<Sheet label="매니저의 방 · 주말 보관함" class="weekend-shelf" onDismiss={()=>show(false)}>
      <header><strong>주말 보관함　{items.length} / 8</strong>
      <button onClick={()=>show(false)} aria-label="보관함 닫기">닫기</button></header>
      {items.map(i=><details key={i.id}>
        <summary><small>{Math.floor(i.day/7)+1}주차 {i.day%7===5?'토':'일'}요일　·　{i.title}</small>
          <strong>{i.item.split('.')[0]}</strong></summary>
        <div><p class="souvenir">{i.item}</p><Read lines={i.lines}/>
        {!!i.again.length&&<><h3>두 번째 만남</h3><Read lines={i.again}/></>}</div>
      </details>)}
    </Sheet>}
  </>;
}
