// F2 · F5 「반응 살피기」: 수첩의 두 줄과 원문, 월요일 제안 한 줄. 판정은 core/fan-watch.ts · core/fan-plan.ts.
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import type {StudioState} from '../core/studio';
import {answerOffer,mondayOffer,type FanMove} from '../core/fan-plan';
import {won} from '../core/ledger';
import {BLOCKS} from '../core/week-blocks';
import {compareLine,originals,readOriginals,watchLines} from '../core/fan-watch';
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
export function FanWatchNotes({s,run}:{s:GameState;run?:(f:(x:GameState)=>unknown)=>void}){
  const lines=watchLines(s,R);
  const [open,setOpen]=useState<string[]|null>(null);
  if(!lines.length)return null;
  return <article class="nb-leaf fw-notes" data-leaf="fan-watch">
    <small>{T.head}</small>
    {lines.map(l=><div key={l.id}><span>{l.text}</span><button type="button" class="px-btn" onClick={()=>{setOpen(l.srcs);run?.(readOriginals)}}>{T.open}</button></div>)}
    {open&&<FanOriginals s={s} srcs={open} close={()=>setOpen(null)}/>}
  </article>;
}

const when=(m:FanMove)=>T.when.replace('{날}',BLOCKS[m.day]!.label.replace(/요일$/,'')).replace('{칸}',m.half?T[m.half]:T.whole);

/** 월요일 주간표의 제안 한 줄. 단추는 미리보기만 열고, 확정 · 비용은 기존 주간 일정 조작.
    head = 요일 고르기 화면: 멤버 · 요일 카드를 가리지 않게 머리 줄에 한 줄만 두고, 누르면 세 답이 열림.
    둘이 연습은 그 화면에서만 넣고 고칠 수 있어 「순서 바꿔 보기」도 head일 때만 */
export function FanWatchMonday({s,w,run,head}:{s:GameState;w:StudioState;run:(f:(x:GameState)=>void)=>void;head?:boolean}){
  const [open,setOpen]=useState<'front'|'swap'|null>(null),[list,setList]=useState(false),[source,setSource]=useState(false),[error,setError]=useState('');
  const offer=mondayOffer(s,w,R);
  const swap=head?offer?.swap:null;
  if(!offer||!offer.front&&!swap)return null;
  const answer=(a:'front'|'swap'|'keep')=>{let e='';run(x=>{e=answerOffer(x,R,a)});setError(e);if(!e){setOpen(null);setList(false)}};
  const move=open?offer[open]:null;
  const src=<button type="button" class="fw-src" onClick={()=>{setSource(true);run(readOriginals)}}>{T.open}</button>;
  const picks=<div class="fw-picks">
    {offer.front&&<button type="button" class="px-btn" onClick={()=>setOpen('front')}>{offer.frontLabel}</button>}
    {swap&&<button type="button" class="px-btn" onClick={()=>setOpen('swap')}>{T.swap}</button>}
    <button type="button" class="px-btn" onClick={()=>answer('keep')}>{T.keep}</button>
  </div>;
  return <>
    {head?<button type="button" class="fw-chip" onClick={()=>setList(true)}>{offer.text}　›</button>
      :<div class="fw-monday" role="group" aria-label={T.head}><p><span>{offer.text}</span>{src}</p>{picks}</div>}
    {list&&!open&&!source&&<Sheet class="fw-sheet" label={T.head} onDismiss={()=>setList(false)}>
      <header><b>{T.head}</b><button type="button" class="px-btn" onClick={()=>setList(false)}>{T.close}</button></header>
      <p class="fw-offer"><span>{offer.text}</span>{src}</p>
      {error&&<p class="fw-error" role="alert">{error}</p>}
      {picks}
    </Sheet>}
    {source&&<FanOriginals s={s} srcs={offer.srcs} close={()=>setSource(false)}/>}
    {move&&<Sheet class="fw-sheet" label={T.preview} onDismiss={()=>setOpen(null)}>
      <header><b>{T.preview}　·　{when(move)}</b><button type="button" class="px-btn" onClick={()=>setOpen(null)}>{T.close}</button></header>
      {open==='swap'&&<p class="fw-diff">{T.duoNote}</p>}
      <ul class="fw-rows">{move.rows.map(r=><li key={r.who}><b>{r.who}</b><span>{r.what}</span></li>)}</ul>
      <p class="fw-meta">{T.now}　{move.before}　·　{T.cost}　{won(Math.round(move.cost))}</p>
      {error&&<p class="fw-error" role="alert">{error}</p>}
      <footer><small>{T.note}</small><button type="button" class="px-btn-main" onClick={()=>answer(open!)}>{T.put}</button></footer>
    </Sheet>}
  </>;
}
