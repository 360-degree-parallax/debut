import type {GameState} from './model';
import type {Rules} from './config';
import {programsFor} from './hand';
import {taskDef,forcedApproach} from './tasks';
import {debtStage} from './pressure-state';
import {timetable} from './week-grid';

import {personalDay} from './week-plan';
import {draft,available,issue,proposals,weeklyProgress,routine,solo,rest,ST,type Job,type StudioState} from './studio';
import {drawMissions,missions,pairWork,TRIP,type Mission,type Slate} from './weekly-missions';

import {open} from './story-mark';
import THEMES from '../../data/week-themes.json';

export type MissionWeek = {
  slate:Slate; blocked:string[]; selected?:string; /** 월요일에 함께 고른 둘째 목표(없으면 하나) */also?:string; seen:string[]; intro?:string; page?:number;
  editing?:boolean; previous:string[]; groupOnly:boolean; rehearsal:boolean;
  /** 월요일 목표 카드(week-theme.ts). go = 이야기를 본 뒤 이어서 확정 */
  cards?:import('./week-theme').ThemeCard[]; go?:true;
};
export const missionById=(id?:string)=>missions.find(m=>m.id===id);
export const currentMission=(w:StudioState)=>missionById(w.mission?.selected);
/** 이번 주에 고른 목표. 첫째가 대표(selected) */
export const goalIds=(m?:MissionWeek):string[]=>m?.selected?[m.selected,...(m.also?[m.also]:[])]:[];
/** 목표마다 「이것 하나만 고른 주」로 본 모습. 목표 하나를 보는 판정 · 글을 그대로 쓴다. 하나만 골랐으면 w 그대로 */
export function goalViews(w:StudioState):StudioState[]{
  const m=w.mission;
  if(!m?.also)return m?.selected?[w]:[];
  const {also:_,...one}=m;
  return goalIds(m).map(id=>({...w,goal:missionById(id)?.legacy??4,mission:{...one,selected:id}}));
}
/** 카드로 고른 주는 카드에 적힌 이름 · 조건을 어디서나 그대로 쓴다(DEC-338) */
const cardOf=(m?:MissionWeek)=>m?.cards?.find(c=>c.id===m.selected);
export const missionName=(w:StudioState):string=>w.mission?.also?goalViews(w).map(missionName).join(' · '):cardOf(w.mission)?.title??currentMission(w)?.name??(w.mission?'자유 편성':ST.goals[w.goal]??'');
export function displayMission(m:Mission,state?:MissionWeek):Mission{
  const card=cardOf(state),done=card?.id===m.id&&(THEMES.goals as Record<string,{done:string}>)[m.id]?.done;
  if(done&&!(m.id==='song'&&(state?.rehearsal||state?.groupOnly)))return {...m,name:card.title??m.name,condition:done};
  if(m.id!=='song')return m;
  if(state?.rehearsal)return {...m,condition:'수정안 리허설 마치기',gains:['지도 경험치']};
  if(state?.groupOnly)return {...m,condition:'서로 다른 이틀에 단체 연습하기',gains:['보컬','댄스','래핑']};
  return m;
}
export function missionHint(w:StudioState):string{
  if(w.mission?.also){const left=goalViews(w).filter(v=>!weeklyProgress(v).reached);return left.length?left.map(v=>missionHint(v)).join(' / '):'달성 완료'}
  const m=currentMission(w);
  if(!m)return '';
  if(weeklyProgress(w).reached)return '달성 완료';
  const distinct=m.id==='rest'&&!w.mission?.cards?'rest_dorm':m.id==='practice'?'practice_group':'';
  const n=distinct?new Set(w.receipts.filter(r=>r.task===distinct).map(r=>r.day)).size:
    m.id==='listen'?new Set(w.receipts.filter(r=>r.task==='care_talk'&&r.approach==='listen').flatMap(r=>r.members)).size:null;
  return displayMission(m,w.mission).condition+(n===null?'':' · '+n+'/2');
}

export function missionPending(w:StudioState){
  const m=w.mission;
  // DEC-210: 주간 목표 네 장 화면이 없어져 고르지 않아도 한 주를 시작함(고르기는 일정 메뉴에서)
  return !!m && !!(m.intro||m.editing);
}

