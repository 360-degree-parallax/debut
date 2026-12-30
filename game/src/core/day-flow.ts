// DEC-197 「한 번 정하고 하루씩」: 하루 화면이 읽는 값과 저장 상태. 규칙 실행은 week-auto · studio가 그대로 한다.
// 화면 · 브라우저 API를 쓰지 않는다. 숨김 값(성공 확률 · 성장 한계)은 돌려주지 않는다.
import type {GameState} from './model';
import type {Rules,Fixture} from './config';
import type {Job,StudioState} from './studio';
import {draft} from './studio';
import {snap,type Snap} from './week-auto';
import {previewWeek,evalAverage} from './week-preview';
import {assignBlock,actFor,actOf} from './week-blocks';
import {isCare} from './care';
import {dayJobs,replaceJob,jobName,timetable} from './week-grid';
import {saveEdit} from './week-plan';
import {missionById,chooseMission,finishIntro,currentMission} from './mission-flow';
import {proposals} from './studio';
import {programsFor} from './hand';
import {arrived} from './chat';
import {isUrgentLink,urgentChipAsks} from './urgent-link';
import type {ChatThread} from './chat-model';

/** 하루 화면 저장 상태(새로고침해도 그 자리). */
export interface DayFlow{
  week:number;day:number;
  /** 이번 주 첫날 시작 전 */
  start:Snap;
  /** 오늘 시작 전 */
  before:Snap;
  /** 마친 날(금요일 정리에 쓰던 기록) */
  cuts:{day:number;title:string;skill:number;popularity:number}[];
  /** 알림으로 이미 내려온 연락 id */
  shown:string[];
  /** 저녁 칸을 지나 밤으로 넘어감(DEC-464). 선택 칸 */
  eve?:boolean;
}

/** 하루씩 진행을 쓰는 날. DEC-237: 자유 편성으로 시작한 판은 1주차도(옛 흐름의 첫 주만 그대로) */
export const dailyFrom=(s:GameState)=>s.day>=7||!!s.firstWeek08?.free;
/** 이번 주 평일을 확정해 하루씩 보는 중 */
export const dailyWeek=(s:GameState)=>!!s.studio?.plan?.daily&&s.studio.week===Math.floor(s.day/7);

/** 오늘 업무를 시작하기 직전에 부름(week-auto). 같은 날 두 번 불러도 처음 값을 지킴. */
export function openDay(s:GameState){
  const week=Math.floor(s.day/7),old=s.dayFlow;
  if(old?.day===s.day)return;
  const now=snap(s),same=old?.week===week;
  s.dayFlow={week,day:s.day,start:same?old!.start:now,before:now,cuts:same?old!.cuts:[],shown:old?.shown.slice(-40)??[]};
}

/**
 * 확정표는 바꿀 수 없으므로, 답해야 하는 급한 일이 아닌 제안은 다음 월요일까지 남긴다(가안).
 * 마감이 이번 주 안인 것만 늘리고 더 먼 마감은 그대로.
 */
export function keepOffers(s:GameState){
  const monday=(Math.floor(s.day/7)+1)*7;
  for(const c of s.hand?.cards??[])if(c.kind!=='urgent'&&c.expires>=s.day&&c.expires<monday)c.expires=monday;
}

// ── 값 ──────────────────────────────────────────────────
function averageOf(s:GameState,R:Rules,at:Snap){
  const then={...s,members:s.members.map(m=>({...m,skills:(at.members[m.id]?.skills??m.skills) as typeof m.skills}))};
  return evalAverage(then,R);
}
export function gainsSince(s:GameState,R:Rules,from:Snap){
  return {skill:evalAverage(s,R)-averageOf(s,R,from),popularity:s.group.popularity-from.popularity,
    fandom:s.group.fandom-from.fandom,balance:s.company.balance-from.balance};
}
export const tiredMembers=(s:GameState,R:Rules)=>s.members.filter(m=>m.state.stamina<R.studio.lowStamina)
  .map(m=>({id:m.id,name:m.name,stamina:Math.round(m.state.stamina)}));

