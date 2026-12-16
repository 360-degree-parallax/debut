import type {GameState,SkillId} from './model';
import type {Rules} from './config';
import type {Job,StudioState} from './studio';
import {participants} from './studio';
import {dayJobs,bundle} from './week-grid';
import {buildEvent} from './effects';
import {approachOf,taskDef} from './tasks';
import {taskFamiliarity} from './raising';
import {points} from './points';
import {gradeOfScore,SKILL_GRADES} from './grade';

export function rankBand(score:number,R:Rules){
 const floors=R.notebook.skillGrade;
 const grade=gradeOfScore(score,floors),next=SKILL_GRADES[SKILL_GRADES.indexOf(grade)+1];
 return {grade,next,start:floors[grade],end:next?floors[next]:points(100,R)};
}

// One isolated practice at current condition, before combos, event bonuses and subsequent fatigue.
export function practiceRange(s:GameState,j:Job,id:string,R:Rules,requested?:SkillId){
 const m=s.members.find(x=>x.id===id),def=taskDef(j.task);
 const a=def&&approachOf(def,j.approach);
 if(!m||!def||!a||a.grow==='weakest')return;
 const axis=a.grow??(j.task==='practice_group'?requested:undefined);
 if(!axis)return;
 const raw=m.skills[axis],now=points(raw,R);
 const mult=taskFamiliarity(s,j.task,[id],R,j.approach)?.mult??1;
 const grades=def.nocheck?['success' as const]:['fail','botch','success','great'] as const;
 const results=grades.map(g=>{
  const effects=g==='success'||g==='great'?def.success:def.fail;
  const ev=buildEvent(s,{day:s.day,minute:s.minute,id:'preview',kind:j.task},effects,
    {members:[id],scale:R.gradeScale[g]*(a.scale??1),grow:axis,field:def.area!=='실력'},R);
  let gain=0,energy=0;
  for(const d of ev.deltas){
   if(d.kind==='skill'&&d.skill===axis&&d.member===id)gain+=d.by*mult;
   if(d.kind==='state'&&d.stat==='stamina'&&d.member===id)energy-=d.by;
  }
  if(j.watch&&gain>0)gain+=R.weekPlan.watchPoints/R.studio.pointScale;
  return {gain,energy:Math.round(energy)};
 });
 const lo=Math.min(...results.map(v=>v.gain)),hi=Math.max(...results.map(v=>v.gain));
 const cap=Math.max(raw,m.potential.ceiling[axis]);
 return {axis,now,min:points(Math.min(cap,raw+lo),R),max:points(Math.min(cap,raw+hi),R),
  lowEnergy:Math.min(...results.map(v=>v.energy)),highEnergy:Math.max(...results.map(v=>v.energy))};
}

export const axes=['vocal','dance','rap'] as const satisfies readonly SkillId[];
export function growthReport(s:GameState,w:StudioState,R:Rules,final=false){
 return s.members.map(m=>{
  const slots=new Set<string>();
  const estimated=axes.map(axis=>{
   const start=w.baseline?.[m.id]?.[axis]??(!w.receipts.length&&!final?m.skills[axis]:undefined),now=points(m.skills[axis],R);
   let lo=0,hi=0;
   if(!final)for(let day=s.day%7;day<5;day++){
    for(const [index,j] of dayJobs(w,day).flatMap(bundle).entries()){
     if(!participants(s,j).includes(m.id))continue;
     const row=practiceRange({...s,day:w.week*7+day},j,m.id,R,axis);
     if(row?.axis!==axis)continue;
     lo+=row.min-row.now;hi+=row.max-row.now;
     slots.add(day+'-'+index);
    }
   }
   const cap=Math.max(now,points(m.potential.ceiling[axis],R));
   return {axis,start:start===undefined?null:points(start,R),now,min:Math.min(cap,now+lo),max:Math.min(cap,now+hi)};
  });
  const done=w.receipts.filter(r=>r.day%7<5&&participants(s,{task:r.task,approach:r.approach??'',members:r.members}).includes(m.id));
  return {id:m.id,name:m.name,estimated,slots:[...slots],done:done.length};
 });
}

// Freeze the displayed week delta before execution. Never reconstruct a past forecast
// from Friday's member stats, including when loading an older save.
export function weekRanges(s:GameState,w:StudioState,R:Rules){
 const result:Record<string,{low:number;high:number}>={};
 for(const row of growthReport(s,w,R)){
  if(row.estimated.some(v=>v.start===null))continue;
  result[row.id]={
   low:row.estimated.reduce((sum,v)=>sum+v.min-v.start!,0),
   high:row.estimated.reduce((sum,v)=>sum+v.max-v.start!,0)
  };
 }
 return result;
}
