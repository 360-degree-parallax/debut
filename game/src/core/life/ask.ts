// 밤 LINK에서 약속을 잡고 지키고, 지친 멤버를 데려다주고, 대표가 물은 비밀에 답한다.
// #454(8572f470)의 ask.ts에서 옮김. 불참 면담(case)은 이미 있는 챙기기 연락(link-care)과 겹쳐 뺐다. 새로 더한 것 = 약속 잡기, 대표의 질문.
// 원고 = data/world-ask.json(초안), 조건 = rules worldAsk. 효과와 저녁 한 번 제한은 모두 chooseLife 한 길.
import {render} from '../../text/josa'
import script from '../../../data/world-ask.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {book,selected,val,type Book,type Gain,type State} from './shared'
import {chooseLife,views} from './index'
import {open as gate} from '../story-mark'

export type AskKind='due'|'weary'|'boss'
export interface WorldAskRules{
 /** 약속 마감 며칠 전부터 · 회복 동행을 청하는 체력(미만) · 같은 멤버 간격 · 팀의 회복 연락 간격 · 답을 기다리는 날 수 · 대표가 묻기까지 · 못 물은 약속을 미뤄 주는 최대 날 수 */
 when:{due:number;stamina:number;again:number;weary:number;expire:number;boss:number;wait:number}
 effects:Record<'keep'|'broken'|'secret'|'leak',Gain>
}
type Row={lines:readonly string[];say?:string}&Record<string,unknown>
const prefix='ask:',BOSS='ceo'
const acts:Record<AskKind,readonly string[]>={due:['keep','move'],weary:['care'],boss:[]}
type Person={due:Row;weary:Row;promise:readonly string[]}
const person=(id:string)=>(script.members as unknown as Record<string,Person|undefined>)[id]
const bossLines=(id:string)=>(script.boss.lines as Record<string,readonly string[]|undefined>)[id]
const kindOf=(t:ChatThread)=>t.life!.slice(prefix.length) as AskKind
/** 이 연락이 다루는 멤버. 대표 방의 연락은 따로 적어 둔다. */
const about=(t:ChatThread)=>t.vars.member??t.room
export const isAskThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)

const act=(s:State,id:string,key:string,R:Rules)=>views(s,id,R).flatMap(v=>v.actions).some(a=>a.id===key&&!(a.personal&&s.teamOps?.personal===s.day))
/** 지금 새 약속을 잡을 수 있나. 한 사람과 한 번에 하나다. */
export const canPromise=(s:State,id:string,R:Rules)=>!!person(id)&&act(s,id,'promise',R)
export const promiseOption=(at:'story'|'ask')=>({id:at+'-promise',label:script.choices.promise,line:false})
/** LINK에서 약속을 잡는다. 만날 시간도 LINK로 묻는다 */
export function makePromise(s:State,id:string,R:Rules){
 if(!chooseLife(s,id,'promise',R))return false
 book(s).numbers['byLink'+id]=1
 return true
}
export const promiseLines=(id:string)=>person(id)?.promise??[]

