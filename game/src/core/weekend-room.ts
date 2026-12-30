import {freeResult,validPlan,type FreePlan} from './free-time';
import {growthAmount} from './effects';
import {preference,recent,rememberDiscovery} from './discovery';
import {places} from './weekend';
import tripRules from '../../config/weekend-free.json';
import { earn } from './exchange';
// 주말 = 매니저의 방(DEC-203). 토요일에 소식 하나가 찾아오고, 다녀오면 방에 물건이 남음.
// 무엇이 올지는 여기서 정해 저장(다시 열어도 같음). 화면 · 브라우저 API를 쓰지 않는다.
// 첫 주말(DAY 6 · 7)도 이 방. 승인 원고의 오전 · 오후 칸은 settleRoom이 차례로 채워 연다.
import type {GameState} from './model';
import type {Rules} from './config';
import {applyEvent,type Delta} from './events';
import {weekday} from './calendar';
import {firstWeekend} from './first-week08';
import {completeOrder,type Hooks} from './day';
import {drillOn} from './opening';
import {defaultApproach} from './hand';
import {taskDef} from './tasks';
import {points} from './points';
import {SKILL_LABEL} from './labels';
import {band3} from './relations';
import {personalDay,studies,completeStudy} from './week-plan';
import {draft} from './studio';
import {fixedOn} from './activity';
import {ticketDay,lunchDay,weekly} from './weekly-prologue';
import {deliverTicket} from './day7';
import {lunchThread} from './day6';
import {tutPick} from './tutscene';
import {note} from './story-mark';
import {brief} from './life';
import {needsChoice} from './week-auto';
import {canFour,planFour,settleFour,wishLine,type FourState,type Wish} from './life/weekend-own';
import {meeting,storeLabel,weekendInfo,idle,weekendOptions,weekendStage,scriptedLines,wording,STORIES,type Activity,type WeekendLine} from './weekend';

export interface RoomItem{id:string;week:number;title:string;line:string}
export interface RoomNow{
  explore?:boolean;
  trip?:{place:string;guest?:string;lines:string[]};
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
  /** 월말 평가에서 떨어진 주의 토요일: 소식과 보충 연습 중 하나를 고름(DEC-231) */
  drill?:true;
  /** 보충 연습을 고른 결과(공개 눈금 값). 있으면 그 주말은 소식 대신 연습 */
  practice?:DrillGain[];
  /** 네 사람이 저마다 보내는 주말(life/weekend-own.ts). 토요일에 정하고 일요일 밤에 반영 */
  four?:FourState;
}

export interface DrillGain{member:string;skill:string;from:number;to:number}
export interface WeekendRoomState{turn:number;visits:Record<string,number>;items:RoomItem[];now?:RoomNow;wish?:Wish}

const weekOf=(s:GameState)=>Math.floor(s.day/7);
const isWeekend=(s:GameState,day:number)=>!!s.calendar&&weekday(day,s.calendar)>=5;
const debutedActive=(s:GameState)=>s.company.debutDay!=null&&s.day>s.company.debutDay&&s.mode==='active';
/** 토 · 일 어느 날에 방송 · 팬사인회 같은 고정 일정이 있음: 그 일이 먼저 */
export function busyWeekend(s:GameState,R:Rules){
  if(!debutedActive(s)||!isWeekend(s,s.day))return false;
  const sat=s.day-(weekday(s.day,s.calendar!)-5);
  return fixedOn(s,R,sat)||fixedOn(s,R,sat+1);
}
const sundayNow=(s:GameState)=>!!s.calendar&&weekday(s.day,s.calendar)===6;
/** 오늘이 매니저의 방으로 지내는 주말인지(첫 주말 DAY 6 · 7 포함) */
export function roomDay(s:GameState,R:Rules){
  if(firstWeekend(s))return s.mode==='active';
  if(s.day<7||!s.firstWeek08||!isWeekend(s,s.day))return false;
  return !busyWeekend(s,R)&&(personalDay(s)||debutedActive(s));
}
/** 승인 원고가 토 · 일 안에 있는 주말(첫 주말 · 정기권이 오는 주). 일요일 밤 방에서 한 번 멈춘다 */
export function storyWeekend(s:GameState){
  return firstWeekend(s)||(weekly(s)&&isWeekend(s,s.day)&&weekOf(s)===Math.floor(ticketDay(s)/7));
}
/** 이 주말의 원고 장면이 지금 떠야 하는지(화면은 방보다 장면을 먼저 보임) */
export function roomScene(s:GameState,R:Rules){
  const w=s.firstWeek08?.weekend;
  return !!tutPick(s,R,w?.day===s.day&&w.pm?'night':'morning');
}
/** 원고가 기다리는 칸이 남음: 일요일은 언제나, 첫 토요일은 다녀왔거나 넘긴 뒤 */
export function canSettle(s:GameState,R:Rules){
  const now=s.weekendRoom?.now;
  if(!now||now.week!==weekOf(s)||!storyWeekend(s)||!roomDay(s,R)||weekendInfo(s).pm)return false;
  return (sundayNow(s)||(firstWeekend(s)&&now.stage==='night'))&&!roomScene(s,R);
}
/**
 * 승인 원고의 오전 · 오후 칸(firstWeek08.weekend)을 하나씩 채움. 원고 장면이 뜨면 거기서 멈추고, 본 뒤 다시 채운다.
 * 첫 토요일 오전이 끝나면 점심 투표를 닫고, 일요일 오후가 채워지면 정기권이 온다.
 */
