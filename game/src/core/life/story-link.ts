// P1-02 개인 이야기를 밤 LINK로 먼저 꺼낸다. 답하면 운영 창과 같은 길(chooseLife)로 그 장이 진행된다.
// 미루거나 답하지 않아도 장은 사라지지 않는다. 일주일 뒤 다시 묻고, 그 전에도 운영 창에서 볼 수 있다.
import script from '../../../data/world-story.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {open as gate} from '../story-mark'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {book,selected,val,week,type Book,type State} from './shared'
import {chooseLife} from './index'
import {canPromise,makePromise,promiseLines,promiseOption} from './ask'
import {lastScene,pathBlocked,pathOf,ready,step,story,storyChoices} from './stories'
const prefix='story:'
export const isStoryThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)
const stepOf=(t:ChatThread)=>Number(t.life!.slice(prefix.length))
const waits=(s:State,id:string)=>!!s.chat?.threads.some(t=>t.room===id&&t.status==='wait')
function opening(b:Book,id:string){
 const t=story(id)!,p=t.paths[pathOf(b,id)]!
 return [t.hear.link,t.choose.link,t.finishLink,p.clash.link,p.help.link,t.resultLink,t.recallLink][step(b,id)]!
}
/** 지난 이야기이거나 떠난 멤버의 연락을 정리한다. 답이 없던 연락은 불이익 없이 닫는다. */
export function sweepStory(s:State){
 for(const t of s.chat?.threads??[])if(isStoryThread(t)&&t.status==='wait'){
  const asked=Math.floor(t.at/1440)
  if(selected(s,t.room)&&!isClosed(s,t.room)&&step(book(s),t.room)===stepOf(t)&&s.day-asked<3)continue
  t.status='ignored';t.turn=-1;t.read=true
 }
}
/** 이번 주에 보낸 개인 이야기 수 */
export const storiesSent=(s:State)=>s.teamOps?.numbers.storyWeek===week(s)?val(s.teamOps,'storySent'):0
export function sendStory(s:State,R:Rules):boolean{
 if(s.phase!=='night'||s.opening?.flow!=='fixed4'||s.day<7)return false
 const b=book(s),L=R.worldStory.link,sent=storiesSent(s)
 if(b.personal===s.day||sent>=L.perWeek)return false
 const next=s.members.filter(m=>ready(s,b,m.id,R)&&gate(s,'DREAM/'+m.id)&&!isClosed(s,m.id)&&!waits(s,m.id)&&s.day-(b.numbers['storyAsk'+m.id]??-99)>=L.again)
  .sort((x,y)=>(b.numbers['storyAsk'+x.id]??-1)-(b.numbers['storyAsk'+y.id]??-1)||step(b,x.id)-step(b,y.id))[0]
 if(!next)return false
 const id=next.id,ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id)),n=step(b,id)
 ch.threads.push({id:'life:'+ch.seq++,tpl:'life:'+prefix+n,life:prefix+n,kind:'life',room:id,members:[id],at,
  lines:opening(b,id).map(text=>({at,from:id,text})),turn:0,status:'wait',read:false,chosen:[],vars:{path:String(pathOf(b,id)+1),...(n===5?{help:String(val(b,'help'+id)||1)}:{})}})
 b.numbers['storyAsk'+id]=s.day;b.numbers.storyWeek=week(s);b.numbers.storySent=sent+1
 return true
}
export function storyOptions(s:State,t:ChatThread,R:Rules){
 const b=s.teamOps,id=t.room
 if(!b||s.phase!=='night'||!selected(s,id)||step(b,id)!==stepOf(t))return []
 const list=b.personal===s.day?[]:storyChoices(s,b,id,R).filter(o=>!pathBlocked(s,id,o.id))
  .map(o=>({id:'story-'+o.id,label:/^(path|help)/.test(o.id)?o.label.replace(/ 제안$/,' 쪽으로 해 보자.'):script.come,line:false}))
 return [...list,...(canPromise(s,id,R)?[promiseOption('story')]:[]),{id:'story-later',label:script.later,line:true}]
}
export function replyStory(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const o=storyOptions(s,t,R).find(x=>x.id===choice),id=t.room
 if(!o)return false
 const later=choice==='story-later'
 if(choice==='story-promise'){
  if(!makePromise(s,id,R))return false
  t.lines.push({at,from:'manager',text:o.label},...promiseLines(id).map(text=>({at,from:id,text})))
  t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
  return true
 }
 if(!later&&!chooseLife(s,id,choice.slice(6),R))return false
 t.lines.push({at,from:'manager',text:o.label})
 if(later)t.lines.push(...story(id)!.later.map(text=>({at,from:id,text})))
 else{
  // 개입 장은 내가 한 말이 이미 말풍선으로 나가 있으니 되풀이하지 않는다
  const scene=lastScene(s.teamOps!,id).filter(x=>x!=='나: '+o.label)
  t.lines.push(...scene.map(x=>({at,from:'system',kind:'note' as const,text:x.replace(/^(\S+): (.*)$/,'$1 “$2”')})))
 }
 t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 return true
}
