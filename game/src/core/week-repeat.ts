import type {GameState} from './model';
import type {Rules} from './config';
import {type Job,type StudioState,issue,jobCost,firstJoint,dilemma,route} from './studio';
import {dayJobs,replaceJob,timetable,type Half} from './week-grid';
import {editCost} from './week-plan';
import {project} from './plan-tools';

export type Cell={day:number;half:Half};
export const repeatable=(job:Job)=>!job.ending&&!job.card&&['train_solo','practice_group','rest_dorm'].includes(job.task);
export function vacant(s:GameState,w:StudioState,cell:Cell,R:Rules){
 const {day,half}=cell;
 if(day<0||day>4||day<s.day%7||w.week!==Math.floor(s.day/7)||w.pinned?.includes(day+'-'+half))return false;
 if(!s.firstWeek08?.free&&!w.week&&R.opening.fixed4.cardDays.includes(day))return false;
 const t=project(s,day,R);
 if(firstJoint(t,R)||dilemma(t,w,R)||day===3&&route(w)===0)return false;
 const list=dayJobs(w,day);
 return !list.some(j=>j.task==='care_leave')&&!timetable(list,R).some(r=>r.half===half);
}

// Rebuild from the original board on every click. Only the final confirmation calls saveEdit.
export function repeatPlan(s:GameState,w:StudioState,job:Job,cells:Cell[],R:Rules){
 const failure=(error:string)=>({next:w,error,price:0,change:''});
 if(!repeatable(job)||!cells.length)return failure('반복할 연습이나 휴식을 골라 주세요.');
 let next=w,price=0;
 for(const cell of cells){
   const {day,half}=cell, t=project(s,day,R);
   const when='월화수목금'[day]+'요일 '+(half==='am'?'오전':'오후');
   if(!vacant(s,next,cell,R))return failure(when+'은 비어 있지 않거나 고정된 시간이에요.');
   next=replaceJob(next,day,half,-1,job,R);
   const jobs=dayJobs(next,day);
   const error=issue(t,{...next,day:t.day,jobs},R);
   if(error)return failure(when+' · '+error);
   price+=jobCost(t,job,R);
 }
 const cost=editCost(s,w,next,R);
 if(cost.error)return failure(cost.error);
 let budget=s.company.balance-cost.fee;
 for(let day=s.day%7;day<5;day++)for(const j of dayJobs(next,day))budget-=jobCost(s,j,R);
 if(budget<R.support.minBalance&&budget<s.company.balance)return failure('남은 일정 비용을 감당하기 어려워요.');
 return {next,error:'',price,change:cost.text};
}
