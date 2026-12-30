import {rememberPlan} from './plan-compare'
import {withLead} from './week-lead';
import {weekRanges} from './week-growth';
import {actFor} from './week-blocks';
import {noteGrow} from './hand';
import {note} from './story-mark';
import {goalIds,missionPending} from './mission-flow';
import {modeOn, weekday} from './calendar';
import type { GameState } from './model';
import { RULES, type Rules } from './config';
import type { TaskResult } from './tasks';
import { applyEvent, type Delta } from './events';
import {blocked,allowed} from './schedule';
import {Rng} from './rng';
import { resolveTask, taskDef, XP_BASE } from './tasks';
import { firstWeekend } from './first-week08';
import { skillLevel, SKILL_NAME } from './manager';
import { bundle, sideUid, dayJobs, timetable, type Half } from './week-grid';
import { DESK, fitMinutes, isDesk, managerAway } from './care';
import { draft, dropToFit, fitDay, issue,fitIn, FIT_ERROR, participants, jobCost, weeklyPrograms, type Job, type StudioState } from './studio';
import { won } from './ledger';
import type { Snapshot } from './report';
import { SKILL_LABEL } from './labels';
import { syncUrgentLink } from './urgent-link';
import { sealPractice } from './member-practice';
import { sealPair } from './pair-practice';

type Slots = Record<string, Job[]>;
type Change = { slot: string; before: Job[]; after: Job[]; day: number };
export interface WeekPlan {
  weekdaysOnly?: boolean;
  original: Slots;
  edits: Change[];
  excluded: Record<string,string>;
  completed: string[];
  /** DEC-171 ④: 카드·급한 일(카드가 붙은 일정)이나 긴 카드에 밀려 뺀 연습으로 바뀌었지만 지킨 것으로 세는 칸 */
  kept?: string[];
  orders?: Record<string,string[]>;
  gains?: Delta[];
  closed?: boolean;
  /** DEC-197 「한 번 정하고 하루씩」: 확정 뒤 금요일 빈칸(여유 칸) 말고는 못 바꾸고, 하루마다 버튼을 눌러야 넘어감 */
  daily?: boolean;
}
// _todo: codex 문구 — 확정한 주를 바꾸려 할 때 보이는 이유
export const WEEK_LOCKED='이번 주 일정은 다음 월요일까지 바꿀 수 없어요.';
/** 여유 칸 = 확정할 때 비어 있던 금요일 칸 */
const isSpare=(p:WeekPlan,slot:string)=>slot.startsWith('4-')&&!p.original[slot]?.length;
// 주말 이틀 = 매니저 개인 일정(A+B, DEC-173). 첫 주 안내가 끝난 뒤의 데뷔 준비 주간, 그리고 데뷔 뒤 공백기(PR #237).
// 데뷔 뒤 활동기 주말은 음악방송 · 현장 일정이 있어 팀 일정 그대로.
export function personalDay(s:GameState,day=s.day) {
  if (day<7 || !s.firstWeek08 || !s.calendar || weekday(day,s.calendar)<5) return false;
  if (s.company.debutDay==null) return s.mode==='active';
  return day>s.company.debutDay && modeOn(day,s.calendar,RULES)==='offseason';
}
export const studySkills = ['route','health','coach','negotiate','observe'] as const;
// 주말 학습 한 칸 경험(rules weekPlan.studyXp, 사용자 2026-12-14: 조금 느리게 0.5 — 한 능력 3레벨까지 약 10주)
export const studies = studySkills.map(skill => ({skill, label: SKILL_NAME[skill]+' 학습', xp: RULES.weekPlan.studyXp ?? XP_BASE}));

// 슬롯마다 완료 이벤트 한 번만 적용. 편집하거나 TEAM을 보는 동안에는 경험치 변화가 없다.
export function completeStudy(s: GameState, R: Rules, half: Half, by?: number) {
  const first = firstWeekend(s);
  if (!first && (!personalDay(s) || s.studio?.day !== s.day)) return false;
  const index = (weekday(s.day,s.calendar!) === 5 ? 0 : 2) + Number(half === 'pm');
  const label = first ? s.firstWeek08!.personal[index] : s.studio?.personal?.[key(s.day%7,half)];
  const item = studies.find(x=>x.label===label);
  if (!item) return false;
  const xp=by??item.xp;
  return award(s,R,'study:'+s.day+':'+half,[{kind:'xp',skill:item.skill,by:xp}],item.label+' · 경험 +'+xp);
}

