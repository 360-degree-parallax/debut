// P1-03 방문한 장소에서 생기는 짧은 장면. 원고 = data/world-place.json(초안), 간격 · 효과 = rules worldPlace.
// 방문 한 번에 한 장면이고, 저장에는 열쇠만 남긴다. 같은 날 다시 불러와도 장면과 받은 효과가 바뀌지 않는다.
import {withJosa} from '../../text/josa'
import script from '../../../data/world-place.json'
import type {Rules} from '../config'
import type {Delta} from '../events'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {change,note,selected,tally,val,type Action,type Book,type State} from './shared'
import {prose} from './prose'

type Lines=readonly string[]
type Topic=keyof typeof script.talk
interface Scene{scene:Lines;label:string;reply:Lines}
interface Talk{label:string;reply:Lines;link:Lines}
interface Event{id:string;members:Record<string,Scene|undefined>}
type Gain={chemi?:number;rapport?:number;guard?:number}
export interface WorldPlaceRules{
 /** 같은 장면을 다시 보기까지 · 다음 날 연락을 접는 날 수 */
 again:number;wait:number
 /** 그 자리의 이야기를 이어 갈 때 · 요즘 일을 물어볼 때(방문 효율을 곱한다) */
 ask:Gain;talk:Gain
}
const places=script.places as unknown as Record<string,Event[]>
const talks=script.talk as unknown as Record<Topic,Record<string,Talk|undefined>>
const seenKey=(id:string,place:string,event:string)=>'place:'+id+':'+place+':'+event

/** 그날 연습이나 일을 한 멤버인지. 업무 카드는 끝나면 손패에서 빠지므로 확인되는 것만 본다. */
function worked(s:State,id:string){
 const h=s.hand
 if(!h||h.day!==s.day)return false
 return Object.values(h.slots).some(p=>p?.type==='practice'||p?.type==='fixed'&&!!p.members?.includes(id)||p?.type==='card'&&!!h.cards.find(c=>c.uid===p.card)?.members.includes(id))
}
/** 요즘 일: 잡아 둔 약속 → 진행 중인 개인 이야기 → 그날 일정 → 평소 */
export function topic(s:State,b:Book,id:string):Topic{
 const n=val(b,'story'+id)
 return b.numbers['due'+id]!==undefined?'promise':n>0&&n<6?'worry':worked(s,id)?'work':'usual'
}
/** 14일 안에 본 장면은 빼고, 오래 안 본 것부터. 난수를 쓰지 않는다. */
export function pickEvent(s:State,b:Book,id:string,place:string,R:Rules):Event|undefined{
 const list=(places[place]??[]).filter(e=>e.members[id]),shift=Math.max(0,s.members.findIndex(m=>m.id===id))
 return list.map((e,i)=>({e,last:b.numbers[seenKey(id,place,e.id)]??-99,i:(i+list.length*9-shift)%list.length}))
  .filter(x=>s.day-x.last>=R.worldPlace.again).sort((x,y)=>x.last-y.last||x.i-y.i)[0]?.e
}
/** 방문한 순간에 장면을 정해 적어 둔다. 볼 장면이 없으면 false(평범한 대화). */
export function openScene(s:State,b:Book,id:string,place:string,rate:number,R:Rules):boolean{
 delete b.text.placeNow
 const e=pickEvent(s,b,id,place,R)
 if(!e)return false
 b.numbers[seenKey(id,place,e.id)]=s.day
 b.text.placeNow=[id,place,e.id,topic(s,b,id)].join('|')
 Object.assign(b.numbers,{placeDay:s.day,placeRate:rate,placeTalk:0})
 return true
}
function now(s:State,b:Book,id:string){
 if(!b.text.placeNow||b.numbers.placeDay!==s.day)return
 const [who,place,key,about]=b.text.placeNow.split('|') as [string,string,string,Topic]
 const scene=places[place]?.find(e=>e.id===key)?.members[id],talk=talks[about]?.[id]
 return who===id&&scene&&talk?{place,about,scene,talk,pick:val(b,'placeTalk')}:undefined
}
/** 오늘 본 장면의 글. 고른 말이 있으면 대답까지. */
export function placeText(s:State,b:Book,id:string):string{
 const v=now(s,b,id)
 if(!v)return ''
 const line=v.pick===1?v.scene:v.pick===2?v.talk:undefined
 return v.place+'\n'+prose([...v.scene.scene,...(line?['나: '+line.label,...line.reply]:[])])
}
export function placeActions(s:State,b:Book,id:string,R:Rules):Action[]{
 const v=now(s,b,id)
 if(!v||v.pick)return []
 const choose=(pick:1|2,gain:Gain)=>()=>{
  const rate=val(b,'placeRate')
  b.numbers.placeTalk=pick
  if(pick===2&&!b.text.placeNext){b.text.placeNext=id+'|'+v.about;b.numbers.placeNextDay=s.day+1}
  change(s,R,'place'+pick,(Object.entries(gain) as ['chemi'|'rapport'|'guard',number][]).map(([axis,by]):Delta=>({kind:'mgr',member:id,axis,by:by*rate})))
  note(s,b,v.place+' · '+withJosa(selected(s,id)!.name,'과/와')+' 이야기를 나눴다.')
 }
 return [{id:'placeAsk',label:v.scene.label,run:choose(1,R.worldPlace.ask)},{id:'placeTalk',label:v.talk.label,run:choose(2,R.worldPlace.talk)}]
}
/** 요즘 일을 물어본 다음 날부터, 하루 한 통 규칙이 비는 때에 그 멤버가 짧게 이어 말한다. 답을 기다리지 않는 연락이다. */
export function sendPlaceNext(s:State,R:Rules):boolean{
 const b=s.teamOps
 if(!b?.text.placeNext||s.day<val(b,'placeNextDay'))return false
 const [id,about]=b.text.placeNext.split('|') as [string,Topic],talk=talks[about]?.[id]
 const live=!!talk&&!!selected(s,id)&&!isClosed(s,id)&&s.day-val(b,'placeNextDay')<R.worldPlace.wait
 // 다른 이야기에 답을 기다리는 방에는 끼어들지 않는다
 if(live&&s.chat?.threads.some(t=>t.room===id&&t.status==='wait'))return false
 delete b.text.placeNext;delete b.numbers.placeNextDay
 if(!live)return false
 tally(b,'placeSent')
 const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 ch.threads.push({id:'life:'+ch.seq++,tpl:'life:place:'+about,life:'place:'+about,kind:'life',room:id,members:[id],at,
  lines:talk.link.map(text=>({at,from:id,text})),turn:-1,status:'done',read:false,chosen:[],vars:{}})
 return true
}
