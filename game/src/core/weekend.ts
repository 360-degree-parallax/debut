import { earn } from './exchange';
import {josa} from '../text/josa';
import {ticketDay} from './weekly-prologue';
import {deliverTicket} from './day7';
import {lunchThread} from './day6';
import type {GameState} from './model';
import type {Rules} from './config';
import {applyEvent,type Delta} from './events';
import {firstWeekend} from './first-week08';
import {personalDay,studies,completeStudy,saveEdit} from './week-plan';
import {draft} from './studio';
import {SKILL_NAME} from './manager';
import {availableSources,recordSource,recorded} from './wordReview';
import type {Half} from './week-grid';
import {note,open} from './story-mark';
import scenesJson from '../../data/weekend-scenes.json';

export interface WeekendState {
  day:number;
  am?:string;
  pm?:string;
  selected?:string;
  result?:string;
}
export type Activity={
  id:string; name:string; hint:string; tab:number;
  skill?:string; image?:number; role?:string; line?:string; source?:string;
};
export const people:Activity[]=[
  {name:'한유리',role:'방송 작가',hint:'성수동에서 커피',skill:'network',line:'창가 쪽에 자리 잡아둘게요. 말씀드린 자료도 챙겨 갈게요!'},
  {name:'강재욱',role:'안무가',hint:'연습실에서 동선 맞춰보기',skill:'coach',line:'저 오늘 연습실 비는데 그때 찍은 영상 들고 잠깐 오실래요?'},
  {name:'윤세진',role:'헤어 디자이너',hint:'다음 촬영 헤어 상담',skill:'coord',line:'준희 앞머리 있잖아요. 사진으로 보는 거랑 좀 달라서요.'},
  {name:'최현우',role:'영상 감독',hint:'가편집 영상 같이 보기',skill:'plan',line:'어제 보내드린 거, 첫 장면만 두 가지로 잘라 봤어요.'},
].map((a,image)=>({...a,image,id:'meet-'+image,tab:2}));
export const places:Activity[]=[
  {name:'음반점',hint:'이번 주 신보가 들어왔다.',skill:'plan'},
  {name:'독립 서점',hint:'지난달 잡지가 반값이다.',skill:'press'},
  {name:'영화관',hint:'조조 상영까지 20분 남았다.',skill:'mediate'},
  {name:'동네 빵집',hint:'소금빵이 막 나왔다.',skill:'mind'},
].map((a,image)=>({...a,image,tab:0,id:'out-'+image}));
// 주말 자기계발 기본 선택 4개. 5번째 「인물 인터뷰 분석」(observe)은 목록에서 뺐다(2026-12-17). 관찰 기술과 진행 기록은 그대로.
const training=['공연장 답사','건강 관리 세미나','보컬 수업 참관','계약 실무 스터디'];
// 비워 두기: 목록(4분류 16종)에는 없고, 방의 「비워 두기」 버튼으로만 고른다. 보상 · 회복 없음(2026-12-17 휴식 탭 폐지).
export const IDLE_ID='free';
export const idle:Activity={id:IDLE_ID,name:'개인 시간',hint:'아무 일정도 잡지 않는다.',tab:4};
export function weekendInfo(s:GameState):WeekendState {
  const state=s.firstWeek08?.weekend;
  return state?.day===s.day?state:{day:s.day};
}
export function meeting(s:GameState,day:number,half:Half) {
  if(s.studio?.week!==Math.floor(day/7))return;
  return people.find(p=>p.name===s.studio?.personal?.[day%7+'-'+half]);
}
export function activities(s:GameState):Activity[]{
  const w=weekendInfo(s),pm=!!w.am;
  return [
    ...places.map(a=>pm&&a.image===2?{...a,hint:'오후 상영이 곧 시작된다.'}:a),
    ...studies.slice(0,training.length).map((a,i)=>({id:a.skill,tab:1,skill:a.skill,name:training[i]!,hint:a.label})),
    ...people.filter(p=>!pm?p.id!==meeting(s,s.day,'pm')?.id:p.name!==w.am),
    ...availableSources(s).filter(c=>!recorded(s,c.id)).map(c=>({
      tab:3,id:'file-'+c.id,source:c.id,name:c.title,hint:c.from
    }))
  ];
}
export function reward(a:Activity,R:Rules){
  if(a.id===IDLE_ID)return '비워 둠';
  if(a.tab===3)return '단서 탐색';
  return SKILL_NAME[a.skill!]+(a.tab===1?' +'+R.weekPlan.studyXp:' ↑');
}
function allowed(s:GameState,day:number,half:Half,id:string){
  const w=weekendInfo(s);
  if(day!==s.day||!s.firstWeek08||(!firstWeekend(s)&&!personalDay(s))||s.phase!=='morning'||s.running||s.queue.length||w.pm||half!==(w.am?'pm':'am'))return;
  const fixed=meeting(s,day,half);
  if(fixed&&fixed.id!==id)return;
  return id===IDLE_ID?idle:activities(s).find(a=>a.id===id);
}
export function selectActivity(s:GameState,day:number,half:Half,id:string){
  if(!allowed(s,day,half,id))return false;
  s.firstWeek08!.weekend={...weekendInfo(s),selected:id};
  return true;
}
export function doActivity(s:GameState,R:Rules,day:number,half:Half,id:string,line?:number){
  const a=allowed(s,day,half,id);
  const w=weekendInfo(s);
  if(!a||id!==(meeting(s,day,half)?.id??w.selected))return false;
  const eventId='weekend:'+day+':'+half;
  if(s.processed.includes(eventId))return false;
  if(a.source&&!recordSource(s,a.source,line??-1))return false;
  const lunch=day===5 && half==='am'?lunchThread(s):undefined;
  if(lunch)lunch.read=true;
  const cfg=R.weekPlan;
  const deltas:Delta[]=[];
  let result=reward(a,R);
  if(a.tab===0||a.tab===2){
    const by=a.tab===0?cfg.outingXp:cfg.meetingXp;
    deltas.push({kind:'xp',skill:a.skill!,by});
    result=SKILL_NAME[a.skill!]+' +'+by;
  }
  if(a.source)result='수첩에 기록';
  const storeLabel=a.tab===1?a.hint:a.name;
  if(firstWeekend(s))s.firstWeek08!.personal[(day%7-5)*2+Number(half==='pm')]=storeLabel;
  const studio=draft(s,R);
  (studio.personal??={})[day%7+'-'+half]=storeLabel;
  s.studio=studio;
  if(a.tab===1)completeStudy(s,R,half);
  applyEvent(s,{id:eventId,kind:'weekend',day,minute:s.minute,deltas,contacts:[],memories:[],log:a.name+' · '+result},R);
  // 주간 일정 A+B(2026-12-17): 주말은 하루에 한 가지. 오전 활동을 마치면 그날 개인 시간이 끝난다(오후 칸 = 같은 활동으로 닫음).
  // 첫 주 주말(DAY 6 · 7)은 승인된 튜토리얼 원고가 오전 · 오후 장면에 묶여 있어 두 칸을 그대로 둔다.
  if(a.tab===2) earn(s,a.id,'outing');
  const single=half==='am'&&!firstWeekend(s);
  s.firstWeek08!.weekend={...w,[half]:a.name,...(single?{pm:a.name}:{}),selected:undefined,result:a.name+' · '+result};
  // 장면은 효과를 반영한 그 자리에서 함께 적어 둔다(확인 전 새로고침해도 다시 보임, 효과는 다시 반영하지 않음). 조사 · 비워 두기는 장면 없음
  if(a.tab<3)s.pendingScene={stage:weekendStage(s,id),kind:'weekend',id:a.id,day,hint:a.hint,result:s.firstWeek08!.weekend!.result!};
  if(day===ticketDay(s))deliverTicket(s);
  return true;
}
/** 하루를 비우고 끝낸다(활동 · 보상 없음). 일요일 정기권 같은 필수 사건은 그대로 받는다. */
export function skipDay(s:GameState,R:Rules,day:number){
  return selectActivity(s,day,'am',IDLE_ID)&&doActivity(s,R,day,'am',IDLE_ID);
}
const weekendDay=(s:GameState,day:number)=>Math.floor(day/7)===Math.floor(s.day/7)&&day>=s.day&&(personalDay(s,day)||firstWeekend(s,day));
/** 목록 화면용: 오늘이 아닌 날도 고를 수 있는 4분류 16종(조사는 지금 미기록 자료). */
export function weekendOptions(s:GameState):Activity[]{
  return [...places,...studies.slice(0,training.length).map((a,i)=>({id:a.skill,tab:1,skill:a.skill,name:training[i]!,hint:a.label})),...people,
    ...availableSources(s).filter(c=>!recorded(s,c.id)).map(c=>({tab:3,id:'file-'+c.id,source:c.id,name:c.title,hint:c.from}))];
}
export const storeLabel=(a:Activity)=>a.tab===1?a.hint:a.name;
/** 주말 미리 편성: 그날 하나만(오전 칸에 저장). null = 비워 두기. 확정된 약속(금요일 LINK)은 비우기 · 교체로 지우지 않는다. */
export function planWeekend(s:GameState,R:Rules,day:number,id:string|null):string{
  if(!weekendDay(s,day))return '지금 편성할 수 있는 주말이 아니에요.';
  if(day===s.day&&(weekendInfo(s).am||s.phase!=='morning'))return '이미 지난 시간이에요.';
  const w=draft(s,R),slot=day%7+'-am';
  const now=w.personal?.[slot];
  if(now&&people.some(p=>p.name===now)&&id!==people.find(p=>p.name===now)!.id)return '확정된 약속이에요. 바꾸려면 LINK에서 상대에게 먼저 알려야 해요.';
  const a=id?weekendOptions(s).find(x=>x.id===id):undefined;
  if(id&&!a)return '지금 고를 수 없는 활동이에요.';
  if(a?.tab===2&&!(day%7===5&&now===a.name))return '약속은 금요일 LINK에서 상대가 제안할 때 잡을 수 있어요.';
  const personal={...(w.personal??{})};
  if(a)personal[slot]=storeLabel(a);else delete personal[slot];
  // 첫 주 주말(DAY 6 · 7)은 승인 원고대로 오전 · 오후 두 칸이고 오후 두 시 약속이 따로 있다.
  // 주간표에서는 오전 칸만 정하고, 매니저의 방이 읽는 첫 주 기록(firstWeek08.personal)에도 같이 적는다.
  const first=firstWeekend(s,day);
  if(!first)delete personal[day%7+'-pm'];
  const e=saveEdit(s,w,{...w,personal},R);
  if(!e&&first){
    const list=s.firstWeek08!.personal,i=(day%7-5)*2;
    while(list.length<i)list.push(''); // 저장(JSON)에 빈 구멍이 null로 남지 않게
    if(a)list[i]=storeLabel(a);else if(list[i])list[i]='';
  }
  return e;
}

