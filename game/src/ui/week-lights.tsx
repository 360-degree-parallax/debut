// DEC-210 「네 명을 불빛으로 잇기」의 공용 조각: 네 명이 선 그림 · 얼굴 아래 이름표 · 불빛 선.
// 좌표는 승인 그림(993×459) 기준. --u = 그 그림의 1px (week-duo.css).
import { memberBg, standing } from './member-art';
import {dress} from './wear';
import {PRACTICE_BG} from './new-art';
import type {ComponentChildren} from 'preact';
import type {GameState} from '../core/model';
import {art,colorOf} from './WeekBlocks';
import {PxCells,PxFace,bayer} from './pixel';
import {portraitUrl} from './Face';
/** 컨디션 칸을 산호색으로 보이는 체력(시안 DEC-305). 보이기만 함 */
const LOW_SHOW=40;
import {render} from '../text/josa';
import DUO from '../../data/duo-practice.json';

export const UI=DUO.ui;
export const say=(t:string,v:Record<string,string|number>)=>render(t,Object.fromEntries(Object.entries(v).map(([k,x])=>[k,String(x)])))??'';
/** 그림 속 네 명의 서는 순서와 가로 위치 */
const ART_ORDER=['T01','T02','T03','T20'],ART_X=[160,396,612,832];
export const given=(s:GameState,id:string)=>s.members.find(m=>m.id===id)?.name.slice(1)??'';
/** SD 얼굴 칸(DEC-305). size = 칸 한 변(CSS 길이) */
export const Face=({id,size}:{id:string;size?:string})=><span class="wl-face" style={size?{'--s':size}:undefined}><PxFace id={id}/></span>;

/** DEC-266 새 그림: 네 얼굴을 같은 크기(머리 위~턱)로, 이름표 위에. 다른 옷은 지금 그 옷 그림. */
const FACE=116,HEAD=64;
const stander=(id:string)=>standing(dress('roster/pixel/vn-1221/'+id+'.png'),'week');
function Man({id,x}:{id:string;x:number}){
  const p=stander(id)!,k=FACE/(p.g.chin-p.g.top);
  return <img class={'wl-man'+(p.fresh?'':' old')} data-man={id} src={portraitUrl(p.src)} alt="" aria-hidden="true" draggable={false}
    style={{'--x':x,top:`calc(${(HEAD-p.g.top*k).toFixed(1)} * var(--u))`,height:`calc(${(p.g.h*k).toFixed(1)} * var(--u))`,transform:`translateX(-${(p.g.cx/p.g.w*100).toFixed(2)}%)`}}/>;
}

