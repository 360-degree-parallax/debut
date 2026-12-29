// 확정한 주의 오늘 활동 바꾸기(DEC-338): 월요일 일정은 추천이고, 아침마다 그날 오전 · 오후를 바꿀 수 있다.
// 회사 일정 · 확정한 약속 칸은 그대로. 내일부터의 칸은 건드리지 않는다. 돈은 하루를 시작할 때 실제 업무가 낸다.
import type {GameState} from './model';
import type {Rules} from './config';
import {draft,issue,type StudioState} from './studio';
import {ACTS,actFor,actOf,assignBlock,blockOptions,blockView,halfViews,type Focus,type PickOpts} from './week-blocks';
import type {DuoPlan} from './duo-practice';
import {keepToday} from './week-plan';
import {morningOpen} from './morning-detail';
import {currentCards,goalOf,lessonsLeft,tokenAct} from './week-theme';
import {withLead} from './week-lead';
import {timetable,type Half} from './week-grid';

const STALE='일정이 바뀌었어요. 다시 확인해 주세요.';
/** 잠근 표시만 뗀 복사본. 편성 규칙(week-blocks)을 그대로 쓰기 위함이며 저장하지 않는다. */
export const openPlan=(w:StudioState):StudioState=>{const {plan:_,...rest}=structuredClone(w);return rest as StudioState};
export const swapOpen=(s:GameState,R:Rules)=>morningOpen(s,R);

/** 오늘 넣어 본 결과(저장을 바꾸지 않음) */
export function trySwap(s:GameState,w:StudioState,R:Rules,id:string,duo?:DuoPlan,focus?:Record<string,Focus>,opts:PickOpts={}):{next:StudioState;error:string}{
  const r=assignBlock(s,openPlan(w),R,s.day%7,id,undefined,duo,focus,opts);
  if(r.error)return {next:w,error:r.error};
  // 오늘 일만 가져온다. 활동이 바뀌면 전에 고른 세부(종목 · 집중할 한 명)는 새 추천에서 다시 시작
  const next:StudioState={...structuredClone(w),jobs:withLead(s,{...w,jobs:r.next.jobs},w.lead).jobs,detail:{day:s.day,base:{},...(w.detail?.day===s.day&&w.detail.picks?{picks:w.detail.picks}:{})}};
  const e=issue(s,next,R);
  return e?{next:w,error:e}:{next,error:''};
}
export function writeSwap(s:GameState,w:StudioState,next:StudioState,R:Rules){
  const d=s.day%7;
  // 하루짜리 일로 바뀌면 오후 원안 칸이 사라질 수 있어, 오늘 칸은 바뀐 모양을 원안으로 삼는다(아침 바꾸기는 약속을 어긴 것이 아님)
  if(next.plan){
    const original={...next.plan.original};
    for(const half of ['am','pm'] as Half[]){
      const rows=timetable(next.jobs,R).filter(r=>r.half===half).map(r=>structuredClone(r.job));
      if(rows.length)original[d+'-'+half]=rows;else delete original[d+'-'+half];
    }
    next={...next,plan:{...next.plan,original}};
  }
  keepToday(s,w,next,R);
}
/** 아침에 오늘 활동을 바꾼다. 하루를 시작하기 전까지 몇 번이든. */
export function swapToday(s:GameState,R:Rules,id:string,duo?:DuoPlan,focus?:Record<string,Focus>,opts:PickOpts={}):string{
  if(!swapOpen(s,R))return STALE;
  const w=draft(s,R),r=trySwap(s,w,R,id,duo,focus,opts);
  if(r.error)return r.error;
  writeSwap(s,w,r.next,R);
  return '';
}

export type SwapKind='rec'|'other'|'ease';
export interface SwapOption{kind:SwapKind;id:string;name:string;on:boolean;whole:boolean;cost:string;/** 레슨일 때만: 누구 · 이번 주 남은 횟수 */lesson?:{who:string;left:number}}
/** 오늘 이 칸에서 바꿀 수 있는 것 최대 셋: 월요일 추천 · 같은 목표를 다르게 하는 길 · 쉬어 가기. 실행할 수 없는 것은 내지 않는다. */
export function swapOptions(s:GameState,R:Rules,half:Half):SwapOption[]{
  if(!swapOpen(s,R))return [];
  const w=draft(s,R),b=s.day%7,open=openPlan(w),h=halfViews(s,open,R,b).find(x=>x.half===half);
  if(!h||h.fixed||h.past)return [];
  const now=h.act||actFor(s,R,h.job),first=w.rec?.day===s.day?w.rec.acts[half]:now;
  const all=blockOptions(s,open,R,b,undefined,{half}),day=blockOptions(s,open,R,b);
  const tryOne=(kind:SwapKind,id:string):SwapOption|undefined=>{
    const act=actOf(id);
    if(!act)return;
    const whole=!!act.whole||act.id==='leave',o=(whole?day:all).find(x=>x.act.id===id);
    if(!o||id!==now&&(o.error||trySwap(s,w,R,id,undefined,undefined,whole?{}:{half}).error))return;
    const cell=whole?undefined:trySwap(s,w,R,id,undefined,undefined,{half}).next;
    const job=id===now?h.job:cell&&timetable(cell.jobs,R).find(r=>r.half===half)?.job;
    return {kind,id,name:act.name,on:id===now,whole,cost:o.cost.split(' · ').find(x=>x&&!x.startsWith('체력'))??'',
      ...(id==='lesson'&&job?.task==='lesson_ext'?{lesson:{who:job.members[0]??'',left:lessonsLeft(s,R)}}:{})};
  };
  const out:SwapOption[]=[],seen=new Set<string>();
  const add=(kind:SwapKind,ids:readonly string[])=>{for(const id of ids){if(seen.has(id))continue;const o=tryOne(kind,id);if(o){out.push(o);seen.add(id);return}}};
  if(first)add('rec',[first]);
  const routes=currentCards(w).flatMap(c=>goalOf(c.id)?.route.flat()??[]),cat=actOf(first??'')?.cat;
  const same=ACTS.filter(a=>a.cat===cat&&!a.care).map(a=>a.id);
  add('other',[...new Set(routes.map(tokenAct))].filter(x=>x!=='*'&&x!=='dorm'&&x!=='trip'&&x!==now).concat(now===first?[]:[now],same,['practice','joint']));
  // 넷이 함께하는 날은 함께 쉬기를, 그 밖에는 따로 쉬기를 먼저(DEC-394)
  add('ease',cat===1?['dorm','free']:['free','dorm']);
  // 직접 고른 활동도 목록에 보이게
  if(now&&!out.some(o=>o.on)){const o=tryOne('other',now);if(o)out.splice(1,1,o)}
  return out;
}
/** 바꾸기 전의 추천을 하루에 한 번 적어 둔다(되돌리는 길). */
export function rememberRec(s:GameState,R:Rules):void{
  const w=s.studio;
  if(!w||w.rec?.day===s.day)return;
  const d=draft(s,R),acts=Object.fromEntries(halfViews(s,openPlan(d),R,s.day%7).map(h=>[h.half,h.act]));
  s.studio={...d,rec:{day:s.day,acts}};
}
export const dayView=(s:GameState,R:Rules)=>blockView(s,openPlan(draft(s,R)),R,s.day%7);