// 금요일 LINK의 제안은 수락할 때만 주간표에 넣는다. 이미 잡힌 약속은 덮어쓰지 않는다.
export function weekendInvite(s:GameState,R:Rules){
  if(s.day%7!==4||!s.firstWeek08||s.mode!=='active'||s.company.debutDay!=null||
     s.phase!=='morning'||s.running||s.queue.length||s.processed.includes('weekend-invite:'+s.day))return;
  if(!open(s,'WEEKEND/invite'))return;
  const w=draft(s,R);
  const person=people[(w.week+people.length-1)%people.length]!;
  const sat=w.personal?.[inviteSlot(s)];
  if(w.started===s.day||sat&&people.some(p=>p.name===sat)||w.personal?.['5-am']===person.name)return;
  return person;
}
/** 토요일에 이미 고른 활동(약속이 아닌 것). 제안을 받으면 이 활동과 바뀐다 — 화면이 교체 전에 보여 주고 고르게 한다. */
// 첫 주 토요일은 튜토리얼 원고대로 오후 두 시 칸, 그 뒤 주말은 하루 한 칸(오전 칸에 저장).
const inviteSlot=(s:GameState)=>firstWeekend(s,s.day+1)?'5-pm':'5-am';
export function inviteConflict(s:GameState,R:Rules){
  const sat=draft(s,R).personal?.[inviteSlot(s)];
  return sat&&!people.some(p=>p.name===sat)?sat:undefined;
}
// 주간 일정 A+B: 주말은 하루 한 칸이라 약속은 토요일 칸(5-am)에 넣는다. 이미 고른 활동이 있으면 replace=true일 때만 바꾼다.
export function answerWeekend(s:GameState,R:Rules,day:number,yes:boolean,replace=false){
  const p=weekendInvite(s,R);
  if(day!==s.day||!p)return false;
  if(yes){
    if(inviteConflict(s,R)&&!replace)return false;
    const w=draft(s,R);
    if(saveEdit(s,w,{...w,personal:{...w.personal,[inviteSlot(s)]:p.name}},R))return false;
  }
  s.processed.push('weekend-invite:'+day);
  note(s,R,'WEEKEND/invite',yes?'yes':'later',p.id);note(s,R,'WEEKEND/invite');
  return true;
}

