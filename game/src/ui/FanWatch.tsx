// F2 「반응 살피기」: 수첩의 두 줄과 원문. 판정은 core/fan-watch.ts. 월요일 제안(F5)은 화면에서 뺌(DEC-339 정정).
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {compareLine,originals,watchLines} from '../core/fan-watch';
import DATA from '../../data/fan-watch.json';
import {Sheet} from './kit';
import './fan-watch.css';

const T=DATA.ui;
/** 근거 원문: 공개본마다 거리와 그때 보인 댓글 */
export function FanOriginals({s,srcs,close}:{s:GameState;srcs:string[];close:()=>void}){
  const list=originals(s,srcs),diff=compareLine(list);
  return <Sheet class="fw-sheet" label={T.head} onDismiss={close}>
    <header><b>{T.head}</b><button type="button" class="px-btn" onClick={close}>{T.close}</button></header>
    {diff&&<p class="fw-diff">{diff}</p>}
    <div class="fw-cols">{list.map(o=><article key={o.id}>
      <small>{T.day.replace('{n}',String(o.day+1))}　·　{o.label}</small>
      {o.lost&&<p class="fw-lost">{T.lost}</p>}
      <ul>{o.lines.map((l,i)=>{const [who,...rest]=l.split('　');return <li key={i}><b>{who}</b><span>{rest.join('　')}</span></li>})}</ul>
    </article>)}</div>
  </Sheet>;
}

/** 수첩 업무 탭: 근거가 없으면 칸 자체를 그리지 않는다 */
export function FanWatchNotes({s}:{s:GameState}){
  const lines=watchLines(s,R);
  const [open,setOpen]=useState<string[]|null>(null);
  if(!lines.length)return null;
  return <article class="nb-leaf fw-notes" data-leaf="fan-watch">
    <small>{T.head}</small>
    {lines.map(l=><div key={l.id}><span>{l.text}</span><button type="button" class="px-btn" onClick={()=>setOpen(l.srcs)}>{T.open}</button></div>)}
    {open&&<FanOriginals s={s} srcs={open} close={()=>setOpen(null)}/>}
  </article>;
}
