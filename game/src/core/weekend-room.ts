// 주말 = 매니저의 방(DEC-203). 토요일에 소식 하나가 찾아오고, 다녀오면 방에 물건이 남음.
// 무엇이 올지는 여기서 정해 저장(다시 열어도 같음). 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState} from './model';
import type {Rules} from './config';
import {applyEvent} from './events';
import {weekday} from './calendar';
import {firstWeekend} from './first-week08';
import {personalDay,studies,completeStudy} from './week-plan';
import {draft} from './studio';
import {fixedOn} from './activity';
import {ticketDay} from './weekly-prologue';
import {deliverTicket} from './day7';
import {needsChoice} from './week-auto';
import {meeting,storeLabel,weekendOptions,weekendStage,scriptedLines,wording,STORIES,type Activity,type WeekendLine} from './weekend';

export interface RoomItem{id:string;week:number;title:string;line:string}
export interface RoomNow{
  week:number;
  /** 이번 주에 온 것(활동 id). '' = 소식 없음 */
  pick:string;
  stage:'news'|'scene'|'night';
  /** 이번에 보이는 원고(weekendStage). 없으면 장면 글 없이 */
  story?:'intro'|'again';
  /** 고른 답(원고가 없으면 -1) */
  answer?:number;
  gain?:{skill:string;by:number};
  /** 토 · 일에 고정 일정이 있어 일요일 밤 한 화면만 */
  busy?:boolean;
  /** 일요일 밤 방을 닫음(바쁜 주말) */
  closed?:boolean;
}
export interface WeekendRoomState{turn:number;visits:Record<string,number>;items:RoomItem[];now?:RoomNow}

const weekOf=(s:GameState)=>Math.floor(s.day/7);
const isWeekend=(s:GameState,day:number)=>!!s.calendar&&weekday(day,s.calendar)>=5;
const debutedActive=(s:GameState)=>s.company.debutDay!=null&&s.day>s.company.debutDay&&s.mode==='active';
/** 토 · 일 어느 날에 방송 · 팬사인회 같은 고정 일정이 있음: 그 일이 먼저 */
export function busyWeekend(s:GameState,R:Rules){
  if(!debutedActive(s)||!isWeekend(s,s.day))return false;
  const sat=s.day-(weekday(s.day,s.calendar!)-5);
  return fixedOn(s,R,sat)||fixedOn(s,R,sat+1);
}
/** 오늘이 매니저의 방으로 지내는 주말인지(첫 주 DAY 6 · 7은 승인 원고 그대로) */
export function roomDay(s:GameState,R:Rules){
  if(s.day<7||!s.firstWeek08||!isWeekend(s,s.day)||firstWeekend(s))return false;
  return !busyWeekend(s,R)&&(personalDay(s)||debutedActive(s));
}
/** 바쁜 주말의 일요일 밤: 방을 한 화면만 보임 */
export function busyNight(s:GameState,R:Rules){
  return s.phase==='night'&&s.day>=7&&!!s.firstWeek08&&!!s.calendar&&weekday(s.day,s.calendar)===6&&busyWeekend(s,R)
    &&!(s.weekendRoom?.now?.week===weekOf(s)&&s.weekendRoom.now.closed);
}

export const activityOf=(s:GameState,id:string):Activity|undefined=>id?weekendOptions(s).find(a=>a.id===id&&a.tab<3):undefined;

/** 이번 주 방을 준비(한 번만 정함). 금요일에 수락한 약속이 있으면 그 사람, 없으면 차례대로 */
export function openRoom(s:GameState,R:Rules):RoomNow{
  const room=s.weekendRoom??={turn:0,visits:{},items:[]},week=weekOf(s);
  if(room.now?.week===week)return room.now;
  if(busyWeekend(s,R))return room.now={week,pick:'',stage:'night',busy:true};
  const sat=week*7+5,person=meeting(s,sat,'am');
  let pick=person?.id??'';
  if(!person){
    const list=R.weekendRoom.rotation;
    for(let i=0;i<list.length;i++){
      const id=list[room.turn++%list.length]!;
      // 데뷔 전에만 처음 오는 원고 · 지금 없는 멤버가 나오는 원고는 건너뜀
      if(STORIES[id]&&!s.weekendStories?.[id]&&!weekendStage(s,id))continue;
      pick=id;break;
    }
  }
  return room.now={week,pick,stage:'news',story:pick?weekendStage(s,pick):undefined};
}

export interface RoomView{
  now:RoomNow;a?:Activity;
  news:string;
  /** 장면 글 없이 방만(다시 만난 뒤 · 원고 조건이 안 맞음) */
  direct:boolean;
  intro:WeekendLine[];
  answers:string[];
  reaction:WeekendLine[];
}
export function roomView(s:GameState):RoomView|undefined{
  const room=s.weekendRoom,now=room?.now;
  if(!room||!now||now.week!==weekOf(s))return;
  const a=activityOf(s,now.pick),script=a&&STORIES[a.id];
  const seen=a&&s.weekendStories?.[a.id],path=script&&seen?script.paths[seen.choice]:undefined;
  const visits=a?(room.visits[a.id]??0)-(now.gain?1:0):0;
  const direct=!!a&&!now.story&&(script?true:visits>=2);
  let intro:WeekendLine[]=[],answers:string[]=[],reaction:WeekendLine[]=[];
  if(script&&now.story==='intro'){
    intro=scriptedLines(s,script.intro);
    answers=script.paths.map(x=>wording(s,x.answer));
    if(now.gain&&path)reaction=scriptedLines(s,['**나**　'+path.answer,...path.response]);
  }else if(path&&now.story==='again')intro=scriptedLines(s,path.again);
  const news=a?(a.tab===2?a.line??a.hint:a.hint):'';
  return {now,a,news,direct,intro,answers,reaction};
}

