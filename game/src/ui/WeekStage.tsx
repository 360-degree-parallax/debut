import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {participants,type StudioState} from '../core/studio';
import {timetable,dayJobs,jobName} from '../core/week-grid';
import {careerCalendar} from '../core/calendar';
import {missionName} from '../core/mission-flow';
import {forecast} from '../core/week-forecast';
import {bodyMotionPath,bodyStillPath} from './bodyPath';
import {portraitUrl} from './Face';
import {hasArt} from '../art';
import { ROOM_ART } from './new-art';

export function WeekStage({s,w,filled,count,focus,onFocus}:{
 s:GameState;w:StudioState;filled:number;count:number;focus:string;onFocus:(id:string)=>void;
}){
 const [more,toggle]=useState(false);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const plan=forecast(s,w,R);
 const member=s.members.find(m=>m.id===focus);
 const list=Array.from({length:count/2},(_,d)=>timetable(d<s.day%7?w.actual?.[d]??[]:dayJobs(w,d),R)
  .map(r=>({...r,day:d,ids:participants(s,r.job)}))).flat();
 const selected=list.filter(r=>r.ids.includes(focus));
 const unit=(n:number)=>n.toLocaleString('ko-KR')+'원';
 return <>
  <section class="wk-stage" aria-label="연습실 멤버별 체력과 배정" style={{backgroundImage:'url('+portraitUrl(ROOM_ART[s.minute>=960?'night':'day']!)+')'}}>
    <div class="wk-title"><span>{w.week?careerCalendar(s,R).label:'1주차'}</span>
     <b>{w.week?missionName(w):s.naming?.group?s.group.name:'첫 합동 연습'}</b>
     <strong>{filled} / {count}칸</strong>
    </div>
    <div class="wk-cast">{s.members.map(m=>{
      const stamina=Math.min(100,Math.max(0,Math.floor(m.state.stamina)));
      const low=stamina<R.notebook.lowBar;
      const motion=bodyMotionPath(m.id,low?'rest':focus===m.id?'signature':'idle');
      return <button key={m.id} type="button" aria-pressed={focus===m.id}
        aria-label={m.name+' 체력 '+stamina+' · 배정 확인'} onClick={()=>onFocus(focus===m.id?'':m.id)}>
        <img src={portraitUrl(!reduced&&hasArt(motion)?motion:bodyStillPath(m.id))} alt=""/>
        <span>{m.name} <b>{stamina}</b></span>
        <i><i style={{width:stamina+'%',background:low?'#ff6771':'#7de5c3'}}/></i>
      </button>;
    })}</div>
  </section>
  {member&&<section class="wk-member" aria-live="polite">
    <button onClick={()=>onFocus('')}>전체 보기</button>
    <b>{member.name} · 체력 {Math.floor(member.state.stamina)} · 배정 {selected.length}건</b>
    <p>{selected.map(r=>'월화수목금토일'[r.day]+' '+(r.half==='am'?'오전':'오후')+' '+jobName(r.job)).join(' / ')||'배정된 일정이 없어요.'}</p>
  </section>}
  {w.week>0&&<div class="wk-budget">
    <button aria-expanded={more} onClick={()=>toggle(!more)}>
     <span>예정 지출 <b>{unit(plan.cost)}</b></span>
     <span>{plan.warnings.length?'주의 '+plan.warnings.length+'건':'목표 전망'}　{more?'−':'＋'}</span>
    </button>
    {more&&<div><b>{plan.objective}</b><p>일정 비용 차감 후 {unit(plan.balance)} · 변동 수입 제외</p>
      {plan.warnings.map(v=><p>{v.text}</p>)}</div>}
  </div>}
 </>;
}

export function WeekStatus({s,w,filled,count,slot}:{
 s:GameState;w:StudioState;filled:number;count:number;slot:{day:number;half:'am'|'pm'};
}){
 const [more,toggle]=useState(false);
 const plan=forecast(s,w,R);
 const goal=plan.objective==='이미 달성'?'달성':plan.objective==='일정 조건 충족 예정'?'충족 예정':plan.objective==='자유 편성'?'자유 편성':'확인 필요';
 return <section class="week-status">
  <button aria-expanded={more} onClick={()=>toggle(!more)}>
   <span class="week-ring" style={{background:'conic-gradient(#fa4458 '+filled/count*100+'%,#494854 0)'}}><b>{filled}<small>/{count}</small></b></span>
   <span>주간 편성<b>{'월화수목금'[slot.day]} {slot.half==='am'?'오전':'오후'} 비움</b></span>
   <span>{missionName(w)}<b class={goal==='확인 필요'?'warn':''}>{goal}</b></span>
   <span>예정 지출<b>{plan.cost.toLocaleString('ko-KR')}원 {more?'−':'›'}</b></span>
  </button>
  {more&&<div>{plan.objective} · 예상 잔고 {plan.balance.toLocaleString('ko-KR')}원
    {plan.warnings.map(v=><p>{v.text}</p>)}</div>}
  {!more&&plan.warnings.length>0&&<small>일정 확인 필요 · {plan.warnings.length}건</small>}
 </section>;
}