// ── 주말 진행 장면(비주얼노벨, 2026-12-18) ─────────────────────────
export interface WeekendLine{who:string;name?:string;text:string}
export type WeekendScript={title:string;item:string;intro:string[];paths:{answer:string;response:string[];again:string[]}[]};
export const STORIES:Record<string,WeekendScript>=scenesJson.stories;
const scripts=STORIES;
export function weekendStage(s:GameState,id:string){
  if(s.day<7||s.day%7<5||!scripts[id])return;
  const seen=s.weekendStories?.[id];
  if(seen?.again!==undefined||!seen&&!open(s,'WEEKEND/'+id))return;
  if(!seen&&(id==='out-0'||id==='meet-0')&&s.company.debutDay!=null)return;
  const required:Record<string,string[]>={
    'meet-0':['T03','T20'],'meet-1':['T01','T03'],'meet-2':['T20'],'meet-3':['T01','T20'],
  };
  if(required[id]?.some(who=>!s.members.some(m=>m.id===who)))return;
  return seen?'again' as const:'intro' as const;
}
export function weekendTitle(s:GameState,id:string){
  const stage=weekendStage(s,id);
  return stage?(stage==='again'?'다시 · ':'')+scripts[id]!.title:undefined;
}
export function wording(s:GameState,text:string){return text.replace(/\{그룹\}(이라고)?/g,(_,suffix)=>s.group.name+(suffix?josa(s.group.name,'이라고/라고'):''))}
export function scriptedLines(s:GameState,lines:string[]):WeekendLine[]{
  return lines.map(raw=>{
    const match=/^\*\*(.+?)\*\*　(.+)$/.exec(raw);
    if(!match)return {who:'',text:wording(s,raw)};
    const name=match[1]!,text=wording(s,match[2]!);
    return name==='나'?{who:'manager',text}:{who:'weekend-'+name,name,text};
  });
}
export function answerWeekendStory(s:GameState,id:string,day:number,choice:number){
  const p=s.pendingScene;
  if(!p||p.id!==id||p.day!==day||s.day!==day||p.stage!=='intro'||!scripts[id]||
    (choice!==0&&choice!==1)||s.weekendStories?.[id])return false;
  (s.weekendStories??={})[id]={day,choice};
  p.stage='response';
  return true;
}
export function finishWeekendStory(s:GameState,id:string,day:number){
  const p=s.pendingScene;
  if(!p||p.day!==day||p.id!==id||day!==s.day||p.stage==='intro')return false;
  const record=s.weekendStories?.[id];
  if(record&&p.stage==='again')record.again=day;
  delete s.pendingScene;
  return true;
}
// Both weekend days share a shelf. Unlock at Sunday settlement, even if Sunday was left empty.
export function weekendShelf(s:GameState){
  return Object.entries(s.weekendStories??{}).flatMap(([id,record])=>{
    const showDay=record.day+(6-record.day%7);
    if(s.day<showDay||(s.day===showDay&&s.phase!=='night'))return [];
    const script=scripts[id],path=script?.paths[record.choice];
    if(!script||!path)return [];
    const text=[...script.intro,'**나**　'+path.answer,...path.response];
    return [{id,day:record.day,title:script.title,item:script.item,lines:scriptedLines(s,text),
      again:record.again===undefined?[]:scriptedLines(s,path.again)}];
  }).sort((a,b)=>b.day-a.day);
}
const SCENES=(scenesJson as {scenes:Record<string,WeekendLine[]>}).scenes;
/**
 * 주말 활동을 마친 뒤 보여 줄 장면. data/weekend-scenes.json에 원고가 있으면 그것을, 없으면 지금 있는 글
 * (장소 설명 hint · 약속 상대의 첫마디 line)만 쓴다. 새 문장을 지어내지 않는다. 결과 줄(result)은 doActivity가 만든 것.
 */