// ── 요일 불빛 ────────────────────────────────────────────
export function jobLabel(s:GameState,R:Rules,jobs:Job[]):string{
  // 한 사람을 챙기는 날은 그 일이 그날 이름(나머지의 연습보다 먼저)
  const main=jobs.find(j=>isCare(j.task))??jobs.find(j=>j.company)??jobs[0];
  return main?actOf(actFor(s,R,main))?.name??jobName(main):'';
}
/** 합동 영상 주: 촬영이 들어간(들어갈) 날인가. 규칙은 studio.recordStudio — 수요일 · 금요일 오후의 라이브 연습 때 넷이 함께 찍고 영수증에 남음. */
const SHOOT_NOTES=['넷이 끝까지 나온 영상','네 명 합동 촬영 완료'];
export function shootDay(s:GameState,w:StudioState,date:number,R:Rules):boolean{
  if(currentMission(w)?.id!=='group-video')return false;
  const done=w.receipts.filter(r=>Math.floor(r.day/7)===w.week&&SHOOT_NOTES.includes(r.note));
  if(done.length)return done.some(r=>r.day===date);
  if(date<s.day||s.members.length!==4)return false;
  const films=(d:number)=>timetable(dayJobs(w,d),R).some(x=>x.job.task==='practice_group'&&(d===2||x.half==='pm'));
  return date%7===2?films(2):date%7===4&&films(4)&&!(s.day%7<=2&&films(2));
}
/** 불빛 줄 · 하루 화면 · 금요일 컷이 함께 쓰는 그날 이름 */
export function dayName(s:GameState,R:Rules,w:StudioState,date:number):string{
  const d=date%7,jobs=date<s.day?w.actual?.[d]??dayJobs(w,d):dayJobs(w,d);
  return shootDay(s,w,date,R)?currentMission(w)!.name:jobLabel(s,R,jobs);
}
export function lights(s:GameState,R:Rules,w:StudioState){
  const monday=w.week*7;
  return Array.from('월화수목금',(label,d)=>{
    const date=monday+d;
    return {label,name:dayName(s,R,w,date)||'여유',state:date<s.day?'done':date===s.day?'today':'next'} as const;
  });
}

// ── 월요일 목표 ──────────────────────────────────────────
/** 이 목표로 시작했을 때의 평일 칸. rules weekDaily.goalBlocks(월·화 / 수·목 후보, 앞부터). 금요일은 비워 둠. */
export function fillGoal(s:GameState,w:StudioState,R:Rules,mission?:string):StudioState{
  const table=R.weekDaily.goalBlocks[mission??'']??R.weekDaily.goalBlocks.default!;
  let next=w;
  for(let b=0;b<2;b++){
    for(const id of table[b]??[]){
      // 'vocal' = 넷 모두 보컬 연습(데뷔곡 준비)
      const vocal=id==='vocal'?Object.fromEntries(s.members.map(m=>[m.id,'vocal' as const])):undefined;
      const r=assignBlock(s,next,R,b,vocal?'practice':id,undefined,undefined,vocal);
      if(!r.error){next=r.next;break}
    }
  }
  const def=missionById(mission);
  if(def?.task)next=placeMission(s,next,R,def.task,def.approach);
  return next;
}
/** 목표가 요구하는 업무가 칸에 없으면 들어갈 수 있는 첫 칸에 넣는다(제안 카드 → 기본 프로그램). */
function placeMission(s:GameState,w:StudioState,R:Rules,task:string,approach?:string):StudioState{
  const has=(x:StudioState)=>[0,1,2,3,4].some(d=>dayJobs(x,d).some(j=>j.task===task&&(!approach||j.approach===approach)));
  if(has(w))return w;
  const card=proposals(s,R).find(o=>o.job.task===task)?.job;
  const program=programsFor(s,R).find(p=>p.task===task&&p.ok);
  const job=card??(program&&{task,approach:approach??program.approach,members:s.members.slice(0,program.arity).map(m=>m.id)});
  if(!job)return w;
  for(let d=s.day%7;d<5;d++)for(const half of ['am','pm'] as const){
    const next=replaceJob(w,d,half,0,approach?{...job,approach}:job,R);
    if(!saveEdit(structuredClone(s),w,structuredClone(next),R))return next;
  }
  return w;
}

