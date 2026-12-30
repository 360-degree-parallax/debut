// P1-05 되풀이되는 일반 업무의 양. 위기 · 기한 · 대표 지시 · 서사 사건은 건드리지 않는다. 조건 = rules worldWork, 글 = data/world-work.json(초안).
// 묶은 연락은 대신 답하지 않는다. 열지 않고 처리 내역에만 남기며 수치도 바꾸지 않는다.
import script from '../../../data/world-work.json'
import type {Rules} from '../config'
import {introduced} from '../first-team-stories'
import {movedAt,note as mark} from '../story-mark'
import {book,val,week,type Book,type State} from './shared'

export type Follow='settled'|'renew'|'again'
export interface WorldWorkRules{
 /** 일반 업무 하루 · 주 상한 · 같은 유형을 묶는 날 수 */
 limit:{perDay:number;perWeek:number;bundle:number}
 general:string[]
 /** 사건마다 고른 답 → 다음 연락. good · bad = 판정 결과, auto = 답하지 않고 지나감 */
 follow:Record<string,Record<string,Follow>>
 /** 해결된 뒤 쉬는 날 · 지난 결정을 기억하는 날 */
 rest:Record<string,number>;memory:number
}
export interface WorkLog{day:number;kind:'letter'|'post'|'bundle';id?:string;n:number}
const applies=(s:State)=>s.opening?.flow==='fixed4'
export const isGeneral=(id:string,R:Rules)=>R.worldWork.general.includes(id)
/** 줄이면 안 되는 일: 그 멤버가 처음 꺼내는 개인 이야기, 이벤트맵에서 때를 정한 사건 */
const kept=(s:State,id:string,members:readonly string[])=>!!movedAt('INC/'+id)||introduced(s,id,members[0])

export function logWork(s:State,b:Book,kind:WorkLog['kind'],n:number,id?:string){
 const list=b.work??=[],last=list.find(x=>x.kind===kind&&x.id===id&&s.day-x.day<7)
 // 같은 주의 같은 일은 한 줄로 모은다
 if(last){last.n+=n;last.day=s.day}else list.unshift({day:s.day,kind,n,...(id?{id}:{})})
 list.sort((x,y)=>y.day-x.day);list.length=Math.min(list.length,20)
}
export const logLine=(x:WorkLog)=>'D'+(x.day+1)+' · '+(x.kind==='letter'?'팬레터 '+x.n+'통을 전했다.':x.kind==='post'?'일반 게시물 '+x.n+'건을 올렸다.':(script.digest as Record<string,string>)[x.id!]+' '+x.n+'건을 지난번 답과 함께 묶었다.')

/** 맡기거나 묶어서 비운 자리. 그날 다른 일반 업무로 다시 채우지 않는다. */
export function takeSlot(s:State){
 const b=book(s)
 if(b.numbers.slotDay!==s.day)Object.assign(b.numbers,{slotDay:s.day,slotUsed:0})
 if(b.numbers.slotWeek!==week(s))Object.assign(b.numbers,{slotWeek:week(s),slotWeekUsed:0})
 b.numbers.slotUsed=val(b,'slotUsed')+1;b.numbers.slotWeekUsed=val(b,'slotWeekUsed')+1
}
export const slotsToday=(s:State)=>s.teamOps?.numbers.slotDay===s.day?val(s.teamOps,'slotUsed'):0
const slotsWeek=(s:State)=>s.teamOps?.numbers.slotWeek===week(s)?val(s.teamOps,'slotWeekUsed'):0
/** 일반 업무를 더 열 수 있는지 */
export function roomFor(s:State,id:string,R:Rules,members:readonly string[]=[]):boolean{
 if(!applies(s)||!isGeneral(id,R)||kept(s,id,members))return true
 const L=R.worldWork.limit,list=s.incidents.filter(i=>isGeneral(i.id,R)&&!i.page8&&Math.floor(i.day/7)===week(s))
 return list.filter(i=>i.day===s.day).length+slotsToday(s)<L.perDay&&list.length+slotsWeek(s)<L.perWeek
}
/** 같은 유형이 며칠 안에 또 왔으면 묶는다. 묶은 것이면 true */
export function bundled(s:State,id:string,R:Rules,members:readonly string[]=[]):boolean{
 if(!applies(s)||!isGeneral(id,R)||kept(s,id,members)||!s.incidents.some(i=>i.id===id&&!i.page8&&s.day-i.day<R.worldWork.limit.bundle))return false
 takeSlot(s);logWork(s,book(s),'bundle',1,id);mark(s,R,'WORK/bundle')
 return true
}
const followKey=(id:string,members:readonly string[])=>'work:'+id+(id==='budget_cut'||id==='sasaeng'?'':':'+(members[0]??''))
/** 답한 결과를 적어 둔다. 다음에 같은 일이 오면 해결 · 다시 정하기 · 되돌아온 문제로 갈린다. */
export function noteWork(s:State,id:string,members:readonly string[],option:string,good:boolean|undefined,auto:boolean,R:Rules){
 const map=R.worldWork.follow[id]
 if(!applies(s)||!map)return
 const next=auto?map.auto:map[option]??map[option+(good?'.good':'.bad')]
 if(next)book(s).text[followKey(id,members)]=next+'|'+s.day
}
export function followOf(s:State,id:string,members:readonly string[],R:Rules):Follow|undefined{
 const [next,day]=(s.teamOps?.text[followKey(id,members)]??'').split('|') as [Follow,string]
 if(!next||!applies(s))return
 const gone=s.day-Number(day)
 return next==='settled'?!movedAt('INC/'+id)&&gone<(R.worldWork.rest[id]??0)?next:undefined:gone<=R.worldWork.memory?next:undefined
}
/** 되돌아온 글로 연락이 온 것을 적는다. 이벤트맵의 대목 = 첫 글은 main, 다음은 그 이름(talk-work.mjs) */
export function markFollow(s:State,id:string,members:readonly string[],R:Rules){
 const next=followOf(s,id,members,R),first=Object.keys((script.follow as Record<string,object>)[id]??{})[0]
 if(next)mark(s,R,'WORK/'+id,undefined,next===first?'main':next)
}
/** 되돌아온 연락의 첫 글. 없으면 원래 글을 쓴다. */
export function followText(s:State,id:string,members:readonly string[],R:Rules):string|undefined{
 const next=followOf(s,id,members,R)
 return next&&(script.follow as Record<string,Partial<Record<Follow,string>>|undefined>)[id]?.[next]
}
