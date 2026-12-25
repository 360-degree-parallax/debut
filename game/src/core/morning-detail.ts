// 아침 세부(DEC-319 「월요일은 큰 일정, 아침은 세부」): 월요일에 잠근 활동은 그대로 두고, 그날 아침에 종목 · 집중할 한 명 · 찾아갈 방만 정한다.
// 추천이 이미 들어 있어 아무것도 안 바꾸면 월요일에 본 성장 그대로다. 바꾼 횟수 · 위약금 · 의욕은 건드리지 않는다(week-plan.ts keepToday).
// 난수 · 화면을 쓰지 않는다.
import {pairKey,type GameState,type TaskOrder} from './model';
import type {Rules,Fixture} from './config';
import type {Job,StudioState} from './studio';
import {draft,issue} from './studio';
import {actFor,actOf,FOCI,FOCUS_LABEL,FOCUS_SKILL,type Focus} from './week-blocks';
import {scheduleName} from './week-ac';
import {bundle,timetable,type Half} from './week-grid';
import {duoActOf} from './duo-practice';
import {deskNow,keepToday} from './week-plan';
import {isCare,isDesk,managerAway} from './care';
import {approachOpen,taskDef,taskMinutes} from './tasks';
import {previewToday} from './week-preview';
import {gain} from './points';
import {cardVisits,dayCards,defaultPicks,hearCards,settleVisit,type Axis,type HalfCards,type Picks} from './morning-card';

export const HALVES:Half[]=['am','pm'];
/** base = 손대기 전(추천) 일. 「넷이 고르게」를 누르면 언제나 여기로 돌아온다. room = 옛 저장의 고른 방, ok = 오늘 「하루 시작」을 눌렀음 */
export interface Detail{day:number;base:Partial<Record<Half,Job>>;room?:number;/** 고른 포토카드 */picks?:Picks;ok?:true}
export type DetailKind='solo'|'lesson'|'duo'|'team'|'content'|'care'|'rest'|'company'|'none';
export interface HalfDetail{
  half:Half;kind:DetailKind;name:string;job?:Job;
  /** 집중하는 한 명(개인 연습) · 레슨 받는 한 명 */
  lead?:string;
  foci:Record<string,Focus>;
  /** 곡 리허설처럼 방식이 둘 이상 열려 있을 때만 */
  ways:{id:string;label:string}[];way?:string;
}
export interface Room{ids:[string,string];focus:Focus}
export type Rec=Pick<Fixture,'dailyRecovery'>;

export const morningDone=(w:StudioState|null|undefined,s:GameState)=>w?.detail?.day===s.day&&!!w.detail.ok;
/** 지금 아침 세부 화면을 띄울 때인가: 하루씩 진행하는 확정한 주의 평일 아침 */
export function morningOpen(s:GameState,R:Rules):boolean{
  if(s.phase!=='morning'||s.day%7>4||!s.studio?.plan?.daily||s.studio.week!==Math.floor(s.day/7)||s.studio.started===s.day)return false;
  const w=draft(s,R);
  return !!w.jobs.length&&!morningDone(w,s);
}
const FOCUS_OF:Record<string,Focus>={vocal:'vocal',dance:'dance',rap:'rap',charm:'charm',allure:'charm'};
const jobOn=(w:StudioState,R:Rules,half:Half)=>timetable(w.jobs,R).find(r=>r.half===half)?.job;
const solos=(s:GameState,j:Job)=>{
  const parts=bundle(j);
  return !j.card&&!duoActOf(j)&&parts.filter(x=>!isDesk(x)).length===s.members.length&&
    parts.every(x=>isDesk(x)||x.task==='train_solo'&&!x.duoSync&&!x.ending&&x.approach in FOCUS_OF);
};
function kindOf(s:GameState,j?:Job):DetailKind{
  if(!j)return 'none';
  if(j.company)return 'company';
  if(isCare(j.task))return 'care';
  if(j.task.startsWith('rest_')||j.task==='sched_rest'||j.task==='care_dinner')return 'rest';
  if(duoActOf(j)==='duo')return 'duo';
  if(j.task==='lesson_ext'&&FOCUS_OF[j.approach])return 'lesson';
  if(solos(s,j))return 'solo';
  return /^(train_team4|train_drill|practice_|song_|train_open)/.test(j.task)?'team':'content';
}
export function halfDetail(s:GameState,w:StudioState,R:Rules,half:Half):HalfDetail{
  // 하루를 통째로 쓰는 일(짧은 휴가 등)은 오후에도 같은 일로 보인다
  const own=jobOn(w,R,half),job=own??(half==='pm'?timetable(w.jobs,R).find(r=>r.end>R.hand.slotMinutes.am)?.job:undefined),kind=kindOf(s,job);
  const parts=job?bundle(job).filter(x=>!isDesk(x)):[];
  const foci=Object.fromEntries(parts.flatMap(x=>x.members.length===1&&FOCUS_OF[x.approach]?[[x.members[0]!,FOCUS_OF[x.approach]!]]:[]));
  const t=job&&taskDef(job.task);
  const ways=job?.task==='song_rehearsal'&&t?t.approaches.filter(a=>approachOpen(s,a,R)).map(a=>({id:a.id,label:a.label})):[];
  const name=!job?'':job.company?job.company.label:actOf(actFor(s,R,job))?.name??scheduleName(job);
  return {half,kind,name,job,foci,
    lead:kind==='lesson'?job!.members[0]:parts.find(x=>x.share==='lead')?.members[0],
    ways:ways.length>1?ways:[],way:ways.length>1?job!.approach:undefined};
}
export const dayDetail=(s:GameState,w:StudioState,R:Rules)=>HALVES.map(h=>halfDetail(s,w,R,h));