export function settleRoom(s:GameState,R:Rules){
  let changed=false;
  while(canSettle(s,R)){
    const w=weekendInfo(s),now=s.weekendRoom!.now!,half=w.am?'pm':'am';
    const name=w.am??(!sundayNow(s)&&now.gain?activityOf(s,now.pick)?.name:undefined)??idle.name;
    if(half==='am'&&s.day===lunchDay(s)){const t=lunchThread(s);if(t)t.read=true}
    s.firstWeek08!.weekend={...w,[half]:name,result:name};
    if(half==='pm')deliverTicket(s);
    changed=true;
  }
  return changed;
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
  // 첫 주 금요일 약속은 승인 원고대로 오후 두 시 칸(5-pm)
  const first=firstWeekend(s),sat=week*7+5,drill=!first&&s.day===sat&&canDrill(s,R),later=first?meeting(s,sat,'pm'):undefined,person=meeting(s,sat,'am')??later;
  // 첫 주말 가게는 원고가 붙지 않아 목록 맨 뒤 것을 쓰고 차례를 넘기지 않음(다음 주부터 그대로)
  let pick=person?.id??(first?[...R.weekendRoom.rotation].reverse().find(id=>id.startsWith('out-'))??'':'');
  if(!person&&!first){
    const list=R.weekendRoom.rotation;
    for(let i=0;i<list.length;i++){
      const id=list[room.turn++%list.length]!;
      // 데뷔 전에만 처음 오는 원고 · 지금 없는 멤버가 나오는 원고는 건너뜀
      if(STORIES[id]&&!s.weekendStories?.[id]&&!weekendStage(s,id))continue;
      // 고를 것이 둘이어야 하는 토요일은 빈 차례를 건너뜀
      if(drill&&!id)continue;
      pick=id;break;
    }
  }
  // 첫 주말을 반쯤 지낸 옛 저장: 일요일이거나 토요일 몫을 마쳤으면 소식 없이 방만. 오후 약속이 남았으면 그 소식
  const w=weekendInfo(s),done=first&&(sundayNow(s)||!!w.pm||!!w.am&&!(later&&w.am!==later.name));
  room.now={week,pick,stage:done?'night':'news',story:pick?weekendStage(s,pick):undefined,...(drill?{drill}:{})};
  // 승인 원고가 있는 주말은 그 흐름 그대로 둔다
  if(!first&&s.day===sat&&!storyWeekend(s)&&canFour(s))room.now.four=planFour(s,R);
  return room.now;
}

