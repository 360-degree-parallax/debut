import { careerCalendar } from './calendar';
import type {GameState} from './model';
import type {Rules} from './config';
import team from '../../data/first-cast.json';
import script from '../../data/one-song.json';

export type Venue='small'|'large';
export type Seat='seat'|'wing';
type Memory=keyof typeof script.cross;
export interface Bookmark {venue:Venue; memory:Memory; seat?:Seat; page:number; done?:boolean}
export const title=script.title;
export const positions=script.routes.map(r=>({id:r.id as Seat,label:r.label}));

// 확정된 공연 결과가 있는 판은 그 날짜와 장소만 읽는다. 독립 판은 같은 24개월 달력을 쓴다.
function performance(s:GameState){
  return (s as GameState & {groupLevel?:{graduation?:{day:number;venue:Venue}}}).groupLevel?.graduation;
}
function concertDay(s:GameState,R:Rules){
  return performance(s)?.day ?? careerCalendar(s,R).graduation ?? Infinity;
}
export function availableSong(s:GameState,R:Rules){
  const ids=team.assignment.members;
  return s.day>=concertDay(s,R) &&
    s.members.length===ids.length && ids.every(id=>s.members.some(m=>m.id===id));
}

// 다른 날의 일반 공연을 기념 공연으로 간주하지 않는다.
export function recordedVenue(s:GameState,R:Rules):Venue|undefined{
  if(!availableSong(s,R))return;
  const record=performance(s);
  if(record?.venue==='small'||record?.venue==='large')return record.venue;
  const day=concertDay(s,R);
  const approach=s.studio?.receipts.find(r=>r.day===day&&r.task==='concert_door')?.approach;
  return approach==='hall'?'small':approach==='arena'?'large':undefined;
}
export function newReading(s:GameState,venue:Venue):Bookmark{
  const a=s.firstWeek08?.practiceAnswer;
  return {venue,memory:a==='yes'||a==='no'?a:'unknown',page:0};
}
function section(place:string,bg:string,rows:string[][]){
  return rows.map(([name,text])=>({place,bg,name:name!,text:text!}));
}
export function songLines({venue,memory,seat}:Bookmark){
  const room='scene/portrait/backstage.webp';
  if(!seat)return [
    ...section('공연 사흘 전','scene/portrait/ilshin-office.webp',script.pre),
    ...section('리허설 뒤',room,[...script.opening,...script[venue],...script.before,...script[memory],...script.cue]),
    ...section('무대 뒤',room,script.turn)
  ];
  const route=script.routes.find(r=>r.id===seat)!;
  // 객석: 첫 네 줄은 아직 무대 옆에서 나누는 말 · 뛰어가는 길. 「객석 안으로 들어가고 나서야」부터 객석
  const way=seat==='seat'?Math.max(0,route.body.findIndex(([,text])=>text!.startsWith('객석 안으로'))):0;
  return [
    ...section('무대 옆','scene/portrait/monthly-stage.webp',route.body.slice(0,way)),
    ...section(seat==='seat'?'객석':'무대 옆','scene/portrait/monthly-stage.webp',[...route.body.slice(way),...script.cross[memory],...script.post[seat]]),
    ...section('공연이 끝난 뒤',room,[...route.after,...script.memoryAfter[memory],...script.reveal[seat]]),
    ...section('첫 소절',room,script.ending)
  ];
}
export function bookmark(s:GameState):Bookmark|undefined{
  const b=s.oneSong;
  if(!b||!['small','large'].includes(b.venue)||!['yes','no','unknown'].includes(b.memory)||
    (b.seat!==undefined&&b.seat!=='seat'&&b.seat!=='wing')||(b.done&&!b.seat)||
    !Number.isSafeInteger(b.page)||b.page<0||b.page>=songLines(b).length)return;
  return b;
}
