// DEC-382 「일정과 보고」(확정 시안 1번): 왼쪽은 다음 목표 하나의 그림 · 진행, 오른쪽은 지표 한 장.
// 자리 값은 확정 시안(993×459)의 좌표. 데뷔 전에는 다음 평가가 목표이고 막대에 통과선을 긋는다.
import {crowdPoints} from '../../core/crowd';
import {readiness} from '../../core/readiness';
import {readyShort} from '../ReadyRing';
import {ceoImg} from '../ceo-art';
import {useEffect,useState} from 'preact/hooks';
import ART from '../../../data/goal-art.json';
import {CORE_SKILLS,type GameState} from '../../core/model';
import {R} from '../../game';
import {planView,type PlanEvent} from '../../core/plan-view';
import {points} from '../../core/points';
import {available} from '../../core/studio';
import {reportView} from '../../core/month-report';
import {tierNow} from '../../core/recognition-state';
import {TEAM,monthBase} from '../team-view';
import {WEEKDAY} from '../../core/team-record';
import {portraitUrl} from '../Face';
import {OFFICE_BG} from '../new-art';
import {monthFlow,man} from './money-view';
import {T,fill,num,given,color} from './common';
import {ForecastTag} from '../Signpost';
import desk from '../../../data/desk.json';
import {followBadge} from '../badges';
import {BadgeMark} from '../BadgeMark';
import './plan.css';


const P=T.plan;
export interface GoalArt{src:string;wide?:boolean;pos?:string;fade?:string}
export const goalArt=(key:string):GoalArt=>(ART as unknown as Record<string,GoalArt>)[key]??ART.eval;

/** 이번 달에 오른 본업 점수. 달 첫 기준은 멤버 화면의 월 성장과 같은 것(monthBase). 기준이 없으면 null. */
export function monthGain(s:GameState,id:string):number|null{
  const before=monthBase(s)?.[id],m=s.members.find(x=>x.id===id);
  if(!before||!m)return null;
  const core=(k:typeof m.skills)=>CORE_SKILLS.reduce((n,x)=>n+k[x],0)/CORE_SKILLS.length;
  return points(core(m.skills),R)-points(core(before),R);
}

