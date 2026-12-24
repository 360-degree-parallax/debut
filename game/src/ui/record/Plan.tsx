// 일정과 보고: 가로 네 주 길 위의 날짜 카드. 이번 주 목표 · 약속 · 개인 프로젝트 · 지난 월말 대표 보고 · 대표 평가.
import {useState} from 'preact/hooks';
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {deskView} from '../../core/operations';
import {todayGoal,evalClock} from '../../core/today';
import {points} from '../../core/points';
import {available} from '../../core/studio';
import {isDebuted} from '../../core/notebook';
import {tierNow} from '../../core/recognition-state';
import {TEAM,fill as tfill} from '../team-view';
import {PRESSURE_TEXT} from '../../core/pressure-state';
import {RECOG_TEXT,nextDoor} from '../../core/recognition-state';
import {WEEKDAY} from '../../core/team-record';
import {goalViews} from '../notebook-view';
import {missionName,missionHint} from '../../core/mission-flow';
import {ForecastTag} from '../Signpost';
import {PersonalSchedule,currentDays} from '../PersonalSchedule';
import {T,num,fill,img,Back} from './common';

interface Card{day:number;title:string;detail?:string;kind:string}
export function Plan({s,back,openWeek}:{s:GameState;back:()=>void;openWeek:()=>void}){
  const {month,goal,report,reportMonth,projects,promises,rows}=deskView(s,R);
  const g=todayGoal(s,R),clock=evalClock(s,R,g),door=nextDoor(s,R);
  const goals=goalViews(s,R),visible=goals.filter(x=>!x.locked);
  const latest=s.reports?.at(-1);
  const [more,open]=useState<'report'|'ledger'|null>(null);
  const cards:Card[]=[
    ...rows.map(r=>({day:r.day,title:r.title,detail:r.detail,kind:r.planned?T.plan.planned:T.plan.fixed})),
    ...promises.filter(p=>!rows.some(r=>r.day===p.day&&r.title===p.title)).map(p=>({day:p.day,title:p.title,detail:p.detail,kind:T.plan.promise})),
    ...projects.map(j=>{const day=(j.month-1)*R.idol.monthDays+j.date-1;return {day,title:(s.members.find(m=>m.id===j.member)?.name??'')+' · '+j.title,
      kind:s.processed.includes('personal:work:'+day)?'완료':day===s.day?'오늘':day>s.day?T.plan.fixed:'지난 일정'}}),
  ].filter(c=>c.day>=s.day-s.day%7).sort((a,b)=>a.day-b.day);
  const monday=s.day-s.day%7;
  const weeks=[0,1,2,3].map(i=>cards.filter(c=>Math.min(3,Math.floor((c.day-monday)/7))===i));
  const weekly=available(s,R)&&s.day%7<5;
  return <div class="tr-page tr-plan" data-tr="plan">
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c24d0,#120c24f4),${img('scene/portrait/practice-room.webp')}`}}/>
    <Back back={back} title={T.plan.title}/>
    <div class="tr-plan-top">
      <div class="tr-panel tm-goal-now">
        <small>{T.plan.goal} · {month}개월 차 · DAY {s.day+1}</small>
        {g.avg!=null&&g.target!=null&&g.target>0&&!g.done?<>
          <b>{clock.skillDebut?'데뷔 평가':g.name} {clock.skillLeft}일 남음</b>
          <p>본업 평균 {num(points(g.avg,R))} / {num(points(g.target,R))} · {g.avg>=g.target?'기준 충족':'준비 중'}</p>
          {g.popTarget!=null&&g.pop!=null&&<p>{PRESSURE_TEXT.goal.pop} {g.pop.toFixed(1)} / {g.popTarget} · 데뷔 평가 {clock.popLeft}일 남음</p>}
        </>:<><b>{goal?.label??g.name}</b><p>{goal?.detail??(g.done?'완료':'D−'+g.left)}</p></>}
        {/* DEC-248: TEAM 멤버 첫 화면의 목표 줄에 있던 데뷔 뒤 값 */}
        {isDebuted(s)&&<p data-plan-group>{s.group.name} {TEAM.members.active} · {TEAM.members.pop} {Math.round(s.group.popularity)} · {TEAM.members.fandom} {Math.round(s.group.fandom)} · {TEAM.members.recog} {tfill(TEAM.members.recogStep,{n:tierNow(s,R)+1,max:R.recognition.gates.length})}</p>}
        {door&&<p>{RECOG_TEXT.bar.replace('{문}',door.name)} <span class="st-meter" aria-label={door.filled+' / '+door.total}>{Array.from({length:door.total},(_,i)=><i key={i} class={i<door.filled?'filled':''}/>)}</span></p>}
        {g.pop!==null&&<ForecastTag s={s}/>}
      </div>
      <div class="tr-panel">
        <small>{T.plan.mission}</small>
        {s.studio?.mission?.selected?<><b>{missionName(s.studio)}</b><p>{missionHint(s.studio)}</p></>:<p>{T.plan.noWeek}</p>}
        {weekly&&<button type="button" class="tr-btn" data-tr-week onClick={openWeek}>{T.plan.open} ›</button>}
      </div>
      <div class="tr-plan-side">
        <button type="button" class="tr-btn" data-tr-report onClick={()=>open('report')}>{T.plan.report} ›</button>
        <button type="button" class="tr-btn" data-tr-ledger onClick={()=>open('ledger')}>{T.plan.ledger} {visible.filter(x=>x.done).length} / {visible.length} ›</button>
      </div>
    </div>
    <ol class="tr-road">
      {weeks.map((list,i)=><li key={i}>
        <h3>{T.plan.weeks[i]}</h3>
        <div class="tr-scroll">
          {list.map((c,n)=><article key={n} data-plan-card><em>{WEEKDAY[c.day%7]}</em><small>DAY {c.day+1} · {c.kind}</small><b>{c.title}</b>{c.detail&&<p>{c.detail}</p>}</article>)}
          {i===0&&<PersonalSchedule s={s} days={currentDays(s)}/>}
          {!list.length&&<p class="tr-muted">{T.plan.noWeek}</p>}
        </div>
      </li>)}
    </ol>
    {more&&<div class="tr-sheet is-bottom" data-tr-sheet={more} role="dialog" aria-label={more==='report'?T.plan.report:T.plan.ledger}>
      <div class="tr-sheet-head"><h3>{more==='report'?T.plan.report:T.plan.ledger}</h3><button type="button" onClick={()=>open(null)}>{T.fans.close}</button></div>
      <div class="tr-scroll">
        {more==='report'?<>
          {report?<><small>{reportMonth}개월 차 · {report.stampLabel}</small>
            {report.lines.map(l=><p key={l.kind}><b>{l.name}</b>　{l.text}</p>)}<p>{report.memo}</p></>:<p>{T.plan.noReport}</p>}
          {latest?.ceo.reply&&<><h3>{T.plan.ceo} · {latest.month}개월 차</h3><p>{latest.ceo.reply}</p></>}
        </>:<>
          {visible.map(x=><p key={x.id} class="tm-goal">{x.done?'✓':'○'}　{x.label}</p>)}
          {visible.length<goals.length&&<p class="tr-muted">{fill('아직 열리지 않은 목표 {n}개',{n:goals.length-visible.length})}</p>}
        </>}
      </div>
    </div>}
  </div>;
}
