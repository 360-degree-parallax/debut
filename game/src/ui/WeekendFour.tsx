// 네 사람이 따로 보내는 주말 화면(주말 1안 「네 칸」). 일요일 밤에 넷이 주말을 어떻게 보냈는지 한 번 본다.
// 무엇을 하는지 · 효과는 core/life/weekend-own.ts, 글은 data/weekend-own.json. 여기는 그리기만.
import {useRef} from 'preact/hooks';
import type {GameState} from '../core/model';
import {fourOf,fourView,weekendUi as T,wishLine,type OwnView} from '../core/life/weekend-own';
import {cssUrl} from './Face';
import {scenePos} from './scene-focus';
import {useScenePause} from './ScenePause';
import {useBox} from './use-box';
import {play} from './sfx';

/** 칸 사이 기울기(위아래로 어긋나는 px) */
const SLANT=34;
const call=(name:string)=>name.slice(1);

/** 멤버에게 바뀐 값. 둘 사이의 숨은 값은 숫자 대신 말로 */
function gained(v:OwnView){
  const g=v.got??{};
  return [...(['stamina','mental','motivation'] as const).flatMap(k=>g[k]?[T[k]+' '+(g[k]!>0?'+':'−')+Math.abs(g[k]!)]:[]),...(v.with?[T.closer]:[])];
}

export function WeekendFour({s,onMonday}:{s:GameState;onMonday:()=>void}){
  const root=useRef<HTMLDivElement>(null),{ref,box}=useBox<HTMLDivElement>();
  const four=fourOf(s)!,rows=fourView(s),sel=rows.find(v=>v.joined);
  const hold=useScenePause(root,{title:T.sun});
  // 마주친 멤버의 칸을 넓게. 값 = 화면 너비에 대한 %
  const wide=sel?39:25,rest=sel?(100-wide)/3:25,widths=rows.map(v=>v===sel?wide:rest);
  const start=widths.map((_,i)=>widths.slice(0,i).reduce((a,b)=>a+b,0));
  const W=box?.w??844,H=box?.h??390;
  return <div ref={root} class="wf4 done" data-weekend="four-night" style={hold.style} role="region" aria-label={T.sun}>
    <div ref={ref} class="wf4-stage">
      {rows.map((v,i)=>{
        const first=i===0,last=i===rows.length-1,x=start[i]!,w=widths[i]!;
        const left=first?0:SLANT/2,right=last?0:SLANT/2;
        // 둘이 보낸 시간은 그림 한 장이 나란한 두 칸에 걸친다
        const duo=!!v.with,lead=duo&&rows[i+1]?.id===v.with,a=duo&&!lead?i-1:i,span=duo?widths[a]!+widths[a+1]!:w;
        const dl=a===0?0:SLANT/2,dr=(duo?a+1:i)===rows.length-1?0:SLANT/2,dw=W*span/100+dl+dr;
        const art='art/day/'+v.art+'.webp';
        const clip=`polygon(${first?0:SLANT}px 0,calc(100% - ${last?0:1.5}px) 0,calc(100% - ${last?0:SLANT+1.5}px) 100%,0 100%)`;
        const lines=[...(v.joined?(four.rel??[]).map(k=>T[k]):[]),...gained(v)];
        return <div key={v.id} class={'wf4-panel'+(v===sel?' on':'')} style={{left:`calc(${x}% - ${left}px)`,width:`calc(${w}% + ${left+right}px)`,clipPath:clip}} data-member={v.id}>
          <i class="wf4-art" style={{width:dw+'px',left:(duo&&!lead?left-dl-W*widths[a]!/100:0)+'px',backgroundImage:cssUrl(art),backgroundPosition:scenePos(art,dw/H)}}/>
          <span class="wf4-text" style={{left:(first?0:SLANT/2)+'px',right:(last?0:SLANT)+'px'}}>
            <small>{v.joined?T.with:v.place}</small>
            <b>{call(v.name)}</b>
            <span>{v.out}</span>
            {lines.length>0&&<strong>{lines.join(' · ')}</strong>}
          </span></div>;
      })}
      <div class="wf4-top"><h2>{T.sun}</h2>
        {wishLine(s)&&<p><span><b>{T.next}</b> {wishLine(s)}</span></p>}</div>
      <button class="wf4-menu" aria-label="메뉴" onClick={hold.ask}><i/><i/><i/></button>
      <button class="wf4-go px-btn-main wf4-monday wkr-go" onClick={()=>{play('tap');onMonday()}}>{T.monday}</button>
    </div>
    {hold.dialog}{hold.panel}
  </div>;
}
