import {additions,allowed,blocked,span} from './schedule';
import {FREE,validPlan,freeChoices} from './free-time';
import missions from '../../data/weekly-missions.json';
import { note } from './story-mark';
import {duoActOf} from './duo-practice';
import { WORK_TASK, openWork, workCardLock } from './member-work';
import { collectPractice } from './gallery';
import {weekRanges} from './week-growth';
import {reached} from './weekly-missions';
import {missionPending,currentMission,goalViews,missionName,missionHint,type MissionWeek} from './mission-flow';
import {planDuo,pendingDuo} from './duo';
import {cameraAnswer,tutCond} from './tutscene';
import {practiceQuestion} from './day1-practice';
import {shortIntro} from './tutorial-b';
import {personalDay,trackOrders} from './week-plan';
import {firstWeekend} from './first-week08';
import {timetable, endOfDay, morningFirst, jobName, type Half} from './week-grid';
import {render} from '../text/josa';
import {skillLevel,SKILL_NAME} from './manager';
import {settle,type Request} from './studio-scenes';
import {sjOnShootPlaced} from './seungjae';
import text from '../../data/studio.json';
import type { GameState, TaskOrder, Grade } from './model';
import type { Rules } from './config';
import {bundle} from "./week-grid";
import { approachOpen, approachOf, forcedApproach, taskDef, taskMinutes, type TaskResult } from './tasks';
import { HAND_DATA, SUPPORT_TEXT, catOf, cardTitle, defaultApproach, handActive, lessonOver, previewOrder, programsFor, taskCost ,noteGrow} from './hand';
import { enqueue } from './day';
import { FAN_IDS, FAN_TASK, fanBlock, fanCost, type FanId } from './dorm';
import { debtStage } from './pressure-state';
import { RECOG_TEXT, clientLevel, tierAtLeast, type GateId } from './recognition-state';
import { promoDone, promoReserve, signpostOn } from './signpost-state';
import { markBooked ,bookedCalendar,reservedDays,linkBooked} from './post-state';

export const ST = text;
import {duoOrder} from './duo-practice';
import {pruneLeft} from './leave-jobs';
import {fitMinutes,isCare,isDesk} from './care';
import { prepBlock,recordPrep } from './ending';
import {visitDone} from './morning-detail';
import {companyKept,companySlots,syncCompany,weekRuns,type CompanyTag} from './company-slots';
/** minutes = 함께 도는 일이 대표보다 길 때의 칸 시간(care.ts fitMinutes). 없으면 업무 시간 그대로 */
export type Job = Omit<TaskOrder,'uid'|'slot'> & {half?:Half;/** 회사가 잡은 칸(DEC-319): 시각과 이름 */company?:CompanyTag};
export type Mode = 'dance'|'vocal'|'rest'|'phone';
type Receipt = { parallel: Record<string,Mode>; minutes:number; id:string; day:number; title:string; approach?:string; grade:Grade; task:string; members:string[]; note:string; duo?:{with:string;video?:true}; urgentHalf?:boolean };
type CheckIn={cameraPlan?:boolean;cameraRow?:number;formation?:boolean;practiceV2?:boolean;day:number;at:number;job:Job;special?:boolean;answer?:'yes'|'no';uid?:string;done?:boolean;failed?:boolean;earned?:string[]};
export type StudioState = {
  duo?:ReturnType<typeof pendingDuo>;
  priorJobs?:Record<number,Job[]>; pinned?:string[];
  /** 빠진 멤버 때문에 이번 주에 비운 칸의 이유(화면 한 줄) */
  left?:string[];
  personal?:Record<string,string>;
  plan?: import('./week-plan').WeekPlan;
  /** 오늘 아침에 정한 세부(DEC-319, morning-detail.ts) */
  detail?: import('./morning-detail').Detail;
  /** 저녁 반응과 그 답이 바꾼 날(evening.ts, DEC-338) */
  eve?: import('./evening').Eve;
  wish?: import('./evening').Wish;
  /** 아침 화면에 한 줄로 보일, 추천이 바뀐 까닭 */
  note?: {day:number;act:string;text:string};
  /** 확정한 뒤 회사 일정이 들어와 빠진 일이 있음(company-slots.ts) */
  lost?:true;
  /** 오늘 아침의 추천 활동(today-swap.ts). 바꾼 뒤에도 되돌릴 수 있게 */
  rec?: {day:number;acts:Partial<Record<'am'|'pm'|'eve',string>>};
  /** 평일 자동 진행 기록(마지막 한 번). 결과 창을 닫으면 seen */
  runLog?: import('./week-auto').RunLog;
  weekendJobs?:Record<string,Job>; evenings?:Record<number,Job>; afternoons?:Record<number,Job>; starts?:Record<string,number>; paused?:boolean;
  selectedReply?:boolean|'special'; replyEnd?:number; actual?:Record<number,Job[]>;
  expectedGrowth?:Record<string,{low:number;high:number}>;
  checkIn?:CheckIn; baseline?:Record<string,{vocal:number;dance:number;rap:number}>;
  history?:number[]; sharedAt?:number; photoCalled?:boolean;
  stories?:import("./studio-events").Entry[];
  moments?:{day:number;index:number}[];
  /** 이번 주에 집중해서 키울 한 사람(week-lead.ts). 없으면 넷이 고르게 */ lead?:string;
  mission?:MissionWeek; priorSlate?:string[]; seenRequests?:number[];
  groupOnly?:boolean; week:number; goal:number; calendar:Record<number,Job>; day:number; jobs:Job[]; routes:number[];
  duties:Record<string,Mode>; receipts:Receipt[]; archive:string[]; started?:number; requests?:Request[];
};
/** 주간 목표마다 추가 일정 · 특별 선택의 중심 멤버 id(rules studio.leadByGoal, 빈 칸 = 없음). */
export const lead = (R:Rules,goal:number) => R.studio.leadByGoal[goal] ?? '';
export const weekNo = (s:GameState) => Math.floor(s.day/7);
export const studioDay = (s:GameState) => s.day % 7;
export const available = (s:GameState,R:Rules) => s.opening?.flow==='fixed4' && handActive(s,R) &&
  s.day>=R.studio.firstDay && s.phase==='morning' && !s.queue.length && !!s.hand && s.hand.day===s.day &&
  (!s.hand.slots.am && !s.hand.slots.pm && !s.hand.slots.eve || weekRuns(s) && [s.hand.slots.am,s.hand.slots.pm,s.hand.slots.eve].every(x=>!x||x.type==='fixed')) && !s.running;
