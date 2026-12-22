import type {EndDayItem} from '../core/end-day';
import {Sheet} from './kit';
import './end-day.css';

export function EndDaySheet({items,close,reply,review,finish}:{items:EndDayItem[];close:()=>void;reply:(room:string)=>void;review:(uid:string)=>void;finish:()=>void}){
  return <Sheet class="end-day" label="하루를 마칠까요?" onDismiss={close}>
    <h2>하루를 마칠까요?</h2>
    <ul>{items.map(i=><li key={i.key} data-end={i.kind}>
      <div><b>{i.title}</b><small>{i.note}</small></div>
      {i.action&&<button onClick={()=>{close();(i.action==='답장'?reply:review)(i.target!)}}>{i.action}</button>}
    </li>)}</ul>
    <footer><button onClick={close}>돌아가기</button>
      <button class="end-go" disabled={items.some(i=>i.must)} onClick={()=>{close();finish()}}>하루 마치기</button></footer>
  </Sheet>;
}