const choices=[['빵집','조조 영화'],['친구와 네 컷','음반점'],['빨래방','산책'],['라디오','동네 상영회']];
export function personalChoices(s:GameState,day:number,half:Half){
  if(!personalDay(s,day))return [];
  const i=(weekday(day,s.calendar!)===5?0:2)+(half==='pm'?1:0);
  return [...choices[i]!,'휴식',...studies.map(x=>x.label)];
}
const halves: Half[] = ['am','pm','eve'];
const key = (day:number,h:Half) => day+'-'+h;
const signature = (j:Job) => JSON.stringify([j.task,j.approach,[...j.members].sort(),j.card,j.alongside,j.watch,j.ending,j.individual]);
const same = (a:Job[],b:Job[]) => a.map(signature).join('|')===b.map(signature).join('|');
function slots(w:StudioState,R:Rules) {
  const result:Slots = {};
  for(let d=w.day-w.week*7;d<7;d++){
    for(const row of timetable(dayJobs(w,d),R)) (result[key(d,row.half)]??=[]).push(row.job);
  }
  for(const [k,j] of Object.entries(w.weekendJobs??{}))result[k]=[j];
  for(const [slot,approach] of Object.entries(w.personal??{})){
    if(Number(slot[0])>=w.day%7)result[slot]=[{task:'personal',approach,members:[]}];
  }
  return result;
}
function award(s:GameState,R:Rules,id:string,deltas:Delta[],log:string) {
  return applyEvent(s,{id:'week-plan:'+id,day:s.day,minute:s.minute,kind:'week_plan',deltas,contacts:[],memories:[],log},R).applied;
}
const unchanged = (w:StudioState,v:StudioState,R:Rules) =>
  w.day===v.day && w.mission?.selected===v.mission?.selected && w.mission?.also===v.mission?.also && w.goal===v.goal && w.plan?.edits.length===v.plan?.edits.length &&
  JSON.stringify(slots(w,R))===JSON.stringify(slots(v,R));

/** 편집이 끝난 원안에서 종류별로 한 번만 기록한다. 고정 업무와 매니저 개인 주말은 건너뛴다. */
function markConfirmedWeek(s:GameState,w:StudioState,original:Slots,R:Rules) {
  const from=w.week*7;
  const jobs=Object.entries(original).filter(([slot])=>Number(slot[0])<5)
    .flatMap(([,batch])=>batch).filter(j=>!j.company && !j.concurrent && !j.urgentHalf);
  const acts=new Set(jobs.map(j=>actFor(s,R,j)).filter(Boolean));
  const mark=(id:string,answer:string)=>{
    if((s.story?.seen[id]??-1)>=from)return;
    note(s,R,id,answer);note(s,R,id);
  };
  for(const id of acts)mark('ACT/'+id,'put');
  for(const goal of goalIds(w.mission))mark('WEEK/'+goal,'pick');
  noteGrow(s,R,(s.hand?.cards??[]).filter(c=>jobs.some(j=>j.card===c.uid)),from);
}
export function confirmWeek(s:GameState,w:StudioState,R:Rules,opts:{daily?:boolean}={}) {
  if(missionPending(w) || (s.studio && missionPending(s.studio)) || (!w.week&&!s.firstWeek08?.free) || w.plan || s.phase!=='morning'|| w.started===s.day || !unchanged(draft(s,R),w,R))return false;
  const next=structuredClone(w.lead?withLead(s,w,w.lead):w),original=structuredClone(slots(next,R));
  if(!Object.keys(original).length)return false;
  const weekdaysOnly=true;
  next.plan={weekdaysOnly,original,edits:[],excluded:{},completed:[],...(opts.daily?{daily:true}:{})};
  const count=10+Object.keys(original).filter(k=>k.endsWith('-eve')&&Number(k[0])<5).length;
  if(Object.keys(original).filter(k=>Number(k[0])<5).length===count)
    award(s,R,'full:'+w.week,[{kind:'xp',skill:'route',by:R.weekPlan.routeXp}],'주간 '+count+'칸 사전 편성 · 동선 경험 획득');
  next.expectedGrowth=weekRanges(s,next,R);
  rememberPlan(s,next,R);
  s.studio=next;
  sealPractice(s,next);sealPair(s,next);
  markConfirmedWeek(s,next,original,R);
  return true;
}

