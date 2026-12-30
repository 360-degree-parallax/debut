// 회사 일정이 차지한 반나절(DEC-319): 방송 · 준비 고정 일정(activity.ts)과 월말 미달 특별 훈련(opening.ts)이 잡은 칸을
// 월요일 주간표의 「고정 칸」으로 바꾼다. 그날 아침의 손패 칸(type:'fixed')과 같은 일 · 같은 사람 · 같은 시간을 쓴다.
// 난수 · 화면을 쓰지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import type {Job,StudioState} from './studio';
import {todaySchedule} from './activity';
import {drillOn} from './opening';
import {approachOf,approachOpen,taskDef} from './tasks';
import {bestFocus} from './recommend';
import {personalDay} from './week-plan';
import {firstWeekend} from './first-week08';
import {timetable,type Half} from './week-grid';
import morning from '../../data/morning.json';

export type CompanyTag={time:string;label:string};
const HALVES:Half[]=['am','pm','eve'];
type Slots=Partial<Record<Half,Job>>;

/** plan-tools.ts project가 앞날 복사본에 붙이는 표시(저장되지 않음) */
export type Ahead={ahead?:true};
/** 회사 일정이 있는 날도 주간 일정대로 도는 판인가: 하루씩 넘기는 새 주간 일정(DEC-197)의 평일. 월요일이거나 이번 주를 이미 확정함. */
export const weekRuns=(s:GameState)=>(s.day>=7||!!s.firstWeek08?.free)&&!!s.firstWeek08&&s.day%7<5&&
  (s.day%7===0||!!(s as GameState&Ahead).ahead||!!s.studio?.plan?.daily&&s.studio.week===Math.floor(s.day/7));

const job=(R:Rules,half:Half,x:{task:string;approach:string;members:string[];time:string;label:string}):Job=>
  ({task:x.task,approach:x.approach,members:[...x.members],half,minutes:R.hand.slotMinutes[half],company:{time:x.time,label:x.label}});

/** 그날(이번 주 요일 번호) 회사가 잡은 칸. 오늘은 손패의 고정 칸 그대로, 앞날은 같은 규칙으로 미리 읽는다. */
export function companySlots(s:GameState,d:number,R:Rules):Slots{
  const day=s.day-s.day%7+d,out:Slots={};
  if(d>=5||day<s.day||s.opening?.flow!=='fixed4')return out;
  if(day===s.day&&s.hand?.day===day){
    for(const h of HALVES){const x=s.hand.slots[h];if(x?.type==='fixed')out[h]=job(R,h,x)}
    return out;
  }
  if(!s.activity&&!s.opening?.drill)return out; // 데뷔 전 대부분의 날: 볼 일정이 없음
  const at={...s,day,activity:s.activity&&structuredClone(s.activity)} as GameState; // 일정을 짜는 함수가 활동 기록을 채우므로 복사본에서
  if(personalDay(at)||firstWeekend(at))return out;
  const plan=todaySchedule(at,R);
  for(const h of HALVES){
    const x=plan[h];
    if(x)out[h]=job(R,h,{...x,members:x.members.filter(id=>s.members.some(m=>m.id===id))});
  }
  const D=R.opening.drill,t=taskDef(D.task),slot=D.slot as Half;
  if(t&&!out[slot]&&drillOn(at)&&s.members.length>=t.arity){
    const a=approachOf(t,D.approach),approach=a&&approachOpen(s,a,R)?a.id:t.approaches[0]!.id;
    out[slot]=job(R,slot,{task:D.task,approach,members:s.members.slice(0,t.arity).map(m=>m.id),time:D.time,label:morning.drill.label});
  }
  return out;
}
const sameCompany=(a?:Job,b?:Job)=>!a&&!b||!!a&&!!b&&a.task===b.task&&a.approach===b.approach&&a.members.join()===b.members.join()&&a.company?.label===b.company?.label&&a.company?.time===b.company?.time;
export const companyIn=(jobs:Job[],half:Half)=>jobs.find(j=>j.company&&(j.half??'am')===half);
/** 이 하루 일정이 회사 일정을 그대로 담고 있는가 */
export const companyKept=(jobs:Job[],slots:Slots)=>HALVES.every(h=>sameCompany(companyIn(jobs,h),slots[h]))&&jobs.filter(j=>j.company).length===HALVES.filter(h=>slots[h]).length;

const solo=(s:GameState,R:Rules):Job|undefined=>{
  const [main,...rest]=s.members.map(m=>({task:'train_solo',approach:s.practiceFocus?.[m.id]??bestFocus(s,R,m.id),members:[m.id]} as Job));
  return main&&{...main,...(rest.length?{alongside:rest}:{})};
};
/** 하루 일정에 회사 칸을 맞춘다. 겹친 일은 빠지고, 확정한 주에서 빈 반나절이 생기면 저장된 종목으로 각자 연습(DEC-319). */
export function fitCompany(s:GameState,jobs:Job[],slots:Slots,R:Rules,fill:boolean):Job[]{
  const rows=timetable(jobs,R).filter(r=>!r.job.company),am=R.hand.slotMinutes.am;
  const free=HALVES.filter(h=>!slots[h]);
  const own=rows.filter(r=>free.includes(r.half)&&!(r.half==='am'&&r.end>am&&slots.pm)); // 하루짜리 일은 반나절에 못 들어감
  const out:Job[]=[];
  for(const h of HALVES){
    if(slots[h]){out.push(slots[h]!);continue}
    const mine=own.filter(r=>r.half===h).map(r=>({...r.job,half:h}));
    const spare=h!=='eve'&&!mine.length&&fill&&jobs.length&&!own.some(r=>r.half==='am'&&r.end>am)?solo(s,R):undefined;
    out.push(...mine,...(spare?[{...spare,half:h}]:[]));
  }
  return out;
}
/**
 * 이번 주 남은 평일을 회사 일정과 맞춘다(편성표를 여는 아침마다). 바뀐 칸은 회사 사정이라 확정한 주의 원안도 함께 고쳐
 * 「지킨 칸」으로 센다. 위약금 · 의욕 · 바꾼 횟수는 건드리지 않는다.
 */
export function syncCompany(s:GameState,w:StudioState,R:Rules):StudioState{
  if(!weekRuns(s))return w;
  for(let d=s.day%7;d<5;d++){
    const slots=companySlots(s,d,R),today=w.day===w.week*7+d;
    const pm=w.afternoons?.[d],eve=w.evenings?.[d];
    const jobs=today?w.jobs:[...(w.calendar[d]?[w.calendar[d]!]:[]),...(pm?[{...pm,half:'pm' as const}]:[]),...(eve?[{...eve,half:'eve' as const}]:[])];
    if(companyKept(jobs,slots))continue;
    const next=fitCompany(s,jobs,slots,R,!!w.plan);
    // 확정한 뒤 들어온 일정이면 목표를 다시 살펴볼 표시를 남긴다(evening.ts heal)
    if(w.plan?.daily&&Object.keys(slots).length)w.lost=true;
    if(today)w.jobs=next;
    else for(const h of HALVES){
      const x=next.find(j=>(j.half??'am')===h),map=h==='am'?w.calendar:h==='eve'?(w.evenings??={}):(w.afternoons??={});
      if(x)map[d]=x;else delete map[d];
    }
    if(w.plan)for(const h of HALVES){
      const slot=d+'-'+h,row=timetable(next,R).filter(r=>r.half===h).map(r=>r.job);
      if(w.plan.edits.some(e=>e.slot===slot))continue;
      if(row.length)w.plan.original[slot]=structuredClone(row);else delete w.plan.original[slot];
    }
  }
  return w;
}
