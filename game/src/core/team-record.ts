// DEC-225 팀 기록 「색이 차는 포스터」: 화면이 읽는 값(포스터 높이 · 이번 주에 칠한 날 · 연습 후보 · 팬 이야기 · 포스터 완성).
// 화면 · 브라우저 API를 쓰지 않는다. 공개 값만(본업 실력 · 체력 · 팬 글 · 통장). 숨김 값(성공 확률 · 성장 한계 · 콤비)은 읽지도 내지도 않는다.
import POSTER from '../../data/poster.json';
import TEXT from '../../data/team-record.json';
import {CORE_SKILLS,type GameState,type SkillId} from './model';
import type {Rules,Fixture} from './config';
import {points} from './points';
import {gradeOfScore,nextGrade,SKILL_GRADES,type SkillGradeLetter} from './grade';
import {targets} from './week-goal';
import {acquire} from './gallery';
import {SKILL_LABEL} from './labels';
import {draft,type Job} from './studio';
import {BLOCKS,actArt,actFor,actOf,assignBlock,blockView,type Focus} from './week-blocks';
import {bundle,dayJobs,jobName,timetable} from './week-grid';
import {dayStart} from './week-recommend';
import {previewWeek} from './week-preview';
import type {DuoPlan} from './duo-practice';
import {pulseReadable,pulseView} from './feed';
import {practiceLog} from './day1-practice';
import {secondPracticeLog,afternoonLog} from './day2-practice';
import {cameraLog,thirdAfternoon} from './day3-practice';

const coreOf=(skills:Record<SkillId,number>)=>CORE_SKILLS.reduce((n,k)=>n+skills[k],0)/CORE_SKILLS.length;
export const scoreOf=(s:GameState,id:string,R:Rules)=>{
  const m=s.members.find(x=>x.id===id);
  return m?points(coreOf(m.skills),R):0;
};
const weekStart=(s:GameState)=>s.day-s.day%7;
export const debuted=(s:GameState)=>s.company.debutDay!=null&&s.day>=s.company.debutDay;

// ── 그날 아침의 점수 ─────────────────────────────────────
/** day 아침(= day-1 밤 뒤)의 멤버 본업 점수. 기록이 없으면 null. */
function morningScore(s:GameState,R:Rules,id:string,day:number):number|null{
  if(day===s.day&&s.weeklyRecord?.start?.day!==day)return null;
  const row=s.weeklyRecord?.rows.find(r=>r.after.day===day);
  const got=row?.after.members.find(m=>m.id===id)?.score;
  if(got!=null)return got;
  const next=s.weeklyRecord?.rows.find(r=>r.before?.day===day)?.before?.members.find(m=>m.id===id)?.score;
  if(next!=null)return next;
  const mark=s.growthMarks?.find(x=>x.day===day-1)?.members[id];
  return mark?points(coreOf(mark),R):null;
}
/** 지난주 끝(이번 주 시작 전)의 점수. 첫 주 · 기록 없음이면 null. */
export function lastWeekScore(s:GameState,R:Rules,id:string):number|null{
  const monday=weekStart(s);
  if(monday<7)return null;
  const at=morningScore(s,R,id,monday);
  if(at!=null)return at;
  if(s.day===monday)return scoreOf(s,id,R);
  const flow=s.dayFlow;
  const skills=flow&&flow.week===monday/7?flow.start.members[id]?.skills:s.studio?.week===monday/7?s.studio.baseline?.[id]:undefined;
  return skills?points(coreOf(skills as Record<SkillId,number>),R):null;
}

// ── 포스터 높이 ──────────────────────────────────────────
export interface Basis{kind:'eval'|'debut'|'grade';low:number;high:number}
/** 색이 차는 기준: 데뷔 전 = 다음 평가 기준, 데뷔 뒤(또는 평가가 없는 판) = 지금 등급에서 다음 등급까지. */
export function basisOf(s:GameState,R:Rules,score:number):Basis{
  const t=debuted(s)?undefined:targets(s,R);
  if(t&&s.opening){
    const def=R.opening.checkpoints[s.opening.step];
    return {kind:def&&!def.debut?'eval':'debut',low:0,high:t.limit};
  }
  const floors=R.notebook.skillGrade,grade=gradeOfScore(score,floors),next=nextGrade(grade);
  return {kind:'grade',low:floors[grade],high:next?floors[next]:floors[grade]};
}
const ratio=(score:number,b:Basis)=>b.high>b.low?Math.max(0,Math.min(1,(score-b.low)/(b.high-b.low))):1;
/** 반올림으로 다 찬 것처럼 보이지 않게: 기준 전에는 99%까지 */
export const percent=(v:number)=>v>=1?100:Math.min(99,Math.round(v*100));
/** 그림에서 색이 보이는 높이(0~1). 0%라도 아래는 보인다. */
export const litHeight=(v:number,R:Rules)=>Math.max(R.teamRecord.floor,Math.min(1,v));