export function editCost(s:GameState,w:StudioState,next:StudioState,R:Rules) {
  const cfg=R.weekPlan, negotiate=skillLevel(s,'negotiate',R);
  const before=slots(w,R),after=slots(next,R),changes:Change[]=[];
  const dropped=new Set<string>(),cancelled:Job[]=[];
  for(const slot of new Set([...Object.keys(before),...Object.keys(after)])){
    const old=before[slot]??[], jobs=after[slot]??[];
    if(same(old,jobs))continue;
    if([...old,...jobs].every(j=>j.task==='personal'))continue;
    changes.push({slot,before:old,after:jobs,day:s.day});
    const delay=w.week*7+Number(slot[0])-s.day;
    for(const j of old)if(j.card && s.post?.cases[j.card]?.status==='booked' &&
      !Object.values(after).flat().some(x=>x.card===j.card))cancelled.push(j);
    if(!w.plan||!old.length)continue;
    // 기존 업무를 그대로 유지하며 추가한 경우 교체 비용은 없다.
    const assignments=(list:Job[])=>list.flatMap(job=>[
      ...bundle(job).map(x=>signature({...x,alongside:undefined,watch:undefined})),
      ...(job.watch?['watch']:[])
    ]);
    const remaining=assignments(jobs);
    if(assignments(old).every(j=>{
      const i=remaining.indexOf(j);
      if(i<0)return false;
      remaining.splice(i,1);
      return true;
    }))continue;
    if(delay===0){
      const staying=new Set(jobs.flatMap(bundle).flatMap(j=>participants(s,j)));
      for(const id of old.flatMap(bundle).flatMap(j=>participants(s,j)))if(!staying.has(id))dropped.add(id);
    }
  }
  const fee=cancelled.length*cfg.cancelWon[negotiate]!;
  const clientLoss=cfg.clientLoss[negotiate]!;
  const names=s.members.filter(m=>dropped.has(m.id)).map(m=>m.name);
  const text=[
    names.length?names.join(' · ')+' 의욕 −'+cfg.motivation:'',
    fee?'위약금 '+won(fee)+' · 거래처 실적 감소':''].filter(Boolean).join(' / ');
  const locked=!!w.plan?.daily&&changes.some(c=>!isSpare(w.plan!,c.slot));
  const error=locked?WEEK_LOCKED:fee && s.company.balance-fee<Math.max(0,R.support.minBalance+next.jobs.reduce((n,j)=>n+jobCost(s,j,R),0))?'위약금과 일정 비용이 부족해요.':'';
  return {changes,fee,clientLoss,cancelled,dropped,text,error};
}

/** HOME 카드 미리보기와 확정이 같은 편성표에서 같은 잠금·비용 검사를 거친다. */
export function previewCardEdit(s:GameState,w:StudioState,job:Job,R:Rules) {
  let next={...w,jobs:fitIn(s,w,w.jobs,job,R)};
  const problem=issue(s,next,R);
  const fit=problem===FIT_ERROR?dropToFit(s,w,job,R):null;
  if(fit)next={...w,jobs:fit.jobs};
  const error=problem&&!fit?problem:editCost(s,w,next,R).error;
  return {next,error,dropped:error?undefined:fit?.dropped};
}

// 편성, 제안 수락, LINK 응답의 공통 확정 지점. 화면의 오래된 편집본은 거절한다.
/** later: 오늘이 아닌 뒤의 날만 바꾸는 편집(LINK 급한 일 답, DEC-227) — 일정이 도는 중 · 밤에도 받는다. 잠금 · 비용 검사는 같다. */
export function saveEdit(s:GameState,w:StudioState,next:StudioState,R:Rules,opts:{later?:boolean}={}) {
  if(!opts.later&&(s.phase!=='morning'||w.started===s.day)||!unchanged(draft(s,R),w,R))return '일정이 바뀌었어요. 다시 확인해 주세요.';
  const c=editCost(s,w,next,R);
  if(c.error)return c.error;
  const out=structuredClone(fitDay(s,next,R)); // 비용은 고른 그대로 · 저장은 오전 자동 배치 뒤
  if(w.plan){
    out.plan=structuredClone(w.plan);
    out.plan.edits.push(...structuredClone(c.changes));
    for(const change of c.changes)delete out.plan.excluded[change.slot];
  }
  const deltas:Delta[]=[];
  if(c.fee)deltas.push({kind:'company',key:'balance',by:-c.fee,cat:'위약금'});
  for(const member of c.dropped)deltas.push({kind:'state',stat:'motivation',member,by:-R.weekPlan.motivation});
  if(deltas.length&&!award(s,R,'edit:'+w.week+':'+(out.plan?.edits.length??0)+':'+c.cancelled.map(j=>j.card).join(','),deltas,c.text))return '이미 처리한 변경이에요.';
  for(const j of c.cancelled){
    s.post!.cases[j.card!]!.status='declined';
    if(s.hand)s.hand.cards=s.hand.cards.filter(x=>x.uid!==j.card);
    if(s.recog)s.recog.clients[j.task]=Math.max(0,(s.recog.clients[j.task]??0)-c.clientLoss);
  }
  if(out.plan)markKept(out.plan,c.changes,w,next,s,R);
  s.studio=out;
  syncUrgentLink(s,R); // 일정에 들어간 급한 카드는 LINK에서 더 묻지 않음
  return '';
}

