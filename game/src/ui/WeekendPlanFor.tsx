// 주간표의 주말 두 칸: 엔진(core/weekend.ts planWeekend · weekendOptions)을 WeekBlocks의 주말 카드 · 고르기 화면에 잇는다.
// 2026-12-18 무트: 「주말 편성도 그냥 여기서 할 수 있게」 — 평일/주말 탭을 없애고 한 화면에서 평일 블록과 토 · 일을 같이 짠다.
import type {GameState} from '../core/model';
import {R} from '../game';
import {meeting,planWeekend,reward,weekendOptions,weekendInfo,storeLabel,type Activity} from '../core/weekend';
import {personalDay} from '../core/week-plan';
import {firstWeekend} from '../core/first-week08';
import type {WeekendPick,WeekendSlot} from './WeekBlocks';

const POS=['left top','right top','left bottom','right bottom'];
function pick(a:Activity,R2=R):WeekendPick{
  const sheet=a.tab===0?'weekend/places.webp':a.tab===2?'weekend/people.webp':a.tab===1?'activity-cards/M08.webp':'activity-cards/M05.webp';
  return {id:a.id,tab:a.tab,name:a.tab===2?a.name+' '+(a.role??''):a.name,hint:a.line??a.hint,gain:reward(a,R2),art:sheet,pos:a.image!==undefined&&a.tab!==1?POS[a.image]:undefined};
}
export interface WeekendModel{
  slots:WeekendSlot[];
  options:(day:number)=>WeekendPick[];
  plan:(day:number,id:string|null)=>string;
  note?:string;
  /** 이번 주말을 여기서 짤 수 없을 때의 이유(활동기 · 데뷔 뒤처럼 매니저 개인 시간이 없는 주) */
  closed?:string;
}
export function weekendModel(s:GameState,run:(f:(x:GameState)=>void)=>void):WeekendModel{
  const week=Math.floor(s.day/7),days=[week*7+5,week*7+6];
  const open=(d:number)=>personalDay(s,d)||firstWeekend(s,d);
  const all=weekendOptions(s);
  const first=days.some(d=>firstWeekend(s,d));
  const slots:WeekendSlot[]=days.map((d,i)=>{
    const m=meeting(s,d,'am'),later=first?meeting(s,d,'pm'):undefined;
    const label=s.studio?.week===week?s.studio.personal?.[d%7+'-am']:undefined;
    const a=m??all.find(x=>storeLabel(x)===label||x.name===label);
    const done=!open(d)||d<s.day||d===s.day&&!!weekendInfo(s).am;
    return {day:d,label:i?'일요일':'토요일',meeting:!!m,done,later:later?later.name+' · 오후 2시':undefined,item:a?pick(a):undefined};
  });
  const options=(d:number)=>{
    const m=meeting(s,d,'am');
    return all.filter(a=>a.tab!==2||m?.id===a.id).map(a=>pick(a)); // 약속은 금요일 LINK 제안을 받은 사람만
  };
  return {slots,options,
    plan:(d,id)=>{let e='';run(x=>{e=planWeekend(x,R,d,id)});return e},
    closed:days.some(open)?undefined:'이번 주말은 매니저 개인 시간이 없어요. 활동기 · 데뷔 뒤 주말은 기존 일정표를 따라요.',
    note:slots.some(x=>x.meeting)?'금요일에 잡은 약속은 그 날짜에 고정돼요.':first?'첫 주말은 오전 일정만 여기서 정해요. 오후는 그날 매니저의 방에서 이어져요.':undefined};
}
