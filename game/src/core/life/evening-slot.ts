// HOME 셋째 칸 「저녁」(DEC-464). 약속 · 미룬 초대가 있으면 그 사람이 들어가고, 없으면 밤에 만날 사람을 고르거나 쉰다.
// 여기는 읽기와 「지나감」 표시뿐이다. 만남의 효과와 하루 한 번 제한은 원래 길(ask · invite · place → meet)에 그대로 있다.
import type {Rules} from '../config'
import {arrived,isClosed} from '../chat'
import {book,selected,type State} from './shared'
import {askAgain,isAskThread} from './ask'
import {isInviteThread} from './invite'
import {visitOption} from './place'

export interface EveningPlan{
 /** promise = 내가 잡은 약속, invite = 멤버가 청한 만남, open = 비어 있음(고를 수 있음), rest = 아직 고를 수 없는 저녁 */
 kind:'promise'|'invite'|'open'|'rest';id?:string;/** 약속 마감일 */due?:number
}
const weekday=(s:State)=>s.day%7<5
const canMeet=(s:State,R:Rules)=>s.opening?.flow==='fixed4'&&weekday(s)&&s.day>=R.worldInvite.when.fromDay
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
 return {kind:canMeet(s,R)?'open':'rest'}
}
/** 그 멤버가 답을 기다리는 만남 연락(약속 시간 · 초대 · 지친 날) */
export const meetThread=(s:State,id:string)=>s.chat?.threads.find(t=>t.room===id&&t.status==='wait'&&(isAskThread(t)||isInviteThread(t))&&arrived(s,t))
/** 오늘 밤 그 멤버에게 할 수 있는 것: 답하기 · 약속 지키러 가기 · 찾아가기. 없으면 까닭 */
export function eveningChoice(s:State,id:string,R:Rules):{act:'reply'|'keep'|'visit'|'none';place?:string;hint?:string}{
 if(meetThread(s,id))return {act:'reply'}
 if(s.chat?.threads.some(t=>t.room===id&&t.status==='wait'&&arrived(s,t)))return {act:'reply'}
 const due=s.teamOps?.numbers['due'+id]
 if(due!==undefined&&due>=s.day&&due-s.day<=R.worldAsk.when.due&&!isClosed(s,id))return {act:'keep'}
 const o=visitOption(s,id,R)
 return o?{act:o.rate?'visit':'none',place:o.place,hint:o.hint??undefined}:{act:'none'}
}
/** 밤에 저녁 칸을 먼저 보여 줄 때인가. 저녁을 이미 썼거나 지나갔으면 밤 화면으로 간다. */
export function eveningOpen(s:State,R:Rules):boolean{
 if(s.phase!=='night'||!canMeet(s,R)||s.dayFlow?.day!==s.day||s.dayFlow.eve||s.teamOps?.personal===s.day)return false
 return s.members.some(m=>eveningChoice(s,m.id,R).act!=='none')
}
/** 저녁 칸을 지나 밤으로. 저녁은 쓰지 않은 채라 LINK에서 마음을 바꿀 수 있다. */
export function passEvening(s:State){if(s.dayFlow?.day===s.day)s.dayFlow.eve=true}
/** 「나중에」라고 한 약속을 그날 안에 지키러 간다. 시간을 묻는 연락이 다시 열린다. */
export const keepTonight=(s:State,id:string,R:Rules)=>s.phase==='night'&&book(s).personal!==s.day&&askAgain(s,id,R)
