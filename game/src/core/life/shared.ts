import type {GameState,Member} from '../model'
import type {Rules} from '../config'
import {applyEvent,type Delta} from '../events'
import {earn} from '../exchange'
export type State=GameState
export type Book={numbers:Record<string,number>;text:Record<string,string>;journal:string[];personal?:number;/** 지키거나 어긴 일의 기억(P1-04). 옛 저장에는 없음 */memos?:import('./memo').Memo[];/** 멤버가 먼저 청한 만남(#442). 답하거나 밤이 지나면 지운다 */invite?:import('./invite').Invite;/** 스스로 자라는 라이벌 NHF(#450). 옛 저장에는 없음 */nova?:import('./nova').Nova;/** 다른 회사 세 팀. 옛 저장에는 없음 */rivals?:Record<string,import('./rivals').Track>;/** 묶거나 맡겨서 처리한 일(#446). 옛 저장에는 없음 */work?:import('./workload').WorkLog[]}
export type Action={id:string;label:string;personal?:boolean;run:()=>void}
export type Feature={title:string;night?:(s:State,b:Book,R:Rules)=>void;view:(s:State,b:Book,m:Member,R:Rules)=>{detail:string;actions:Action[]}}
export const book=(s:State):Book=>s.teamOps??={numbers:{},text:{},journal:[]}
export const val=(b:Book,k:string)=>b.numbers[k]??0
export const week=(s:State)=>Math.floor(s.day/7)
export const once=(s:State,b:Book,k:string)=>b.numbers[k]!==week(s)
export const selected=(s:State,id:string)=>s.members.find(m=>m.id===id)
/** 저녁 만남은 하루에 한 번이고 발생 ID도 하나다. 초대로 만나든 직접 찾아가든 효과는 한 번만 들어간다. */
export function meet(s:State,R:Rules,member:string,g:Gain,rate=1){
 earn(s,member,s.day%7>=5?'outing':'escort')
 change(s,R,'meet',gains(member,g).map(d=>({...d,by:(d as {by:number}).by*rate}) as Delta))
}
/** 둘이 시간을 보낸 날. 하루에 한 번만 센다. */
export function share(s:State,id:string){
 const rel=s.rel.mgr[id]
 if(rel&&rel.sharedLast!==s.day){rel.sharedDays=(rel.sharedDays??0)+1;rel.sharedLast=s.day}
}
export function note(s:State,b:Book,line:string){
 b.journal.unshift('D'+(s.day+1)+' · '+line)
 b.journal.length=Math.min(b.journal.length,60)
}
export function change(s:State,R:Rules,id:string,deltas:Delta[]){
 applyEvent(s,{id:'life/'+id+'/'+s.day,kind:'management',day:s.day,minute:s.minute,deltas,contacts:[],memories:[]},R)
}
/** 조정값 한 줄 → 바뀌는 값. 체력 · 멘탈 · 의욕은 상태, 나머지는 매니저와의 관계 */
export type Gain=Partial<Record<'stamina'|'mental'|'motivation'|'chemi'|'rapport'|'guard',number>>
export const gains=(member:string,g:Gain):Delta[]=>(Object.entries(g) as [keyof Gain,number][]).map(([k,by])=>
 k==='stamina'||k==='mental'||k==='motivation'?{kind:'state',member,stat:k,by}:{kind:'mgr',member,axis:k,by})
