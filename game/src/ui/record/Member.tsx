// PC2x 한 명: 왼쪽 포스터, 가운데 이번 주에 칠한 날의 사진 줄, 오른쪽 다음 단계.
import {skillDetail} from '../practice-result';
import { Grade } from '../pixel';
import type {GameState} from '../../core/model';
import {R,F} from '../../game';
import {posters,weekPaint,nextStep,dayTalk,moreOptions,WEEKDAY,type PaintDay} from '../../core/team-record';
import {T,at,fill,num,signed,pct,given,img,color,Back,Fill,FaceDot} from './common';

const TOP=112,BOTTOM=388,GAP=8;
/** 사진 줄 자리: 가장 많이 칠한 날이 크다(시안 52 : 96) */
function places(rows:PaintDay[],big:number){
  const n=rows.length;
  if(!n)return [];
  const small=Math.min(52,(BOTTOM-TOP-GAP*(n-1))/(n-1+(big>=0?1.85:1)));
  let y=TOP;
  return rows.map((r,i)=>{const h=i===big?Math.min(96,small*1.85):small,row={day:r,y,h,big:i===big};y+=h+GAP;return row});
}
export function Member({s,id,back,pick,openDay,openMore,openWeek,openTeam}:{s:GameState;id:string;back:()=>void;pick:(id:string)=>void;openDay:(day:number)=>void;openMore:()=>void;openWeek:()=>void;openTeam:()=>void}){
  const all=posters(s,R),p=all.find(x=>x.id===id)??all[0]!;
  const painted=weekPaint(s,R).slice(-5).reverse();
  const gain=(d:PaintDay)=>d.gains[p.id]??0;
  const top=painted.reduce((best,d,i)=>gain(d)>0&&(best<0||gain(d)>gain(painted[best]!))?i:best,-1);
  const rows=places(painted,top);
  const main=painted[top]??painted[0];
  const step=nextStep(s,R,p.id),more=moreOptions(s,R,F,p.id);
  const best=Math.max(0,...(more?.cards.map(c=>c.gain)??[]));
  const wd=(day:number)=>WEEKDAY[day%7]!;
  // 왼쪽 포스터 옆의 띠: 지난주 선 → 지금 선 사이를 날마다 칠한 만큼 나눔(최근 날이 위)
  const lit=Math.max(R.teamRecord.floor,p.ratio),from=p.lastRatio==null?lit:Math.max(R.teamRecord.floor,p.lastRatio);
  const up=rows.filter(r=>gain(r.day)>0),total=up.reduce((n,r)=>n+gain(r.day),0);
  const span=Math.max(0,lit-from)*459;
  let y=(1-lit)*459;
  const strips=span>6?up.map(r=>{const h=span*gain(r.day)/total,out={r,y,h};y+=h;return out}):[];
  return <div class="tr-page tr-member" data-tr="member">
    <i class="tr-backdrop" style={{background:`linear-gradient(90deg,#120c24c0,#120c24f0 50%),${img(p.art,'50% 40%')}`}}/>
    <span class="tr-big" style={at(0,0,400,459)}><Fill p={p}/></span>
    <Back back={back}/>
    <h3 class="tr-big-name" style={at(24,348,370)}>{given(p.name)}</h3>
    <p class="tr-big-pct" style={at(24,398,372)}><b>{pct(p.ratio)}</b>{p.lastRatio!=null&&<span>{fill(T.member.last,{n:pct(p.lastRatio).slice(0,-1)})}</span>}</p>
    <p class="tr-big-state" style={at(24,432,372)}>{fill(T.member.score,{n:num(p.score)})}　{fill(T.member.stamina,{n:p.stamina})}</p>
    <svg class="tr-links" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
      {strips.map(({r,y,h})=>{const mid=y+h/2,to=r.y+r.h/2;return <g key={r.day.day} class={r.big?'is-big':''}>
        <line x1="406.5" x2="406.5" y1={y+2} y2={Math.max(y+2,y+h-2)}/>
        <path d={`M410 ${mid} C424 ${mid} 420 ${to} 436 ${to}`}/>
      </g>})}
    </svg>
    <h3 class="tr-head" style={at(436,28,540)}>{top>=0?fill(T.member.painted,{날:wd(painted[top]!.day)}):T.member.none}</h3>
    {p.gain!=null&&<p class="tr-sub" style={at(436,68,300)}>{T.member.week} <b>{signed(p.gain)}</b></p>}
    {rows.map(r=><button type="button" key={r.day.day} class={'tr-row'+(r.big?' is-big':'')} data-paint={r.day.day} style={{...at(436,r.y,300,r.h),backgroundImage:`linear-gradient(90deg,#120c24b8,#120c2418 80%)`}} onClick={()=>openDay(r.day.day)}>
      <i style={{background:img(r.day.art,'50% 30%')}}/>
      <em>{wd(r.day.day)}</em><span>{r.day.title}</span>
      {r.day.gains[p.id]!=null&&r.day.gains[p.id]!==0&&<b>{signed(r.day.gains[p.id]!)}</b>}
    </button>)}
    {step&&<div class="tr-next" style={at(766,110,206)}>
      <small>{T.member.next}</small>
      {step.next?<><p>{step.label} <Grade g={skillDetail(s.members.find(m=>m.id===p.id)!.skills[step.skill]).mark}/> → <Grade g={step.next}/></p>
        <i class="tr-bar"><i style={{width:step.progress*100+'%'}}/></i>
        <span>{fill(T.member.left,{n:num(step.left)})} {best>=step.left?T.member.once:''}</span></>
        :<><p>{step.label} <Grade g={skillDetail(s.members.find(m=>m.id===p.id)!.skills[step.skill]).mark}/></p><span>{T.member.top}</span></>}
    </div>}
    {main&&<button type="button" class="tr-btn" data-tr-day style={at(766,258,192,48)} onClick={()=>openDay(main.day)}>
      {fill(dayTalk(s,R,main.day)?T.member.talk:T.member.photo,{날:wd(main.day)})}</button>}
    {more?<button type="button" class="tr-btn is-go" data-tr-more style={at(766,326,192,56)} onClick={openMore}>{step?fill(T.member.more,{종목:step.label}):T.more.preview}</button>
      :<button type="button" class="tr-btn is-go" data-tr-nextweek style={at(766,326,192,56)} onClick={openWeek}>{T.member.nextWeek}</button>}
    <div class="tr-others" style={at(436,396,310)}>
      {all.filter(x=>x.id!==p.id).map(x=><button type="button" key={x.id} data-other={x.id} style={{'--c':color(x.id)}} aria-label={x.name} onClick={()=>pick(x.id)}><FaceDot id={x.id} size={44}/></button>)}
    </div>
    <button type="button" class="tr-btn is-thin" data-tr-team style={at(766,393,192,44)} onClick={openTeam}>{T.member.team}</button>
  </div>;
}
