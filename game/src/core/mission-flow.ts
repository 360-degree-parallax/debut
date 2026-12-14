import type {GameState} from './model';
import type {Rules} from './config';
import {programsFor} from './hand';
import {taskDef,forcedApproach} from './tasks';
import {debtStage} from './pressure-state';
import {timetable} from './week-grid';

import {personalDay} from './week-plan';
import {draft,available,issue,proposals,energyCost,weeklyProgress,routine,solo,rest,ST,type Job,type StudioState} from './studio';
import {drawMissions,missions,type Mission,type Slate} from './weekly-missions';

export type MissionWeek = {
  slate:Slate; blocked:string[]; selected?:string; seen:string[]; intro?:string; page?:number;
  editing?:boolean; previous:string[]; groupOnly:boolean; rehearsal:boolean;
};
export const missionById=(id?:string)=>missions.find(m=>m.id===id);
export const currentMission=(w:StudioState)=>missionById(w.mission?.selected);
export const missionName=(w:StudioState)=>currentMission(w)?.name??(w.mission?'자유 편성':ST.goals[w.goal]??'');
export function displayMission(m:Mission,state?:MissionWeek){
  if(m.id!=='song')return m;
  if(state?.rehearsal)return {...m,condition:'수정안 리허설 마치기',gains:['지도 경험치']};
  if(state?.groupOnly)return {...m,condition:'서로 다른 이틀에 단체 연습하기',gains:['보컬','댄스','래핑']};
  return m;
}
export function missionHint(w:StudioState){
  const m=currentMission(w);
  if(!m)return '';
  if(weeklyProgress(w).reached)return '달성 완료';
  const distinct=m.id==='rest'?'rest_dorm':m.id==='practice'?'practice_group':'';
  const n=distinct?new Set(w.receipts.filter(r=>r.task===distinct).map(r=>r.day)).size:
    m.id==='listen'?new Set(w.receipts.filter(r=>r.task==='care_talk'&&r.approach==='listen').flatMap(r=>r.members)).size:null;
  return displayMission(m,w.mission).condition+(n===null?'':' · '+n+'/2');
}

// 검증에는 현재 손패와 직접 편성만 사용한다. 가상의 미래 제안이나 유료 새로고침을 가정하지 않는다.
export function missionPool(s:GameState,w:StudioState,R:Rules){
  const feasible=new Set<string>();
  const team=s.members.map(m=>m.id);
  const programs=programsFor(s,R).filter(p=>p.ok);
  const cards=proposals(s,R).map(o=>o.job);
  const groupOnly=!programs.some(p=>p.task==='train_solo');
  const debuted=typeof s.company.debutDay==='number'&&s.day>=s.company.debutDay;
  const days=Array.from({length:5},(_,d)=>7*w.week+d).filter(day=>day>=s.day&&!personalDay(s,day));
  function fits(day:number,jobs:Job[]){
    const d=day%7;
    const booked=[w.calendar[d],w.afternoons?.[d]&&{...w.afternoons[d]!,half:'pm' as const}].filter((j):j is Job=>!!j);
    const list=[...booked.filter(j=>j.half!=='pm'),...jobs,...booked.filter(j=>j.half==='pm')];
    const x:GameState={...s,day,minute:day===s.day?s.minute:R.dayStartMinute,hand:{...s.hand!,day}};
    return !issue(x,{...w,day,jobs:list},R)&&energyCost(x,list,R)<=s.manager.energy;
  }
  const legal=(j:Job)=>days.some(d=>fits(d,[j]));
  const free=programs.map(p=>({task:p.task,approach:p.approach,members:team.slice(0,p.arity)}));
  const jobs:Job[]=[...cards,...free];
  const recording=days.includes(R.studio.recordingDay)&&['T01','T02','T03','T20'].every(id=>team.includes(id))&&team.length===4;
  const rehearsal=cards.some(j=>j.task==='song_rehearsal'&&legal(j));
  const groups=days.filter(day=>fits(day,[routine()]));
  if(team.length===4&&(recording||groups.some(day=>day%7===2)))feasible.add('group-video');
  if(recording||cards.some(j=>['현장','대외'].includes(taskDef(j.task)?.area??'')&&legal(j)))feasible.add('field');
  if(days.filter(d=>fits(d,[rest()])).length>=2)feasible.add('rest');
  if(!debuted&&team.length===4&&(rehearsal||(groupOnly?groups.length>=2:
    groups.some(g=>days.some(d=>d<g&&fits(d,[solo(team[0]!),solo(team[1]!)]))||
      days.some(d=>d<g&&fits(d,[solo(team[0]!)])&&days.some(e=>d<e&&e<g&&fits(e,[solo(team[1]!)])))))))feasible.add('song');
  for(const m of missions){
    if(!m.task||debuted&&m.category==='데뷔 준비')continue;
    if(m.id==='monitor'&&!s.feed?.posts.some(p=>p.at<=s.day*1440+s.minute&&p.kind==='official'))continue;
    if(m.distinct==='days'){if(groups.length>=2)feasible.add(m.id);continue}
    if(m.distinct==='members'){
      const talks=team.map(id=>({task:m.task!,approach:m.approach!,members:[id]}));
      if(team.length>=2&&programs.some(p=>p.task===m.task)&&days.some(d=>fits(d,talks.slice(0,2))))feasible.add(m.id);
      continue;
    }
    if(jobs.some(j=>j.task===m.task&&(!m.approach||!forcedApproach(s,j.task)||forcedApproach(s,j.task)===m.approach)&&
      legal({...j,approach:m.approach??j.approach})))feasible.add(m.id);
  }
  return {feasible,groupOnly,rehearsal};
}

