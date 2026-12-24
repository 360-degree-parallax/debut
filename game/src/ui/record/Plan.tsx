// DEC-238 「일정과 보고」 (확정 시안 A): 색이 차는 네 사람 · 다음 평가 · 인기 별 · 12주 길. 1주차부터 데뷔 전까지 같은 화면.
// 자리 값은 확정 시안(993×459)의 좌표. 데뷔 뒤에는 같은 뼈대에 통과선 없이 이번 달 28일 길.
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {planView,groupDots,type PlanEvent,type PlanNode} from '../../core/plan-view';
import {available} from '../../core/studio';
import {reportView} from '../../core/month-report';
import {isDebuted} from '../../core/notebook';
import {tierNow} from '../../core/recognition-state';
import {TEAM,fill as tfill} from '../team-view';
import {RECOG_TEXT,nextDoor} from '../../core/recognition-state';
import {WEEKDAY} from '../../core/team-record';
import {goalViews} from '../notebook-view';
import {missionName} from '../../core/mission-flow';
import {ForecastTag} from '../Signpost';
import {portraitUrl} from '../Face';
import {bustArt} from '../new-art';
import {memberBg} from '../member-art';
import {lineBust} from '../vn-expression';
import {T,at,fill,num,given,color,img} from './common';
import {OFFICE_BG} from '../new-art';
import REPORT_UI from '../../../data/report-ui.json';
import './plan.css';

const CEO=REPORT_UI.ceo;

const P=T.plan;
/** 포스터: 위 80 · 높이 238, 통과선은 y=106(바닥 318에서 212 위) */
const TOP=80,HIGH=238,FLOOR=318,LINE=212;
const ROAD_X=84,ROAD_W=616,ROAD_Y=378;
const STAR='M0 -9L2.6 -2.8 9 -2.6 4 1.6 5.6 8 0 4.3 -5.6 8 -4 1.6 -9 -2.6 -2.6 -2.8Z';
const style=(v:Record<string,string|number>)=>v;