// ── 바꾸기 ───────────────────────────────────────────────
const STALE='일정이 바뀌었어요. 다시 확인해 주세요.';
function change(s:GameState,R:Rules,halves:Half[],f:(j:Job,half:Half)=>Job|null):string{
  if(!morningOpen(s,R))return STALE;
  const w=draft(s,R),base={...(w.detail?.day===s.day?w.detail.base:{})};
  let bad=false;
  const jobs=timetable(w.jobs,R).map(({job,half})=>{
    if(!halves.includes(half))return {...job,half};
    base[half]??=structuredClone(job);
    const to=f(job,half);
    if(!to)bad=true;
    return {...(to??job),half};
  });
  if(bad)return STALE;
  const next:StudioState={...w,jobs,detail:{...(w.detail?.day===s.day?w.detail:{}),day:s.day,base}};
  const e=issue(s,next,R);
  if(e)return e;
  keepToday(s,w,next,R);
  return '';
}
const patch=(j:Job,f:(x:Job)=>Job):Job=>{
  const {alongside,...main}=j;
  return {...f(main as Job),...(alongside?{alongside:alongside.map(x=>isDesk(x as Job)?x:f(x as Job))}:{})} as Job;
};
/** 개인 연습 반나절. lead 없음 = 넷이 고르게. foci를 주지 않으면 추천 종목으로 */
export function soloWith(job:Job,base:Job,lead:string|null,foci?:Record<string,Focus>):Job{
  const rec=Object.fromEntries(bundle(base).map(x=>[x.members[0],x.approach]));
  return patch(job,({share:_,...x})=>({...x,approach:foci?.[x.members[0]!]??rec[x.members[0]!]??x.approach,
    ...(lead?{share:x.members[0]===lead?'lead' as const:'rest' as const}:{})}));
}
export const baseOf=(s:GameState,w:StudioState,half:Half,job:Job)=>(w.detail?.day===s.day?w.detail.base[half]:undefined)??job;
export function setSolo(s:GameState,R:Rules,half:Half,lead:string|null,foci?:Record<string,Focus>):string{
  if(lead&&!s.members.some(m=>m.id===lead)||Object.values(foci??{}).some(f=>!FOCI.includes(f)))return STALE;
  const w=draft(s,R);
  if(halfDetail(s,w,R,half).kind!=='solo')return STALE;
  return change(s,R,[half],j=>soloWith(j,baseOf(s,w,half,j),lead,foci));
}
/** 둘이 연습: 짝의 종목. 하루 같은 짝이라 오전 · 오후를 함께 바꾼다. */
export function setPair(s:GameState,R:Rules,ids:readonly string[],f:Focus):string{
  if(!FOCI.includes(f)||!roomsOf(s,draft(s,R),R).some(r=>r.ids.join()===ids.join()))return STALE;
  return change(s,R,HALVES,j=>duoActOf(j)==='duo'?patch(j,x=>ids.includes(x.members[0]!)?{...x,approach:f}:x):j);
}
export function setLesson(s:GameState,R:Rules,half:Half,f:Focus):string{
  if(!FOCI.includes(f)||halfDetail(s,draft(s,R),R,half).kind!=='lesson')return STALE;
  return change(s,R,[half],j=>({...j,approach:f==='charm'?'allure':f}));
}
export function setWay(s:GameState,R:Rules,half:Half,way:string):string{
  if(!halfDetail(s,draft(s,R),R,half).ways.some(x=>x.id===way))return STALE;
  return change(s,R,[half],j=>({...j,approach:way}));
}