const group = (s:GameState) => s.members.map(m=>m.id);
const all = [FREE,'slot_fit','slot_check','slot_listen','slot_local','slot_sign','slot_snack','slot_film','field_shoot','practice_group','rest_dorm','rest_out','care_dinner','fan_meeting','variety_solo','concert_door','overseas_offer',FAN_TASK];
export const participants = (s:GameState,j:Job) => all.includes(j.task)?group(s):j.members;
export const elapsed = (jobs:Job[]) => jobs.reduce((n,j)=>n+taskMinutes(j),0);
export const capacity = (s:GameState,R:Rules) => Math.max(0,Math.min(R.workdayMinutes,R.hand.slotMinutes.am+R.hand.slotMinutes.pm+R.hand.slotMinutes.eve)-(s.minute-R.dayStartMinute));
import { prepCost } from './shoot-partner';
export function jobCost(s:GameState,j:Job,R:Rules){
  const t=taskDef(j.task);
  if(j.task===FAN_TASK&&FAN_IDS.includes(j.approach as FanId))return fanCost(s,j.approach as FanId,R); // A1: 팬 행사 값은 rules fanEvent(DEC-129 ④)
  return Math.max(taskCost(j.task,R),t?-(approachOf(t,j.approach)?.always?.['co.balance']??0):0)+(j.card?prepCost(s,j.card):0);
}
/** 첫 주 홍보 일을 주간표에서 직접 잡을 수 있나(DAY 5~7 · 새 저장). */
const promoJob=(s:GameState,j:Job,R:Rules)=>{
  const P=R.signpost.tutPromo;
  return signpostOn(s)&&weekNo(s)===0&&P.days.includes(s.day)&&j.task===P.task&&j.approach===P.approach&&!j.members.length;
};
/** 팬 행사 일정(DEC-129 ④ → A1): 막힌 이유(없으면 ''). */
const fanJobBlock=(s:GameState,j:Job,R:Rules)=>j.task===FAN_TASK?fanBlock(s,j.approach as FanId,R):'';
/** 인지도 문이 여는 섭외(DEC-129 ③): 카드 틀에 문(tier)이 걸린 업무. */
const doorTask=(task:string)=>HAND_DATA.chance.some(c=>c.task===task&&!!c.tier);
export function proposals(s:GameState,R:Rules){
  const stage2=debtStage(s)===2;
  const reserved=reservedDays(s),week=Math.floor(s.day/7),linked=linkBooked(s);
  // 다음 주에 잡아 둔 제안은 이번 주 목록에 다시 나오지 않음(DEC-200)
  // 급한 일은 일정 칸에 넣지 않음(DEC-235, urgent-link.ts acceptUrgent)
  return (s.hand?.cards??[]).filter(c=>c.kind!=='urgent'&&c.expires>=s.day&&!linked.has(c.uid)&&!(Math.floor((reserved.get(c.uid)??-1)/7)>week)).map(c=>({
    title:cardTitle(c),reason:c.reason,days:c.expires-s.day,
    paid:stage2&&R.pressure.paidTasks.includes(c.task),                       // DEC-128: 대표가 잡아 온 돈 되는 일
    urgent:stage2&&R.pressure.paidTasks.includes(c.task),                     // 급함 표시(DEC-128 돈 되는 일)
    door:doorTask(c.task),                                                    // DEC-129 ③ 문이 여는 섭외
    client:clientLevel(s,R,c.task),                                            // DEC-129 ③ 단골 등급(0 = 처음)
    job:{task:c.task,approach:forcedApproach(s,c.task)??defaultApproach(s,c.task,c.approach,R)??'',members:[...c.members],card:c.uid} as Job
  }));
}
/** 「들어온 일」 목록 순서(A1): 급함(급한 일 · 돈 되는 일) → 문이 여는 섭외 → 단골 일 → 나머지. 같은 묶음 안에서는 들어온 순서 그대로. */
export function offerList(s:GameState,R:Rules){
  const rank=(o:ReturnType<typeof proposals>[number])=>o.urgent?0:o.door?1:o.client>0?2:3;
  return proposals(s,R).map((o,i)=>({o,i})).sort((a,b)=>rank(a.o)-rank(b.o)||a.i-b.i).map(x=>x.o);
}
/** 인지도 문이 오늘 처음 열렸을 때 알림 글(DEC-129 ③, data/recognition.json open). 없으면 빈 목록. */
export function doorNotices(s:GameState,R:Rules):string[]{
  const doors=s.recog?.doors??{};
  return R.recognition.gates.filter(g=>doors[g.id]===s.day&&tierAtLeast(s,R,g.id as GateId)).map(g=>RECOG_TEXT.open[g.id]).filter((x):x is string=>!!x);
}
/** 대표가 잡아 온 돈 되는 일이 있는지(DEC-128): 주간 목표 옆 대표 메모를 보일지. */
export const ceoPaid=(s:GameState,R:Rules)=>proposals(s,R).some(o=>o.paid);
/** 오늘 잡을 수 있는 팬 행사(A1): 문 · 쉬는 날 · 보류가 풀린 것만. 일정 한 칸을 차지함. */
export const fanOffers=(s:GameState,R:Rules)=>FAN_IDS.map(id=>({id,job:{task:FAN_TASK,approach:id,members:[]} as Job,block:fanBlock(s,id,R)}));
export function minutesByMember(w:StudioState,id:string,mode:Mode){
  return w.receipts.reduce((n,r)=>n+(r.parallel[id]===mode?r.minutes:0),0);
}
export const external=(task:string)=>['현장','대외'].includes(taskDef(task)?.area??'');
export function weeklyProgress(w:StudioState):{vocals:Set<string>;rehearsed:boolean;reached:boolean}{
  const vocals=new Set<string>(),groups=new Set<number>(),rests=new Set<number>();
  let together=false,video=false,field=false,rehearsed=false;
  for(const r of w.receipts){
    if(r.task==='train_solo'&&r.approach==='vocal')for(const id of r.members)vocals.add(id);
    if(r.task==='practice_group'||r.task==='train_team4'){
      groups.add(r.day);
      if(vocals.size>=2)together=true;
    }
    if(r.task==='rest_dorm')rests.add(r.day);
    if(r.note==='넷이 끝까지 나온 영상'||r.note==='네 명 합동 촬영 완료')video=true;
    if(external(r.task))field=true;
    if(r.task==='song_rehearsal')rehearsed=true;
  }
  const ready=rehearsed||together||!!w.groupOnly&&groups.size>=2;
  const m=currentMission(w);
  // 목표가 둘이면 둘 다 이뤄야 달성
  if(w.mission?.also)return {vocals,rehearsed,reached:goalViews(w).every(v=>weeklyProgress(v).reached)};
  return {vocals,rehearsed,reached:m&&(m.task||m.id==='rest'&&w.mission?.cards)?reached(m,w):!![video,field,rests.size>=2,ready][w.goal]};
}
export function weekHint(s:GameState,w:StudioState,R:Rules){
  const t=ST.weekly,p=weeklyProgress(w);
  if(w.goal===4||w.mission?.also)return missionHint(w);
  if(p.reached)return w.goal===3&&p.rehearsed?t.rehearsed:w.goal===3&&w.groupOnly?t.groupDone:t.complete[w.goal];
  if(w.goal===1){
    const job=w.jobs.find(j=>external(j.task));
    if(job)return t.booked.replace('{업무}',taskDef(job.task)!.name);
    const offer=proposals(s,R).find(o=>external(o.job.task)&&!issue(s,{...w,jobs:[o.job]},R));
    return offer?t.offer.replace('{업무}',offer.title):t.waiting;
  }
  if(w.goal===3){
    if(proposals(s,R).some(o=>o.job.task==='song_rehearsal'))return t.rehearsal;
    if(w.groupOnly)return t.groupOnly;
    return p.vocals.size>=2?t.ensemble:t.vocals.replace('{n}',String(p.vocals.size));
  }
}
export function summary(w:StudioState,closed=false){
  const done=w.receipts;
  if(w.week===0&&!w.mission)return `첫 주 · 합동 연습 ${done.filter(x=>x.task==='train_team4').length}회 · 업무 ${done.length}건`;
  const t=ST.weekly;
  if(w.mission&&!w.mission.selected)return '자유 편성 · 업무 '+done.length+'건';
  const status=weeklyProgress(w).reached?t.finished:closed?t.missed:t.working;
  return `DAY ${w.week*7+1}–${w.week*7+7} · ${missionName(w)} · ${status} · 업무 ${done.length}건`;
}
export const route = (w:StudioState) => w.routes[2]??-1;
export const independent = (w:StudioState,R:Rules) => new Set(w.receipts.filter(x=>x.task==='practice_group').map(x=>x.day)).size>=R.studio.independentAfter;
export const routine = ():Job=>({task:'practice_group',approach:'routine',members:[]});
export const rest = ():Job=>({task:'rest_dorm',approach:'dorm',members:[]});
export const solo = (id:string):Job=>({task:'train_solo',approach:'vocal',members:[id]});
/** 새 주의 처음 일정표: 첫 주에는 튜토리얼 홍보 일을 DAY 5 칸에 예약해 둠(DEC-131 ⑤ → A1). 플레이어가 바꿀 수 있음. */
export function initialCalendar(s:GameState,R:Rules,week:number):Record<number,Job>{
  const r=week===0&&!s.firstWeek08?.free?promoReserve(s,R):null;
  return r?{[r.day]:{task:r.task,approach:r.approach,members:[]}}:{};
}
export function draft(s:GameState,R:Rules,goal=0):StudioState{
  const prev=s.studio, week=weekNo(s), d=studioDay(s);
  const w:StudioState=prev?.week===week?structuredClone(prev):{week,goal,stories:structuredClone(prev?.stories),priorSlate:prev?.mission?.slate.ids??prev?.priorSlate,
    seenRequests:[...new Set([...(prev?.seenRequests??[]),...(prev?.week&&prev.checkIn?.answer?[prev.goal]:[])])],history:[...new Set([...(prev?.history??[]),...(prev?.moments??[]).map(x=>x.index)])],sharedAt:prev?.sharedAt,photoCalled:prev?.photoCalled,requests:structuredClone(prev?.requests??[]),day:-1,calendar:{...bookedCalendar(s,week),...initialCalendar(s,R,week)},jobs:[],routes:[],duties:{},receipts:[],archive:prev?[summary(prev,true),...prev.archive].slice(0,R.studio.archiveWeeks):[]};
  if(prev?.week===week-1)w.priorJobs=structuredClone(prev.actual);
  if(personalDay(s))return {...w,day:s.day,jobs:[]};
  // 그 사이 팀에서 빠진 멤버를 남은 칸에서 뺌(leave-jobs.ts)
  const cleared=pruneLeft(s,w,d,w.day===s.day);
  if(cleared.length)w.left=[...new Set([...(w.left??[]),...cleared.map(j=>render(ST.memberLeft.cleared,{업무:jobName(j)})??'')])];
  // 오늘 아침에 빠져 오늘 일이 하나도 남지 않으면 기본 일정으로 다시 채운다(비워 두면 확정한 주는 고칠 단추가 없어 진행이 멈춤)
  const refill=!!w.plan&&!!w.left?.length&&!w.jobs.length&&s.phase==='morning';
  if(w.day===s.day&&!refill)return checkReservations(s,w,R);
  w.day=s.day;
  const member=s.members[s.day%s.members.length];
  const focus=proposals(s,R).find(x=>x.job.task==='song_rehearsal');
  const plan=ST.plans[w.goal]?.[d];
  const canSolo=programsFor(s,R).some(p=>p.task==='train_solo'&&p.ok);
  w.jobs=[plan==='휴식'?rest():d===1&&member&&canSolo?solo(member.id):routine()];
  if(w.week>0&&w.goal===3){
    w.groupOnly??=!canSolo;
    const progress=weeklyProgress(w);
    const next=s.members.find(m=>!progress.vocals.has(m.id));
    if(focus&&!issue(s,{...w,jobs:[focus.job]},R))w.jobs=[focus.job];
    else if(!progress.reached&&!w.groupOnly&&canSolo&&next&&progress.vocals.size<2)w.jobs=[solo(next.id)];
    else if(!progress.reached)w.jobs=[routine()];
  }
  if(d===3&&route(w)===0)w.jobs=[routine()];
  if(d===2&&w.goal===0)w.jobs=[routine()];
  if(d===5&&w.receipts.some(x=>x.note==='세 명 연습본'||x.note==='준희가 잘린 영상'))w.jobs=[rest()];
  const booked=w.calendar[d];
  if(booked&&(booked.task!=='train_solo'||canSolo||booked.ending?.kind==='solo')&&!fanJobBlock(s,booked,R)&&!(w.week===0&&promoDone(s,R)&&promoJob(s,booked,R))&&!dilemma(s,w,R)&&!(d===3&&route(w)===0)&&booked.members.every(id=>group(s).includes(id)))w.jobs=[booked];
  const pm=w.afternoons?.[d];
  if(pm&&!dilemma(s,w,R)&&!(d===3&&route(w)===0)){
    if(!booked||w.jobs[0]!==booked)w.jobs=[];
    w.jobs.push({...pm,half:'pm'});
  }
  const eve=w.evenings?.[d];
  if(eve&&!dilemma(s,w,R)&&!(d===3&&route(w)===0))w.jobs.push({...eve,half:'eve'});
  if(firstJoint(s,R))w.jobs=[];
  if(s.firstWeek08 && s.day<7){delete w.calendar[5];delete w.calendar[6];delete w.afternoons?.[5];delete w.afternoons?.[6];if(firstWeekend(s))w.jobs=[]}
  return fitDay(s,checkReservations(s,syncCompany(s,w,R),R),R);
}
function checkReservations(s:GameState,synced:StudioState,R:Rules){
  const d=studioDay(s);
  // 월요일 이후 잔고나 멤버 상태가 바뀌어도 확정 주간표를 다시 열 수 없는 날이 막히지 않게 한다.
  if(synced.plan&&d<5&&s.phase==='morning'){
    // 주중 활동기 전환으로 공백기 전용 프로그램이 닫힐 수 있다.
    const programs=programsFor(s,R),weekly=weeklyPrograms(s,R);
    let cash=s.company.balance-synced.jobs.filter(x=>x.company||x.card||x.ending).reduce((sum,x)=>sum+jobCost(s,x,R),0);
    synced.jobs.forEach((j,i)=>{
      if(j.company||j.card||j.ending)return;
      const cost=jobCost(s,j,R);
      const expired=j.task==='field_escort'&&!dilemma(s,synced,R)&&!((s.schedule?.stock['audition'+j.members[0]]??-1)>=s.day);
      const closed=(j.task==='train_joint'||j.task==='train_variety')&&!dilemma(s,synced,R)&&
        !programs.some(p=>p.task===j.task)&&!weekly.some(p=>p.task===j.task&&p.approach===j.approach);
      const lessonFull=j.task==='lesson_ext'&&lessonOver(s,R,synced.jobs.slice(0,i+1));
      const why=lessonFull?SUPPORT_TEXT.ui.lessonLimit:closed?'활동 기간 변경':expired?'이미 사용한 제안':cost>0&&cash-cost<R.support.minBalance?'잔고 부족':j.task.startsWith('slot_')?blocked(s,j,synced.jobs.slice(0,i)):'';
      if(!why){cash-=cost;return}
      synced.jobs[i]={task:FREE,approach:'custom',members:[],individual:{members:{}},half:j.half};
      (synced.left??=[]).push(jobName(j)+' · '+why+' → 자율');
    });
  }
  return synced;
}
export function firstJoint(s:GameState,R:Rules){
  if(!R.opening.fixed4.cardDays.includes(s.day)||s.opening?.skipTips||s.opening?.t4?.skipped||s.opening?.t4?.coachOff)return;
  return proposals(s,R).find(o=>o.job.task===R.opening.fixed4.jointTask);
}
export function dilemma(s:GameState,w:StudioState,R:Rules){
  return !s.firstWeek08?.free&&s.day===R.studio.recordingDay && w.week===weekNo(s) && ['T01','T02','T03','T20'].every(id=>group(s).includes(id)) && s.members.length===4;
}
export function chooseRoute(s:GameState,w:StudioState,n:number,R:Rules){
  if(!dilemma(s,w,R)||![0,1,2].includes(n))return;
  if(w.plan && n!==route(w)){
    // 경로를 다시 골랐을 때 이전 경로에서만 잠겼던 칸은 복구한다.
    for(const slot of ['2-am','2-pm','3-am','3-pm']){
      if(w.plan.excluded[slot]==='recording:'+s.day)delete w.plan.excluded[slot];
      if(slot.startsWith('3-')&&n!==0)continue;
      if(!w.plan.edits.some(e=>e.slot===slot))w.plan.excluded[slot]='recording:'+s.day;
    }
  }
  w.routes[2]=n;
  w.jobs=[n===0?{task:'field_escort',approach:'route',members:['T01']}:n===1?routine():{task:'train_joint',approach:'free',members:['T03','T20']}];
}
// 기본 주간표에서 열어 둔 방식만 허용한다. 유료 촬영과 섭외는 원래 카드가 필요하다.
export const weeklyBasics=[
  {task:'train_variety',approach:'camera'},
  {task:'sched_rest',approach:'half'},
  {task:'pr_fan',approach:'letter'},
  {task:'pr_fan',approach:'live'}, // DEC-178 라이브 방송 블록(둘째 주부터)
  {task:'pr_monitor',approach:'quick'},
  {task:'co_report',approach:'plain'},
];
export function weeklyPrograms(s:GameState,R:Rules){
  return (s.day>=7||s.firstWeek08?.free)&&studioDay(s)<5&&(s.company.debutDay!=null||programsFor(s,R).some(p=>p.task==='train_solo'))?[...weeklyBasics,...taskDef('co_ceo')!.approaches.filter(a=>approachOpen(s,a,R)).map(a=>({task:'co_ceo',approach:a.id}))]:[];
}
const SOLO_GROUP:[string,string][]=[['train_solo',''],['lesson_ext',''],['pr_fan','letter'],['pr_fan','live'],['train_variety','camera'],['sched_rest','half']];
export function issue(s:GameState,w:StudioState,R:Rules){
  // 오후 편성표의 시각은 오전 8시 기준이다. 이미 마친 오전 분량을 두 번 차감하지 않는다.
  return validate(s,w,R,dayLimit(s,R));
}
/** 새 일정을 끼운 하루. 맨 뒤에 안 들어가면(저녁 일정이 먼저 있는 날) 앞쪽 빈 칸을 뒤에서부터 찾는다. 이미 잡은 일정의 칸은 옮기지 않는다 */
export function fitIn(s:GameState,w:StudioState,jobs:readonly Job[],job:Job,R:Rules):Job[]{
  const at=(i:number)=>[...jobs.slice(0,i),job,...jobs.slice(i)];
  const kept=timetable([...jobs],R).map(r=>r.half).join();
  for(let i=jobs.length;i>=0;i--){
    const next=at(i);
    if(!issue(s,{...w,jobs:next},R)&&(i===jobs.length||timetable(next,R).filter((_,n)=>n!==i).map(r=>r.half).join()===kept))return next;
  }
  return at(jobs.length);
}
/** 하루에 안 들어갈 때 validate가 돌려주는 말. UI가 「연습을 뺄까요?」 확인으로 바꿀지 가릴 때 쓴다. */
export const FIT_ERROR='오늘 안에 끝낼 수 없어요.';
/**
 * DEC-171 ③: 새 카드(job)가 오전 자동 배치로도 안 들어갈 때, 오늘 이미 잡은 연습·훈련 일정(카드가 아닌 것)을
 * 빼면 들어가는지 본다. 가장 적게 빼는 쪽(하나 → 둘, 짧은 것부터)을 골라 {jobs: 뺀 뒤 일정(새 카드 포함), dropped}를 돌려준다.
 * 안 들어가거나 다른 이유로 막히면 null. 외부 카드 · 고정 일정(합동 연습 · 주 첫 단계 · 미션)은 validate가 막아 빼지 않는다.
 */
