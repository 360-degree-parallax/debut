// 이번 주에 집중해서 키울 한 사람(DEC-338): 월요일에 한 번 고르고, 그 주의 개인 연습 반나절마다 그 사람 1.3배 · 나머지 0.9배(rules weekDaily.focusShare, DEC-319).
// 고르지 않으면 넷이 고르게. 아침에 활동을 바꿔 개인 연습이 새로 들어와도 이어진다. 화면 · 난수를 쓰지 않는다.
import type {GameState} from './model';
import type {Job,StudioState} from './studio';
import {bundle} from './week-grid';
import {duoActOf} from './duo-practice';
import {isDesk} from './care';

const FOCUS=['vocal','dance','rap','charm','allure'];
/** 넷이 저마다 연습하는 반나절인가 */
export function soloHalf(s:GameState,j:Job):boolean{
  const parts=bundle(j);
  return !j.card&&!duoActOf(j)&&parts.filter(x=>!isDesk(x)).length===s.members.length&&
    parts.every(x=>isDesk(x)||x.task==='train_solo'&&!x.duoSync&&!x.ending&&FOCUS.includes(x.approach));
}
/** 묶음 안의 사람마다 고친 복사본 */
export const patchJob=(j:Job,f:(x:Job)=>Job):Job=>{
  const {alongside,...main}=j;
  return {...f(main as Job),...(alongside?{alongside:alongside.map(x=>isDesk(x as Job)?x:f(x as Job))}:{})} as Job;
};
export const shareTo=(j:Job,lead?:string|null):Job=>patchJob(j,({share:_,...x})=>({...x,...(lead?{share:x.members[0]===lead?'lead' as const:'rest' as const}:{})}));
/** 이번 주 남은 개인 연습에 모두 적용한 복사본. 그 사람이 팀에 없으면 고르게 */
export function withLead(s:GameState,w:StudioState,lead?:string|null):StudioState{
  const who=lead&&s.members.some(m=>m.id===lead)?lead:undefined,d=s.day%7;
  const one=(j:Job)=>soloHalf(s,j)?shareTo(j,who):j;
  const days=(x?:Record<number,Job>)=>x&&Object.fromEntries(Object.entries(x).map(([k,j])=>[k,+k<d?j:one(j)]));
  const {lead:_,...rest}=w;
  return {...rest,...(who?{lead:who}:{}),jobs:w.jobs.map(one),calendar:days(w.calendar)!,...(w.afternoons?{afternoons:days(w.afternoons)!}:{})};
}