// ── 고르기 줄(「넷이 고르게」 + 가장 크게 자랄 두 사람) ─────────────────
export interface SoloRow{lead:string|null;focus?:Focus;by:number;on:boolean}
/** 줄의 수 = 연습하는 사람 한 명이 그 종목에서 오르는 점수(고르게는 네 명의 평균). 실제 실행과 같은 계산(week-preview)이다. */
export function soloRows(s:GameState,R:Rules,F:Rec,half:Half):SoloRow[]{
  const w=draft(s,R),d=halfDetail(s,w,R,half);
  if(d.kind!=='solo')return [];
  const base=baseOf(s,w,half,d.job!),rec=Object.fromEntries(bundle(base).map(x=>[x.members[0]!,FOCUS_OF[x.approach]!]));
  const foci={...rec,...d.foci};
  const gains=(lead:string|null,with_:Record<string,Focus>)=>{
    const jobs=timetable(w.jobs,R).map(r=>({...(r.half===half?soloWith(r.job,base,lead,with_):r.job),half:r.half}));
    const p=previewToday(s,{...w,jobs},R,F)[half];
    return Object.fromEntries(s.members.map((m,i)=>{const k=FOCUS_SKILL[with_[m.id]!];return [m.id,p?gain(p.before.members[i]!.skills[k],p.after.members[i]!.skills[k],R):0]}));
  };
  const evenFoci=!d.lead?foci:rec,even=gains(null,evenFoci);
  const rows=s.members.map(m=>{const f=d.lead===m.id?foci:rec;return {lead:m.id,focus:f[m.id],by:gains(m.id,f)[m.id]!,on:d.lead===m.id}}).sort((a,b)=>b.by-a.by);
  const top=rows.slice(0,2),mine=rows.find(r=>r.on);
  if(mine&&!top.includes(mine))top[1]=mine; // 「더 보기」에서 고른 사람도 줄에 남는다
  return [{lead:null,by:Math.round(s.members.reduce((n,m)=>n+even[m.id]!,0)/Math.max(1,s.members.length)),on:!d.lead},...top];
}
export const rowLabel=(s:GameState,r:SoloRow)=>r.lead?(s.members.find(m=>m.id===r.lead)?.name.slice(1)??'')+' '+FOCUS_LABEL[r.focus!]:'';