/** 들어올 때 숫자가 0에서 차오름(동작 줄이기면 바로). */
function useRise(){
  const still=typeof matchMedia==='undefined'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [k,set]=useState(still?1:0);
  useEffect(()=>{
    if(still)return;
    let frame=0,start=0;
    const tick=(t:number)=>{start||=t;const p=Math.min(1,(t-start)/600);set(1-(1-p)**3);if(p<1)frame=requestAnimationFrame(tick)};
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return (n:number)=>k>=1?n:Math.round(n*k);
}

export function Plan({s,back,openWeek,openLog,openMember}:{s:GameState;back:()=>void;openWeek:()=>void;openLog:()=>void;openMember:(id:string)=>void}){
  const v=planView(s,R),rise=useRise(),ready=readiness(s,R);
  const [rep,openRep]=useState(false),[list,showList]=useState(false),[events,showEvents]=useState(false);
  const weekly=available(s,R)&&s.day%7<5;
  const next=v.next,key=next.kind==='goal'?next.id:next.kind,art=goalArt(key);
  const progress=next.kind==='done'?null:next.progress;
  const flow=monthFlow(s,R),net=flow.income-flow.spent;
  const recap=v.report?.recap;
  const up=(now:number,then:number|undefined)=>then===undefined||Math.round(now)<=then?null:Math.round(now)-then;
  const popUp=up(v.popularity,recap&&crowdPoints(recap.popularity,'popularity',R)),fanUp=up(v.fandom,recap&&crowdPoints(recap.fandom,'fandom',R));
  const days=v.evalName!=null?v.evalDays:v.monthLeft;
  const sheet=rep&&v.report?{rep:v.report,sent:reportView(v.report,R)?.submitted}:null;
  const stat=(id:'popularity'|'fandom'|'tier',label:string,value:string,extra:preact.ComponentChildren)=>
    <div class={'pl-stat'+(v.linked===id?' is-linked':'')} data-plan-stat={id}><span>{label}</span><p><b>{value}</b>{extra}</p></div>;
  const gainTag=(n:number|null)=>n!=null&&n>0?<em>+{num(n)}</em>:<em/>;

  return <div class={'tr-page tr-plan'+(list?' is-list':'')} data-tr="plan" data-plan-mode={v.mode}>
    <i class={'pl-art'+(art.wide?' is-wide':'')} data-plan-art={art.src} style={{'--fade':art.fade??(art.wide?'80%':'55%')}}>
      <i style={{backgroundImage:`url("${portraitUrl(art.src)}")`,backgroundPosition:art.pos??'50% 20%'}}/>
    </i>
    <i class="pl-shade"/>
    <div class="tr-top">
      <button type="button" class="tr-back" aria-label="돌아가기" onClick={back}>‹</button>
      <h2>{P.title}</h2>
    </div>

    <div class="pl-goal" data-plan-next={key}>
      {list
        ?<ul class="pl-done" data-plan-done>{v.done.map(g=><li key={g.id}><b>{g.name}</b>{g.day!=null&&<small>{fill(P.dayNth,{n:g.day+1})}</small>}</li>)}</ul>
        :<>
          {next.kind!=='done'&&<small>{P.next}</small>}
          <div class="pl-goal-name">
            <h3>{next.kind==='done'?P.allDone:next.name}</h3>
            {next.kind==='goal'&&progress&&<b data-plan-progress>{num(rise(progress.value))} / {num(progress.target)}</b>}
          </div>
          {next.kind==='eval'&&<p class="pl-goal-sub" data-plan-progress>{P.avg} <b>{num(rise(next.progress.value))}</b> / {P.passLine} <b data-plan-line={next.progress.target}>{num(next.progress.target)}</b>{ready&&<span data-ready={ready.percent}>　{readyShort(ready.percent)}</span>}</p>}
          {progress&&<span class="pl-bar" role="img" aria-label={P.progress+' '+num(progress.value)+' / '+num(progress.target)}>
            <i style={{width:Math.min(100,progress.target>0?100*progress.value/progress.target:0)+'%'}}/>
          </span>}
          {/* DEC-131 데뷔 평가 예보. 지금 주간표 머리에는 안 보여서 여기 남김 */}
          {v.mode==='pre'&&<ForecastTag s={s}/>}
        </>}
      <div class="pl-goal-foot">
        {!list&&v.after&&<span class="pl-after" data-plan-after>{P.after}　{v.after}</span>}
        {v.done.length>0&&<button type="button" data-tr-done aria-expanded={list} onClick={()=>showList(!list)}>{list?'‹ ':''}{fill(P.done,{n:v.done.length})}{list?'':' ›'}</button>}
      </div>
    </div>

    <div class="pl-side">
      <div class="pl-head">
        <p data-plan-dday>{v.evalName??P.monthEnd} <b>{days>0?'D-'+days:'D-DAY'}</b></p>
        {v.report&&<button type="button" class="pl-link" data-tr-report onClick={()=>openRep(true)}>{P.lastReport}</button>}
      </div>
      <div class="pl-stats">
        {v.pop
          ?stat('popularity',P.pop,num(v.popularity),<small>/ {num(v.pop.target)}</small>)
          :stat('popularity',P.pop,num(rise(v.popularity)),gainTag(popUp))}
        {stat('fandom',P.fandom,num(rise(v.fandom)),gainTag(fanUp))}
        {stat('tier',TEAM.members.recog,String(tierNow(s,R)+1),<small>{P.step}</small>)}
      </div>
      <div class="pl-members">
        {v.members.map(m=>{
          const gain=monthGain(s,m.id),got=Math.max(0,Math.min(m.score,gain??0));
          return <button type="button" key={m.id} data-plan-member={m.id} data-score={m.score} data-gain={got||undefined}
            aria-label={m.name+' '+num(m.score)+(got?' +'+num(got):'')} style={{'--c':color(m.id)}} onClick={()=>openMember(m.id)}>
            <img src={portraitUrl('art/link-team/'+m.id+'.webp')} alt="" draggable={false}/>
            <span>{given(m.name)}</span>
            <span class="pl-skill">
              <i class="pl-fill" style={{width:Math.min(100,100*m.score/v.top)+'%','--old':(m.score>0?100*(m.score-got)/m.score:100)+'%'}}/>
              {v.line!=null&&<i class="pl-pass" style={{left:Math.min(100,100*v.line/v.top)+'%'}}/>}
            </span>
            <b>{num(rise(m.score))}</b>
            <em>{got>0?'+'+num(rise(got)):''}</em>
          </button>;
        })}
      </div>
      <div class="pl-acts">
        <button type="button" class="pl-link" data-plan-log onClick={openLog}>{desk.log.title}<BadgeMark b={followBadge(s)}/></button>
        {v.events.length>0&&<button type="button" class="pl-link" data-plan-upcoming={v.events.length} aria-expanded={events} onClick={()=>showEvents(!events)}>{fill(P.upcoming,{n:v.events.length})}</button>}
        {weekly&&<button type="button" class="pl-link pl-week" data-tr-week onClick={openWeek}>{P.open}</button>}
      </div>
      <div class="pl-foot">
        <p data-plan-net={net}>{P.monthNet} <b>{(net<0?'−':net>0?'+':'')+man(Math.abs(net))+T.money.man}</b></p>
        {v.mode==='post'
          ?<p data-plan-avg={v.avg}>{P.avgSkill} <b>{num(rise(v.avg))}</b></p>
          :v.debutLeft!=null&&<p>{fill(P.debutLeft,{n:v.debutLeft})}</p>}
      </div>
    </div>

    {events&&<>
      <button type="button" class="pl-catch" aria-label={P.close} onClick={()=>showEvents(false)}/>
      <div class="pl-pop-card" data-plan-events role="dialog" aria-label={P.events}>
        {v.events.map((e:PlanEvent,i)=><article key={i} data-plan-card>
          <small>DAY {e.day+1} · {WEEKDAY[e.day%7]} · {kindName(e.kind)}</small><b>{e.title}</b>{e.detail&&<p>{e.detail}</p>}
        </article>)}
      </div>
    </>}
    {sheet&&<div class="tr-sheet pl-report" data-tr-sheet="report" role="dialog" aria-label={fill(P.reportTitle,{n:sheet.rep.month})}>
      <i class="pl-rep-bg" style={{backgroundImage:`url("${portraitUrl(OFFICE_BG)}")`}}/>
      <img class="pl-rep-ceo" {...ceoImg('talk',1.28)} alt=""/>
      <div class="tr-sheet-head"><h3>{fill(P.reportTitle,{n:sheet.rep.month})}</h3><button type="button" onClick={()=>openRep(false)}>{P.close}</button></div>
      <div class="tr-scroll">
        {sheet.sent&&<>
          {sheet.sent.lines.map(l=><p key={l.kind} class="pl-rep-line"><b>{l.name}</b><span>{l.text}</span></p>)}
          <p class="pl-rep-memo"><em>{sheet.sent.stampLabel}</em>{sheet.sent.memo}</p>
        </>}
      </div>
      {sheet.rep.ceo.reply&&<p class="pl-rep-say"><small>{P.ceo}</small>{sheet.rep.ceo.reply}</p>}
    </div>}
  </div>;
}

const kindName=(k:PlanEvent['kind'])=>({planned:P.planned,fixed:P.fixed,promise:P.promise,today:'오늘',done:'완료'})[k];