export interface Poster{
  id:string;name:string;score:number;basis:Basis;ratio:number;
  /** 지난주 끝 높이 · 이번 주에 는 점수(지난주 기록이 없으면 null) */
  lastRatio:number|null;gain:number|null;art:string;pos:string;stamina:number;
}
export function posterArt(id:string):{art:string;pos:string}{
  return (POSTER.show as Record<string,{art:string;pos:string}>)[id]??{art:'roster/pixel/portrait/'+id+'.webp',pos:'50% 20%'};
}
/** 무대 리프트 · 요일 사진에 서는 상반신(대화 화면의 웃는/기본 상반신) */
export const bustArt=(id:string):string=>(POSTER.bust as Record<string,string>)[id]??'';
export function fanArt(id:string):{art:string;pos:string}{
  return (POSTER.fan as Record<string,{art:string;pos:string}>)[id]??posterArt(id);
}
export function posters(s:GameState,R:Rules):Poster[]{
  return s.members.map(m=>{
    const score=scoreOf(s,m.id,R),basis=basisOf(s,R,score),last=lastWeekScore(s,R,m.id);
    return {id:m.id,name:m.name,score,basis,ratio:ratio(score,basis),lastRatio:last==null?null:ratio(last,basis),
      gain:last==null?null:score-last,stamina:Math.round(m.state.stamina),...posterArt(m.id)};
  });
}

// ── 다음 등급 ────────────────────────────────────────────
export interface NextStep{skill:SkillId;label:string;grade:SkillGradeLetter;next:SkillGradeLetter|null;left:number;progress:number}
/** 본업 셋 중 다음 등급에 가장 가까운 종목(모두 최고 등급이면 첫 종목). */
export function nextStep(s:GameState,R:Rules,id:string):NextStep|undefined{
  const m=s.members.find(x=>x.id===id);
  if(!m)return;
  const floors=R.notebook.skillGrade;
  const rows=CORE_SKILLS.map(skill=>{
    const score=points(m.skills[skill],R),grade=gradeOfScore(score,floors),next=nextGrade(grade);
    return {skill,label:SKILL_LABEL[skill],grade,next,left:next?floors[next]-score:0,
      progress:next?Math.max(0,Math.min(1,(score-floors[grade])/(floors[next]-floors[grade]))):1};
  });
  return rows.filter(r=>r.next).sort((a,b)=>a.left-b.left)[0]??rows[0];
}

// ── 이번 주에 칠한 날 ────────────────────────────────────
export const WEEKDAY='월화수목금토일';
export interface PaintDay{day:number;title:string;art:string;
  /** 그날 아침 → 다음 아침(오늘은 지금)의 본업 점수 변화. 기록이 없으면 null */
  gains:Record<string,number|null>}
