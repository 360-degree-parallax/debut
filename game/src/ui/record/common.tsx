// DEC-225 팀 기록: 화면들이 함께 쓰는 것. 자리 값은 확정 시안(993×459)의 좌표를 그대로 옮긴다.
import type {ComponentChildren} from 'preact';
import TEXT from '../../../data/team-record.json';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {litHeight,percent,type Poster} from '../../core/team-record';
import {memberColor} from '../vn-logic';
import {portraitUrl} from '../Face';

export const T=TEXT;
type Css=Record<string,string|number>;
export const fill=(text:string,vars:Record<string,string|number>)=>text.replace(/\{([^}]+)\}/g,(_,k)=>String(vars[k]??''));
export const num=(n:number)=>n.toLocaleString('ko-KR',{maximumFractionDigits:1});
export const signed=(n:number)=>(n>0?'+':'')+num(n);
export const given=(name:string)=>name.length===3?name.slice(1):name;
export type Run=(fn:(s:GameState)=>void)=>void;
export const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
export const nameOf=(s:GameState,id:string)=>given(s.members.find(m=>m.id===id)?.name??'');
export const color=(id:string)=>memberColor(id)?.bg??'#9B7BF0';
export const img=(path:string,pos='50% 50%'):string=>`url("${portraitUrl(path)}") ${pos}/cover no-repeat`;
/** 시안 좌표 → 화면 자리 */
export function at(x:number,y:number,w?:number,h?:number):Css{
  return {left:`calc(var(--x)*${x})`,top:`calc(var(--y)*${y})`,...(w!=null?{width:`calc(var(--x)*${w})`}:{}),...(h!=null?{height:`calc(var(--y)*${h})`}:{})};
}

export function Back({back,title}:{back:()=>void;title?:string}){
  return <div class="tr-top">
    <button type="button" class="tr-back" aria-label="돌아가기" onClick={back}>‹</button>
    {title&&<h2>{title}</h2>}
  </div>;
}

/** 색이 아래부터 차는 그림. line: 0~1 높이, last: 지난주 높이, rise: 예상 높이(미리 보기) */
export function Fill({p,rise,children}:{p:Poster;rise?:number|null;children?:ComponentChildren}){
  const lit=litHeight(p.ratio,R),last=p.lastRatio==null?null:litHeight(p.lastRatio,R);
  const next=rise==null?null:litHeight(rise,R);
  const bg=img(p.art,p.pos),c=color(p.id);
  const style={'--c':c,'--cut':(1-lit)*100+'%','--from':(1-(last??lit))*100+'%'} as Css;
  return <span class="tr-fill" style={style}>
    <i class="tr-fill-base" style={{background:bg}}/><i class="tr-fill-tint"/>
    <i class="tr-fill-color" style={{background:bg}}/>
    <i class="tr-fill-glow"/><i class="tr-fill-line"/>
    {last!=null&&<i class="tr-fill-last" style={{top:(1-last)*100+'%'}}/>}
    {next!=null&&next>lit&&<><i class="tr-fill-rise" style={{top:(1-next)*100+'%',height:(next-lit)*100+'%'}}/></>}
    <i class="tr-fill-scrim"/>
    {children}
  </span>;
}
export const pct=(v:number)=>percent(v)+'%';

export function FaceDot({id,label,size}:{id:string;label?:string;size:number}){
  return <span class="tr-face" style={{'--c':color(id),'--s':size} as Css} aria-label={label}>
    <img src={portraitUrl('roster/pixel/portrait/'+id+'.webp')} alt="" draggable={false}/>
  </span>;
}