/** 특별 훈련 주간이고 보충 연습을 할 네 명이 있음 */
function canDrill(s:GameState,R:Rules):true|undefined{
  const t=taskDef(R.opening.drill.task);
  return t&&drillOn(s)&&s.members.length>=t.arity?true:undefined;
}
/** 보충 연습 카드에 적는 까닭: 다음 평가까지 날 수 · 떨어진 평가의 본업별 팀 평균과 기준(공개 값) · 지친 멤버 */
export function drillReason(s:GameState,R:Rules){
  const d=s.opening?.drill,e=s.opening?.evals?.find(x=>x.drill?.from===d?.from),next=s.checkpoint;
  if(!d||!e||!next)return;
  const rows=e.month?.members;
  const skills=(['vocal','dance','rap'] as const).map(k=>{
    const list=rows?rows.map(m=>m.now[k]):s.members.map(m=>m.skills[k]);
    const avg=list.reduce((a,b)=>a+b,0)/Math.max(1,list.length);
    return {key:k,label:SKILL_LABEL[k],value:points(avg,R),low:avg<e.target};
  });
  return {name:next.name,days:next.day-s.day,target:points(e.target,R),skills,
    tired:s.members.filter(m=>band3(m.state.stamina,R.bandEdges)==='낮음').map(m=>({id:m.id,name:m.name}))};
}
/** 토요일 방에서 「보충 연습」: 네 명이 오전 보충 연습 한 번(업무 · 방식 · 성장 · 체력 규칙 그대로). 한 번만, 소식은 지나감 */
export function drillSaturday(s:GameState,R:Rules,hooks?:Hooks){
  const now=s.weekendRoom?.now,D=R.opening.drill,t=taskDef(D.task);
  if(!t||!now?.drill||now.week!==weekOf(s)||now.stage!=='news'||now.practice||s.day!==now.week*7+5||!roomDay(s,R)
    ||s.phase!=='morning'||s.running||s.queue.length||!canDrill(s,R))return false;
  const members=s.members.slice(0,t.arity).map(m=>m.id);
  const before=members.map(id=>({...s.members.find(m=>m.id===id)!.skills}));
  completeOrder(s,{uid:'wkr-drill',task:D.task,approach:defaultApproach(s,D.task,D.approach,R)??t.approaches[0]!.id,members,slot:D.slot as 'am',noXp:true},R,hooks); // 매니저 경험 없음(DEC-236) // 결과 기록 · 연락도 업무 때와 같게
  now.practice=members.flatMap((id,i)=>{
    const after=s.members.find(m=>m.id===id)!.skills;
    const grown=(['vocal','dance','rap'] as const).filter(k=>points(after[k],R)>points(before[i]![k],R));
    return (grown.length?grown:['dance' as const]).map(k=>({member:id,skill:SKILL_LABEL[k],from:points(before[i]![k],R),to:points(after[k],R)}));
  });
  now.stage='scene';
  return true;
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
  // 첫 주말은 원고(상대 첫마디 · 장소 한 줄)를 언제나 장면으로 보임
  const direct=!!a&&!firstWeekend(s)&&!now.story&&(script?true:visits>=2);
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
  if(!v?.a||v.now.stage!=='news'||v.now.practice)return false;
  if(v.direct){if(!answerRoom(s,R,-1,true))return false;v.now.stage='night'}
  else v.now.stage='scene';
  return true;
}
/** 답을 고름: 성장은 주말에 한 번만. 한 번뿐이라 양은 방 전용 값(rules weekendRoom.xp, DEC-207) */
export function answerRoom(s:GameState,R:Rules,answer:number,direct=false){
  const room=s.weekendRoom,v=roomView(s);
  if(!room||!v?.a||v.now.gain||v.now.practice||(!direct&&v.now.stage!=='scene')||!roomDay(s,R))return false;
  if(!direct&&(v.answers.length?!v.answers[answer]:answer!==-1))return false;
  const a=v.a,first=firstWeekend(s),id='weekend:'+s.day+':'+(first&&weekendInfo(s).am?'pm':'am');
  const study=a.tab===1?studies.find(x=>x.skill===a.skill):undefined;
  const kind=study?'study':a.tab===0?'outing':'meeting';
  // 첫 주말 가게 · 사람은 따로(DEC-230)
  const by=first&&kind!=='study'?R.weekendRoom.firstXp[kind]:R.weekendRoom.xp[kind];
  if(first){
    // 첫 주 기록(주간표 · firstWeek08.personal)은 전처럼 남김. 오전 · 오후 칸은 settleRoom이 채워 원고를 연다
    const w=draft(s,R),later=meeting(s,s.day,'pm')?.id===a.id,list=s.firstWeek08!.personal,i=(s.day%7-5)*2+Number(later);
    (w.personal??={})[s.day%7+(later?'-pm':'-am')]=storeLabel(a);s.studio=w;
    while(list.length<i)list.push('');
    list[i]=storeLabel(a);
  }else if(personalDay(s)){
    // 주간 기록(이번 주에 한 개인 일정)에도 남김. 학습 경험은 completeStudy 한 곳에서
    const w=draft(s,R),slot=s.day%7+'-am';
    (w.personal??={})[slot]=storeLabel(a);s.studio=w;
    s.firstWeek08!.weekend={day:s.day,am:a.name,pm:a.name,result:a.name};
    if(study)completeStudy(s,R,'am',by);
  }
  if(!study||!personalDay(s))
    applyEvent(s,{id,kind:'weekend',day:s.day,minute:s.minute,deltas:[{kind:'xp',skill:a.skill!,by}],contacts:[],memories:[],log:a.name},R);
  if(a.tab===2) earn(s,a.id,'outing');
  v.now.answer=answer;v.now.gain={skill:a.skill!,by};
  room.visits[a.id]=(room.visits[a.id]??0)+1;
  // 첫 답 · 재회는 주말 보관함(#351)과 같은 기록을 씀
  if(v.now.story==='intro'&&answer>=0)(s.weekendStories??={})[a.id]={day:s.day,choice:answer as 0|1};
  if(v.now.story==='intro'&&answer>=0){note(s,R,'WEEKEND/'+a.id,String(answer),'intro');note(s,R,'WEEKEND/'+a.id);}
  if(v.now.story==='again'&&s.weekendStories?.[a.id])s.weekendStories[a.id]!.again=s.day;
  const story=STORIES[a.id];
  if(v.now.story==='intro'&&story&&!room.items.some(x=>x.id===a.id))
    room.items.push({id:a.id,week:v.now.week,title:story.title,line:story.item});
  return true;
}
/** 성장 연출을 본 뒤 방(일요일 밤)으로 */
export function toNight(s:GameState,R:Rules){
  const now=s.weekendRoom?.now;
  if(!now||now.week!==weekOf(s)||now.stage!=='scene'||!now.gain&&!now.practice)return false;
  now.stage='night';return true;
}