// ── 매니저가 가는 곳 ──────────────────────────────────────
/** 오늘 둘씩 나뉘어 연습하는 두 방(나뉘지 않는 날은 빈 목록) */
export function roomsOf(s:GameState,w:StudioState,R:Rules):Room[]{
  const job=timetable(w.jobs,R).map(r=>r.job).find(j=>duoActOf(j)==='duo');
  if(!job)return [];
  const out:Room[]=[];
  for(const x of bundle(job)){
    const a=x.members[0],b=x.duoSync?.with;
    if(!a||!b||out.some(r=>r.ids.includes(a)))continue;
    out.push({ids:[a,b],focus:FOCUS_OF[x.approach]??'vocal'});
  }
  return out;
}
/** 둘이 정한 연습(T2)을 하기로 한 날: 그 짝을 보러 갈지 고른다. 종목을 바꾸면 평소 날 */
const pairDay=(s:GameState,rooms:Room[])=>{
  const o=s.memberPractice?.pairs?.offer;
  return !!o&&o.choice==='see'&&o.week===Math.floor(s.day/7)&&(o.done??s.day)===s.day&&rooms.some(r=>pairKey(...r.ids)===o.key&&r.focus===o.focus);
};
/** 데뷔 전 첫 네 주 동안만 방을 고른다(rules weekDaily.visitWeeks, #367). 동행 · 사무실 · 회사 일정이 있으면 묻지 않는다. */
export function visitRooms(s:GameState,w:StudioState,R:Rules):Room[]{
  if(s.day%7>4)return [];
  if(w.jobs.some(j=>j.company||managerAway(j))||deskNow(w))return [];
  const rooms=roomsOf(s,w,R);
  if((Math.floor(s.day/7)>=R.weekDaily.visitWeeks||s.company.debutDay!=null)&&!pairDay(s,rooms))return [];
  return rooms.length===2?rooms:[];
}
export interface Visit{
  day:number;/** day = 하루에 한 곳만 가던 때의 옛 기록 */half:Half|'day';
  /** practice = 연습실 · company = 회사 일정 · field = 현장 동행 · care = 한 사람 곁 · office = 사무실(옛 기록) */
  place:'practice'|'company'|'field'|'care'|'office';
  /** 그 방에 있던 사람 */
  ids:string[];task:string;focus?:Focus;
  /** 넷이 한 방에 있어도 곁에서 본 사람(포토카드의 두 사람). 없으면 ids와 같음 */
  who?:string[];
  /** chosen = 카드를 고름, plan = 월요일에 잡힌 일, usual = 갈 곳이 하나뿐인 연습 · 촬영 */
  source:'chosen'|'plan'|'usual';
  /** 다녀오면 오르는 것 · 실제로 올랐는가(끝난 뒤에만 있음) */
  rel?:Axis;gain?:boolean;
  /** 그 일정이 실제로 끝났는가. 시작만 하고 취소되면 비어 있다 */
  done?:true;
}
/** 하루 두 곳씩 여덟 주 남짓 */
const KEEP=112;
/** 오늘 매니저가 갈 곳(오전 · 오후). 회사 일정 · 현장 · 한 사람 곁은 정해져 있고, 연습은 고른 카드대로 */
export const visitPlan=(s:GameState,w:StudioState,R:Rules,picks:Picks=defaultPicks(s,dayCards(s,w,R))):Visit[]=>cardVisits(s,w,R,picks);
/** 「하루 시작」. 오늘 한 번만 기록된다. 숫자는 두 방 가운데 하나에 온종일 있기. 첫 네 주의 둘이 연습 날에 고르지 않고 부르면 이유를 돌려준다. */
export function confirmMorning(s:GameState,R:Rules,pick?:number|Picks):string{
  if(!morningOpen(s,R))return STALE;
  const w=draft(s,R),rooms=visitRooms(s,w,R),room=typeof pick==='number'?rooms[pick]:undefined;
  if(rooms.length&&!room&&typeof pick!=='object')return '찾아갈 방을 골라 주세요.';
  const list=dayCards(s,w,R),picks:Picks=typeof pick==='object'?pick:room?{am:room.ids.join('|'),pm:room.ids.join('|')}:defaultPicks(s,list);
  if(list.some(h=>h.kind==='pick'&&!h.cards.some(c=>c.id===picks[h.half])))return STALE;
  const e=issue(s,w,R);
  if(e)return e;
  const visits=cardVisits(s,w,R,picks);
  hearCards(s,w,R,picks);
  s.studio={...w,detail:{base:{},...(w.detail?.day===s.day?w.detail:{}),day:s.day,picks:{...picks},ok:true}};
  s.visits=[...(s.visits??[]).filter(x=>x.day!==s.day),...visits].slice(-KEEP);
  return '';
}
/** 카드 하나를 고른다. 시작하기 전까지 몇 번이든, 다른 화면에 다녀와도 남는다 */
export function setPick(s:GameState,R:Rules,half:Half,id:string):string{
  if(!morningOpen(s,R))return STALE;
  const w=draft(s,R),was:Omit<Detail,'day'>=w.detail?.day===s.day?w.detail:{base:{}};
  s.studio={...w,detail:{...was,day:s.day,picks:{...was.picks,[half]:id}}};
  return '';
}
/** 지금 골라 둔 카드. 활동을 바꿔 그 카드가 없어졌으면 처음 골라 두는 카드로 */
export function picksNow(s:GameState,w:StudioState,R:Rules,list:HalfCards[],promised?:readonly string[]):Picks{
  const kept=w.detail?.day===s.day?w.detail.picks:undefined,first=defaultPicks(s,list,promised);
  return Object.fromEntries(list.flatMap(h=>{const id=h.cards.find(c=>c.id===kept?.[h.half])?.id??first[h.half];return id?[[h.half,id]]:[]}));
}
/** 업무 하나가 끝날 때(recordStudio): 오늘 찾아간 곳의 일이 실제로 일어났는지 남기고, 다녀온 만큼 관계를 올린다. members = 함께 끝난 사람들 */
export function visitDone(s:GameState,R:Rules,order:TaskOrder,members:string[]){
  const half:Half=s.minute-taskMinutes(order)<R.dayStartMinute+R.hand.slotMinutes.am?'am':'pm';
  for(const v of visitsOn(s,s.day)){
    if(v.half!=='day'&&v.half!==half)continue;
    if(v.place==='office'||v.task===order.task&&(!members.length||members.some(id=>v.ids.includes(id))))v.done=true;
    if(v.done)settleVisit(s,R,v,order);
  }
}
export const visitsOn=(s:GameState,day:number):Visit[]=>(s.visits??[]).filter(x=>x.day===day);
export const visitOn=(s:GameState,day:number)=>s.visits?.find(x=>x.day===day);