export function Plan({s,back,openWeek,openMember}:{s:GameState;back:()=>void;openWeek:()=>void;openMember:(id:string)=>void}){
  const v=planView(s,R),door=nextDoor(s,R);
  const [rep,openRep]=useState<PlanNode|null>(null),[ledger,openLedger]=useState(false),[dot,openDot]=useState<number|null>(null);
  const goals=goalViews(s,R),seen=goals.filter(x=>!x.locked),done=seen.filter(x=>x.done);
  const chips=seen.length<=3?seen:seen.filter(x=>!x.done).slice(0,2);
  const weekly=available(s,R)&&s.day%7<5;
  const h=(score:number)=>v.scale>0?Math.min(HIGH,LINE*score/v.scale):0;
  const step=Math.min(136,544/Math.max(1,v.members.length)),wide=step-10;
  const avgY=FLOOR-h(v.avg),above=v.line!=null&&v.avg>v.line;
  // 길: n일째 → x (1일 = 첫 칸)
  const x=(day:number)=>ROAD_X+ROAD_W*Math.max(0,Math.min(v.length,day-v.start+1))/v.length;
  const todayX=x(s.day);
  const u=typeof window==='undefined'?1:Math.min(window.innerWidth/993,window.innerHeight/459);
  const dots=groupDots(v.events,e=>Math.max(todayX+34,x(e.day)),Math.ceil(46/u));
  const weeks=Array.from({length:Math.max(0,Math.round(v.length/7)-1)},(_,i)=>ROAD_X+ROAD_W*(i+1)*7/v.length);
  const labels=labelled(v.nodes,n=>x(n.day));
  const cards=dot==null?null:dots[dot];
  const sheet=rep?.report?{rep:rep.report,sent:reportView(rep.report,R)?.submitted}:null;
  return <div class="tr-page tr-plan" data-tr="plan" data-plan-mode={v.mode}>
    <i class="tr-backdrop" style={{background:`linear-gradient(90deg,#120c24c8,#120c24a0 60%,#120c24e0),linear-gradient(transparent 50%,#120c24),${img('scene/portrait/monthly-stage.webp','50% 40%')}`}}/>
    <header class="pl-head">
      <button type="button" class="tr-back" aria-label="돌아가기" onClick={back}>‹</button>
      <h2>{P.title}</h2>
      <p class="pl-goals" aria-label={P.goals}>
        {chips.map(g=><span key={g.id} data-plan-goal class={g.done?'is-done':''}><i>{g.done?'✓':'○'}</i> {g.label}</span>)}
        {seen.length>3&&<button type="button" data-tr-ledger onClick={()=>openLedger(true)}>{fill(P.done,{n:done.length})} ›</button>}
      </p>
    </header>

    {v.members.map((m,i)=>{
      const fh=h(m.score);
      // 지금 옷 상반신(627px 승인본). 옷 갈아입기(DEC-234)는 lineBust 안에서 적용됨
      const src=portraitUrl(lineBust(m.id)?.src??bustArt(m.id)),art={backgroundImage:`url("${src}")`,...memberBg(src,'chest',{aspect:1})};
      return <button type="button" key={m.id} class="pl-poster" data-plan-poster={m.id} data-score={m.score} data-fill={Math.round(fh)}
        aria-label={m.name+' '+num(m.score)} style={{...at(72+i*step,TOP,wide,HIGH),...style({'--c':color(m.id)})}} onClick={()=>openMember(m.id)}>
        <i class="pl-grey" style={art}/>
        <span class="pl-color" style={{height:`calc(var(--y)*${fh})`}}><i style={art}/></span>
        <i class="pl-shade"/>
        <b>{given(m.name)}</b><em>{num(m.score)}</em>
      </button>;
    })}

    <svg class="pl-lines" viewBox="0 0 993 459" preserveAspectRatio="none" aria-hidden="true">
      {v.line!=null&&<path class="pl-pass" d={`M66 ${FLOOR-LINE}H616`}/>}
      {v.mode==='post'&&<path class="pl-top" d={`M66 ${FLOOR-LINE}H616`}/>}
      {v.members.length>0&&<path class="pl-avg" d={`M66 ${avgY}H616`}/>}
    </svg>
    {v.line!=null&&<p class="pl-mark is-pass" data-plan-line={v.line} style={at(624,above?110:60)}><small>{P.passLine}</small><b>{num(v.line)}</b></p>}
    {v.mode==='post'&&<p class="pl-mark is-top" style={at(624,above?110:66)}><small>{P.top}</small><b>{num(v.scale)}</b></p>}
    {v.members.length>0&&<p class="pl-mark is-avg" data-plan-avg={v.avg} style={at(624,above?Math.max(56,avgY-50):avgY-4)}><b>{num(v.avg)}</b><small>{P.nowAvg}</small></p>}

    <div class="tm-goal-now pl-side">
      {v.mode==='pre'&&v.evalName&&<>
        <p class="pl-eval" style={at(724,64,197)}>{v.evalName}</p>
        <p class="pl-dday" style={at(724,88,197,72)}>{v.evalDays>0?<><small>D-</small>{v.evalDays}</>:'D-DAY'}</p>
      </>}
      {v.mode==='post'&&<>
        <p class="pl-eval" style={at(724,64,197)}>{P.monthLeft}</p>
        <p class="pl-dday" style={at(724,88,197,72)}><small>D-</small>{v.monthLeft}</p>
      </>}
      {v.pop?<>
        <p class="pl-pop" data-plan-pop style={at(728,168,193)}><span>{P.pop}</span><b>{num(v.pop.value)}<small> / {num(v.pop.target)}</small></b></p>
        <svg class="pl-stars" viewBox="732 205 189 52" style={at(732,205,189,52)} aria-hidden="true">
          {Array.from({length:Math.ceil(v.pop.target)},(_,j)=>{
            const lit=Math.max(0,Math.min(1,v.pop!.value-j));
            return <g key={j} transform={`translate(${741+(j%9)*21} ${214+Math.floor(j/9)*26})`} data-star={Math.round(lit*100)/100}>
              <path d={STAR} class="pl-star-off"/>{lit>0&&<path d={STAR} class="pl-star-on" style={{opacity:lit}}/>}
            </g>;
          })}
        </svg>
      </>:<p class="pl-pop" style={at(728,168,193)}><span>{P.pop}</span><b>{num(v.popularity)}</b></p>}
      {v.mode==='post'&&<p class="pl-pop" style={at(728,214,193)}><span>{P.fandom}</span><b>{num(v.fandom)}</b></p>}
      {/* DEC-248: TEAM 멤버 첫 화면의 목표 줄에 있던 데뷔 뒤 값(인지도 단계) */}
      {isDebuted(s)&&<p class="pl-pop" data-plan-group style={at(728,260,193)}><span>{TEAM.members.recog}</span><b>{tierNow(s,R)+1}<small> / {R.recognition.gates.length}</small></b></p>}
      {v.debutLeft!=null&&<p class="pl-note" style={at(728,256,193)}>{fill(P.debutLeft,{n:v.debutLeft})}</p>}
      <div class="pl-extra" style={at(724,isDebuted(s)?308:280,197,isDebuted(s)?58:86)}>
        {v.pop&&<ForecastTag s={s}/>}
        {door&&<p class="pl-door"><span>{RECOG_TEXT.bar.replace('{문}',door.name)}</span> <span class="st-meter" aria-label={door.filled+' / '+door.total}>{Array.from({length:door.total},(_,i)=><i key={i} class={i<door.filled?'filled':''}/>)}</span></p>}
        {s.studio?.mission?.selected&&<p class="pl-mission">{P.mission}　<b>{missionName(s.studio)}</b></p>}
      </div>
    </div>
    {weekly&&<button type="button" class="pl-open" data-tr-week style={at(752,372,169,52)} onClick={openWeek}>{P.open}</button>}

    <div class="tr-road" data-length={v.length}>
      <i class="pl-track" style={at(ROAD_X,ROAD_Y-3,ROAD_W)}/>
      <i class="pl-walked" style={at(ROAD_X,ROAD_Y-3,todayX-ROAD_X)}/>
      {weeks.map(wx=><i key={wx} class="pl-tick" style={at(wx,ROAD_Y-3)}/>)}
      {v.nodes.map(n=><Node key={n.key} n={n} x={x(n.day)} label={labels.has(n.key)} last={atEnd(x(n.day))} open={()=>openRep(n)}/>)}
      <i class="pl-today" style={at(todayX,ROAD_Y)}/>
      <span class="pl-today-name" style={at(todayX-40,ROAD_Y-36,80)}>{P.today}</span>
      {dots.map((d,i)=><button type="button" key={i} class={'pl-dot '+'is-'+d.items[0]!.kind} data-plan-dot={d.items.length} style={at(d.x,ROAD_Y-22)}
        aria-label={d.items.map(e=>e.title+' DAY '+(e.day+1)).join(', ')} aria-expanded={dot===i} onClick={()=>openDot(dot===i?null:i)}>
        <i>{d.items.length>1?d.items.length:''}</i></button>)}
    </div>

    {cards&&<>
      <button type="button" class="pl-catch" aria-label={P.close} onClick={()=>openDot(null)}/>
      <div class="pl-pop-card" data-plan-events role="dialog" aria-label={P.events} style={{left:`calc(var(--x)*${Math.max(72,Math.min(640,cards.x-140))})`}}>
        {cards.items.map((e:PlanEvent,i)=><article key={i} data-plan-card>
          <small>DAY {e.day+1} · {WEEKDAY[e.day%7]} · {kindName(e.kind)}</small><b>{e.title}</b>{e.detail&&<p>{e.detail}</p>}
        </article>)}
      </div>
    </>}
    {sheet&&<div class="tr-sheet pl-report" data-tr-sheet="report" role="dialog" aria-label={fill(P.reportTitle,{n:sheet.rep.month})}>
      <i class="pl-rep-bg" style={{backgroundImage:`url("${portraitUrl(OFFICE_BG)}")`}}/>
      <img class="pl-rep-ceo" src={portraitUrl(rep?.pass===false?CEO.hold:CEO.ok)} alt="" decoding="async"/>
      <div class="tr-sheet-head"><h3>{fill(P.reportTitle,{n:sheet.rep.month})}</h3><button type="button" onClick={()=>openRep(null)}>{P.close}</button></div>
      <div class="tr-scroll">
        {sheet.sent&&<>
          {sheet.sent.lines.map(l=><p key={l.kind} class="pl-rep-line"><b>{l.name}</b><span>{l.text}</span></p>)}
          <p class="pl-rep-memo"><em>{sheet.sent.stampLabel}</em>{sheet.sent.memo}</p>
        </>}
      </div>
      {sheet.rep.ceo.reply&&<p class="pl-rep-say"><small>{P.ceo}</small>{sheet.rep.ceo.reply}</p>}
    </div>}
    {ledger&&<div class="tr-sheet" data-tr-sheet="ledger" role="dialog" aria-label={P.goals}>
      <div class="tr-sheet-head"><h3>{P.goals}</h3><button type="button" onClick={()=>openLedger(false)}>{P.close}</button></div>
      <div class="tr-scroll pl-ledger">
        {seen.map(g=><p key={g.id} class={'tm-goal'+(g.done?' is-done':'')}><i>{g.done?'✓':''}</i>{g.label}</p>)}
        {seen.length<goals.length&&<p class="tr-muted">{fill(P.locked,{n:goals.length-seen.length})}</p>}
      </div>
    </div>}
  </div>;
}

