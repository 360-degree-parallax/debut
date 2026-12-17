import type {GameState,SkillId} from './model';
import type {Rules} from './config';
import {points} from './points';
import {dayJobs,replaceJob,timetable,type Half} from './week-grid';
import {draft,issue,dilemma,route,available} from './studio';
import {editCost} from './week-plan';
import {missionPending} from './mission-flow';

export type GrowthMark={day:number;members:Record<string,Record<SkillId,number>>};
export function recordGrowth(s:GameState){
 if(s.day%7!==6)return;
 const members=Object.fromEntries(s.members.map(m=>[m.id,{...m.skills}]));
 s.growthMarks=[...(s.growthMarks??[]).filter(x=>x.day<s.day&&x.day>s.day-28),{day:s.day,members}];
}
export function growth(s:GameState,id:string,k:SkillId,R:Rules){
 const monday=s.day-s.day%7;
 const scores=new Map(s.growthMarks?.map(v=>[v.day,v.members[id]?.[k]]));
 const current=s.members.find(m=>m.id===id)?.skills[k];
 const baseline=s.studio?.week===Math.floor(s.day/7)&& (k==='vocal'||k==='dance'||k==='rap')?s.studio.baseline?.[id]?.[k]:undefined;
 return Array.from({length:4},(_,i)=>{
   const end=monday-1-i*7;
   const after=i?scores.get(end+7):current;
   const before=scores.get(end)??(i?undefined:baseline);
   return before==null||after==null?null:points(after,R)-points(before,R);
 });
}
export function trainingChoices(s:GameState,id:string,approach:SkillId,R:Rules){
 if(!available(s,R)||(s.day<7&&!s.firstWeek08?.free)||!['vocal','dance','rap'].includes(approach))return [];
 const w=draft(s,R);
 if(missionPending(w))return [];
 const choices=[];
 for(let d=s.day%7;d<5;d++){
   const day=w.week*7+d;
   const t=day===s.day?s:{...s,day,minute:R.dayStartMinute,hand:s.hand?{...s.hand,day,cards:[]}:null};
   if(dilemma(t,w,R)||d===3&&route(w)===0)continue;
   for(const half of ['am','pm'] as Half[]){
     if(timetable(dayJobs(w,d),R).some(r=>r.half===half))continue;
     const next=replaceJob(w,d,half,-1,{task:'train_solo',members:[id],approach},R);
     const error=issue(t,{...next,day,jobs:dayJobs(next,d)},R)||editCost(s,w,next,R).error;
     if(!error)choices.push({label:'월화수목금'[d]+' '+(half==='am'?'오전':'오후'),w,next});
   }
 }
 return choices;
}
