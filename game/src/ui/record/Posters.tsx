// PC1x 네 장의 포스터(첫 화면).
import {crowdPoints} from '../../core/crowd';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {debuted,posters,earnedPosters} from '../../core/team-record';
import {targets} from '../../core/week-goal';
import {todayGoal,evalClock} from '../../core/today';
import {deskView} from '../../core/operations';
import {points} from '../../core/points';
import {topCoreAverage} from '../../core/opening';
import {T,at,fill,num,signed,pct,Back,Fill} from './common';

export type Lane='fans'|'money'|'plan'|'wall';
function Goal({s}:{s:GameState}){
  const t=debuted(s)?undefined:targets(s,R),g=todayGoal(s,R);
  if(t){
    const left=Math.max(0,t.limit-points(topCoreAverage(s,s.members.length),R)),clock=evalClock(s,R,g);
    const pop=g.pop!=null&&g.popTarget!=null?fill(T.posters.pop,{A:num(crowdPoints(g.pop,'popularity',R)),B:num(crowdPoints(g.popTarget,'popularity',R))}):'';
    return <div class="tr-goal" style={at(520,24,449)}>
      <p>{left>0?<>{fill(T.posters.eval,{평가:g.name,n:''})}<b>{num(left)}</b></>:fill(T.posters.passed,{평가:g.name})}</p>
      <small>{[fill(T.posters.days,{n:clock.skillLeft}),pop].filter(Boolean).join('　')}</small>
    </div>;
  }
  const d=s.opening?deskView(s,R):undefined;
  const avg=s.members.length?points(s.members.reduce((n,m)=>n+(m.skills.vocal+m.skills.dance+m.skills.rap)/3,0)/s.members.length,R):0;
  return <div class="tr-goal" style={at(520,24,449)}>
    <p>{d?.goal?.label??fill(T.posters.grade,{n:num(avg)})}</p>
    {d?.goal?.detail&&<small>{d.goal.detail}</small>}
  </div>;
}
export function Posters({s,back,open,go}:{s:GameState;back:()=>void;open:(id:string)=>void;go:(lane:Lane)=>void}){
  const list=posters(s,R),w=993/Math.max(1,list.length),wall=earnedPosters(s).length>0;
  const lanes:Lane[]=['fans','money','plan',...(wall?['wall' as const]:[])];
  return <div class="tr-page tr-posters" data-tr="posters">
    {list.map((p,i)=><button type="button" key={p.id} class="tr-poster" data-poster={p.id} style={at(i*w,0,w-3,459)} onClick={()=>open(p.id)}
      aria-label={[p.name,pct(p.ratio),p.gain!=null?T.member.week+' '+signed(p.gain):''].filter(Boolean).join(' ')}>
      <Fill p={p}/>
      <span class="tr-poster-name">{p.name.length===3?p.name.slice(1):p.name}</span>
      {p.gain!=null&&p.gain!==0&&<b class="tr-poster-gain">{signed(p.gain)}</b>}
      <span class="tr-poster-pct">{pct(p.ratio)}</span>
    </button>)}
    {!list.length&&<p class="tr-empty">{T.posters.empty}</p>}
    <Back back={back} title={T.posters.title}/>
    <Goal s={s}/>
    <nav class="tr-lanes" aria-label={T.title}>
      {lanes.map(k=><button type="button" key={k} data-lane={k} onClick={()=>go(k)}>{T.posters[k]}</button>)}
    </nav>
  </div>;
}
