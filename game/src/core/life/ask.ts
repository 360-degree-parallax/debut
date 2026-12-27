// 운영 창에 있던 연습 불참 면담 · 개인 약속 · 회복 동행을 밤 LINK에서 답한다(운영 창 재기획 LINK B안).
// 원고 = data/world-ask.json(초안), 조건 = rules worldAsk. 효과와 저녁 한 번 제한은 운영 창과 같은 길(chooseLife)을 쓴다.
// 답하지 않아도 이 연락 때문에 잃는 것은 없다. 약속 기한이 지나면 기존 약속 규칙이 그대로 적용된다.
import {render} from '../../text/josa'
import script from '../../../data/world-ask.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {book,selected,val,type Book,type State} from './shared'
import {chooseLife,views} from './index'

export type AskKind='due'|'case'|'weary'
export interface WorldAskRules{
 /** 약속 마감 며칠 전부터 · 회복 동행을 청하는 체력(미만) · 같은 멤버 간격 · 팀의 회복 연락 간격 · 답을 기다리는 날 수 */
 when:{due:number;stamina:number;again:number;weary:number;expire:number}
}
type Row={lines:readonly string[];say?:string}&Record<string,unknown>
const prefix='ask:'
const acts:Record<AskKind,readonly string[]>={due:['keep','move'],case:['absRest','absTalk'],weary:['care']}
const rowOf=(id:string,kind:AskKind)=>(script.members as unknown as Record<string,Record<AskKind,Row>|undefined>)[id]?.[kind]
const kindOf=(t:ChatThread)=>t.life!.slice(prefix.length) as AskKind
export const isAskThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)

/** 지금도 그 용건이 남아 있나 */
function open(s:State,b:Book,id:string,kind:AskKind,R:Rules):boolean{
 if(kind==='case')return !!b.text['case'+id]
 if(kind==='due'){const due=b.numbers['due'+id];return due!==undefined&&s.day<=due&&due-s.day<=R.worldAsk.when.due}
 return selected(s,id)!.state.stamina<R.worldAsk.when.stamina&&b.numbers['due'+id]===undefined
}
const here=(s:State,id:string)=>!!selected(s,id)&&!isClosed(s,id)
export function sweepAsk(s:State,R:Rules){
 for(const t of s.chat?.threads??[])if(isAskThread(t)&&t.status==='wait'){
  if(here(s,t.room)&&open(s,book(s),t.room,kindOf(t),R)&&s.day-Math.floor(t.at/1440)<R.worldAsk.when.expire)continue
  t.status='ignored';t.turn=-1;t.read=true
 }
}
export function sendAsk(s:State,R:Rules,kinds:readonly AskKind[]):boolean{
 if(s.phase!=='night'||s.opening?.flow!=='fixed4')return false
 const b=book(s),W=R.worldAsk.when
 if(b.personal===s.day||b.invite)return false
 for(const kind of kinds){
  const next=s.members.filter(m=>{
   if(!here(s,m.id)||!rowOf(m.id,kind)||!open(s,b,m.id,kind,R)||s.chat?.threads.some(t=>t.room===m.id&&t.status==='wait'))return false
   // 약속은 정한 날 하나에 한 번만 묻는다(미루면 새 날짜로 한 번 더)
   if(kind==='due')return b.numbers['askDue'+m.id]!==b.numbers['due'+m.id]
   if(kind==='weary'&&(s.day-(b.numbers.askWeary??-99)<W.weary||!choices(s,m.id,kind,R).length))return false
   return s.day-(b.numbers['ask'+kind+m.id]??-99)>=W.again
  }).sort((x,y)=>kind==='due'?val(b,'due'+x.id)-val(b,'due'+y.id):x.state.stamina-y.state.stamina)[0]
  if(!next)continue
  const id=next.id,ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
  ch.threads.push({id:'life:'+ch.seq++,tpl:'life:'+prefix+kind,life:prefix+kind,kind:'life',room:id,members:[id],at,
   lines:rowOf(id,kind)!.lines.map(text=>({at,from:id,text})),turn:0,status:'wait',read:false,chosen:[],vars:{}})
  if(kind==='due')b.numbers['askDue'+id]=b.numbers['due'+id]!
  else b.numbers['ask'+kind+id]=s.day
  if(kind==='weary')b.numbers.askWeary=s.day
  return true
 }
 return false
}
/** 운영 창에서 지금 누를 수 있는 것과 같은 행동만 */
function choices(s:State,id:string,kind:AskKind,R:Rules){
 const now=views(s,id,R).flatMap(v=>v.actions)
 return acts[kind].filter(key=>now.some(a=>a.id===key&&!(a.personal&&s.teamOps?.personal===s.day)))
}
export function askOptions(s:State,t:ChatThread,R:Rules){
 const b=s.teamOps,kind=kindOf(t),row=rowOf(t.room,kind)
 if(!b||!row||s.phase!=='night'||!here(s,t.room)||!open(s,b,t.room,kind,R))return []
 return [...choices(s,t.room,kind,R).map(key=>({id:'ask-'+key,label:key==='care'?row.say!:script.choices[key as keyof typeof script.choices],line:false})),
  {id:'ask-later',label:script.later,line:true}]
}
export function replyAsk(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const o=askOptions(s,t,R).find(x=>x.id===choice),id=t.room,key=choice.slice(4)
 if(!o)return false
 const later=key==='later'
 if(!later&&!chooseLife(s,id,key,R))return false
 t.lines.push({at,from:'manager',text:o.label})
 if(!later){
  t.lines.push(...(rowOf(id,kindOf(t))![key] as readonly string[]).map(text=>({at,from:id,text})))
  const scene=(script.notes as Record<string,string|undefined>)[key]
  if(scene)t.lines.push({at,from:'system',kind:'note',text:render(scene,{이름:selected(s,id)!.name})??scene})
 }
 t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 return true
}