const kindName=(k:PlanEvent['kind'])=>({planned:P.planned,fixed:P.fixed,promise:P.promise,today:'오늘',done:'완료',past:'지난 일정'})[k];

const nodeName=(n:PlanNode)=>n.type==='start'?P.lastMonth:n.type==='end'?P.monthEnd:n.name+(n.ext>0?`(연장 ${n.ext})`:'');
/** 길 끝에 닿는 마디는 이름을 오른쪽에 맞춤 */
const atEnd=(x:number)=>x>ROAD_X+ROAD_W-40;
/** 길이 빽빽하면(연장이 여러 번) 다음 평가와 뒤쪽을 먼저 적고, 겹치는 이름은 뺌(점은 남음). 자리는 시안 좌표. */
export function labelled(nodes:PlanNode[],xOf:(n:PlanNode)=>number):Set<string>{
  const order=[...nodes].sort((a,b)=>Number(b.next)-Number(a.next)||b.day-a.day);
  const taken:[number,number][]=[],keys=new Set<string>();
  for(const n of order){
    const x=xOf(n),wide=Math.max(nodeName(n).length*14,90);
    const span:[number,number]=atEnd(x)?[x+14-wide,x+14]:[x-wide/2,x+wide/2];
    if(taken.every(([l,r])=>span[1]+6<=l||span[0]>=r+6)){taken.push(span);keys.add(n.key);}
  }
  return keys;
}

