// 평가 준비도 원(시안 2안 「원과 반 단계」). 지금 = 보라, 이번 주에 늘 몫 = 민트. 늘 몫이 없는 자리(HOME)는 지금 값이 민트.
// 값은 core/readiness.ts, 글은 week-themes.json ui.ready. 표시만 하고 누르지 않는다.
import {R} from '../game';
import type {GameState} from '../core/model';
import {readiness} from '../core/readiness';
import type {GateId} from '../core/month-exam';
import {THEME_TEXT as T} from '../core/week-theme';
import './ready-ring.css';

/** 평가 이름: 월말 평가 · 데뷔 평가 */
export const evalName=(kind:'month'|'debut')=>T.ready[kind];
/** 평가 조건 이름(DEC-415): 개인 기본기 · 라이브 · 호흡 · 무대 · 체력 */
export const gateName=(id:GateId)=>T.ready.gates[id];

const num=(t:string,n:number)=>t.replace('{n}',String(n));
/** 「평가 준비도 42%」(화면 읽기) · 「준비 42%」(좁은 자리) */
export const readyAria=(n:number)=>num(T.ready.aria,n),readyShort=(n:number)=>num(T.ready.short,n);

/** next가 있으면 now(보라) 위로 늘 몫(민트). text = 가운데 큰 글, sub = 그 아래 작은 글 */
export function ReadyRing({now,next,size,width,text,sub,label,font=12,cls=''}:{now:number;next?:number;size:number;width:number;text:string;sub?:string;label:string;font?:number;cls?:string}){
  const r=(size-width)/2,c=size/2;
  const arc=(v:number,part:string)=>v>0?<circle class={part} cx={c} cy={c} r={r} stroke-width={width} pathLength="100" stroke-dasharray={Math.min(100,v)+' 100'} transform={`rotate(-90 ${c} ${c})`}/>:null;
  return <svg class={'ready-ring '+cls} data-ready={next??now} width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
    <circle class="track" cx={c} cy={c} r={r} stroke-width={width}/>
    {next===undefined?arc(now,'gain'):<>{arc(next,'gain')}{arc(Math.min(now,next),'base')}</>}
    <text class="big" x={c} y={sub?c-2:c+font*.36} font-size={font}>{text}</text>
    {sub&&<text class="sub" x={c} y={c+15} font-size="12">{sub}</text>}
  </svg>;
}

/** HOME 윗줄 한 줄: 작은 원 + 「평가 42%」. 평가가 없으면 아무것도 없다. 이름과 남은 날은 화면 읽기 글에만 */
export function ReadyBadge({s}:{s:GameState}){
  const v=readiness(s,R);
  if(!v)return null;
  const label=evalName(v.kind)+' '+num(T.ready.left,v.left)+', '+readyAria(v.percent);
  return <div class="ready-badge" data-ready-badge role="img" aria-label={label}>
    <svg class="ready-ring" data-ready={v.percent} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle class="track" cx="8" cy="8" r="6.5" stroke-width="3"/>
      {v.percent>0&&<circle class="gain" cx="8" cy="8" r="6.5" stroke-width="3" pathLength="100" stroke-dasharray={v.percent+' 100'} transform="rotate(-90 8 8)"/>}
    </svg>
    <span aria-hidden="true">{T.ready.line} <b>{v.percent}%</b></span>
  </div>;
}
