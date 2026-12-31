import { useState, useRef, useLayoutEffect } from 'preact/hooks';
import type { GameState } from '../core/model';
import {allScripts,groups,libraryFor,readSeries,reportLabel,seriesLines,type Episode} from '../core/series';
import {lineAuthor} from '../core/pulseStories';
import {Sheet} from './kit';
import {portraitUrl} from './Face';
import {SCENE_H,SCENE_W,seriesArt} from './scene-focus';
import './series.css';

type Run=(f:(s:GameState)=>unknown)=>void;
type Props={s:GameState;run:Run;channel?:string};
export const reviewEvent='debut:series-review';
/** 팬 이야기(F)에 적힌 옛 계정 이름을 지금 이름으로 */
const speakerName=(s:GameState|undefined,e:Episode,who:string)=>{
  if(!s||e.id[0]!=='F')return who;
  return lineAuthor(s,who+'　')?.nick??who;
};
export function SeriesDoor({s,run,channel}:Props){
  const [show,set]=useState(false);
  const list=libraryFor(s).filter(x=>!channel||x.id.startsWith(channel));
  if(!list.length)return null;
  const count=list.filter(x=>!s.series?.[x.id]?.done).length;
  return <>
    <button type="button" class={'sr-door sr-'+(channel??'book')} onClick={()=>set(true)}>
      {channel==='L'?'개인 대화':channel==='F'?'팬 이야기':'활동과 일상'}{count?' · '+count:''} ›
    </button>
    {show&&<Reader list={list} s={s} run={run} close={()=>set(false)}/>}
  </>;
}
/** 사진 벽(DEC-249)에서 고른 이야기 하나를 바로 읽는다 */
export function StoryReader({s,run,id,close}:{s:GameState;run:Run;id:string;close:()=>void}){
  // 다 읽으면 새 글 목록에서 빠질 수 있어 처음 열 때의 원고를 그대로 둔다
  const [list]=useState(()=>libraryFor(s).filter(x=>x.id===id));
  return list.length?<Reader list={list} s={s} run={run} close={close} open={id}/>:null;
}
export function ReviewLibrary({pick,close}:{pick:(label:string)=>void;close:()=>void}){
  return <Reader list={allScripts} pick={pick} close={close}/>;
}
function Reader({list,s,run,pick,close,open}:{open?:string;list:Episode[];s?:GameState;run?:Run;pick?:(label:string)=>void;close:()=>void}){
  const [query,search]=useState(''),[filter,group]=useState(''),[id,select]=useState(open??'');
  const [choice,choose]=useState<number>(),[line,mark]=useState<number>();
  const page=useRef<HTMLDivElement>(null);
  const e=list.find(x=>x.id===id),saved=s?.series?.[id];
  const answer=saved?.choice??choice;
  const lines=e?seriesLines(e,answer):[];
  const visible=list.filter(x=>(!filter||x.id[0]===filter)&&(!query.trim()||
    [x.id,x.title,x.gate,...x.lines.flat(),...x.end.flat(),...x.options.flatMap(o=>[o.label,...o.lines.flat()])].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
  useLayoutEffect(()=>{if(page.current)page.current.scrollTop=0;mark(undefined)},[id]);
  const back=()=>{if(open){close();return}select('');choose(undefined);mark(undefined)};
  const [failed,fail]=useState('');
  const art=e&&seriesArt(e.id),shown=art&&art!==failed?art:undefined;
  const finished=!!e&&(!e.options.length||answer!==undefined);
  function request(){
    if(!e)return;
    const label=reportLabel(e,answer,line);
    if(pick)pick(label);
    else window.dispatchEvent(new CustomEvent(reviewEvent,{detail:label}));
  }
  return <Sheet class={'sr-sheet'+(shown?' sr-has-art':'')} label={pick?'콘텐츠 검수':'이야기'} onDismiss={e?back:close}>
    <header><button type="button" onClick={e?back:close}>{e&&!open?'‹ 목록':'닫기'}</button>
      <strong>{e?e.title:pick?'콘텐츠 검수 · '+list.length:'이야기'}</strong>
      {e?<button type="button" onClick={request}>검수 요청</button>:<span>{visible.length}편</span>}</header>
    {!e?<><div class="sr-search">
      <select aria-label="콘텐츠 종류" value={filter} onChange={ev=>group(ev.currentTarget.value)}>
        <option value="">전체</option>{Object.entries(groups).filter(([k])=>list.some(x=>x.id.startsWith(k))).map(([k,label])=><option key={k} value={k}>{label}</option>)}
      </select>
      <input aria-label="원고 검색" placeholder={pick?'제목 · 인물 · 문장 · ID':'제목 · 인물 · 문장'} type="search" value={query} onInput={ev=>search(ev.currentTarget.value)}/>
    </div>
    <div class="sr-items">{pick&&<p>미공개 분기를 포함한 미리보기예요. 플레이 기록은 바뀌지 않아요.</p>}
      {!visible.length&&<p>조건에 맞는 이야기가 없어요.</p>}
      {visible.map(x=><button key={x.id} type="button" onClick={()=>select(x.id)}>
        <small>{pick?x.id:groups[x.id[0]!]}</small><b>{x.title}</b><span>{s?.series?.[x.id]?.done?'읽음':pick?'›':'새 글'}</span>
      </button>)}</div></>:<>
      {shown&&<img class="sr-art" src={portraitUrl(shown)} alt="" width={SCENE_W} height={SCENE_H} onError={()=>fail(shown)}/>}
      <div class={'sr-lines sr-kind-'+e.id[0]} ref={page}>
        <small>{pick?e.id+' · '+e.gate:groups[e.id[0]!]} · 문장을 누르면 검수할 줄을 지정해요.</small>
        {lines.map(([speaker,text],i)=><button type="button" class={'sr-line '+(speaker==='나'?'sr-me':speaker?'sr-said':'sr-narr')} key={i}
          onClick={()=>mark(line===i+1?undefined:i+1)} aria-pressed={line===i+1}>
          {speaker&&<b>{speakerName(s,e,speaker)} </b>}{text}
        </button>)}
        {e.options.length>0&&(!saved?.done||pick)&&<div class="sr-options">
          {e.options.map((o,i)=><button key={i} type="button" aria-pressed={answer===i} onClick={()=>{
            choose(i);mark(undefined);
            if(!pick)run?.(state=>readSeries(state,id,i));
            requestAnimationFrame(()=>page.current?.querySelectorAll('.sr-line')[e.lines.length]?.scrollIntoView({block:'start'}));
          }}>{i+1}. {o.label}</button>)}
        </div>}
        {finished&&!pick&&<button type="button" class="sr-finish" onClick={()=>{
          if(!saved?.done)run?.(state=>readSeries(state,id,answer));back();
        }}>{saved?.done?(open?'닫기':'목록으로'):'읽기 완료'}</button>}
      </div>
      {line!=null&&<button type="button" class="sr-target" onClick={request}>{line}행 검수 요청 ›</button>}
    </>}
  </Sheet>;
}