// 평가와 주간표 모두 업무 종료 기록만 읽는다. 같은 날의 휴식 두 건은 한 번만 표시한다.
export function missionEvidence(w:StudioState):string{
  if(w.mission?.also)return goalViews(w).map(v=>missionEvidence(v)).join(' / ');
  const m=currentMission(w);
  if(!m)return '';
  const rows=w.receipts.filter(r=>Math.floor(r.day/7)===w.week);
  const day=(d:number)=>'월화수목금토일'[d%7]+'요일';
  const days=(list:typeof rows)=>{
    const names=[...new Set(list.map(r=>day(r.day)))];
    return (names.length?names.join(' · ')+'　':'')+names.length+'/2일';
  };
  const group=rows.filter(r=>r.task==='practice_group'||r.task==='train_team4');
  if(m.id==='rest'&&!w.mission?.cards)return days(rows.filter(r=>r.task==='rest_dorm'));
  if(m.id==='song'){
    const p=weeklyProgress(w);
    if(p.rehearsed)return '수정안 리허설 완료';
    if(w.groupOnly)return '단체 연습　'+days(group);
    return '개인 보컬 '+p.vocals.size+'명 · '+(p.reached?'합동 완료':p.vocals.size>=2?'이후 합동 연습 필요':'두 명을 마친 뒤 합동 연습');
  }
  const matches=rows.filter(r=>m.id==='rest'?r.task===TRIP:m.id==='group-video'?['넷이 끝까지 나온 영상','네 명 합동 촬영 완료'].includes(r.note):
    m.id==='field'?['현장','대외'].includes(taskDef(r.task)?.area??''):
    m.id==='joint'&&pairWork(r)||r.task===m.task&&(!m.approach||r.approach===m.approach));
  if(m.distinct==='days')return days(matches);
  if(m.distinct==='members')return '개인 면담 '+new Set(matches.flatMap(r=>r.members)).size+'/2명';
  const first=matches[0];
  if(first)return day(first.day)+' · '+(first.note||first.title);
  const partial=group.find(r=>r.note==='준희가 잘린 영상')??rows.find(r=>r.note==='세 명 연습본');
  return m.id==='group-video'&&partial?day(partial.day)+' · '+partial.note:displayMission(m,w.mission).condition+' · 0건';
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
    return !issue(x,{...w,day,jobs:list},R);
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
    // 모니터링 업무는 이제 고를 수 없음(DEC-338). 수첩에서 팬 글을 살펴보는 화면(팬층 PR)이 들어오면 연다
    if(m.id==='monitor')continue;
    if(m.distinct==='days'){if(groups.length>=2)feasible.add(m.id);continue}
    if(m.distinct==='members'){
      const talks=team.map(id=>({task:m.task!,approach:m.approach!,members:[id]}));
      if(programs.some(p=>p.task===m.task)&&talks.some((a,i)=>talks.slice(i+1).some(b=>
        days.some(d=>fits(d,[a,b])||(fits(d,[a])&&days.some(e=>e!==d&&fits(e,[b]))))
      )))feasible.add(m.id);
      continue;
    }
    if(jobs.some(j=>j.task===m.task&&(!m.approach||!forcedApproach(s,j.task)||forcedApproach(s,j.task)===m.approach)&&
      legal({...j,approach:m.approach??j.approach})))feasible.add(m.id);
  }
  for(const id of feasible)if(!open(s,'WEEK/'+id))feasible.delete(id);
  return {feasible,groupOnly,rehearsal};
}

