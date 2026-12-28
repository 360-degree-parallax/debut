import {BusinessCards} from './BusinessCards';
// 주간 일정 ☰ 「그 밖의 일정」: 다른 화면에 자리가 없는 것만. 후속 제안 · 팬 행사 · 멤버 개별 시간(DEC-224에서 옮겨 온 것).
// 규칙 · 값은 core 그대로. 숨김 값은 내지 않는다.
import {useState} from 'preact/hooks';
import {R} from '../game';
import type {GameState} from '../core/model';
import {cardTitle} from '../core/hand';
import {DORM_TEXT,fanCost} from '../core/dorm';
import {shortIntro} from '../core/tutorial-b';
import {dropToFit,FIT_ERROR,fanOffers,issue,participants,proposals,ST,type Job,type Mode,type StudioState} from '../core/studio';
import {dayJobs,jobName,timetable} from '../core/week-grid';
import {taskMinutes} from '../core/tasks';
import {money} from './num';
import {FaceCrop} from './DayParts';

const modes:Mode[]=['dance','vocal','rest','phone'];
const action={dance:'안무',vocal:'보컬',rest:'휴식',phone:'연락'};

export function WeekExtra({s,w,put,onPick}:{s:GameState;w:StudioState;put:(w:StudioState)=>void;onPick?:(id:string)=>void}){
  const [person,setPerson]=useState('');
  const follows=proposals(s,R).filter(o=>s.hand?.cards.some(c=>c.uid===o.job.card&&c.follow));
  const fans=fanOffers(s,R);
  const showFans=s.company.debutDay!=null&&s.day>=s.company.debutDay;
  // 길어서 안 들어가면 연습을 빼고 넣는다(DEC-171 ③)
  const add=(job:Job)=>{
    const jobs=[...w.jobs,job];
    if(issue(s,{...w,jobs},R)!==FIT_ERROR)return {jobs,error:issue(s,{...w,jobs},R)};
    const fit=dropToFit(s,w,job,R);
    return fit?{jobs:fit.jobs,error:''}:{jobs,error:FIT_ERROR};
  };
  const row=(key:string,job:Job,name:string,cost:number,block='')=>{
    const next=add(job),why=block||next.error,done=w.jobs.some(j=>j.task===job.task&&j.approach===job.approach&&j.card===job.card);
    return <button key={key} type="button" data-extra={key} disabled={done||!!why} onClick={()=>put({...w,jobs:next.jobs})}>
      {name} · {done?'예약됨':taskMinutes(job)+'분'}{cost>0?' · '+money(cost):''}{!done&&why?' · '+why:''}</button>;
  };
  const focused=s.members.find(m=>m.id===person);
  const booked=focused?Array.from({length:5},(_,day)=>timetable(day<s.day%7?w.actual?.[day]??[]:dayJobs(w,day),R)
    .filter(r=>participants(s,r.job).includes(focused.id)).map(r=>'월화수목금'[day]+' '+(r.half==='am'?'오전':'오후')+' '+jobName(r.job))).flat():[];
  return <>
    <BusinessCards s={s} w={w} put={put}/>
    {follows.length>0&&<section class="st-box wx-follow"><b>후속 제안</b>{follows.map(o=>row(o.job.card!,o.job,cardTitle(s.hand!.cards.find(c=>c.uid===o.job.card)!),0))}</section>}
    {showFans&&<section class="st-box wx-fans"><b>{DORM_TEXT.fan.head}</b>{fans.map(f=>row(f.id,f.job,DORM_TEXT.fan.events[f.id].name,fanCost(s,f.id,R),f.block))}</section>}
    <section class="st-box wx-members">
      <div class="wx-cast">{s.members.map(m=>{const stamina=Math.min(100,Math.max(0,Math.floor(m.state.stamina)));
        return <button key={m.id} type="button" aria-pressed={person===m.id} aria-label={m.name+' 체력 '+stamina+' · 배정 확인'} onClick={()=>setPerson(person===m.id?'':m.id)}>
          <FaceCrop id={m.id} round size={32}/><span>{m.name} <b>{stamina}</b></span><i><i class={stamina<R.notebook.lowBar?'low':''} style={{width:stamina+'%'}}/></i></button>})}</div>
      {focused&&<div class="wx-person" aria-live="polite"><b>{focused.name} · 개별 시간</b><small>{booked.join(' / ')||'배정된 일정이 없어요.'}</small>
        {!shortIntro(s)&&<small>{ST.habits.find(x=>x.id===person)?.text}</small>}
        <div class="st-row"><button aria-pressed={!w.duties[person]} onClick={()=>{const duties={...w.duties};delete duties[person];put({...w,duties})}}>멤버에게 맡기기</button>{modes.slice(0,3).map(m=><button aria-pressed={w.duties[person]===m} onClick={()=>put({...w,duties:{...w.duties,[person]:m}})}>{action[m]}</button>)}{onPick&&<button onClick={()=>onPick(person)}>상태 보기</button>}</div>
        <small>다른 멤버 일정 중 하루 최대 두 시간까지 실력이나 체력이 올라요. 휴가와 단체 일정이 우선이에요.</small></div>}
    </section>
  </>;
}
