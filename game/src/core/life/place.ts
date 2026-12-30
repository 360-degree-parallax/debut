// 찾아간 곳에서 생기는 짧은 장면(#444 · #454의 place.ts에서 옮김). 원고 = data/world-place.json(초안), 간격 · 효과 = rules worldPlace.
// LINK 「먼저 연락하기」에서 만나러 가면 그 대화방에 장면이 이어진다. 저녁 한 번 제한과 효과는 chooseLife 한 길.
// 방문 한 번에 한 장면이고, 저장에는 열쇠만 남긴다. 같은 날 다시 불러와도 장면과 받은 효과가 바뀌지 않는다.
import {render,withJosa} from '../../text/josa'
import script from '../../../data/world-place.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {open as gate} from '../story-mark'
import {change,gains,note,selected,val,type Action,type Book,type Gain,type State} from './shared'
import {chooseLife,views} from './index'
import {location,visitDays,visitRate} from './outing'
import {prose} from './prose'

type Lines=readonly string[]
export type Topic=keyof typeof script.talk
interface Scene{scene:Lines;label:string;reply:Lines}
interface Talk{label:string;reply:Lines;link:Lines}
interface Event{id:string;members:Record<string,Scene|undefined>}
export interface WorldPlaceRules{
 /** 직접 찾아가기: 최근 며칠을 세는지, 그동안 만난 횟수(0번부터)마다의 효과(%) */
 visit:{days:number;rate:number[]}
 /** 장소마다 찾아간 효과. 방문 효율을 곱한다 */
 effects:Record<string,Gain>
 /** 같은 장면을 다시 보기까지 · 다음 날 연락을 접는 날 수 */
 again:number;wait:number
 /** 저절로 생기는 저녁 만남(drop-in.ts) */
 drop:import('./drop-in').DropRules
 /** 그 자리의 이야기를 이어 갈 때 · 요즘 일을 물어볼 때(방문 효율을 곱한다) */
 ask:Gain;talk:Gain
}
const prefix='spot:'
export const isSpotThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)
const places=script.places as unknown as Record<string,Event[]>
const talks=script.talk as unknown as Record<Topic,Record<string,Talk|undefined>>
const go=script.go as Record<string,string>,plain=script.plain as Record<string,string>
/** 이벤트맵 번호에 쓰는 장소 열쇠 */
export const SPOTS:Record<string,string>={편의점:'store',연습실:'studio',카페:'cafe',옥상:'roof',숙소:'dorm'}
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
 if(!gate(s,'SPOT/'+SPOTS[place]+'-'+id))return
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
/** 그 멤버와 오늘 본 장면 */
export const sceneNow=(s:State,b:Book,id:string)=>now(s,b,id)
function now(s:State,b:Book,id:string){
 if(!b.text.placeNow||b.numbers.placeDay!==s.day)return
 const [who,place,key,about]=b.text.placeNow.split('|') as [string,string,string,Topic]
 const scene=places[place]?.find(e=>e.id===key)?.members[id],talk=talks[about]?.[id]
 return who===id&&scene&&talk?{place,key,about,scene,talk,pick:val(b,'placeTalk')}:undefined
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
  change(s,R,'meet-talk',gains(id,gain).map(d=>({...d,by:(d as {by:number}).by*rate}) as typeof d))
  note(s,b,v.place+' · '+withJosa(selected(s,id)!.name,'과/와')+' 이야기를 나눴다.')
 }
 return [{id:'placeAsk',label:v.scene.label,run:choose(1,R.worldPlace.ask)},{id:'placeTalk',label:v.talk.label,run:choose(2,R.worldPlace.talk)}]
}

const shown=(lines:Lines,at:number)=>lines.map(x=>({at,from:'system',kind:'note' as const,text:x.replace(/^(\S+): (.*)$/,'$1 “$2”')}))
/** 오늘 저녁 그 멤버를 만나러 갈 수 있나. 답을 기다리는 연락이 있으면 그 답이 먼저다. */
export function visitOption(s:State,id:string,R:Rules){
 if(s.opening?.flow!=='fixed4'||s.phase!=='night'||s.day<R.worldInvite.when.fromDay||s.day%7>=5||!selected(s,id)||isClosed(s,id)
  ||s.teamOps?.personal===s.day||s.chat?.threads.some(t=>t.room===id&&t.status==='wait'))return
 const days=visitDays(s,id,R),rate=visitRate(days.length,R)
 const place=location(s,id),T=script.ui
 return {place,rate,label:render(T.button,{대상:place})??place,
  hint:!rate?render(T.full,{n:String(R.worldPlace.visit.days)}):rate<1?render(T.less,{n:String(Math.round(rate*100))}):T.once}
}
export function startVisit(s:State,R:Rules,id:string):ChatThread|undefined{
 const o=visitOption(s,id,R)
 if(!o?.rate||!views(s,id,R).some(v=>v.actions.some(a=>a.id==='visit'))||!chooseLife(s,id,'visit',R))return
 const v=now(s,s.teamOps!,id),ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 const t:ChatThread={id:'life:'+ch.seq++,tpl:'life:'+prefix+SPOTS[o.place],life:prefix+SPOTS[o.place],kind:'life',room:id,members:[id],at,
  lines:[{at,from:'manager',text:go[o.place]!},...shown(v?v.scene.scene:[plain[o.place]!],at)],
  turn:v?0:-1,status:v?'wait':'done',read:true,chosen:[],vars:v?{spot:v.key,day:String(s.day)}:{}}
 ch.threads.push(t)
 return t
}
/** 그날 밤이 지나면 고르지 않은 이야기는 불이익 없이 닫는다. */
export function sweepSpot(s:State){
 for(const t of s.chat?.threads??[])if(isSpotThread(t)&&t.status==='wait'&&(Number(t.vars.day)!==s.day||!selected(s,t.room))){t.status='done';t.turn=-1;t.read=true}
}
export function spotOptions(s:State,t:ChatThread,R:Rules){
 const b=s.teamOps
 if(!b||s.phase!=='night'||Number(t.vars.day)!==s.day)return []
 return placeActions(s,b,t.room,R).map(a=>({id:a.id==='placeAsk'?'spot-ask':'spot-talk',label:a.label,line:false}))
}
export function replySpot(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const o=spotOptions(s,t,R).find(x=>x.id===choice),v=o&&now(s,s.teamOps!,t.room)
 if(!o||!v||!chooseLife(s,t.room,choice==='spot-ask'?'placeAsk':'placeTalk',R))return false
 t.lines.push({at,from:'manager',text:o.label},...shown((choice==='spot-ask'?v.scene:v.talk).reply,at))
 t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 return true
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
 const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 ch.threads.push({id:'life:'+ch.seq++,tpl:'life:place:'+about,life:'place:'+about,kind:'life',room:id,members:[id],at,
  lines:talk.link.map(text=>({at,from:id,text})),turn:-1,status:'done',read:false,chosen:[],vars:{}})
 return true
}