export function needsSlate(s:GameState,w:StudioState){
  return !(s.opening?.weekReport&&!s.opening.weekReport.closed)&&(w.week>0||!!s.firstWeek08?.free)&&!w.mission&&!w.plan&&!w.receipts.length&&w.started===undefined&&s.day%7===0;
}
export function prepareMissions(s:GameState,R:Rules){
  if(!available(s,R))return;
  const w=draft(s,R);
  if(!needsSlate(s,w))return;
  const {feasible,groupOnly,rehearsal}=missionPool(s,w,R);
  const previous=w.priorSlate??[];
  const slate=drawMissions({seed:s.studio?.mission?.slate.seed??s.rng,week:w.week,previous,feasible,first:w.week===0,
    tired:s.members.some(m=>m.state.stamina<R.studio.lowStamina),cashShort:debtStage(s)>0});
  const blocked=slate.ids.filter(id=>!feasible.has(id));
  w.mission={slate,blocked,previous,seen:[],groupOnly,rehearsal};
  w.goal=4;
  s.studio=w;
}
/** DEC-210 주초에 골라 두는 추천 목표(일정 화면 한 줄에서 바꿈). 쉴 때면 회복, 아니면 rules weekDaily.goalPick에서 앞서는 것. 둘 다 없으면 이번 주 후보의 첫째. */
export function recommendMission(s:GameState,w:StudioState,R:Rules):string|undefined{
  const m=w.mission;
  if(!m)return;
  const open=m.slate.ids.filter(id=>!m.blocked.includes(id));
  const tired=s.members.some(x=>x.state.stamina<R.studio.lowStamina);
  return (tired&&open.includes('rest')?'rest':undefined)??R.weekDaily.goalPick.find(id=>open.includes(id))??open[0];
}
export function chooseMission(s:GameState,id:string,R:Rules){
  const w=s.studio,m=w?.mission,def=missionById(id);
  if(!w||!m||!def||!available(s,R)||s.day!==w.week*7||w.plan||w.receipts.length||w.started!==undefined||
    !m.slate.ids.includes(id)&&!m.cards?.some(c=>c.id===id)||m.blocked.includes(id)||m.intro)return false;
  const initial=!m.selected;
  m.selected=id;m.editing=false;delete m.also;
  w.goal=def.legacy??4;
  w.groupOnly=id==='song'?m.groupOnly:undefined;
  const noClip=id==='group-video'&&s.firstWeek08?.video===false;
  if(w.week===1&&!noClip&&!m.seen.includes(id)){m.intro=id;m.page=0}
  if(initial&&!w.calendar[0]&&!w.afternoons?.[0]&&!w.jobs.some(j=>j.card)&&w.jobs.length===1&&w.jobs[0]?.task==='practice_group'){
    w.day=-1;
    s.studio=draft(s,R);
  }
  return true;
}
export function finishIntro(w:StudioState){
  const m=w.mission;
  if(m?.intro){
    m.seen.push(m.intro);delete m.intro;delete m.page;
    // 함께 고른 목표의 이야기도 이어서 본다
    if(w.week===1&&m.also&&!m.seen.includes(m.also)){m.intro=m.also;m.page=0}
  }
}

// 금요일 보완은 실제 남은 오후 한 칸만 제안한다. 예약이나 오전 업무를 밀지 않는다.
export function fridayOption(s:GameState,w:StudioState,R:Rules){
  return fridayReview(s,w,R)?.jobs;
}
export function fridayReview(s:GameState,w:StudioState,R:Rules):{jobs?:Job[];reason?:string}|undefined{
  if(!w.mission?.selected||w.week!==1||s.day%7!==4||weeklyProgress(w).reached)return;
  if(w.mission.also){
    const left=goalViews(w).map(v=>fridayReview(s,v,R)).filter(x=>!!x);
    return left.find(x=>x.jobs)??left[0];
  }
  if(w.afternoons?.[4]||timetable(w.jobs,R).some(j=>j.half==='pm'||j.end>R.hand.slotMinutes.am))return {reason:'오후에 이미 일정이 있어요.'};
  const done=w.receipts;
  const vocalists=new Set(done.filter(r=>r.task==='train_solo'&&r.approach==='vocal').flatMap(r=>r.members));
  const candidates:Job[]=w.goal===0?[routine()]:
    w.goal===1?proposals(s,R).map(o=>o.job).filter(j=>['현장','대외'].includes(taskDef(j.task)?.area??'')):
    w.goal===2?w.mission.cards?[{task:TRIP,approach:'out',members:[]}]:done.some(r=>r.task==='rest_dorm')?[rest()]:[]:
    [...proposals(s,R).map(o=>o.job).filter(j=>j.task==='song_rehearsal'),
      ...(vocalists.size>=2||w.groupOnly&&done.some(r=>['practice_group','train_team4'].includes(r.task))?[routine()]:[])];
  let reason=w.goal===1?'오늘 잡을 수 있는 현장·대외 제안이 없어요.':
    w.goal===2?'오늘 두 번 쉬어도 하루만 인정돼요.':
    w.groupOnly?'서로 다른 이틀에 단체 연습을 해야 해요.':'두 명의 개인 보컬을 마친 뒤 단체 연습을 잡아 주세요.';
  for(const job of candidates){
    const jobs:Job[]=[...w.jobs,{...job,half:'pm'}];
    const problem=issue(s,{...w,jobs},R);
    if(!problem)return {jobs};
    reason=problem;
  }
  return {reason};
}
