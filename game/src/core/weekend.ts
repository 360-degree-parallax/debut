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
const places:Activity[]=[
  {name:'음반점',hint:'이번 주 신보가 들어왔다.',skill:'plan'},
  {name:'독립 서점',hint:'지난달 잡지가 반값이다.',skill:'observe'},
  {name:'영화관',hint:'조조 상영까지 20분 남았다.',skill:'sense'},
  {name:'동네 빵집',hint:'소금빵이 막 나왔다.',skill:'mind'},
].map((a,image)=>({...a,image,tab:0,id:'out-'+image}));
const training=['공연장 답사','건강 관리 세미나','보컬 수업 참관','계약 실무 스터디','인물 인터뷰 분석'];
const breaks:Activity[]=[['조금 더 자기','이불 속이 아직 따뜻하다.'],['늦은 아침','토스트에 커피 한 잔.'],['음악 듣기','오래된 테이프를 꺼낸다.'],['TV 켜기','여행 프로가 한창이다.']]
  .map(([name,hint],image)=>({name:name!,hint:hint!,image,tab:4,id:'rest-'+image}));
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
    ...studies.map((a,i)=>({id:a.skill,tab:1,skill:a.skill,name:training[i]!,hint:a.label})),
    ...people.filter(p=>!pm?p.id!==meeting(s,s.day,'pm')?.id:p.name!==w.am),
    ...availableSources(s).filter(c=>!recorded(s,c.id)).map(c=>({
      tab:3,id:'file-'+c.id,source:c.id,name:c.title,hint:c.from
    })),
    ...breaks.map(a=>pm&&a.image===1?{...a,name:'오후 간식'}:a)
  ];
}
export function reward(a:Activity,s:GameState,R:Rules){
  if(a.tab===3)return '단서 탐색';
  if(a.tab===4)return s.manager.energy>=100?'기력 최대':'기력 +'+Number(Math.min(100-s.manager.energy,R.weekPlan.restEnergy).toFixed(2));
  return SKILL_NAME[a.skill!]+(a.tab===1?' +'+R.weekPlan.studyXp:' ↑');
}
function allowed(s:GameState,day:number,half:Half,id:string){
  const w=weekendInfo(s);
  if(day!==s.day||!s.firstWeek08||(!firstWeekend(s)&&!personalDay(s))||s.phase!=='morning'||s.running||s.queue.length||w.pm||half!==(w.am?'pm':'am'))return;
  const fixed=meeting(s,day,half);
  if(fixed&&fixed.id!==id)return;
  return activities(s).find(a=>a.id===id);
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
  let result=reward(a,s,R);
  if(a.tab===4)deltas.push({kind:'manager',key:'energy',by:cfg.restEnergy});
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
  s.firstWeek08!.weekend={...w,[half]:a.name,selected:undefined,result:a.name+' · '+result};
  if(day===6&&half==='pm')deliverTicket(s);
  return true;
}

// 금요일 LINK의 제안은 수락할 때만 주간표에 넣는다. 이미 잡힌 약속은 덮어쓰지 않는다.
export function weekendInvite(s:GameState,R:Rules){
  if(s.day%7!==4||!s.firstWeek08||s.mode!=='active'||s.company.debutDay!=null||
     s.phase!=='morning'||s.running||s.queue.length||s.processed.includes('weekend-invite:'+s.day))return;
  const w=draft(s,R);
  const person=people[(w.week+people.length-1)%people.length]!;
  if(w.started===s.day||w.personal?.['5-pm']||w.personal?.['5-am']===person.name)return;
  return person;
}
export function answerWeekend(s:GameState,R:Rules,day:number,yes:boolean){
  const p=weekendInvite(s,R);
  if(day!==s.day||!p)return false;
  if(yes){
    const w=draft(s,R);
    if(saveEdit(s,w,{...w,personal:{...w.personal,'5-pm':p.name}},R))return false;
  }
  s.processed.push('weekend-invite:'+day);
  return true;
}