/**
 * 「월요일로」. 남은 주말을 지금 값(회복 · 급여 · 정기권 · 평가)으로 넘김. 답할 일이 생기면 멈추고, 처리한 뒤 다시 누름.
 * 토요일에 바로 눌러도 불이익 없음. 날짜마다 이벤트 id가 있어 연타 · 새로고침에도 한 번만.
 * 승인 원고가 있는 주말(storyWeekend)은 일요일 밤 방에서 한 번 멈춤('sunday').
 */
export function leaveRoom(s:GameState,R:Rules,endDay:(s:GameState)=>boolean,finishPersonal:(s:GameState)=>boolean):'monday'|'sunday'|'choice'|'stuck'{
  const week=weekOf(s);
  const now=s.weekendRoom?.now;
  if(now?.week===week&&now.explore&&sundayNow(s)&&!now.trip)return 'choice';
  if(now?.week===week)now.stage='night';
  const story=storyWeekend(s);
  for(let guard=0;guard<4&&weekOf(s)===week&&roomDay(s,R);guard++){
    const first=firstWeekend(s);
    settleRoom(s,R);
    if(s.day===ticketDay(s))deliverTicket(s);
    if(first){
      // 첫 주말은 업무 · 사건 없이 원고만. 마감도 전처럼 아침 상태에서 바로
      if(roomScene(s,R))return 'choice';
      if(s.running||s.queue.length)return 'stuck';
    }else{
      if(needsChoice(s,R))return 'choice';
      if(s.phase==='morning'){
        if(s.running||s.queue.length)return 'stuck';
        if(personalDay(s)){if(!finishPersonal(s))return 'stuck'}
        else s.phase='night';
        if(needsChoice(s,R))return 'choice';
      }
      if(s.phase!=='night')return 'stuck';
    }
    const before=s.day;
    // 다음 주로 이어지는 말은 월요일 아침 소식에 한 줄로 남는다
    if(weekday(s.day,s.calendar!)===6&&now?.four){settleFour(s,R);brief(s,wishLine(s))}
    if(!endDay(s)||s.day===before)return 'stuck';
    if((story||now?.explore)&&weekOf(s)===week){settleRoom(s,R);return 'sunday'}
  }
  return weekOf(s)>week?'monday':'stuck';
}
/** 바쁜 주말의 방을 닫음(하루 마감은 화면이 평소 길로) */
export function closeBusy(s:GameState,R:Rules){
  const now=openRoom(s,R);
  if(!now.busy)return false;
  now.closed=true;return true;
}

