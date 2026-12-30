import type { GameState, TaskOrder } from './model';
import type { ChatThread } from './chat-model';

// 100분의 1점 단위. 누적 원점수에 구간별 감쇠를 적용하므로 적립 순서와 무관하다.
const points = { reply:20, first:30, call:50, interview:80, group:5, escort:30, outing:150, story:200, work:50 };
type Action = keyof typeof points;
type Row = { total:number; day:number; daily:number; routine:number };
export type ExchangeBook = Record<string, Row>;
const blank = (day:number):Row => ({total:0,day,daily:0,routine:0});
const personal = (id:string) => !!id && !['group','oldgroup','junk','manager','system'].includes(id);
export function earn(s:GameState, id:string, action:Action) {
  if(!personal(id)) return;
  const row = (s.exchange ??= {})['room:'+id] ??= blank(s.day);
  accumulate(row,s.day,action);
}

// 추천 일정에 면담이 반복되는 주에도 직접 연락하거나 찾아갈 여지를 남긴다.
function accumulate(row:Row,day:number,action:Action) {
  if(Math.floor(row.day/7)!==Math.floor(day/7)) row.routine=0;
  if(row.day!==day) { row.daily=0; row.day=day; }
  if(action==='outing'||action==='story') {row.total+=points[action];return;}
  const routine=action==='reply'||action==='group'||action==='interview'||action==='call';
  const gain=Math.min(points[action],100-row.daily,routine?100-row.routine:100);
  if(routine) row.routine+=gain;
  row.daily+=gain;
  row.total+=gain;
}

function chatAction(t:ChatThread) {
  if(t.credited || t.status!=='done' || !personal(t.room)) return;
  if(t.kind==='call') return 'call';
  if(!t.lines.some(l=>l.from==='manager' && !l.kind)) return;
  return t.kind==='first'?'first':'reply';
}

// 화면에서는 미정산 대화를 즉시 합산하고, 날짜가 바뀌기 전 한 번만 확정한다.
export function settleChat(s:GameState) {
  for(const t of s.chat?.threads ?? []) {
    const action=chatAction(t);
    if(action) { earn(s,t.room,action); t.credited=true; }
  }
}

export function exchangeScore(s:GameState,id:string) {
  const row={...(s.exchange?.['room:'+id]??blank(s.day))};
  for(const t of s.chat?.threads ?? []) if(t.room===id) {
    const action=chatAction(t);
    if(action) accumulate(row,s.day,action);
  }
  const raw=row.total;
  const mid=5000+3000/0.7;
  return Math.floor(Math.min(10000,raw<=5000?raw:raw<=mid?5000+(raw-5000)*0.7:8000+(raw-mid)*0.4)/100);
}

// 옛 저장에서 정리된 대화는 종류가 남지 않아 일반 답장으로 환산한다.
export function migrateExchange(s:GameState) {
  for(const [key,h] of Object.entries(s.chat?.contactHistory??{})) {
    (s.exchange??={})[key]={...blank(s.day),total:h.talks*points.reply};
  }
  for(const t of s.chat?.threads??[]) {
    const action=chatAction(t);
    if(!action) continue;
    const row=(s.exchange??={})['room:'+t.room]??=blank(s.day);
    row.total+=points[action];
    t.credited=true;
  }
}

export function earnTask(s:GameState,order:TaskOrder) {
  const task=order.task;
  if(task==='co_ceo'||task==='co_report') return earn(s,'ceo','work');
  if(order.approach==='order' && ['train_team4','train_drill','song_rehearsal'].includes(task)) earn(s,'trainer','work');
  const ids=new Set(order.members);
  if(!ids.size && ['practice_group','care_dinner','rest_out','field_shoot','fan_meeting','concert_door'].includes(task))
    for(const m of s.members) ids.add(m.id);
  for(const id of ids) {
    if(task==='care_talk') earn(s,id,'interview');
    else if(ids.size>1) earn(s,id,'group');
    else if(task==='field_escort'||task==='care_clinic'||task==='lesson_ext') earn(s,id,'escort');
  }
}
