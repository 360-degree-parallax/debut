// HOME 셋째 칸 「저녁」(DEC-486)에 들어갈 약속 · 초대. 여기는 읽기만 한다.
// 저녁 일정은 주간표가, 저절로 생기는 만남은 drop-in.ts가 맡는다.
import type {Rules} from '../config'
import {isClosed} from '../chat'
import {selected,type State} from './shared'

export interface EveningPlan{
 /** promise = 내가 잡은 약속, invite = 멤버가 청한 만남, rest = 잡힌 것이 없음 */
 kind:'promise'|'invite'|'rest';id?:string;/** 약속 마감일 */due?:number
}
const weekday=(s:State)=>s.day%7<5
/** 오늘 저녁 칸에 들어갈 것. 아침부터 밤까지 같은 값을 보여 준다. */
export function eveningPlan(s:State,R:Rules):EveningPlan{
 const b=s.teamOps
 if(s.opening?.flow!=='fixed4'||!weekday(s)||b?.personal===s.day)return {kind:'rest'}
 const here=(id:string)=>!!selected(s,id)&&!isClosed(s,id)
 const due=s.members.filter(m=>here(m.id)&&b?.numbers['due'+m.id]!==undefined&&b.numbers['due'+m.id]!>=s.day&&b.numbers['due'+m.id]!-s.day<=R.worldAsk.when.due)
  .sort((x,y)=>b!.numbers['due'+x.id]!-b!.numbers['due'+y.id]!)[0]
 if(due)return {kind:'promise',id:due.id,due:b!.numbers['due'+due.id]!}
 const v=b?.invite
 if(v&&v.day===s.day&&here(v.member)&&(v.delayed||s.phase==='night'))return {kind:'invite',id:v.member}
 return {kind:'rest'}
}
