import type {GameState} from './model';
import type {Rules} from './config';
import {energyCost,issue,jobCost,participants,type StudioState} from './studio';
import {timetable,bundle} from './week-grid';
import {taskFamiliarity} from './raising';
import {memberChips} from './today';

export function preflight(s:GameState,w:StudioState,R:Rules){
  const rows=timetable(w.jobs,R).flatMap(row=>bundle(row.job).map(job=>({...row,job,ids:participants(s,job)})));
  const cost=w.jobs.reduce((n,j)=>n+jobCost(s,j,R),0);
  const energy=energyCost(s,w.jobs,R);
  const block=issue(s,w,R);
  const leave=rows.filter(r=>r.job.task==='care_leave').flatMap(r=>r.ids);
  const conflict=rows.find(r=>r.job.task!=='care_leave'&&r.ids.some(id=>leave.includes(id)));
  const off=conflict?.ids.find(id=>leave.includes(id));
  const low=memberChips(s,R).filter(m=>m.bands.stamina==='낮음'&&rows.some(r=>r.ids.includes(m.id)&&r.job.task!=='care_leave'&&!r.job.task.startsWith('rest')));
  const repeat=w.jobs.flatMap(bundle).some(j=>(taskFamiliarity(s,j.task,j.members,R,j.approach)?.mult??1)<1);
  const shortage=energy>s.manager.energy;
  const reason=block||'';
  const state=reason?'blocked':low.length||repeat||shortage?'warning':'normal';
  const edit=conflict??rows.find(r=>issue(s,{...w,jobs:w.jobs.slice(0,r.index+1)},R))??rows[0];
  const key=JSON.stringify([s.day,s.minute,w.jobs,state,cost,energy,s.manager.energy,s.company.balance,reason,low,repeat,shortage,s.members.map(m=>[m.id,m.state])]);
  return {rows,energy,cost,state,reason,edit,low,off,key,repeat,shortage};
}