export function pendingWeekendScene(s:GameState):{
  a:Activity;result:string;title:string;lines:WeekendLine[];written:boolean;answers?:string[]
}|undefined{
  const p=s.pendingScene;
  const found=p&&[...places,...studies.slice(0,training.length).map((a,i)=>({id:a.skill,tab:1,skill:a.skill,name:training[i]!,hint:a.label})),...people].find(a=>a.id===p.id);
  if(!p||!found)return;
  const a:Activity={...found,hint:p.hint};
  const script=scripts[p.id],selected=s.weekendStories?.[p.id];
  if(p.stage&&script){
    const title=a.name+' · '+script.title;
    if(p.stage==='intro'&&!selected)return {a,result:p.result,title,lines:scriptedLines(s,script.intro),
      answers:script.paths.map(path=>wording(s,path.answer)),written:true};
    const path=selected&&script.paths[selected.choice];
    if(path)return {a,result:p.result,title,lines:scriptedLines(s,p.stage==='again'?path.again:['**나**　'+path.answer,...path.response]),written:true};
  }
  return {a,result:p.result,...weekendScene(a,p.day)};
}
export function weekendScene(a:Activity,day:number){
  const title=(day%7===5?'토요일':'일요일')+' · '+a.name+(a.tab===2&&a.hint?' · '+a.hint:'');
  const written=SCENES[a.id];
  if(written?.length)return {title,lines:written,written:true};
  const lines:WeekendLine[]=a.tab===0?[{who:'',text:a.hint}]:a.tab===2&&a.line?[{who:a.id,name:a.name,text:a.line}]:[];
  return {title,lines,written:false};
}