export interface GoalPreview{skill:number;skillFrom:number;popularity:number;popularityFrom:number;stamina:number}
/** 저장을 바꾸지 않고 그 목표를 골랐을 때의 한 주 예상(성공 가정, week-preview). */
export function previewGoal(s:GameState,R:Rules,F:Pick<Fixture,'dailyRecovery'>,mission?:string):GoalPreview{
  const x=structuredClone(s);
  let w=draft(x,R);x.studio=w;
  if(mission&&chooseMission(x,mission,R)){if(x.studio)finishIntro(x.studio);w=draft(x,R)}
  const p=previewWeek(x,fillGoal(x,w,R,mission),R,F);
  const stamina=(rows:typeof p.now.members)=>rows.reduce((a,m)=>a+m.stamina,0)/Math.max(1,rows.length);
  return {skillFrom:p.now.average,skill:p.after.average,popularityFrom:p.now.popularity,popularity:p.after.popularity,
    stamina:stamina(p.after.members)-stamina(p.now.members)};
}

// ── 연락 알림 ────────────────────────────────────────────
const real=(t:ChatThread)=>t.kind!=='call'&&t.kind!=='junk'&&t.room!=='junk'&&
  t.lines.some(l=>l.from!=='manager'&&l.from!=='system'&&l.kind!=='note'&&l.kind!=='result');
/** 하루 화면에 모이는 연락: 오늘 온 것과 어제 와서 아직 안 읽은 것. 방 하나에 한 칸(가장 새것). */
export function dayContacts(s:GameState){
  const chipRooms=new Set(urgentChipAsks(s).map(t=>t.room)); // 「답할 일」 칩이 있는 방은 얼굴 알림을 겹치지 않음
  const rows=(s.chat?.threads??[]).filter(t=>{
    const age=s.day-Math.floor(t.at/1440);
    return !t.vars.casual&&real(t)&&!(isUrgentLink(t)&&t.status==='wait'&&chipRooms.has(t.room))&&arrived(s,t)&&(age===0||age===1&&!t.read);
  }).sort((a,b)=>a.at-b.at);
  const byRoom=new Map<string,{id:string;room:string;at:number;read:boolean;old:boolean;due:boolean;text:string;ids:string[]}>();
  for(const t of rows){
    const prev=byRoom.get(t.room);
    const line=t.lines.filter(l=>l.from!=='manager'&&l.from!=='system').at(-1);
    byRoom.set(t.room,{id:t.id,room:t.room,at:line?.at??t.at,read:(prev?.read??true)&&t.read,
      old:(prev?.old??true)&&Math.floor(t.at/1440)<s.day,
      // 오늘 안에 답해야 하는 것: 그날이 지나면 선택지가 사라지는 장면 톡
      due:!!prev?.due||t.status==='wait'&&t.tpl.startsWith('scene:')&&Math.floor(t.at/1440)===s.day,
      text:line?.text??'',ids:[...(prev?.ids??[]),t.id]});
  }
  return [...byRoom.values()].sort((a,b)=>a.at-b.at);
}
/** 다음 알림 한 건(하루 최대 maxToasts). 화면을 다시 열어도 내려온 것은 다시 안 내려옴. */
export function nextToast(s:GameState,R:Rules){
  const flow=s.dayFlow;
  if(!flow||flow.day!==s.day)return;
  const list=dayContacts(s).filter(c=>!c.old);
  if(list.filter(c=>c.ids.some(id=>flow.shown.includes(id))).length>=R.weekDaily.maxToasts)return;
  return list.find(c=>!c.read&&!c.ids.some(id=>flow.shown.includes(id)));
}
export function markToast(s:GameState,ids:string[]){
  if(!s.dayFlow)return;
  s.dayFlow.shown=[...new Set([...s.dayFlow.shown,...ids])];
}