/** 옛 저장: 사무실에 남기로 하고 아직 시작하지 않은 날(DEC-338에서 「사무실에 남기」를 없앰). 이미 넣은 일은 그날 끝까지 그대로 돈다 */
export const deskNow=(w:StudioState)=>w.jobs.flatMap(j=>j.alongside??[]).some(isDesk);
/** 확정한 주의 오늘 칸을 세부만 바꿔 저장한다(아침 세부 · 오늘 활동 바꾸기). 원안도 같은 모양으로 고쳐야 그 칸이 「지킨 칸」으로 남는다. */
export function keepToday(s:GameState,w:StudioState,next:StudioState,R:Rules):void{
  if(next.plan)for(const half of halves){
    const slot=key(s.day%7,half),was=slots(w,R)[slot],now=slots(next,R)[slot];
    if(was&&now&&next.plan.original[slot]&&same(next.plan.original[slot]!,was))next.plan={...next.plan,original:{...next.plan.original,[slot]:structuredClone(now)}};
  }
  s.studio=structuredClone(next);
}

// DEC-171 ④: 원안 칸이 카드(들어온 제안 · 외부 카드 · 급한 일)로 바뀌었거나, 긴 카드를 넣으려고 연습을 뺀 것은 이행으로 센다.
// 칸을 비우거나 카드 없이 다른 연습으로 바꾼 것은 그대로 깨짐. 같은 칸을 다시 고치면 다시 가린다.
function markKept(p:WeekPlan,changes:Change[],w:StudioState,next:StudioState,s:GameState,R:Rules){
  const kept=new Set(p.kept??[]);
  const has=(jobs:Job[],j:Job)=>jobs.some(x=>signature(x)===signature(j));
  const added=next.jobs.filter(j=>j.card&&!has(w.jobs,j));
  const dropFit=added.some(j=>issue(s,{...w,jobs:[...w.jobs,j]},R)===FIT_ERROR);
  const gone=w.jobs.filter(j=>!j.card&&!has(next.jobs,j));
  for(const {slot,before,after} of changes){
    kept.delete(slot);
    if(!p.original[slot]?.length)continue;
    if(after.some(j=>j.card)||dropFit&&before.some(j=>gone.some(g=>signature(g)===signature(j))))kept.add(slot);
  }
  p.kept=[...kept];
}

export function trackOrders(w:StudioState,day:number,ids:string[],R:Rules){
  const plan=w.plan;
  if(!plan)return;
  plan.orders={}; plan.gains=[];
  const rows=timetable(w.jobs,R);
  for(const h of halves){
    const slot=key(day%7,h), batch=rows.filter(x=>x.half===h);
    if(!batch.length||plan.edits.some(e=>e.slot===slot)||!same(plan.original[slot]??[],batch.map(x=>x.job)))continue;
    plan.orders[slot]=batch.flatMap(row=>{
      const uid=ids[row.index]!;
      return [uid,...(row.job.alongside??[]).map((_,i)=>sideUid(uid,i))];
    });
  }
}