export function dropToFit(s:GameState,w:StudioState,job:Job,R:Rules):{jobs:Job[];dropped:Job[]}|null{
  if(issue(s,{...w,jobs:[...w.jobs,job]},R)!==FIT_ERROR)return null;
  const pool=w.jobs.map((j,i)=>({j,i})).filter(x=>!x.j.card&&catOf(x.j.task)==='training')
    .sort((a,b)=>taskMinutes(a.j)-taskMinutes(b.j)||b.i-a.i);
  const ok=(gone:number[])=>{
    const jobs=[...w.jobs.filter((_,i)=>!gone.includes(i)),job];
    return issue(s,{...w,jobs},R)===''?{jobs,dropped:gone.map(i=>w.jobs[i]!)}:null;
  };
  for(const x of pool){const r=ok([x.i]);if(r)return r}
  for(const [n,a] of pool.entries())for(const b of pool.slice(n+1)){const r=ok([a.i,b.i].sort((p,q)=>p-q));if(r)return r}
  return null;
}
/** 「연습을 뺄까요?」 확인 글(data/studio.json dropPractice). 카드 이름 · 뺄 연습 이름에 조사를 맞춘다. */
export function dropText(job:Job,dropped:Job[]){
  const T=ST.dropPractice;
  const body=render(T.body,{업무:taskDef(job.task)?.name??job.task,일정:dropped.map(j=>j.task==='train_team4'?'네 명 합동 연습':jobName(j)).join(' · ')})??'';
  return {title:T.title,body,ok:T.ok,cancel:T.cancel,hint:T.hint};
}
const dayLimit=(s:GameState,R:Rules)=>capacity(s,R)+(s.day===1&&s.firstWeek08?.day2==='plan'?R.hand.slotMinutes.am:0);
/** 오늘 일정이 오후 긴 일정 때문에 하루를 넘으면 오전으로 자동 배치한 일정표를 돌려준다(없으면 그대로). 확정 지점에서 쓴다. */
export function fitDay(s:GameState,w:StudioState,R:Rules):StudioState{
  if(w.day!==s.day||s.day===1&&s.firstWeek08?.day2==='plan')return w;
  const jobs=morningFirst(w.jobs,R,dayLimit(s,R));
  return jobs?{...w,jobs}:w;
}
function validate(s:GameState,w:StudioState,R:Rules,limit:number){
  if(!available(s,R)||w.day!==s.day||w.week!==weekNo(s)||w.started===s.day)return '시간표를 다시 열어 주세요.';
  let jobs=w.jobs;
  const joint=firstJoint(s,R);
  const step=s.day===1&&s.firstWeek08?.day2;
  if(step==='result'||step==='junhee')return '오전 연습 결과를 먼저 확인해 주세요.';
  if(step==='plan'&&(jobs.length!==1||jobs[0]?.half!=='pm'))return '오후에 할 일을 하나 골라 주세요.';
  if(joint&&s.day===1&&shortIntro(s)&&jobs[0]?.task===joint.job.task&&jobs[0].approach!=='order')
    return '오늘 오전은 트레이너가 순서를 짚어요.';
  if(firstWeekend(s)||personalDay(s))return '주말은 개인 일정만 잡을 수 있어요.';
  if(joint && s.firstWeek08 && s.day===0 && jobs[0]?.card===joint.job.card &&
    (jobs.length!==2 || jobs[1]?.half!=='pm'||jobs[1].task!==joint.job.task ||jobs[1].members.join()!==joint.job.members.join()))
    return '오후 칸에도 합동 연습을 넣어 주세요.';
  if(joint&&jobs[0]?.card!==joint.job.card)return '합동 연습을 먼저 잡아 주세요.';
  if(!jobs.length)return '오늘 할 일을 하나 정해 주세요.';
  if(!companyKept(jobs,companySlots(s,studioDay(s),R)))return '회사 일정이 있는 시간이에요. 다른 칸을 골라 주세요.';
  if(lessonOver(s,R,jobs))return SUPPORT_TEXT.ui.lessonLimit; // 외부 레슨 주 한도는 손패 길과 같은 셈 · 같은 글
  const c=route(w);
  if(dilemma(s,w,R)&&(c<0||jobs[0]?.task!==['field_escort','practice_group','train_joint'][c]))return '승재에게 먼저 답해 주세요.';
  let times=timetable(jobs,R);
  // POST에서 두 칸짜리 촬영·공연을 넣을 때 이미 잡은 오후 일정을 자동으로 덮지 않는다.
  let occupied=0;
  for(const row of times){
    occupied=Math.max(occupied,row.half==='am'?0:row.half==='pm'?1:2)+span(row.job.task);
    if(row.job.card&&span(row.job.task)>1&&occupied>3)return FIT_ERROR;
  }
  if(times.some(row=>row.job.half==='am'&&row.half!=='am'))return '오전 일정을 먼저 조정해 주세요.';
  if((times.at(-1)?.end??0)>limit&&step!=='plan'){
    const fit=morningFirst(jobs,R,limit); // 긴 오후 일정은 오전으로 자동 배치
    if(fit){jobs=fit;times=timetable(jobs,R)}
  }
  if((times.at(-1)?.end??0)>limit)return '오늘 안에 끝낼 수 없어요.';
  if(jobs.filter(j=>R.pressure.paidTasks.includes(j.task)).length>Object.keys(R.hand.slotMinutes).length)return '오늘은 외부 일정을 더 잡을 수 없어요.';
  const taken=new Set<string>(),leave=jobs.filter(j=>j.task==='care_leave');
  let cash=s.company.balance;
  const free=programsFor(s,R).map(p=>p.task);
  if((w.week>0||s.firstWeek08?.free)&&studioDay(s)<5&&!dilemma(s,w,R))free.push(FREE,...additions.map(x=>x.id));
  const offer=s.schedule?.stock.offer;
  const escorts=jobs.filter(j=>j.task==='field_escort'&&!j.card&&!j.company&&!j.ending);
  if(escorts.length>1)return R.weekBlocks.text.offerUsed;
  if(offer&&s.day>offer-7&&s.day<=offer&&escorts.some(j=>s.schedule?.stock['audition'+j.members[0]]===offer))free.push('field_escort');
  // A+C: same duration, one explicit assignment per member and at most one manager.
  const basics=weeklyPrograms(s,R);
  // 데뷔 후에도 같은 주간표를 쓴다. 활동기와 공백기의 손패에는 개인 연습이 없다.
  if (s.company.debutDay!=null && basics.length) free.push('train_solo');
  if (jobs.some(j=>j.task===WORK_TASK)) {
    const song=openWork(s);
    const used=song?.sessions.some(x=>Math.floor(x.day/7)===w.week && Math.floor((x.day%7)/2)===Math.floor(studioDay(s)/2));
    if (!song || s.mode!=='offseason' || !basics.length || (!used && workCardLock(s,studioDay(s))))
      return '지금은 작업실을 예약할 수 없어요.';
    for (const j of jobs.filter(x=>x.task===WORK_TASK)) {
      const crew=bundle(j).filter(x=>x.task===WORK_TASK);
      const partner=song.partner && group(s).includes(song.partner) ? song.partner : undefined;
      if (j.card || j.approach!=='lead' || j.members[0]!==song.member ||
          crew.length!==(partner?2:1) || (partner && (crew[1]?.approach!=='partner'||crew[1]?.members[0]!==partner)))
        return '곡을 함께 만들 멤버를 확인해 주세요.';
    }
    free.push(WORK_TASK);
  }
  // 「사무실에 남기」(보고서 · 모니터링)는 멤버 일정과 같은 시간에 돈다. 매니저 자리는 하나라 한 칸에 하나.
  const desk=(x:Job)=>isDesk(x)&&!x.card&&!x.members.length&&(w.week>0||!!s.firstWeek08?.free)&&studioDay(s)<5;
  const clash='동시 일정의 참여자와 업무를 확인해 주세요.';
  const firstDuo=!!s.firstWeek08&&w.week===0; // DEC-214 · 237: 첫 주에도 둘이 연습(네 명 각자 묶음)을 받음
  for(const j of jobs){
    if(j.task===FREE&&(!validPlan(j.individual)||j.alongside?.length||j.card||j.watch||j.minutes!==undefined||j.ending))return clash;
    if(j.company)continue; // 회사가 잡은 칸은 위에서 그대로인지 봄
    if(j.minutes!==undefined&&fitMinutes(j).minutes!==j.minutes)return clash;
    const paper=(j.alongside??[]).filter(desk);
    if(bundle(j).filter(desk).length+Number(!!j.watch)>1||paper.some(x=>taskMinutes(x)>taskMinutes(j)))return clash;
    // 여기부터는 멤버들이 함께 하는 일만 본다
    const parts=bundle(j).filter((x,i)=>!i||!desk(x)), ids=parts.flatMap(x=>x.members);
    if(firstDuo&&duoActOf(j)==='duo'&&parts.every(x=>x.task==='train_solo'&&x.duoSync&&!x.card))continue;
    if(parts.length===1&&!j.watch){
      if(paper.length&&(j.card||dilemma(s,w,R)))return clash;
      continue;
    }
    // 챙기기: 매니저가 한 사람(둘) 곁에 있는 동안 나머지는 각자 연습.
    if(isCare(j.task)&&!j.watch&&(!paper.length||j.task==='care_leave')&&(w.week>0||s.firstWeek08?.free)&&studioDay(s)<5&&!dilemma(s,w,R)&&
      new Set(ids).size===ids.length&&ids.every(id=>group(s).includes(id)&&!leave.some(l=>l!==j&&l.members.includes(id)))&&
      parts.slice(1).every(x=>x.task==='train_solo'&&!x.card&&x.members.length===1&&['vocal','dance','rap','charm'].includes(x.approach)&&taskMinutes(x)<=taskMinutes(j)))continue;
    // POST 현장 동행 중 같은 시간에 나머지 멤버만 연습. 일반 주문의 인원 규칙은 유지한다.
    if(j.card&&j.task==='field_escort'&&!paper.length&&!j.watch&&j.members.length===1&&w.week>0&&studioDay(s)<5&&!dilemma(s,w,R)){
      const rest=parts.slice(1);
      const team=rest.length===1&&rest[0]!.task==='train_team4'&&rest[0]!.members.length===3;
      if(new Set(ids).size===ids.length&&ids.every(id=>group(s).includes(id)&&!leave.some(l=>l.members.includes(id)))&&
        rest.every(x=>{
          const def=taskDef(x.task),a=def&&approachOf(def,x.approach);
          return a&&approachOpen(s,a,R)&&taskMinutes(x)<=taskMinutes(j)&&
            (team||x.task==='train_solo'&&x.members.length===1);
        }))continue;
    }
    // 주간 일정 A+B: 네 명이 같은 시간에 각자 하는 일(개인 연습 · 레슨 + 연습 · 영상 편지 · 카메라 연습 · 반나절 휴식)도 한 칸에 묶는다.
    // 함께 도는 일은 주 업무보다 길 수 없다(주 업무가 끝날 때 함께 정산).
    const together=(x:Job)=>x.task===WORK_TASK?j.task===WORK_TASK:x.task==='train_solo'?['vocal','dance','rap','charm','weak'].includes(x.approach):
      j.task!=='train_solo'&&(x.task===j.task||j.task==='lesson_ext'&&x.task==='train_solo')&&SOLO_GROUP.some(([t,a])=>t===x.task&&(a===''||a===x.approach));
    if((!w.week&&!s.firstWeek08?.free)||studioDay(s)>=5||dilemma(s,w,R)||j.card||(j.task!==WORK_TASK&&!SOLO_GROUP.some(([t])=>t===j.task))||(j.task!=='train_solo'&&!basics.some(b=>b.task===j.task)&&!free.includes(j.task))||
      new Set(ids).size!==ids.length||
      parts.some(x=>!together(x)||x.members.length!==1)||
      parts.some(x=>x.card||(j.task==='train_solo'?taskMinutes(x)!==taskMinutes(j):taskMinutes(x)>taskMinutes(j)))||
      ids.some(id=>!group(s).includes(id)||leave.some(l=>l.members.includes(id))))return clash;
  }
  if(step==='plan'||s.day===2&&s.firstWeek08?.day3==='plan'&&jobs.some(j=>j.task==='co_report'&&j.half==='pm'))free.push('co_report');
  for(const [i,j] of jobs.entries()){
    if(j.company){
      if(leave.some(l=>participants(s,j).includes(l.members[0]!)))return '휴가와 다른 일정이 겹쳐요. 참여 멤버를 바꿔 주세요.';
      continue;
    }
    if(j.task==='co_ceo'){
      if(!allowed(j.task,times[i]!.half))return '이 시간에 배치할 수 없어요.';
      const why=blocked(s,j,jobs.slice(0,i));if(why)return why;
    }
    if(!j.ending&&(w.week>0||s.firstWeek08?.free)&&jobs.some(x=>x.half==='eve'||x.task.startsWith('slot_'))){
      const row=times[i]!;
      if(!allowed(j.task,row.half))return '이 시간에 배치할 수 없어요.';
      if(j.half&&j.half!==row.half)return '앞 일정과 시간이 겹쳐요.';
      const reason=blocked(s,j,jobs.slice(0,i));if(reason)return reason;
      if(span(j.task)>1&&times[i+1]&&times[i+1]!.start<row.start+span(j.task)*240)return '연속된 빈칸이 필요해요.';
      for(const m of s.members){
        if(jobs.filter(x=>{const t=taskDef(x.task),a=t?.approaches.find(y=>y.id===x.approach);
          return (!x.members.length||x.members.includes(m.id))&&(x.task==='slot_live'||(t?.success['m.stamina']??t?.success['all.stamina']??a?.always?.['m.stamina']??a?.always?.['all.stamina']??0)<=-10)}).length>2)return m.name+' · 고강도 활동은 하루 두 번까지예요.';
      }
    }
    const problem=prepBlock(s,j);
    if(problem)return problem;
    const t=taskDef(j.task),a=t&&approachOf(t,j.approach);
    if(!t||!a||!approachOpen(s,a,R))return '지금은 이 방식으로 진행할 수 없어요.';
    if(t.arity!==j.members.length||new Set(j.members).size!==t.arity||j.members.some(id=>!group(s).includes(id)))return '참여할 멤버를 다시 골라 주세요.';
    if(j.card){
      const h=s.hand?.cards.find(x=>x.uid===j.card);
      if(!h||taken.has(j.card)||h.task!==j.task||h.expires<s.day||h.members.join()!==j.members.join())return '이미 넣었거나 기한이 지난 제안이에요.';
      taken.add(j.card);
    }else if(!(firstDuo&&duoActOf(j)==='duo')&&!(s.firstWeek08&&s.day===0&&joint&&i===1&&j.task===joint.job.task&&(shortIntro(s)||j.approach===joint.job.approach))&&!j.ending&&!free.includes(j.task)&&!basics.some(x=>x.task===j.task&&x.approach===j.approach)&&!promoJob(s,j,R)&&!((w.week>0||s.firstWeek08?.free)&&studioDay(s)<5&&R.weekBlocks.extraTasks.includes(j.task))&&!(j.task===FAN_TASK&&!fanJobBlock(s,j,R))&&!(i===0&&dilemma(s,w,R)&&(c===0&&j.members.join()==='T01'||c===2&&j.members.join()==='T03,T20')))return '지금은 잡을 수 없는 일정이에요.';
    if(dilemma(s,w,R)&&i===0&&((c===0&&j.members.join()!=='T01')||(c===2&&j.members.join()!=='T03,T20')))return '참여 인원이 달라졌어요.';
    if(dilemma(s,w,R)&&c!==1&&i>0&&participants(s,j).includes('T01'))return '승재는 녹화 중이에요.';
    if(dilemma(s,w,R)&&c===1&&j.task==='field_escort'&&j.members.includes('T01'))return '오늘 승재의 녹화는 거절했어요.';
    if(leave.some(l=>l!==j&&participants(s,j).includes(l.members[0]!)))return '휴가와 다른 일정이 겹쳐요. 참여 멤버를 바꿔 주세요.';
    if(j.task!==FREE&&jobs.filter(x=>x.task===j.task).length>R.studio.repeatLimit)return '오늘은 같은 업무를 더 추가할 수 없어요.';
    if(j.task===FAN_TASK&&jobs.filter(x=>x.task===FAN_TASK).length>1)return '팬 행사는 하루에 하나만 열 수 있어요.';
    const cost=jobCost(s,j,R);
    cash-=cost;
    if(cost>0&&cash<R.support.minBalance)return '기존 일정 비용까지 합치면 회사 잔고가 부족해요.';
  }
  return '';
}
// 주간 목표마다 한 번. 오전에 실제로 추가할 수 있는 업무만 제안한다.
export function cameraSlot(s:GameState,w:StudioState,R:Rules){
  if(s.day===2&&s.firstWeek08?.day3==='plan')
    return timetable(w.jobs,R).find(r=>['practice_group','train_team4','field_shoot'].includes(r.job.task));
}
function checkInFor(s:GameState,w:StudioState,R:Rules):CheckIn|undefined{
  if(s.day===2&&s.firstWeek08?.day3==='plan'){
    const row=cameraSlot(s,w,R);
    return row?{day:2,formation:true,cameraRow:row.index,at:s.minute+row.start+29,job:row.job}:undefined;
  }
  if(shortIntro(s)&&s.day===0&&!w.checkIn&&w.jobs[0]?.task==='train_team4')
    return {day:0,formation:true,practiceV2:true,at:s.minute+practiceQuestion.at,job:w.jobs[0]};
  if(w.checkIn||!w.week||dilemma(s,w,R)||!['T01','T02','T03','T20'].every(id=>group(s).includes(id)))return w.checkIn;
  // 첫 체험 이후에는 주 초에 실제 연습·면담 기록을 만들 시간을 준다.
  if(w.mission&&w.seenRequests?.includes(w.goal))return;
  if(!w.mission&&w.week>1&&studioDay(s)<R.studio.opportunityDay)return;
  const job=[routine(),{task:'care_talk',approach:'listen',members:[lead(R,1)]},rest(),solo(lead(R,3))][w.goal];
  if(!job||w.jobs.flatMap(bundle).some(j=>j.task==='care_leave'||(w.goal!==0&&j.task===job.task&&j.members.join()===job.members.join())))return;
  // A2: 편성 두 칸이 꽉 차면 요청 없음. 실행 중 수락한 추가 일정만 실제 근무 종료까지 허용.
  const used=timetable(w.jobs,R).at(-1)?.end??0;
  const limit=w.goal===0?R.workdayMinutes-(s.minute-R.dayStartMinute):capacity(s,R);
  if(used>=capacity(s,R)||validate(s,{...w,jobs:[...w.jobs,job]},R,limit))return;
  return {day:s.day,at:s.minute+timetable(w.jobs,R)[0]!.start+Math.min(R.studio.interruptAfter,Math.floor(taskMinutes(w.jobs[0]!)/2)),job};
}
export function pendingCheckIn(s:GameState){
  const c=s.studio?.checkIn;
  return s.phase==='running'&&c&&c.day===s.day&&!c.answer&&s.minute>=c.at?c:undefined;
}
export function specialOption(s:GameState,R:Rules){
  const w=s.studio!,g=w.goal,t=ST.interrupts[g]!;
  if(!t)return {open:false,ready:false,enough:false,current:0,required:0,name:'',cost:0};
  const current=skillLevel(s,t.skill,R),required=R.studio.specialLevels[g]!;
  const jobs=s.running?[s.running.order,...s.queue]:s.queue;
  const done=w.receipts.some(r=>g===0?['practice_group','train_team4'].includes(r.task):
    g===1?r.task==='care_talk'&&r.members.includes(lead(R,1)):
    g===3&&r.task==='train_solo'&&r.approach==='vocal'&&r.members.includes(lead(R,3)));
  const ready=g===2?!jobs.some(j=>R.pressure.paidTasks.includes(j.task)||j.task.startsWith('field_')||j.task.startsWith('ext_')):done;
  const enough=g!==3||(s.members.find(m=>m.id===lead(R,3))?.state.stamina??0)>=R.studio.specialStamina+
    jobs.reduce((n,j)=>n+(participants(s,j).includes(lead(R,3))?Math.max(0,-(taskDef(j.task)?.success?.['all.stamina']??taskDef(j.task)?.success?.['m.stamina']??0)):0),0)
    +Math.abs(taskDef('train_solo')!.success['m.stamina']??0);
  return {open:current>=required&&ready&&enough,ready,enough,current,required,name:SKILL_NAME[t.skill],cost:g===3?R.studio.specialStamina:0};
}
export function answerCheckIn(s:GameState,R:Rules,accept:boolean|'special'){
  const c=pendingCheckIn(s),w=s.studio;
  if(!c||!w||!s.running)return false;
  if(c.formation){
    if(accept==='special')return false;
    if(c.cameraRow!==undefined&&!cameraAnswer(s,R,accept))return false;
    c.answer=accept?'yes':'no';
    if(c.practiceV2&&s.firstWeek08)s.firstWeek08.practiceAnswer=c.answer;
    w.selectedReply=undefined;
    return true;
  }
  if(accept==='special'){
    if(!specialOption(s,R).open)return false;
    c.special=true;
  }
  if(accept){
    const start=endOfDay(s,R)-R.dayStartMinute,j=c.job;
    const slot:'am'|'pm'|'eve'=start<R.hand.slotMinutes.am?'am':start<R.hand.slotMinutes.am+R.hand.slotMinutes.pm?'pm':'eve';
    const used=[s.running.order,...s.queue].some(q=>q.slot===slot);
    const uid='extra-'+s.day;
    s.queue.push({...j,uid,...(used?{}:{slot})});
    w.jobs.push(j);c.uid=uid;
    if(w.actual)w.actual[studioDay(s)]=[...w.jobs];
  }
  w.selectedReply=undefined;w.replyEnd=endOfDay(s,R);w.paused=false;
  c.answer=accept?'yes':'no';
  const aside=missions.find(m=>m.legacy===w.goal);
  if(aside){note(s,R,'ASIDE/'+aside.id,c.special?'special':c.answer);note(s,R,'ASIDE/'+aside.id);}
  return true;
}
/** 검증은 복제한 큐에서 끝내고, 모든 일정이 유효할 때만 제안을 소모한다.
 * 기존 연계와 긴급 대체 판정은 각 시간대의 첫 업무만 사용한다. */
