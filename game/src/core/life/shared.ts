import type {GameState,Member} from '../model'
import type {Rules} from '../config'
import {applyEvent,type Delta} from '../events'
export type State=GameState
export type Book={numbers:Record<string,number>;text:Record<string,string>;journal:string[];personal?:number;/** 답을 기다리는 만남 제안(P1-01). 옛 저장에는 없음 */invite?:import('./invite').Invite;/** 스스로 자라는 라이벌(P1-07). 옛 저장에는 없음 */nova?:import('./nova').Nova;/** 지키거나 어긴 일의 기억(P1-04). 옛 저장에는 없음 */memos?:import('./memo').Memo[];/** 맡기거나 묶은 업무 내역(P1-05). 옛 저장에는 없음 */work?:import('./workload').WorkLog[]}
export type Action={id:string;label:string;personal?:boolean;/** 다른 화면(PULSE 공식 글)에서 고르므로 운영 창에는 안 보임 */moved?:boolean;run:()=>void}
export type Feature={title:string;night?:(s:State,b:Book,R:Rules)=>void;view:(s:State,b:Book,m:Member,R:Rules)=>{detail:string;/** 운영 창에 보일 글이 detail과 다를 때 */window?:string;/** 다른 화면으로 옮겨 운영 창에서 뺀 기능 */moved?:boolean;actions:Action[]}}
export const book=(s:State):Book=>s.teamOps??={numbers:{},text:{},journal:[]}
export const val=(b:Book,k:string)=>b.numbers[k]??0
export const week=(s:State)=>Math.floor(s.day/7)
export const once=(s:State,b:Book,k:string)=>b.numbers[k]!==week(s)
export const selected=(s:State,id:string)=>s.members.find(m=>m.id===id)
export const tally=(b:Book,k:string)=>{b.numbers[k]=val(b,k)+1}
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