/** 비밀을 들은 날. 지킨 약속의 회상 날짜(14일 뒤)에서 거꾸로 센다. */
const heardAt=(b:Book,id:string)=>b.numbers['recall'+id]===undefined?undefined:b.numbers['recall'+id]!-14
/** 지금도 그 용건이 남아 있나 */
function open(s:State,b:Book,id:string,kind:AskKind,R:Rules):boolean{
 const W=R.worldAsk.when
 if(kind==='due'){const due=b.numbers['due'+id];return due!==undefined&&s.day<=due&&due-s.day<=W.due}
 if(kind==='boss'){const day=heardAt(b,id);return b.text['secret'+id]==='비공개'&&day!==undefined&&s.day-day>=W.boss}
 return selected(s,id)!.state.stamina<W.stamina&&b.numbers['due'+id]===undefined
}
const here=(s:State,id:string)=>!!selected(s,id)&&!isClosed(s,id)
export function sweepAsk(s:State,R:Rules){
 for(const t of s.chat?.threads??[])if(isAskThread(t)&&t.status==='wait'){
  if(here(s,about(t))&&!isClosed(s,t.room)&&open(s,book(s),about(t),kindOf(t),R)&&s.day-Math.floor(t.at/1440)<R.worldAsk.when.expire)continue
  t.status='ignored';t.turn=-1;t.read=true
 }
}
/** 이미 물었던 약속을 그 멤버 방에 다시 연다(저녁 칸에서 고른 때만). */
export function askAgain(s:State,id:string,R:Rules):boolean{
 delete book(s).numbers['askDue'+id]
 return sendAsk(s,R,['due'],id)
}
export function sendAsk(s:State,R:Rules,kinds:readonly AskKind[],only?:string):boolean{
 if(s.phase!=='night'||s.opening?.flow!=='fixed4')return false
 const b=book(s),W=R.worldAsk.when
 for(const kind of kinds){
  // 대표의 질문은 저녁을 쓰지 않는다
  if(kind!=='boss'&&b.personal===s.day)continue
  const next=s.members.filter(m=>{
   if(only&&m.id!==only)return false
   const room=kind==='boss'?BOSS:m.id
   if(!here(s,m.id)||isClosed(s,room)||!person(m.id)||!open(s,b,m.id,kind,R)||!gate(s,'VOW/'+kind+'-'+m.id)||s.chat?.threads.some(t=>t.room===room&&t.status==='wait'))return false
   // 약속은 정한 날 하나에 한 번만 묻는다(미루면 새 날짜로 한 번 더)
   if(kind==='due')return b.numbers['askDue'+m.id]!==b.numbers['due'+m.id]
   // 대표는 비밀 하나에 한 번만 묻는다
   if(kind==='boss')return !!bossLines(m.id)&&b.numbers['askBoss'+m.id]!==heardAt(b,m.id)
   if(s.day-(b.numbers.askWeary??-99)<W.weary||!choices(s,m.id,kind,R).length)return false
   return s.day-(b.numbers['askweary'+m.id]??-99)>=W.again
  }).sort((x,y)=>kind==='due'?val(b,'due'+x.id)-val(b,'due'+y.id):kind==='boss'?heardAt(b,x.id)!-heardAt(b,y.id)!:x.state.stamina-y.state.stamina)[0]
  if(!next)continue
  const id=next.id,room=kind==='boss'?BOSS:id,ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,room))
  const lines=kind==='boss'?bossLines(id)!:person(id)![kind].lines
  ch.threads.push({id:'life:'+ch.seq++,tpl:'life:'+prefix+kind,life:prefix+kind,kind:'life',room,members:[id],at,
   lines:lines.map(text=>({at,from:room,text})),turn:0,status:'wait',read:false,chosen:[],vars:kind==='boss'?{member:id}:{}})
  if(kind==='due')b.numbers['askDue'+id]=b.numbers['due'+id]!
  else if(kind==='boss')b.numbers['askBoss'+id]=heardAt(b,id)!
  else{b.numbers['askweary'+id]=s.day;b.numbers.askWeary=s.day}
  return true
 }
 return false
}
const choices=(s:State,id:string,kind:AskKind,R:Rules)=>acts[kind].filter(key=>act(s,id,key,R))
export function askOptions(s:State,t:ChatThread,R:Rules){
 const b=s.teamOps,kind=kindOf(t),id=about(t),row=person(id)
 if(!b||!row||s.phase!=='night'||!here(s,id)||!open(s,b,id,kind,R))return []
 if(kind==='boss')return (['hold','tell'] as const).map(k=>({id:'ask-'+k,label:script.boss[k].label,line:false}))
 return [...choices(s,id,kind,R).map(key=>({id:'ask-'+key,label:key==='care'?row.weary.say!:script.choices[key as keyof typeof script.choices],line:false})),
  ...(kind==='weary'&&canPromise(s,id,R)?[promiseOption('ask')]:[]),
  {id:'ask-later',label:script.later,line:true}]
}
export function replyAsk(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const o=askOptions(s,t,R).find(x=>x.id===choice),id=about(t),key=choice.slice(4)
 if(!o)return false
 const run=key==='tell'?'disclose':key
 if(!['later','hold'].includes(key)&&!(key==='promise'?makePromise(s,id,R):chooseLife(s,id,run,R)))return false
 t.lines.push({at,from:'manager',text:o.label})
 const back=key==='hold'||key==='tell'?script.boss[key].reply:key==='promise'?promiseLines(id):key==='later'?[]:(person(id)![kindOf(t) as 'due'|'weary'][key] as readonly string[])
 t.lines.push(...back.map(text=>({at,from:t.room,text})))
 const scene=(script.notes as Record<string,string|undefined>)[key]
 if(scene)t.lines.push({at,from:'system',kind:'note',text:render(scene,{이름:selected(s,id)!.name})??scene})
 t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 return true
}