/** 이미 잡힌 약속과 첫 주 원고는 유지한다. */
export function canExplore(s:GameState,R:Rules){
  const now=s.weekendRoom?.now;
  if(!now||now.week!==weekOf(s)||firstWeekend(s)||now.busy||!roomDay(s,R)||sundayNow(s))return false;
  const sun=s.day+1;
  return !s.studio?.personal?.[sun%7+'-am']&&!s.studio?.personal?.[sun%7+'-pm']&&
    !!(now.practice||now.gain||!now.pick);
}
export function requestSunday(s:GameState,R:Rules){
  if(!canExplore(s,R))return false;
  s.weekendRoom!.now!.explore=true;
  return true;
}
export function canSwitchPlace(s:GameState,R:Rules){
  const now=s.weekendRoom?.now;
  return !!now&&now.week===weekOf(s)&&roomDay(s,R)&&!firstWeekend(s)&&!sundayNow(s)&&
    !now.busy&&!now.practice&&!now.gain&&!now.drill&&!now.explore&&
    !s.studio?.personal?.['5-am']&&!s.studio?.personal?.['5-pm']&&
    (!now.pick||activityOf(s,now.pick)?.tab===0||!!now.four&&activityOf(s,now.pick)?.tab===1);
}
export function switchPlace(s:GameState,R:Rules,id:string){
  if(!canSwitchPlace(s,R)||!places.some(x=>x.id===id))return false;
  const now=s.weekendRoom!.now!;
  now.pick=id;now.story=weekendStage(s,id);now.stage='news';
  return true;
}
/** 토요일을 집에서 보낸다. 일요일은 그대로 자유 시간 */
export function stayIn(s:GameState,R:Rules){
  if(!canSwitchPlace(s,R))return false;
  const now=s.weekendRoom!.now!;
  now.pick='';delete now.story;return true;
}
export function travelInterest(s:GameState,m:GameState['members'][number]){
  return recent(m,s.day)??preference(m,s.day);
}
export type TripChoice='rest'|'comm'|'stage';
export function sundayTrip(s:GameState,R:Rules,id:string,guest:string,choice:TripChoice,plan:FreePlan){
  const room=s.weekendRoom,now=room?.now;
  const place=places.find(x=>x.id===id),m=s.members.find(x=>x.id===guest);
  if(!room||!now?.explore||now.trip||now.week!==weekOf(s)||!sundayNow(s)||!roomDay(s,R)
    ||s.phase!=='morning'||s.running||s.queue.length||roomScene(s,R)||needsChoice(s,R)
    ||s.studio?.personal?.['6-am']||s.studio?.personal?.['6-pm']
    ||(!place&&id!=='free')||(guest&&(!m||!place||plan.members[guest]))
    ||!['rest','comm','stage'].includes(choice)||!validPlan(plan)||plan.meeting||plan.manager)return false;
  const title=place?.name??idle.name;
  // 네 칸 주말은 넷의 하루와 만남을 settleFour가 정한다. 여기서는 매니저 몫만
  if(now.four&&(guest||Object.keys(plan.members).length))return false;
  const {deltas,lines,discovery}=now.four?{deltas:[] as Delta[],lines:[] as string[],discovery:undefined}:freeResult(s,plan,R,growthAmount,{guest});
  const visits=room.visits[id]??0;
  if(place){
    const by=tripRules.xp*(visits?tripRules.repeat:1);
    deltas.push({kind:'xp',skill:place.skill!,by});
    lines.unshift(title+' · '+(visits?'재방문':'첫 방문')+' · 매니저 경험 +'+by);
  }
  if(m){
    const p=travelInterest(s,m),match=places[p.place]?.id===id;
    const stat=choice==='rest'?'stamina':choice==='comm'?'mental':'motivation';
    const by=choice==='rest'?tripRules.energy:choice==='comm'?tripRules.mental:tripRules.drive;
    deltas.push({kind:'state',member:m.id,stat,by},{kind:'mgr',member:m.id,axis:'rapport',by:tripRules.rapport});
    if(match)deltas.push({kind:'state',member:m.id,stat:'mental',by:tripRules.bonus});
    lines.unshift(m.name+' · '+p.reason+' · '+({rest:'함께 쉬기',comm:'이야기 듣기',stage:'연습 계획 세우기'}[choice])
      +(match?' · 희망 장소 방문':''));
  }
  const applied=applyEvent(s,{id:'weekend:'+s.day+':am',kind:'weekend',day:s.day,minute:s.minute,
    deltas,contacts:[],memories:[],log:lines.join(' · ')},R);
  if(!applied.applied)return false;
  rememberDiscovery(s,discovery);
  if(place)room.visits[id]=visits+1;
  if(m){
    m.weekendWish={action:choice,until:s.day+tripRules.lasting};
    delete m.discovery;
  }
  now.trip={place:id,guest,lines};
  if(now.four)settleFour(s,R);
  const studio=draft(s,R);
  (studio.personal??={})['6-am']=title;
  s.studio=studio;
  if(s.firstWeek08)s.firstWeek08.weekend={day:s.day,am:title,pm:title,result:title};
  return true;
}