export const REST_ART='activity-cards/H04.webp',DAY_ART='activity-cards/T07.webp';
function jobsOn(s:GameState,day:number):Job[]{
  const w=s.studio;
  if(!w||w.week!==Math.floor(day/7))return [];
  return day<s.day?w.actual?.[day%7]??dayJobs(w,day%7):dayJobs(w,day%7);
}
/** 그날의 이름 · 사진(주간표의 활동 그림 → 결과 기록 → 휴식). */
export function dayCard(s:GameState,R:Rules,day:number):{title:string;art:string}{
  const jobs=jobsOn(s,day),cards=s.results.filter(c=>c.day===day&&(c.work||c.slot));
  const act=jobs[0]&&actOf(actFor(s,R,jobs[0]));
  if(act)return {title:act.name,art:actArt(act,s,R,jobs)};
  if(jobs[0])return {title:jobName(jobs[0]),art:DAY_ART};
  const work=s.weeklyRecord?.rows.find(r=>r.after.day===day+1)?.work??[];
  const title=(cards[0]?.title??work[0])?.split(' — ')[0];
  if(title)return {title,art:DAY_ART};
  return {title:TEXT.day.rest,art:REST_ART};
}
export function paintDay(s:GameState,R:Rules,day:number):PaintDay{
  const gains=Object.fromEntries(s.members.map(m=>{
    let before=morningScore(s,R,m.id,day);
    // 첫 주에는 주 시작 점수(studio.baseline)만 있음
    if(before==null&&day===weekStart(s)&&day>=7)before=lastWeekScore(s,R,m.id);
    const after=day===s.day?scoreOf(s,m.id,R):morningScore(s,R,m.id,day+1);
    return [m.id,before==null||after==null?null:after-before];
  }));
  return {day,...dayCard(s,R,day),gains};
}
/** 이번 주 월요일부터 오늘까지. 기록이 있거나 일이 있었던 날만(오늘은 진행한 일이 있거나 값이 바뀌었을 때). */
export function weekPaint(s:GameState,R:Rules):PaintDay[]{
  const out:PaintDay[]=[];
  for(let day=weekStart(s);day<=s.day;day++){
    const row=paintDay(s,R,day),values=Object.values(row.gains);
    // 결과 · 다시 볼 대화 · 스튜디오 기록이 있는 날은 값 기록이 없어도 열 수 있어야 함
    const worked=s.results.some(c=>c.day===day)||dayTalk(s,R,day)!==null||day===s.day&&s.studio?.started===day;
    if(values.every(v=>v==null)&&!worked)continue;
    if(day===s.day&&!worked&&!values.some(v=>v))continue;
    out.push(row);
  }
  return out;
}

// ── 그날의 한마디 · 대화 · 돈 ─────────────────────────────
export interface DayWords{notes:string[];post?:{author:string;text:string}}
export function dayWords(s:GameState,R:Rules,day:number):DayWords{
  const notes=s.results.filter(c=>c.day===day).flatMap(c=>c.relationNotes).slice(-2);
  const post=pulseReadable(s,R)?pulseView(s,R,Infinity)
    .filter(p=>p.kind==='fan'&&!p.scheduled&&Math.floor(p.at/1440)===day&&p.text)
    .sort((a,b)=>b.likes+b.comments-a.likes-a.comments)[0]:undefined;
  return {notes,post:post&&{author:post.author,text:post.text}};
}
export interface TalkLine{who?:string;text:string;at:number}
/** DAY 1~3의 연습 대화 다시 보기: 저장에 남은 것만. */
export function dayTalk(s:GameState,R:Rules,day:number):TalkLine[]|null{
  if(day>s.day)return null;
  if(day===0&&s.firstWeek08?.practiceAnswer)return practiceLog(R.dayStartMinute,s.manager.name,s.firstWeek08.practiceAnswer);
  const w=s.studio;
  if(day===1&&s.firstWeek08?.day2==='afternoon'){
    const jobs=w?.week===0?(s.day===1?w.jobs:w.actual?.[1]??[]):[];
    return [...secondPracticeLog(s,R.dayStartMinute),...jobs.flatMap(j=>afternoonLog(s,j,R.dayStartMinute+R.hand.slotMinutes.am))];
  }
  const c=w?.checkIn;
  if(day===2&&w?.week===0&&c?.day===2&&c.cameraRow!==undefined&&c.answer){
    const jobs=s.day===2?w.jobs:w.actual?.[2]??[];
    return timetable(jobs,R).flatMap(row=>{
      const at=R.dayStartMinute+row.start;
      return row.index===c.cameraRow?cameraLog(s,at,c.answer):row.half==='pm'?thirdAfternoon(s,row.job,at):[];
    });
  }
  return null;
}
/** 그날 통장에서 나간 돈(원, 양수). */
export function daySpent(s:GameState,day:number):number{
  const rows=s.cashHistory??(s.dailyCash?.day===day?s.dailyCash.entries.map(e=>({...e,day})):[]);
  return rows.filter(e=>e.day===day&&e.by<0).reduce((n,e)=>n-e.by,0);
}