export function launch(s:GameState,w:StudioState,R:Rules,interactive=false,cameraPlan?:boolean){
  if(interactive&&s.day===2&&s.firstWeek08?.day3&&s.firstWeek08.day3!=='plan')return false;
  if(missionPending(w)||(s.studio?.week===w.week&&missionPending(s.studio)))return false;
  if(issue(s,w,R))return false;
  w=fitDay(s,w,R);
  const pm=s.day===1&&s.firstWeek08?.day2==='plan';
  const split=interactive&&s.day===1&&shortIntro(s)&&!!firstJoint(s,R)&&w.jobs.length===1;
  const trial={...s,queue:[] as TaskOrder[]};
  const hand=s.hand!;
  const used=new Set<string>();
  const starts:Record<string,number>={};
  for(const {job:j,start} of timetable(w.jobs,R)){
    if(enqueue(trial,j.task,j.approach,j.members,R))return false;
    const order=trial.queue.at(-1)!;
    if(j.individual)order.individual=structuredClone(j.individual);
    if(j.alongside)order.alongside=structuredClone(j.alongside);
    if(j.minutes!==undefined)order.minutes=j.minutes;
    if(j.watch)order.watch=true;
    if(j.shortform)order.shortform=true;
    if(j.duoSync)order.duoSync=duoOrder(s,j);
    if(j.share)order.share=j.share;
    if(order.alongside)order.alongside=order.alongside.map(x=>x.duoSync?{...x,duoSync:duoOrder(s,x)}:x);
    if(j.half==='pm'||j.half==='eve')starts[order.uid]=(pm?R.dayStartMinute:s.minute)+start;
    const slot:'am'|'pm'|'eve'=start<R.hand.slotMinutes.am?'am':start<R.hand.slotMinutes.am+R.hand.slotMinutes.pm?'pm':'eve';
    if(!used.has(slot)){order.slot=slot;used.add(slot)}
    if(j.card)order.card=j.card;
    if(j.ending)order.ending={...j.ending};
  }
  const checkIn=interactive?checkInFor(s,w,R):w.checkIn;
  if(interactive&&checkIn?.cameraRow!==undefined&&cameraPlan!==undefined)checkIn.cameraPlan=cameraPlan;
  const baseline=w.baseline??Object.fromEntries(s.members.map(m=>[m.id,{vocal:m.skills.vocal,dance:m.skills.dance,rap:m.skills.rap}]));
  for(const q of trial.queue)if(q.card&&q.slot)hand.played[q.slot]=hand.cards.find(c=>c.uid===q.card)!;
  for(const c of hand.cards)if(c.kind==='chance'&&!c.follow&&!c.song&&trial.queue.some(q=>q.card===c.uid))markBooked(s,c,cardTitle(c)); // POST 메일함: 같은 제안을 「확정」으로
  if(!w.plan)noteGrow(s,R,hand.cards.filter(c=>trial.queue.some(q=>q.card===c.uid)));
  hand.cards=hand.cards.filter(c=>!trial.queue.some(q=>q.card===c.uid));
  if(split)s.firstWeek08!.day2='training';
  if(pm)s.firstWeek08!.day2='afternoon';
  const actual=pm?[...(w.actual?.[1]??[]),...w.jobs]:w.jobs;
  s.studio=structuredClone({...w,expectedGrowth:w.expectedGrowth??(w.receipts.length||w.plan?undefined:weekRanges(s,w,R)),checkIn,baseline,started:s.day,starts,paused:false,selectedReply:undefined,replyEnd:undefined,actual:{...w.actual,[studioDay(s)]:actual}});
  const duo=planDuo(s,trial.queue,R);
  s.studio.duo=duo?pendingDuo(duo.scene,s.day,trial.queue[duo.index]!.uid):undefined;
  trackOrders(s.studio,s.day,trial.queue.map(q=>q.uid),R);
  s.queue=trial.queue;s.phase='queue';
  return true;
}
import {rehearsal} from './call-work';
export function recordStudio(s:GameState,r:TaskResult,R:Rules){
  const w=s.studio;
  // DEC-235 일정 전 30분: 영수증만(면담 등 목표 · 부탁 판정용). 다른 멤버의 동시 활동 · 정산 없음
  if(r.order.urgentHalf){
    if(w&&w.week===weekNo(s)&&!w.receipts.some(x=>x.id===r.event.id))
      w.receipts.push({parallel:{},minutes:taskMinutes(r.order),id:r.event.id,day:s.day,title:r.def.name,approach:r.order.approach,grade:r.roll.grade,task:r.order.task,members:r.order.members,note:'',urgentHalf:true});
    return;
  }
  if(!w||w.started!==s.day||w.receipts.some(x=>x.id===r.event.id))return;
  const d=studioDay(s),c=route(w);
  const parallel:Record<string,Mode>={};
  if(!r.order.concurrent)for(const id of group(s))if(!bundle(r.order).some(j=>participants(s,j).includes(id)))parallel[id]=activity(s,w,r.order,id,R);
  let note='';
  if(d===2&&c===0&&r.order.task==='field_escort'&&r.order.members.includes('T01'))note='승재 녹화 동행';
  if(d===2&&c===2&&r.order.task==='train_joint'&&r.order.members.join()==='T03,T20')note='세 명 연습본';
  if((w.week>0||w.mission?.selected==='group-video')&&r.order.task==='practice_group'&&s.members.length===4){
    if(d===3&&c===0)note='준희가 잘린 영상';
    else if((d===2&&c===1)||d===5||(w.mission&&w.goal===0&&d===4&&r.order.slot==='pm'))note='넷이 끝까지 나온 영상';
    else if(w.goal===0&&d===2&&c<0)note='네 명 합동 촬영 완료';
  }
  const camera=w.checkIn?.cameraRow;
  if(s.day===2&&s.firstWeek08?.day3&&camera!==undefined&&w.receipts.filter(x=>x.day===s.day&&!x.urgentHalf).length===camera){
    s.firstWeek08.video=w.checkIn?.answer==='yes'&& !['fail','botch'].includes(r.roll.grade);
    if(s.firstWeek08.video)note='네 명이 함께 나온 연습 영상';
    else if(w.checkIn?.answer==='yes'&&tutCond(s,R,'extra')){
      s.firstWeek08.day3='retry';
      w.paused=true;
    }
  }
  const extra=w.checkIn;
  if(extra?.day===s.day&&extra.uid===r.order.uid){
    extra.done=true;
    extra.failed=!r.def.nocheck&&(r.roll.grade==='fail'||r.roll.grade==='botch');
    if(w.goal===0)note='네 명 합동 촬영 완료';
  }
  const result=recordPrep(s,r.order,r.roll.grade);
  if(result)note=result;
  const cue=rehearsal(s,r.order.task);
  if(cue&&!note)note=cue; // 기존 미션 판정용 영수증 문구는 보존
  w.receipts.push({parallel,minutes:taskMinutes(r.order),id:r.event.id,day:s.day,title:r.def.name,approach:r.order.approach,grade:r.roll.grade,task:r.order.task,members:r.order.members,note,...(r.order.duoSync?{duo:{with:r.order.duoSync.with,...(r.order.duoSync.video?{video:true as const}:{})}}:{})});
  visitDone(s,R,r.order,bundle(r.order).flatMap(x=>x.members));
  collectPractice(s,r.order.task,s.day*1440+s.minute);
  if(r.order.task===R.seungjae.shoot.task)sjOnShootPlaced(s,R); // 표승재 촬영 이벤트: 손패 칸 배치(game.ts hand.place)와 같은 조건 · 이벤트는 저장 한 판에 한 번(seungjae.ts)
  settle(s,w,R);
  if(w.week>0&&(!w.mission||(w.week===1&&!w.moments?.length))&&!dilemma(s,w,R)&&!w.moments?.some(x=>x.day===s.day)){
    const eligible=ST.pairs.map((p,i)=>!w.moments?.some(x=>x.index===i)&&
      !w.jobs.some(j=>j.task==='care_leave'&&j.members.some(id=>id===p.a||id===p.b))&&
      w.receipts.reduce((n,x)=>n+(x.day===s.day&&x.parallel[p.a]===p.mode&&x.parallel[p.b]===p.mode?x.minutes:0),0)>=R.studio.pairMinutes);
    const index=eligible.indexOf(true);
    if(index>=0)(w.moments??=[]).push({day:s.day,index});
  }
}
export function examLead(s:GameState,R:Rules){
  const left=s.checkpoint.day-s.day;
  if(!s.checkpoint.done&&left>0&&left<=R.studio.examLead)
    return ST.exam.filter(x=>s.members.some(m=>m.id===x.id))[(s.day+(s.opening?.step??0))%ST.exam.length];
}
export function activity(s:GameState,w:StudioState,j:Job,id:string,R:Rules):Mode{
  if(j.task===FREE&&j.individual){
    const a=freeChoices(s,j.individual).members.find(x=>x.m.id===id)?.action;
    return a==='rest'||a==='walk'?'rest':a==='dance'||a==='stage'?'dance':a==='comm'?'phone':'vocal';
  }
  const other=j.alongside?.find(x=>x.members.includes(id));
  if(other)return activity(s,w,other,id,R);
  const m=s.members.find(x=>x.id===id);
  if(w.jobs.some(o=>o.task==='care_leave'&&o.members.includes(id)))return 'rest';
  if(dilemma(s,w,R)&&[0,2].includes(route(w))&&id==='T01'&&j.task!=='field_escort')return 'phone';
  if(!participants(s,j).includes(id)){
    if(m?.state.stamina===0)return 'rest';
    if(dilemma(s,w,R)&&route(w)===2&&j.task==='train_joint')return 'dance';
    if(w.duties[id])return w.duties[id]!;
    if(m&&m.state.stamina<=R.studio.lowStamina)return 'rest';
    if(w.week>0){
      if(s.song?.stage==='parts'||s.song?.stage==='take'){
        if(s.song.firstVerse===id)return 'vocal';
        if(s.song.ending===id)return 'dance';
      }
      if(independent(w,R)&&studioDay(s)%2===0)return 'dance';
      if(ST.habits.find(h=>h.id===id)?.mode==='dance')return 'dance';
    }
    return 'vocal';
  }
  if(j.task.startsWith('rest')||j.task.startsWith('care_'))return 'rest';
  if(['fan_meeting','variety_solo','concert_door','overseas_offer'].includes(j.task))return 'vocal';
  if(j.task==='train_team4'||j.task==='practice_group'||j.approach==='dance'||j.task==='train_joint')return 'dance';
  if(j.task.startsWith('train')||j.task.startsWith('song')||j.task==='lesson_ext')return 'vocal';
  return 'phone';
}
