import plan from '../../data/weekly-prologue.json';
import type {GameState} from './model';
import type {TutScene,TutLine} from './tutscene';
import {week1Day,week1Scenes} from './week1-day';
import {nightBeats,sceneOpen} from './week-beats';

// 저장·선택 키는 그대로 두고 본편 달력만 분리한다. 0은 첫 월요일.
export const weekly=(s:GameState)=>!!s.firstWeek08?.free;
export const greetingDay=(s:GameState)=>weekly(s)?32:4;
export const lunchDay=(s:GameState)=>weekly(s)?40:5;
export const ticketDay=(s:GameState)=>weekly(s)?48:6;
export const weekLabel=(week:number)=>'WEEK '+String(week).padStart(2,'0');
export function episode(id:string){
  if(/^w\d+\./.test(id)||/^w\d{2}/.test(id))return Number(/^w(\d+)/.exec(id)![1]);
  if(id==='d1.greet')return 3;
  if(/^d3\.(time-a|time-b|front|none)$/.test(id))return 2;
  if(id==='d2.doha'||id==='b.drama')return 4;
  if(id==='b.handover'||id==='b.ticket')return 2;
  return Number(/^d([1-7])\./.exec(id)?.[1]??1);
}
const morning:Record<number,string[]>=plan.morning;
const night:Record<number,string[]>=plan.night;
// Only scenes that require the player on screen can stop the calendar.
const deliveries=new Set(['d5.posted','d5.held','d5.react-good','d5.fan','d5.internal','d7.report','w09','w08.link','w09.link','w10.link']);
export const channelScene=(id:string)=>deliveries.has(id);
export function weeklyScenes(s:GameState,slot:string){
  if(slot==='report')return [];
  if(week1Day(s)&&s.day<4)return slot==='night'?s.phase==='night'?week1Scenes(s,slot):[]:s.phase==='morning'||s.phase==='queue'?week1Scenes(s,slot):[];
  if(slot==='night')return s.phase==='night'?[...nightBeats(s),...(night[s.day]??[]).filter(id=>!channelScene(id)&&sceneOpen(s,id))]:[];
  if(s.phase!=='morning'&&s.phase!=='queue')return [];
  if(s.day===32&&s.firstWeek08?.decision==='posted')return [];
  return (morning[s.day]??[]).filter(id=>!channelScene(id)&&sceneOpen(s,id));
}

const changes:Record<string,string>=plan.changes;
export function weeklyCopy(sc:TutScene):TutScene{
  const adjust=(l:TutLine)=>{
    let text=changes[l.text]??l.text;
    if(sc.id==='d2.office')text=text.replace('어제까지는','지난주까지는').replaceAll('어제','지난 금요일');
    if(sc.id==='d4.morning')text=text.replaceAll('나흘 만에','삼 주 만에');
    if(sc.id==='b.drama'){
      if(l===sc.lines[0])text='남도하 얘기가 나온 김에 말하자면, 나는 첫 출근 날부터 저 애한테 거짓말을 하나 했다.';
    }
    if(sc.id==='d6.fatigue')text=text.replace('어제 사진','지난주 사진');
    if(sc.id==='d7.report')text=text.replace('어제 연습을 몇 시에 끝냈는지까지','이번 주에 연습실을 몇 시간 빌렸는지까지');
    if(sc.id==='d2.doha')text=text.replaceAll('어제부터','첫날부터').replaceAll('어제','첫날');
    if(sc.id==='d3.files')text=text.replace('그날 매니저님','아까 매니저님');
    if(sc.id==='d7.rental')text=text.replace('어제까지 같았으면','지난달 같았으면');
    return {...l,text};
  };
  const place=sc.chapter?.split(' · ').slice(1).join(' · ');
  return {...sc,chapter:[weekLabel(episode(sc.id)),place].filter(Boolean).join(' · '),
    lines:(sc.id==='d1.meet'&&sc.lines.length===65?sc.lines.slice(0,26).concat(sc.lines.slice(51)):sc.lines).map(adjust),after:[...(sc.after??[]).map(adjust),...(sc.id==='d7.exit'?plan.refusal:[])],
    choice:sc.choice&&{...sc.choice,options:sc.choice.options.map(o=>({...o,label:adjust({who:'manager',text:o.label}).text,lines:o.lines?.map(adjust)}))},
    end:episode(sc.id)===1||sc.id==='d5.office'||sc.id==='w02.office'?sc.end:undefined};
}
