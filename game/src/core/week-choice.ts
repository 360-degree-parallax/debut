import type { GameState, TaskOrder } from './model';
import type { Rules } from './config';
import { approachOpen, forcedApproach, taskDef, taskMinutes } from './tasks';
import { currentPromise } from './fandom-promise';
import { dueReviews } from './wordReview';
import { timetable } from './week-grid';
import {nextPrompt,recordPrompt} from './daily-rhythm';
import { pendingCheckIn } from './studio';

const prefix = 'practice-focus:';
const shot = 'practice-footage:';
export const weekOf = (day:number) => Math.floor(day / 7) + 1;
export function choiceWindow(week:number, history:number[]) {
  return [4,7,10].includes(week) && history.length < 4 && history.every(w => Math.abs(w-week) >= 3);
}
function conflict(s:GameState) {
  const w=s.studio;
  return !!(s.chat?.call?.status==='ring' || s.chat?.call?.status==='live' || currentPromise(s) || dueReviews(s).length ||
    s.incidents.some(i=>i.status==='open' && (i.blocking || i.deadline<(s.day+1)*1440)) ||
    w?.duo?.day===s.day || w?.requests?.some(r=>[r.day,r.end,r.reunion].includes(s.day)) ||
    w?.stories?.some(e=>e.day===s.day && e.options && e.answer===undefined));
}
// Keep the shoot reference when the weekly receipt list rotates. No flags for a failed take.
export function rememberShoot(s:GameState) {
  if(!s.firstWeek08 || s.day<14 || s.day>=70)return;
  for(const r of s.studio?.receipts??[]){
    if(r.day===s.day && r.task==='field_shoot' && !['fail','botch'].includes(r.grade)
      && !s.processed.includes(shot+r.id))s.processed.push(shot+r.id);
  }
}

function alternatives(s:GameState,o:TaskOrder,R:Rules) {
  const t=taskDef(o.task);
  if(!t || forcedApproach(s,o.task))return [];
  const jobs=s.studio!.jobs;
  const index=jobs.length-[s.running!.order,...s.queue].length+
    [s.running!.order,...s.queue].findIndex(q=>q.uid===o.uid);
  const original=timetable(jobs,R);
  return t.approaches.filter(a=>{
    if(!approachOpen(s,a,R))return false;
    const delta=taskMinutes({task:o.task,approach:a.id})-taskMinutes(o);
    if(!delta)return true;
    if(o.task!=='field_shoot'||o.minutes!==undefined)return false;
    const revised=timetable(jobs.map((j,i)=>i===index?{...j,approach:a.id}:j),R);
    const limit=Math.min(R.workdayMinutes,R.hand.slotMinutes.am+R.hand.slotMinutes.pm);
    return (revised.at(-1)?.end??0)<=limit && revised.every((r,i)=>r.half===original[i]?.half);
  }).map(a=>({...a,delta:taskMinutes({task:o.task,approach:a.id})-taskMinutes(o)}));
}

export function scheduleFocus(s:GameState,R:Rules) {
  const w=s.studio, week=weekOf(s.day);
  if(!s.firstWeek08 || s.company.debutDay!=null || !w || w.started!==s.day ||
    !s.running || s.phase!=='running' || w.checkIn || conflict(s))return;
  const history=s.processed.filter(k=>k.startsWith(prefix)).map(k=>Number(k.split(':')[1]));
  if(s.firstWeek08.practiceAnswer)history.push(1);
  if(!choiceWindow(week,history))return;
  if(week===10 && !s.processed.some(k=>k.startsWith(shot)))return;
  let at=s.running.startedAt;
  for(const o of [s.running.order,...s.queue]){
    at=Math.max(at,w.starts?.[o.uid]??0);
    const eligible=week===4 ? o.task==='field_shoot' :
      ['train_joint','train_team4',...(week===10?['train_solo']:[])].includes(o.task);
    const duration=taskMinutes(o);
    if(eligible && alternatives(s,o,R).length>1){
      if(!nextPrompt(s,[{day:s.day,id:o.uid,kind:o.task==='field_shoot'?'field':'individual'}]))return;
      // Existing clock stops on checkIn during ticks, fast-forward and restore.
      w.checkIn={day:s.day,at:at+Math.min(30,Math.floor(duration/2)),
        formation:true,job:{...o},uid:prefix+o.uid};
      return;
    }
    at+=duration;
  }
}
export function focusPrompt(s:GameState,R:Rules){
  const c=pendingCheckIn(s),o=s.running?.order;
  if(!c?.uid?.startsWith(prefix))return;
  const options=o && c.uid===prefix+o.uid && !conflict(s) ? alternatives(s,o,R) : [];
  return {options,week:weekOf(s.day),current:o?.approach};
}
export function resolveFocus(s:GameState,R:Rules,choice?:string){
  const prompt=focusPrompt(s,R), w=s.studio,order=s.running?.order;
  if(!prompt||!w||!order)return false;
  if(prompt.options.length<2){
    delete w.checkIn;
    return false;
  }
  if(!choice || !prompt.options.some(a=>a.id===choice))return false;
  const index=w.jobs.length-s.queue.length-1;
  if(choice!==order.approach){
    const orders=w.plan?.orders;
    if(orders)for(const [slot,ids] of Object.entries(orders))if(ids.includes(order.uid))delete orders[slot];
    s.running!.endsAt+=prompt.options.find(a=>a.id===choice)!.delta;
    order.approach=choice;
  }
  for(const list of [w.jobs,w.actual?.[s.day%7]]){
    const job=list?.[index];
    if(job?.task===order.task)job.approach=choice;
  }
  recordPrompt(s,{day:s.day,id:order.uid,kind:order.task==='field_shoot'?'field':'individual'});
  s.processed.push(prefix+prompt.week+':'+choice);
  delete w.checkIn;
  return true;
}