/** 얼굴마다 가로 위치. 처음 네 명이 그대로면 그림에 맞추고, 아니면 고르게 세움. */
export function places(s:GameState){
  const ids=s.members.map(m=>m.id);
  const painted=ids.length===4&&ART_ORDER.every(id=>ids.includes(id));
  const order=painted?ART_ORDER:ids;
  return {painted,rows:order.map((id,i)=>({id,x:painted?ART_X[i]!:993/(order.length+1)*(i+1)}))};
}
export interface Tag{sub:ComponentChildren;tone?:'on'|'low';picked?:boolean}
export function Stage({s,tags,onFace,cells,children}:{s:GameState;tags:Record<string,Tag>;onFace?:(id:string)=>void;/** 이름표에 컨디션 칸(일주일 보기) */cells?:boolean;children?:ComponentChildren}){
  const {painted,rows}=places(s);
  // 새 그림이 한 명이라도 있으면 단체 그림 대신 연습실 + 한 명씩 세움
  const apart=rows.some(r=>stander(r.id)?.fresh),stood=(id:string)=>apart&&!!stander(id);
  return <div class={'wl-stage'+(apart?' is-apart':'')}>
    {apart?<div class="wl-room" style={{backgroundImage:art(PRACTICE_BG)}} aria-hidden="true"/>
      :painted&&<div class="wl-art" style={{backgroundImage:art('art/story/w1-10-vn.webp')}} aria-hidden="true"/>}
    <div class="wl-veil" aria-hidden="true"/>
    {apart&&<>{rows.map(r=>stood(r.id)&&<Man key={r.id} id={r.id} x={r.x}/>)}<div class="wl-floor" aria-hidden="true"/></>}
    {(apart||!painted)&&rows.map(r=>!stood(r.id)&&<span key={r.id} class="wl-solo" style={{'--x':r.x}}><Face id={r.id}/></span>)}
    {children}
    {rows.map(r=>{const m=s.members.find(x=>x.id===r.id)!,t=tags[r.id],p=Math.round(m.state.stamina);
      const body=<><PxFace id={r.id} on={t?.picked}/><span class="wl-txt"><b>{m.name.slice(1)}</b><i class="wl-num">{p}</i><small>{t?.sub}</small>{cells&&<PxCells v={p/100} n={10} w={4} h={3} low={p<LOW_SHOW} color={colorOf(r.id)}/>}</span></>;
      const cls='wl-tag'+(cells?' has-cells':'')+(p<LOW_SHOW?' is-tired':'')+(t?.tone?' is-'+t.tone:'')+(t?.picked?' is-picked':'');
      const style={'--x':r.x,'--c':colorOf(r.id)};
      return onFace?<button key={r.id} class={cls} style={style} data-member={r.id} aria-pressed={!!t?.picked} aria-label={m.name} onClick={()=>onFace(r.id)}>{body}</button>
        :<div key={r.id} class={cls} style={style} data-member={r.id}>{body}</div>;})}
    {onFace&&(painted||apart)&&rows.map(r=><button key={r.id} class="wl-hit" style={{'--x':r.x}} tabIndex={-1} aria-hidden="true" onClick={()=>onFace(r.id)}/>)}
  </div>;
}
/** 짝(또는 네 명)을 잇는 점 불빛. 넓은 선이 아래로 더 내려가 겹치지 않음. 두 멤버 색이 점으로 섞임. 이어질 때 0.3초(움직임 줄이기는 바로). */
const CELL=4,DEEP=18;
export function Lines({s,groups}:{s:GameState;groups:string[][]}){
  const {rows}=places(s),x=(id:string)=>rows.find(r=>r.id===id)?.x??0;
  const spans=groups.map(g=>{const xs=g.map(x).sort((a,b)=>a-b);return {g,xs,w:xs[xs.length-1]!-xs[0]!}});
  const sorted=[...spans].sort((a,b)=>b.w-a.w||a.xs[0]!-b.xs[0]!);
  return <>{spans.map(line=>{
    const deep=sorted.indexOf(line)===0,dip=deep?48:20,{xs}=line;
    const ids=[...line.g].sort((a,b)=>x(a)-x(b));
    const ink:string[]=[],dots:Record<string,string>={};
    xs.slice(1).forEach((to,i)=>{
      const from=xs[i]!,a=Math.round(from/CELL),b=Math.round(to/CELL);
      for(let c=a;c<=b;c++){
        const t=(c-a)/Math.max(1,b-a),y=Math.round(4*dip*t*(1-t)/CELL);
        const whole=xs.length>2?(c*CELL-xs[0]!)/line.w:t;
        ink.push(`M${c} ${y-1}h1v4h-1z`);
        const k=whole*(ids.length-1),at=Math.min(ids.length-2,Math.floor(k)),color=colorOf(ids[(k-at)>bayer(c,0)?at+1:at]!);
        dots[color]=(dots[color]??'')+`M${c} ${y}h1v2h-1z`;
      }
    });
    return <svg key={ids.join('-')} class="wl-line" viewBox={`0 -2 ${Math.round(993/CELL)} ${DEEP+4}`} preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
      <path d={ink.join('')} fill="#0d0819"/>{Object.entries(dots).map(([c,d])=><path key={c} d={d} fill={c}/>)}
    </svg>})}
    {groups.flat().map(id=><i key={id} class="wl-dot" style={{'--x':x(id),'--c':colorOf(id)}} aria-hidden="true"/>)}
  </>;
}

/** 승인 시안의 선 화살표(뒤로) */
export const Back=()=><svg class="wl-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>;
