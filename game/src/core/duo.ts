import {restAfterBroadcast} from './daily-rhythm';
import {duoDays,unlocked} from './career-scenes';
import {talkDay} from './daily-rhythm';
import content from '../../data/duo.json';
import roster from '../../data/roster-seeds.json';
import {pairKey} from './model';
import {pairType} from './relations';
import {pairScene} from './common-text';
import {weekday} from './calendar';
import type {GameState, SkillId, TaskOrder} from './model';
import type {Rules} from './config';
import {movedAt,note,open,when} from './story-mark';
import type {GameEvent} from './events';
import {gain,points} from './points';

export interface DuoScene {
  id:string; title:string; place:string; pair:[string,string]; after:string|null;
  context:string; tag:string; lines:[string,string][];
  rewards:{member:string;skill:SkillId;amount:'practice'|'apply'}[];
}
export type DuoEntry = {
  common?:DuoScene;
  id:string; day:number; event:string; discovered?:string;
  gains:{member:string;skill:SkillId;before:number;regular:number;bonus:number}[];
};
export const scenes=content as DuoScene[];
export const sceneById=(id:string)=>scenes.find(x=>x.id===id)!;
export const recordedScene=(entry:Pick<DuoEntry,'id'|'common'>)=>entry.common??sceneById(entry.id);
export function pendingDuo(scene:DuoScene,day:number,uid:string){
  return scene.id.startsWith('PC-')?{id:scene.id,day,uid,common:scene}:{id:scene.id,day,uid};
}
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

// 툴에서 옮긴 것은 데뷔 뒤 며칠 대신 옮긴 날을 따름
const due=(s:GameState,id:string)=>when(s,id,unlocked(s,duoDays[id]));

// A preview never consumes random numbers or marks a scene watched.
export function planDuo(s:GameState,jobs:Job[],R:Rules){
  if(jobs.some(j=>j.task==='care_leave'))return;
  const contexts=jobs.map(location);
  return chooseDuo(s,contexts,R)??planCommon(s,jobs,contexts,R);
}

const dedicated=new Set(scenes.map(d=>pairKey(...d.pair)));
const places:Record<string,string>={'연습실':'practice','대기실':'field','이동':'drive','편의점':'outing'};
// 첫 팀 전용 원고와 같은 날·주간 한도를 쓴다. 같은 짝의 같은 장면은 한 번만.
function planCommon(s:GameState,jobs:Job[],contexts:string[][],R:Rules){
  if(!s.opening?.flow||s.day<R.duo.startDay||restAfterBroadcast(s)||
    (s.calendar?weekday(s.day,s.calendar):s.day%7)>=5||s.duo?.some(e=>e.day===s.day))return;
  const week=Math.floor(s.day/7),log=s.duo??[];
  const cap=[0,1,3].includes(week)?1:R.duo.trainingWeekly;
  if(new Set(log.filter(e=>Math.floor(e.day/7)===week).map(e=>e.event)).size>=cap||
    (s.firstWeek08&&week===1&&(s.day===7||s.day===R.studio.recordingDay)))return;
  const members=s.members.map(m=>({id:m.id,name:m.name,age:m.age??roster.members.find(x=>x.id===m.id)?.age??null}))
    .sort((a,b)=>a.id.localeCompare(b.id));
  for(const [index,job] of jobs.entries()){
    if(!contexts[index]?.length)continue;
    const present=members.filter(m=>!job.members.length||job.members.includes(m.id));
    for(const [i,a] of present.entries())for(const b of present.slice(i+1)){
      const key=pairKey(a.id,b.id),rel=s.rel.pairs[key];
      if(dedicated.has(key)||!rel)continue;
      const picked=pairScene(a,b,pairType(rel,s,R),0);
      if(!picked)continue;
      const context=places[picked.place??''],id=picked.id+'@'+key;
      if(!context||!contexts[index]!.includes(context)||log.some(e=>e.id===id)||!open(s,picked.id))continue;
      const scene:DuoScene={id,title:picked.title,pair:picked.pair,place:picked.place!,context,
        after:null,tag:'일상',rewards:[],lines:picked.lines.map(l=>[l.who,l.text])};
      return {scene,index};
    }
  }
}

function chooseDuo(s:GameState,contexts:string[][],R:Rules){
  const log=s.duo??[];
  const full=cast.every(id=>s.members.some(m=>m.id===id));
  if(s.opening?.flow!=='fixed4'||s.day<R.duo.startDay&&!talkDay(s)||
    (s.calendar?weekday(s.day,s.calendar):s.day%7)>=5||log.some(x=>x.day===s.day)||
    (!full&&!s.firstWeek08))return;
  const seen=(id:string)=>log.some(x=>x.id===id);

  // 촬영·현장 기회는 드물다. 반복할 수 있는 연습 일정만 주차별로 나눈다.
  if(s.firstWeek08 && !contexts.some(c=>c.includes('field'))){
    const week=Math.floor(s.day/7);
    const count=new Set(log.filter(e=>Math.floor(e.day/7)===week).map(e=>e.event)).size;
    const cap=week===0||week===1||week===3?1:R.duo.trainingWeekly;
    if(count>=cap||week===1&&(s.day===7||s.day===R.studio.recordingDay))return;
  }
  const rest=restAfterBroadcast(s);
  const choices=scenes.flatMap(scene=>{
    if(rest&&!scene.after)return [];
    if(!due(s,scene.id)||!open(s,scene.id))return [];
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
    const day=(id:string)=>movedAt(id)?.day??s.company.debutDay!+(duoDays[id]??0);
    const followDay=(scene:DuoScene)=>scene.after?day(scene.id):-1;
    return choices.sort((a,b)=>followDay(b.scene)-followDay(a.scene)||
      day(a.scene.id)-day(b.scene.id))[0];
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
  const scene=recordedScene(pending);
  if(!scene||(!pending.common&&!due(s,scene.id))||!scene.pair.every(id=>s.members.some(m=>m.id===id)))return;
  if(scene.after&&!s.duo?.some(e=>e.id===scene.after))return;
  if(scene.id==='태05'&&!canContinue(s,R))return;
  recordSet(s,scene,ev,R);
}

function recordSet(s:GameState,scene:DuoScene,ev:GameEvent,R:Rules){
  recordScene(s,scene,ev,R);
  if(scene.id==='태05'&&!s.duo?.some(x=>x.id==='도07')&&open(s,'도07'))recordScene(s,sceneById('도07'),ev,R);
}

function recordScene(s:GameState,scene:DuoScene,ev:GameEvent,R:Rules){
  const entry:DuoEntry={id:scene.id,event:ev.id,day:s.day,gains:[]};
  if(scene.id.startsWith('PC-'))entry.common=scene;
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
  note(s,R,scene.id);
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