// ── 「연습 하나 더」 ─────────────────────────────────────
export interface MoreCard{act:string;name:string;art:string;gain:number;why:string;duo?:DuoPlan;focus:Record<string,Focus>}
export interface More{block:number;cards:MoreCard[]}
const PRACTICE=['practice','duo','joint','live','choreo'];
/** 이번 주의 첫 빈 날에 넣을 수 있는 연습 세 장(주간표의 추천 계산 그대로). 넣을 곳이 없으면 null. */
export function moreOptions(s:GameState,R:Rules,F:Pick<Fixture,'dailyRecovery'>,id:string):More|null{
  if(!s.opening||s.opening.flow!=='fixed4'||s.day%7>4||!s.studio&&s.day<7)return null;
  try{
    const w=draft(s,R);
    if(w.plan?.daily)return null;
    const block=BLOCKS.findIndex((_,b)=>{const v=blockView(s,w,R,b);return !v.past&&!v.fixed&&v.empty>0});
    if(block<0)return null;
    const {focus,duo}=dayStart(s,w,R,F,block);
    const order=[...new Set([...(R.weekDaily.recommend[block]?[R.weekDaily.recommend[block]!]:[]),...PRACTICE])].filter(a=>PRACTICE.includes(a));
    const cards:MoreCard[]=[];
    for(const act of order){
      const def=actOf(act);
      if(!def||def.show&&!def.show(s,R))continue;
      const r=assignBlock(s,w,R,block,act,undefined,duo,focus);
      if(r.error)continue;
      const d=previewWeek(s,r.next,R,F).blocks[block];
      const at=(rows:NonNullable<typeof d>['before'])=>{const m=rows.members.find(x=>x.id===id);return m?points(coreOf(m.skills),R):0};
      if(!d)continue;
      const mate=act==='duo'&&duo?partnerOf(s,r.next,R,block,id):undefined;
      const why=act==='practice'?TEXT.more.solo.replace('{종목}',SKILL_LABEL[(focus[id]==='charm'?'allure':focus[id])??'vocal'])
        :mate?TEXT.more.pair.replace('{이름}',mate):TEXT.more.team;
      cards.push({act,name:def.name,art:actArt(def,s,R),gain:at(d.after)-at(d.before),why,duo,focus});
      if(cards.length===3)break;
    }
    return cards.length?{block,cards}:null;
  }catch{return null}
}
function partnerOf(s:GameState,w:ReturnType<typeof draft>,R:Rules,block:number,id:string){
  const job=blockView(s,w,R,block).job;
  const other=job?bundle(job).find(j=>j.members[0]===id)?.duoSync?.with:undefined;
  const m=s.members.find(x=>x.id===other);
  return m?(m.name.length===3?m.name.slice(1):m.name):undefined;
}

// ── 포스터 완성(꾸미기 전용) ─────────────────────────────
export interface Stage{id:string;kind:'eval'|'debut'|'grade';grade?:string;art:Record<string,string>}
export const STAGES=POSTER.stages as unknown as Stage[];
export const posterId=(member:string,stage:string)=>'poster:'+member+':'+stage;
function reached(s:GameState,R:Rules,stage:Stage,score:number):boolean{
  if(!s.opening)return false;
  if(stage.kind==='eval'){const def=R.opening.checkpoints[0];return !!def&&score>=points(def.target,R)}
  if(stage.kind==='debut'){
    const def=R.opening.checkpoints.find(c=>c.debut);
    return !!def&&score>=points(def.target,R);
  }
  return debuted(s)&&SKILL_GRADES.indexOf(gradeOfScore(score,R.notebook.skillGrade))>=SKILL_GRADES.indexOf(stage.grade as SkillGradeLetter);
}
export interface Earned{id:string;member:string;stage:string;art:string}
/** 기준에 닿았는데 아직 받지 않은 포스터(그림이 있는 단계만, 같은 그림은 한 번만). */
export function pendingPosters(s:GameState,R:Rules):Earned[]{
  const out:Earned[]=[],used=new Set(earnedPosters(s).map(e=>e.art));
  for(const m of s.members){
    const score=scoreOf(s,m.id,R);
    for(const stage of STAGES){
      const art=stage.art[m.id],id=posterId(m.id,stage.id);
      if(!art||s.gallery?.[id]||used.has(art)||!reached(s,R,stage,score))continue;
      used.add(art);
      out.push({id,member:m.id,stage:stage.id,art});
    }
  }
  return out;
}
/** 받기: 사진첩에만 적는다(능력치 · 돈 · 관계는 바꾸지 않음). 받은 목록을 돌려줌. */
export function grantPosters(s:GameState,R:Rules):Earned[]{
  return pendingPosters(s,R).filter(e=>acquire(s,e.id,s.day*1440+s.minute));
}
export function earnedPosters(s:GameState):Earned[]{
  return Object.keys(s.gallery??{}).flatMap(id=>{
    const [kind,member,stage]=id.split(':');
    const art=kind==='poster'?STAGES.find(x=>x.id===stage)?.art[member!]:undefined;
    return art?[{id,member:member!,stage:stage!,art}]:[];
  });
}
