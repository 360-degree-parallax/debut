import content from '../../data/duo.json';
import {weekday} from './calendar';
import type {GameState, SkillId, TaskOrder} from './model';
import type {Rules} from './config';
import type {GameEvent} from './events';
import {gain,points} from './points';

export interface DuoScene {
  id:string; title:string; place:string; pair:[string,string]; after:string|null;
  context:string; tag:string; lines:[string,string][];
  rewards:{member:string;skill:SkillId;amount:'practice'|'apply'}[];
}
export type DuoEntry = {
  id:string; day:number; event:string; discovered?:string;
  gains:{member:string;skill:SkillId;before:number;regular:number;bonus:number}[];
};
export const scenes=content as DuoScene[];
export const sceneById=(id:string)=>scenes.find(x=>x.id===id)!;
type Job=Pick<TaskOrder,'task'|'members'>;
const cast=['T01','T02','T03','T20'];
const training=['practice_group','train_team4','song_rehearsal','train_drill'];
const location=(job:Job)=>{
  if(training.includes(job.task))return ['practice','lounge','outing'];
  if(job.task==='field_shoot')return ['photo','drive','field','outing'];
  if(['fan_meeting','concert_door','variety_solo'].includes(job.task))return ['field','drive','outing'];
  if(['rest_out','care_dinner'].includes(job.task))return ['outing'];
  return [];
};

// A preview never consumes random numbers or marks a scene watched.
export function planDuo(s:GameState,jobs:Job[],R:Rules){
  const log=s.duo??[];
  const full=cast.every(id=>s.members.some(m=>m.id===id));
  if(s.opening?.flow!=='fixed4'||s.company.debutDay!=null||s.day<R.duo.startDay||
    (s.calendar?weekday(s.day,s.calendar):s.day%7)>=5||log.some(x=>x.day===s.day)||
    (!full&&!s.firstWeek08)||jobs.some(j=>j.task==='care_leave'))return;
  const seen=(id:string)=>log.some(x=>x.id===id);
  const contexts=jobs.map(location);
  // 촬영·현장 기회는 드물다. 반복할 수 있는 연습 일정만 주차별로 나눈다.
  if(s.firstWeek08 && !contexts.some(c=>c.includes('field'))){
    const week=Math.floor(s.day/7);
    const count=log.filter(e=>Math.floor(e.day/7)===week).length;
    const cap=week===1||week===3?1:R.duo.trainingWeekly;
    if(count>=cap||week===1&&(s.day===7||s.day===R.studio.recordingDay))return;
  }
  const choices=scenes.flatMap(scene=>{
    // 나머지 팀원이 나오지 않는 두 사람 원고만 결원 때도 사용한다.
    if(!full&&(!['승01','태01','승02','승03','태02','도08','준01','준02','준03','준04','준05','준07'].includes(scene.id)||
      !scene.pair.every(id=>s.members.some(m=>m.id===id))))return [];
    if(seen(scene.id)||scene.after&&!seen(scene.after))return [];
    if(scene.pair[0]==='T20'&&scene.tag==='동경'&&seen('승08')&&!seen('준10'))return [];
    const index=contexts.findIndex(c=>c.includes(scene.context)||scene.context==='edit'&&c.includes('practice'));
    if(index<0)return [];
    if(scene.rewards.length && scene.pair.some(id=>s.members.find(m=>m.id===id)!.state.stamina<R.duo.minStamina))return [];
    return [{scene,index}];
  });
  // A short observation window can expire while waiting behind unrelated shoots.
  const next=choices.filter(x=>x.scene.after);
  if(next.length)return next[0];
  const site=choices.filter(x=>['photo','field','drive'].includes(x.scene.context));
  if(!choices.length)return;
  const pool=site.length?site:choices;
  const opener=pool.find(x=>x.scene.id==='준01');
  return opener??pool[(s.day+log.length)%pool.length];
}

// A direction has its own history. Only the named authored beats count, never ordinary training.
const arcs=[
  {ids:['준01','준02','준03'],window:'study'},
  {ids:['승02','승03','승04'],window:'study'},
  {ids:['도02','도03','도04'],window:'short'},
  {ids:['태07','태08','태09'],window:'short'},
  {ids:['승08','준08','준09'],window:'short'},
  {ids:['도09','도10'],window:'attention'}
] as const;
export function arcFor(s:GameState,id:string,R:Rules){
  const arc=arcs.find(x=>x.ids.at(-1)===id);
  return arc?.ids.every(k=>s.duo?.some(x=>x.id===k&&s.day-x.day<R.duo[arc.window]))?sceneById(id).tag:undefined;
}

// Add skill deltas before the existing event is applied so grade crossings, summaries,
// saves and growth tags all use the same transaction and the same capped score.
export function attachDuo(s:GameState,uid:string,ev:GameEvent,R:Rules){
  const pending=s.studio?.duo;
  if(!pending||pending.uid!==uid||pending.day!==s.day||s.processed.includes(ev.id)||
    s.duo?.some(x=>x.day===s.day||x.id===pending.id))return;
  const scene=sceneById(pending.id);
  if(!scene)return;
  const entry:DuoEntry={id:scene.id,event:ev.id,day:s.day,gains:[]};
  for(const {member,skill,amount} of scene.rewards){
    const m=s.members.find(x=>x.id===member)!;
    const before=m.skills[skill];
    const cap=Math.min(100,m.potential.ceiling[skill]);
    let regular=before;
    for(const d of ev.deltas)if(d.kind==='skill'&&d.member===member&&d.skill===skill)
      regular=Math.min(cap,Math.max(0,regular+d.by));
    const by=Math.min(cap-regular,R.duo[amount]/R.studio.pointScale);
    if(by<=0)continue;
    ev.deltas.push({kind:'skill',member,skill,by});
    const bonus=gain(regular,regular+by,R);
    if(bonus>0)entry.gains.push({member,skill,before:points(before,R),regular:gain(before,regular,R),bonus});
  }
  (s.duo??=[]).push(entry);
  entry.discovered=arcFor(s,scene.id,R);
  if(scene.tag==='나홀로 라이벌'){
    const [from,to]=scene.pair;
    (ev.rivalry??=[]).push({from,to});
    const acts=[...s.rivalry,...ev.rivalry.map(x=>({...x,day:s.day}))].filter(x=>s.day-x.day<R.tags.soloRival.windowDays);
    if(acts.filter(x=>x.from===from&&x.to===to).length>=R.tags.soloRival.minActs&&
      !acts.some(x=>x.from===to&&x.to===from)&&!s.tags.some(t=>t.tag==='soloRival'&&t.subject===from&&t.target===to))
      entry.discovered=scene.tag;
  }
}