function Node({n,x,label,last,open}:{n:PlanNode;x:number;label:boolean;last:boolean;open:()=>void}){
  const name=nodeName(n);
  const result=n.done&&n.type!=='start'&&n.pass!=null?(n.pass?P.pass:P.fail):'';
  const goal=n.type==='end'?'DAY '+(n.day+1):n.done?'':[n.goal!=null?num(n.goal):'',n.pop!=null?P.pop+' '+num(n.pop):''].filter(Boolean).join(' · ');
  const sub=n.done?[result,n.report?P.seeReport:''].filter(Boolean).join(' · '):goal;
  const big=n.next||n.type==='debut'&&last;
  const cls=['pl-node',n.done?'is-done':'',n.pass===false?'is-fail':'',n.next?'is-next':'',big?'is-big':'',last?'is-last':''].filter(Boolean).join(' ');
  const body=<>
    <i class="pl-mark-dot">{n.done?<svg viewBox="-8 -8 16 16"><path d="M-5 0l4 4 7-8"/></svg>:n.type==='debut'&&last?'★':''}</i>
    {label&&<span class="pl-node-text"><b>{name}</b><small>{sub}</small></span>}
  </>;
  const pos=at(x,ROAD_Y);
  return n.report
    ?<button type="button" class={cls} style={pos} data-plan-node={n.key} data-report={n.report.month} aria-label={name+' '+sub} onClick={open}>{body}</button>
    :<div class={cls} style={pos} data-plan-node={n.key}>{body}</div>;
}
