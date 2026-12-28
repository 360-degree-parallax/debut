import {board} from './week-ac';
import {recommendBusiness} from './business-plan';
// DEC-210 「추천으로 채우기」와 요일 고르기의 처음 놓임. 앞 요일을 마친 상태(week-preview)를 보고 그날의 활동 · 짝 · 종목을 정함.
// 화면 · 브라우저 API를 쓰지 않는다.
import type {GameState} from './model';
import type {Rules,Fixture} from './config';
import type {StudioState} from './studio';
import {assignBlock,blockView,practiceFocus,BLOCKS,type Focus} from './week-blocks';
import {recommendDuo,videoPairs,type DuoPlan} from './duo-practice';
import {previewBefore} from './week-preview';

export interface DayPick{act:string;focus:Record<string,Focus>;duo?:DuoPlan}
type Rec=Pick<Fixture,'dailyRecovery'>;
/** 그날 아침 상태에서의 추천 종목 · 짝(개인 · 둘이가 같은 계산). */
export function dayStart(s:GameState,w:StudioState,R:Rules,F:Rec,b:number){
  const at=previewBefore(s,w,R,F,BLOCKS[b]!.days[0]);
  return {at,focus:practiceFocus(at,R),duo:recommendDuo(at,R)??undefined};
}
/** 그날 넣을 활동 후보(앞부터). 듀엣 영상이 열려 있고 아직 안 넣었으면 먼저, 체력이 낮으면 휴식. */
function wanted(at:GameState,s:GameState,w:StudioState,R:Rules,b:number):string[]{
  const planned=BLOCKS.some((_,i)=>blockView(s,w,R,i).act==='duovideo');
  if(at.members.some(m=>m.state.stamina<R.studio.lowStamina))return ['dorm','practice'];
  return [...(videoPairs(at).length&&!planned?['duovideo']:[]),R.weekDaily.recommend[b]??'practice','practice','dorm'];
}
export function recommendDay(s:GameState,w:StudioState,R:Rules,F:Rec,b:number):{next:StudioState;pick?:DayPick;error:string}{
  const {at,focus,duo}=dayStart(s,w,R,F,b);
  let error='';
  for(const act of wanted(at,s,w,R,b)){
    const r=assignBlock(s,w,R,b,act,undefined,duo,focus);
    if(!r.error)return {next:r.next,pick:{act,focus,duo},error:''};
    error=r.error;
  }
  return {next:w,error};
}
/** 비어 있는 날만 앞에서부터 채움(이미 고른 날 · 고정 칸은 그대로). */
export function recommendWeek(s:GameState,w:StudioState,R:Rules,F:Rec):{next:StudioState;error:string;filled:number}{
  let next=w,error='',filled=0;
  BLOCKS.forEach((part,b)=>{
    const v=blockView(s,next,R,b);
    if(v.past||v.fixed||!v.empty)return;
    const r=recommendDay(s,next,R,F,b);
    if(r.error)error=part.label+' · '+r.error;
    else {next=r.next;filled++}
  });
  if(filled){
    const original=board(s,w,R);
    next=recommendBusiness(s,next,R,(_,key)=>!original[key]?.job);
  }
  return {next,error,filled};
}
