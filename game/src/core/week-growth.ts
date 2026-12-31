import type {GameState,SkillId} from './model';
import {SKILLS} from './model';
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
    {members:[id],scale:R.gradeScale[g]*(a.scale??1),grow:axis,field:def.area!=='실력',duo:!!j.duoSync},R);
  let gain=0,drain=0;
  for(const d of ev.deltas){
   if(d.kind==='skill'&&d.skill===axis&&d.member===id)gain+=d.by*mult;
   if(d.kind==='state'&&d.stat==='stamina'&&d.member===id)drain-=d.by;
  }
  return {gain,drain:Math.round(drain)};
 });
 const lo=Math.min(...results.map(v=>v.gain)),hi=Math.max(...results.map(v=>v.gain));
 // 예상은 성장 한계에서 끊지 않는다(끊긴 값이 곧 한계를 드러냄).
 return {axis,now,min:points(Math.min(100,raw+lo),R),max:points(Math.min(100,raw+hi),R),
  lowDrain:Math.min(...results.map(v=>v.drain)),highDrain:Math.max(...results.map(v=>v.drain))};
}

export const axes=['vocal','dance','rap'] as const satisfies readonly SkillId[];
// 화면에 공개된 점수를 기준으로 동률을 판정한다. 본업이 균등하면 약점을 지어내지 않는다.
export function practiceGuide(skills:Record<SkillId,number>,R:Rules){
 const score=(k:SkillId)=>points(skills[k],R);
 const high=Math.max(...SKILLS.map(score)), low=Math.min(...axes.map(score));
 const strongest=SKILLS.filter(k=>score(k)===high);
 const focus=axes.filter(k=>score(k)===low);
 return {strongest,focus:focus.length===axes.length?[]:focus,high,low};
}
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
   const top=points(100,R);
   return {axis,start:start===undefined?null:points(start,R),now,min:Math.min(top,now+lo),max:Math.min(top,now+hi)};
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