export function countOrder(s:GameState,r:TaskResult,before:Snapshot){
  const w=s.studio,p=w?.plan;
  if(!w||w.started!==s.day||!p?.orders)return;
  const pair=Object.entries(p.orders).find(([,ids])=>ids.includes(r.order.uid));
  if(!pair)return;
  const [slot,ids]=pair;
  ids.splice(ids.indexOf(r.order.uid),1);
  if(!ids.length&&!p.completed.includes(slot))p.completed.push(slot);
  if(!/^(practice_|train_|lesson_)/.test(r.order.task))return;
  const seen=new Set<string>();
  for(const d of r.event.deltas){
    if(d.kind!=='skill'||d.by<=0||seen.has(d.member+d.skill))continue;
    seen.add(d.member+d.skill);
    const m=s.members.find(x=>x.id===d.member);
    if(!m)continue;
    const previous=before.get(m.name+' '+SKILL_LABEL[d.skill])?.v;
    if(previous!==undefined&&m.skills[d.skill]>previous)(p.gains??=[]).push({...d,by:m.skills[d.skill]-previous});
  }
}
export function finishPersonalDay(s:GameState,R:Rules,day:number){
  if(!personalDay(s)||day!==s.day||s.phase!=='morning'||s.running||s.queue.length)return false;
  const state=s.firstWeek08?.weekend;
  if(state?.day===day&&!state.pm)return false;
  const w=draft(s,R);
  if(w.plan)w.plan.weekdaysOnly=true;
  for(const h of halves){
    const slot=key(day%7,h), choice=w.personal?.[slot];
    if(!choice)continue; // 비운 칸은 비운 채로(주간 일정 A+B — 휴식 기본값 없음)
    const plan=w.plan;
    if(plan && plan.original[slot]?.[0]?.approach===choice&&!plan.edits.some(e=>e.slot===slot)&&!plan.completed.includes(slot))plan.completed.push(slot);
  }
  s.studio=w;
  for(const h of halves)if(h!=='eve')completeStudy(s,R,h);
  // 주말 탐방과 별도로 예약한 활동은 고정 약속과 겹치지 않을 때 한 번씩 처리한다.
  if(!firstWeekend(s))for(const half of halves){
    const k=key(day%7,half),j=w.weekendJobs?.[k],uid='weekend-card:'+day+':'+half;
    if(!j||w.personal?.[k]||s.processed.includes(uid)||!allowed(j.task,half)||blocked(s,j)||!taskDef(j.task)||
       j.members.some(id=>!s.members.some(m=>m.id===id))||s.company.balance<jobCost(s,j,R))continue;
    const rng=new Rng(s.rng);
    const result=resolveTask(s,{...j,uid,slot:half},R.dayStartMinute+240*halves.indexOf(half),rng,R);s.rng=rng.state;
    result.event.id=uid;
    applyEvent(s,result.event,R);
    (w.personal??={})[k]=result.def.name;
  }
  s.phase='night';
  return true;
}
export function planScore(p:WeekPlan) {
  const weekdays=p.weekdaysOnly??Object.values(p.original).some(batch=>batch.some(j=>j.task==='personal'));
  const counted=(k:string)=>!weekdays||Number(k[0])<5;
  const total=(weekdays?10:14)+Object.keys(p.original).filter(k=>counted(k)&&k.endsWith('-eve')).length-Object.keys(p.excluded).filter(counted).length;
  const done=new Set([...p.completed,...(p.kept??[])].filter(k=>counted(k)&&!p.excluded[k])).size;
  return {total,done,ratio:total?done/total:0};
}
export function settlePlan(s:GameState,R:Rules){
  const w=s.studio,p=w?.plan;
  if(!w||!p||p.closed||w.week!==Math.floor(s.day/7)||s.phase!=='night')return;
  const cfg=R.weekPlan;
  if(w.started===s.day&&p.gains?.length&&halves.every(h=>h==="eve"&&!p.original[key(s.day%7,h)]||p.completed.includes(key(s.day%7,h)))){
    award(s,R,'practice:'+s.day,p.gains.map(d=>({...d,by:d.by*cfg.growth})),'하루 원안 이행 · 연습 추가 성장');
    p.gains=[];
  }
  if(s.day%7!==6)return;
  p.closed=true;
  const {ratio,done,total}=planScore(p);
  const rewards:Delta[]=[];
  if(ratio>=cfg.threshold)for(const m of s.members){
    rewards.push({kind:'mgr',member:m.id,axis:'rapport',by:cfg.rapport});
    if(cfg.guard)rewards.push({kind:'mgr',member:m.id,axis:'guard',by:cfg.guard}); // DEC-159
  }
  if(ratio===1)rewards.push({kind:'xp',skill:'route',by:cfg.routeXp});
  award(s,R,'close:'+w.week,rewards,'주간 일정 이행 '+done+' / '+total);
}