export function needsSlate(s:GameState,w:StudioState){
  return !(s.opening?.weekReport&&!s.opening.weekReport.closed)&&w.week>0&&!w.mission&&!w.plan&&!w.receipts.length&&w.started===undefined&&s.day%7===0;
}
export function prepareMissions(s:GameState,R:Rules){
  if(!available(s,R))return;
  const w=draft(s,R);
  if(!needsSlate(s,w))return;
  const {feasible,groupOnly,rehearsal}=missionPool(s,w,R);
  const previous=w.priorSlate??[];
  const slate=drawMissions({seed:s.rng,week:w.week,previous,feasible,
    tired:s.members.some(m=>m.state.stamina<R.studio.lowStamina),cashShort:debtStage(s)>0});
  const blocked=slate.ids.filter(id=>!feasible.has(id));
  w.mission={slate,blocked,previous,seen:[],groupOnly,rehearsal};
  w.goal=4;
  s.studio=w;
}
export function chooseMission(s:GameState,id:string,R:Rules){
  const w=s.studio,m=w?.mission,def=missionById(id);
  if(!w||!m||!def||!available(s,R)||s.day!==w.week*7||w.plan||w.receipts.length||w.started!==undefined||
    !m.slate.ids.includes(id)||m.blocked.includes(id)||m.intro)return false;
  const initial=!m.selected;
  m.selected=id;m.editing=false;
  w.goal=def.legacy??4;
  w.groupOnly=id==='song'?m.groupOnly:undefined;
  if(w.week===1&&!m.seen.includes(id)){m.intro=id;m.page=0}
  if(initial&&!w.calendar[0]&&!w.afternoons?.[0]&&!w.jobs.some(j=>j.card)&&w.jobs.length===1&&w.jobs[0]?.task==='practice_group'){
    w.day=-1;
    s.studio=draft(s,R);
  }
  return true;
}
export function finishIntro(w:StudioState){
  const m=w.mission;
  if(m?.intro){m.seen.push(m.intro);delete m.intro;delete m.page}
}

// 금요일 보완은 실제 남은 오후 한 칸만 제안한다. 예약이나 오전 업무를 밀지 않는다.
export function fridayOption(s:GameState,w:StudioState,R:Rules){
  if(!w.mission?.selected||w.week!==1||s.day%7!==4||weeklyProgress(w).reached)return;
  if(w.afternoons?.[4]||timetable(w.jobs,R).some(j=>j.half==='pm'||j.end>R.hand.slotMinutes.am))return;
  const done=w.receipts;
  const vocalists=new Set(done.filter(r=>r.task==='train_solo'&&r.approach==='vocal').flatMap(r=>r.members));
  const candidates:Job[]=w.goal===0?[routine()]:
    w.goal===1?proposals(s,R).map(o=>o.job).filter(j=>['현장','대외'].includes(taskDef(j.task)?.area??'')):
    w.goal===2?done.some(r=>r.task==='rest_dorm')?[rest()]:[]:
    [...proposals(s,R).map(o=>o.job).filter(j=>j.task==='song_rehearsal'),
      ...(vocalists.size>=2||w.groupOnly&&done.some(r=>['practice_group','train_team4'].includes(r.task))?[routine()]:[])];
  for(const job of candidates){
    const jobs:Job[]=[...w.jobs,{...job,half:'pm'}];
    if(!issue(s,{...w,jobs},R)&&energyCost(s,jobs,R)<=s.manager.energy)return jobs;
  }
}
