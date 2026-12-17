import {duoDays,unlocked} from './career-scenes';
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
const training=['practice_group','train_team4','train_open','song_rehearsal','train_drill'];
const location=(job:Job)=>{
  if(training.includes(job.task))return ['practice','lounge','outing'];
  if(job.task==='field_shoot')return ['photo','drive','field','outing'];
  if(['fan_meeting','concert_door','variety_solo'].includes(job.task))return ['field','drive','outing'];
  if(['rest_out','care_dinner'].includes(job.task))return ['outing'];
  return [];
};

// A preview never consumes random numbers or marks a scene watched.
export function planDuo(s:GameState,jobs:Job[],R:Rules){
  if(jobs.some(j=>j.task==='care_leave'))return;
  return chooseDuo(s,jobs.map(location),R);
}

// 주간 루틴은 업무를 만든 것으로 기록하지 않는다. 연습한 날은 자체 촬영·편집,
// 쉬는 날은 장보기·귀가 장면이 가능하다. 일정으로 빠진 멤버가 있으면 보류한다.
export function routineDuo(s:GameState,R:Rules){
  const w=s.week,row=w?.routine.at(-1);
  if(s.company.debutDay==null||!w||w.phase!=='running'||row?.day!==s.day||
    w.incidents.some(i=>i.day===s.day&&i.major)||
    !s.members.every(m=>row.done[m.id]&&row.done[m.id]!=='r'))return;
  const training=s.members.every(m=>row.done[m.id]==='P');
  const events=new Set(s.duo?.filter(e=>w.days.includes(e.day)).map(e=>e.event));
  if(events.size>=R.duo.trainingWeekly)return;
  const pick=chooseDuo(s,[training?['practice','photo','field','drive','lounge']:['outing']],R);
  if(!pick)return;
  const id='week/duo/'+s.day+'/'+pick.scene.id;
  const ev:GameEvent={id,kind:'duo',day:s.day,minute:s.minute,deltas:[],contacts:[],memories:[]};
  if(!s.processed.includes(id)){
    recordSet(s,pick.scene,ev,R);
    return ev;
  }
}

function chooseDuo(s:GameState,contexts:string[][],R:Rules){
  const log=s.duo??[];
  const full=cast.every(id=>s.members.some(m=>m.id===id));
  if(s.opening?.flow!=='fixed4'||s.day<R.duo.startDay||
    (s.calendar?weekday(s.day,s.calendar):s.day%7)>=5||log.some(x=>x.day===s.day)||
    (!full&&!s.firstWeek08))return;
  const seen=(id:string)=>log.some(x=>x.id===id);

  // 촬영·현장 기회는 드물다. 반복할 수 있는 연습 일정만 주차별로 나눈다.
  if(s.firstWeek08 && !contexts.some(c=>c.includes('field'))){
    const week=Math.floor(s.day/7);
    const count=new Set(log.filter(e=>Math.floor(e.day/7)===week).map(e=>e.event)).size;
    const cap=week===1||week===3?1:R.duo.trainingWeekly;
    if(count>=cap||week===1&&(s.day===7||s.day===R.studio.recordingDay))return;
  }
  const choices=scenes.flatMap(scene=>{
    if(!unlocked(s,duoDays[scene.id]))return [];
    if(scene.id==='태05'&&!canContinue(s,R))return [];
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
  if(s.company.debutDay!=null){
    // 오래 밀린 첫 편 때문에 방금 본 장면의 '어제'가 끊기지 않게 한다.
    const followDay=(scene:DuoScene)=>scene.after?duoDays[scene.id]!:-1;
    return choices.sort((a,b)=>followDay(b.scene)-followDay(a.scene)||
      duoDays[a.scene.id]!-duoDays[b.scene.id]!)[0];
  }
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

// 도07의 '아까'는 태05를 본 같은 현장이다. 두 편이 같은 업무 결과를 공유한다.
function canContinue(s:GameState,R:Rules){
  return sceneById('도07').pair.every(id=>s.members.some(m=>m.id===id&&m.state.stamina>=R.duo.minStamina));
}

// Add skill deltas before the existing event is applied so grade crossings, summaries,
// saves and growth tags all use the same transaction and the same capped score.
export function attachDuo(s:GameState,uid:string,ev:GameEvent,R:Rules){
  const pending=s.studio?.duo;
  if(!pending||pending.uid!==uid||pending.day!==s.day||s.processed.includes(ev.id)||
    s.duo?.some(x=>x.day===s.day||x.id===pending.id))return;
  const scene=sceneById(pending.id);
  if(!scene||!unlocked(s,duoDays[scene.id])||!scene.pair.every(id=>s.members.some(m=>m.id===id)))return;
  if(scene.after&&!s.duo?.some(e=>e.id===scene.after))return;
  if(scene.id==='태05'&&!canContinue(s,R))return;
  recordSet(s,scene,ev,R);
}

function recordSet(s:GameState,scene:DuoScene,ev:GameEvent,R:Rules){
  recordScene(s,scene,ev,R);
  if(scene.id==='태05'&&!s.duo?.some(x=>x.id==='도07'))recordScene(s,sceneById('도07'),ev,R);
}

function recordScene(s:GameState,scene:DuoScene,ev:GameEvent,R:Rules){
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