/** 토요일 「나가 보기」. 장면 글이 더 없는 만남은 바로 방으로 */
export function goOut(s:GameState,R:Rules){
  const v=roomView(s);
  if(!v?.a||v.now.stage!=='news')return false;
  if(v.direct){if(!answerRoom(s,R,-1,true))return false;v.now.stage='night'}
  else v.now.stage='scene';
  return true;
}
/** 답을 고름: 성장은 주말에 한 번만. 한 번뿐이라 양은 방 전용 값(rules weekendRoom.xp, DEC-207) */
export function answerRoom(s:GameState,R:Rules,answer:number,direct=false){
  const room=s.weekendRoom,v=roomView(s);
  if(!room||!v?.a||v.now.gain||(!direct&&v.now.stage!=='scene')||!roomDay(s,R))return false;
  if(!direct&&(v.answers.length?!v.answers[answer]:answer!==-1))return false;
  const a=v.a,id='weekend:'+s.day+':am';
  const study=a.tab===1?studies.find(x=>x.skill===a.skill):undefined;
  const by=R.weekendRoom.xp[study?'study':a.tab===0?'outing':'meeting'];
  if(personalDay(s)){
    // 주간 기록(이번 주에 한 개인 일정)에도 남김. 학습 경험은 completeStudy 한 곳에서
    const w=draft(s,R),slot=s.day%7+'-am';
    (w.personal??={})[slot]=storeLabel(a);s.studio=w;
    s.firstWeek08!.weekend={day:s.day,am:a.name,pm:a.name,result:a.name};
    if(study)completeStudy(s,R,'am',by);
  }
  if(!study||!personalDay(s))
    applyEvent(s,{id,kind:'weekend',day:s.day,minute:s.minute,deltas:[{kind:'xp',skill:a.skill!,by}],contacts:[],memories:[],log:a.name},R);
  v.now.answer=answer;v.now.gain={skill:a.skill!,by};
  room.visits[a.id]=(room.visits[a.id]??0)+1;
  // 첫 답 · 재회는 주말 보관함(#351)과 같은 기록을 씀
  if(v.now.story==='intro'&&answer>=0)(s.weekendStories??={})[a.id]={day:s.day,choice:answer as 0|1};
  if(v.now.story==='again'&&s.weekendStories?.[a.id])s.weekendStories[a.id]!.again=s.day;
  const story=STORIES[a.id];
  if(v.now.story==='intro'&&story&&!room.items.some(x=>x.id===a.id))
    room.items.push({id:a.id,week:v.now.week,title:story.title,line:story.item});
  return true;
}
/** 성장 연출을 본 뒤 방(일요일 밤)으로 */
export function toNight(s:GameState){
  const now=s.weekendRoom?.now;
  if(!now||now.week!==weekOf(s)||now.stage!=='scene'||!now.gain)return false;
  now.stage='night';return true;
}

/**
 * 「월요일로」. 남은 주말을 지금 값(회복 · 급여 · 정기권 · 평가)으로 넘김. 답할 일이 생기면 멈추고, 처리한 뒤 다시 누름.
 * 토요일에 바로 눌러도 불이익 없음. 날짜마다 이벤트 id가 있어 연타 · 새로고침에도 한 번만.
 */
export function leaveRoom(s:GameState,R:Rules,endDay:(s:GameState)=>boolean,finishPersonal:(s:GameState)=>boolean):'monday'|'choice'|'stuck'{
  const week=weekOf(s);
  const now=s.weekendRoom?.now;
  if(now?.week===week)now.stage='night';
  for(let guard=0;guard<4&&weekOf(s)===week&&roomDay(s,R);guard++){
    if(s.day===ticketDay(s))deliverTicket(s);
    if(needsChoice(s,R))return 'choice';
    if(s.phase==='morning'){
      if(s.running||s.queue.length)return 'stuck';
      if(personalDay(s)){if(!finishPersonal(s))return 'stuck'}
      else s.phase='night';
      if(needsChoice(s,R))return 'choice';
    }
    const before=s.day;
    if(s.phase!=='night'||!endDay(s)||s.day===before)return 'stuck';
  }
  return weekOf(s)>week?'monday':'stuck';
}
/** 바쁜 주말의 방을 닫음(하루 마감은 화면이 평소 길로) */
export function closeBusy(s:GameState,R:Rules){
  const now=openRoom(s,R);
  if(!now.busy)return false;
  now.closed=true;return true;
}
