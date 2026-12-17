// 주간표의 주말 탭: 엔진(core/weekend.ts planWeekend · weekendOptions)을 WeekendPlan 화면에 잇는다.
import type {GameState} from '../core/model';
import {R} from '../game';
import {meeting,planWeekend,reward,weekendOptions,weekendInfo,storeLabel,type Activity} from '../core/weekend';
import {personalDay} from '../core/week-plan';
import {WeekendPlan,type WeekendPick,type WeekendSlot} from './WeekBlocks';

const POS=['left top','right top','left bottom','right bottom'];
function pick(a:Activity,R2=R):WeekendPick{
  const sheet=a.tab===0?'weekend/places.webp':a.tab===2?'weekend/people.webp':a.tab===1?'activity-cards/M08.webp':'activity-cards/M05.webp';
  return {id:a.id,tab:a.tab,name:a.tab===2?a.name+' '+(a.role??''):a.name,hint:a.line??a.hint,gain:reward(a,R2),art:sheet,pos:a.image!==undefined&&a.tab!==1?POS[a.image]:undefined};
}
export function WeekendPlanFor({s,run}:{s:GameState;run:(f:(x:GameState)=>void)=>void}){
  const week=Math.floor(s.day/7),days=[week*7+5,week*7+6];
  if(!days.some(d=>personalDay(s,d)))return <p class="wb-notice">이번 주말은 매니저 개인 일정이 없어요(첫 주 안내 · 활동기 · 데뷔 뒤 일정은 기존 일정표를 따라요).</p>;
  const all=weekendOptions(s);
  const slots:WeekendSlot[]=days.map((d,i)=>{
    const m=meeting(s,d,'am');
    const label=s.studio?.week===week?s.studio.personal?.[d%7+'-am']:undefined;
    const a=m??all.find(x=>storeLabel(x)===label||x.name===label);
    const done=d<s.day||d===s.day&&!!weekendInfo(s).am;
    return {day:d,label:i?'일요일':'토요일',meeting:!!m,done,item:a?{...pick(a),name:pick(a).name}:undefined};
  });
  const options=(d:number)=>{
    const m=meeting(s,d,'am');
    return all.filter(a=>a.tab!==2||m?.id===a.id).map(a=>pick(a)); // 약속은 금요일 LINK 제안을 받은 사람만
  };
  return <WeekendPlan slots={slots} options={options} plan={(d,id)=>{let e='';run(x=>{e=planWeekend(x,R,d,id)});return e}}
    note={slots.some(x=>x.meeting)?'금요일에 잡은 약속은 그 날짜에 고정돼요.':undefined}/>;
}
