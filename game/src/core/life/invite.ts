// 멤버가 먼저 청하는 만남(#442 · #454의 invite.ts에서 옮김). 밤에 LINK 개인톡으로 오고, 수락하면 그날 저녁을 쓴다.
// 원고 = data/world-invite.json(초안), 조건 · 효과 = rules worldInvite. 난수를 쓰지 않아 다시 불러와도 같은 사람이 연락한다.
import script from '../../../data/world-invite.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {queued} from '../contact-queue'
import {open as gate} from '../story-mark'
import {weekendInvite} from '../weekend'
import {book,meet,note,selected,share,val,week,type Book,type Gain,type State} from './shared'

export type Context='tired'|'goal'|'away'|'usual'
export interface Invite{member:string;ctx:Context;/** 만나자고 한 날 */day:number;thread:string;delayed?:boolean;/** 다른 연락에 가려 하루 남긴 적이 있음 */held?:boolean}
export interface WorldInviteRules{
 /** 며칠째부터 · 신뢰 이상 또는 함께한 날 이상 · 팀 주간 상한 · 같은 멤버 간격 · 소홀했다고 보는 날 수 · 지쳤다고 보는 체력(미만) */
 when:{fromDay:number;rapport:number;shared:number;perWeek:number;gap:number;away:number;stamina:number}
 effects:Record<string,Gain>
}
const prefix='meet:'
type Row=typeof script.members.T01
const rowOf=(id:string)=>(script.members as Record<string,Row|undefined>)[id]
export const isInviteThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)

/** 마지막으로 둘이 시간을 보낸 날. 없으면 입사 전날. */
export const lastShared=(s:State,id:string)=>s.rel.mgr[id]?.sharedLast??-1
function context(s:State,b:Book,id:string,R:Rules):Context{
 const m=selected(s,id)!,phase=val(b,'story'+id)
 if(m.state.stamina<R.worldInvite.when.stamina)return 'tired'
 if(phase===1||phase===2)return 'goal'
 return s.day-lastShared(s,id)>=R.worldInvite.when.away?'away':'usual'
}
const waits=(s:State,id:string)=>!!s.chat?.threads.some(t=>t.room===id&&t.status==='wait')
/** 토 · 일은 저녁 화면 없이 지나가므로 만남을 잡지 않는다 */
const weekend=(day:number)=>day%7>=5
/** 금요일에 주말 약속을 물은 사람이 있으면 그날은 그 제안 하나만 둔다 */
const weekendAsked=(s:State,R:Rules)=>s.processed.includes('weekend-invite:'+s.day)||!!weekendInvite({...s,phase:'morning'},R)
const sentThisWeek=(s:State,b:Book)=>(b.text.inviteDays??'').split(',').filter(x=>x&&Math.floor(Number(x)/7)===week(s)).length
/** 이번 주에 보낸 만남 제안 수 */
export const invitesSent=(s:State)=>s.teamOps?sentThisWeek(s,s.teamOps):0

/** 오늘 만나자고 할 사람. 오래 못 본 사람이 먼저, 이야기가 진행 중이거나 지친 멤버는 사흘 앞당겨 본다. */
export function inviter(s:State,R:Rules){
 const W=R.worldInvite.when,b=book(s)
 if(s.opening?.flow!=='fixed4'||s.day<W.fromDay||weekend(s.day)||b.invite||b.personal===s.day||sentThisWeek(s,b)>=W.perWeek||weekendAsked(s,R))return
 const list=s.members.flatMap((m,i)=>{
  const rel=s.rel.mgr[m.id],last=b.numbers['invited'+m.id]
  if(!rel||!rowOf(m.id)||isClosed(s,m.id)||waits(s,m.id)||b.numbers['due'+m.id]!==undefined)return []
  if(last!==undefined&&s.day-last<W.gap||rel.sharedLast===s.day)return []
  if(rel.rapport<W.rapport&&(rel.sharedDays??0)<W.shared)return []
  const ctx=context(s,b,m.id,R)
  if(!gate(s,'MEET/'+ctx+'-'+m.id))return []
  return [{id:m.id,ctx,score:s.day-lastShared(s,m.id)+(ctx==='tired'||ctx==='goal'?3:0),i:(i+week(s))%s.members.length}]
 })
 return list.sort((x,y)=>y.score-x.score||x.i-y.i)[0]
}
function send(s:State,id:string,ctx:Context,lines:readonly string[],again=false){
 const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 const t:ChatThread={id:'life:'+ch.seq++,tpl:'life:'+prefix+ctx,life:prefix+ctx,kind:'life',room:id,members:[id],at,
  lines:lines.map(text=>({at,from:id,text})),turn:0,status:'wait',read:false,chosen:[],vars:again?{again:'1'}:{}}
 ch.threads.push(t)
 return t.id
}
function close(s:State,v:Invite){
 const t=s.chat?.threads.find(t=>t.id===v.thread)
 if(t?.status==='wait'){t.status='ignored';t.turn=-1;t.read=true}
 delete s.teamOps!.invite
}
/** 떠났거나 LINK를 닫은 멤버의 제안, 날이 지난 제안을 치운다. */
export function sweepInvite(s:State){
 const v=s.teamOps?.invite
 if(v&&(!selected(s,v.member)||isClosed(s,v.member)||s.day>v.day))close(s,v)
}
/** 그 멤버를 직접 찾아가 만났으면 미뤄 둔 제안은 이미 이룬 것이다. */
export function metAlready(s:State,id:string){
 const v=s.teamOps?.invite
 if(v?.member===id)close(s,v)
}
/** 하루 미룬 만남은 다음 날 밤에 그 멤버가 다시 묻는다. 하루 한 통 제한보다 먼저 지킨다. */
export function resumeInvite(s:State):boolean{
 const v=s.teamOps?.invite
 if(!v?.delayed||v.day!==s.day||s.phase!=='night'||s.chat?.threads.some(t=>t.id===v.thread&&t.status==='wait'))return false
 v.thread=send(s,v.member,v.ctx,rowOf(v.member)![v.ctx].again,true)
 return true
}
export function sendInvite(s:State,R:Rules):boolean{
 if(s.phase!=='night')return false
 const next=inviter(s,R)
 if(!next)return false
 const b=book(s)
 b.invite={member:next.id,ctx:next.ctx,day:s.day,thread:send(s,next.id,next.ctx,rowOf(next.id)![next.ctx].lines)}
 b.numbers['invited'+next.id]=s.day
 b.text.inviteDays=[...(b.text.inviteDays??'').split(',').filter(x=>x&&Number(x)>s.day-14),s.day].join(',')
 return true
}
export function inviteOptions(s:State,t:ChatThread){
 const b=s.teamOps,v=b?.invite
 if(!v||v.thread!==t.id||v.day!==s.day||s.phase!=='night'||!selected(s,v.member))return []
 return [
  ...(b.personal===s.day?[]:[{id:'meet-yes',label:rowOf(v.member)![v.ctx].accept,line:false}]),
  ...(v.delayed||weekend(s.day+1)?[]:[{id:'meet-later',label:script.choices.delay,line:false}]),
  {id:'meet-no',label:script.choices.decline,line:true}
 ]
}
export function replyInvite(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const b=s.teamOps,v=b?.invite,option=inviteOptions(s,t).find(x=>x.id===choice)
 if(!b||!v||!option)return false
 const m=selected(s,v.member)!,row=rowOf(m.id)!,scene=row[v.ctx]
 const answer=choice==='meet-yes'?scene.reply:choice==='meet-later'?row.delay:row.decline
 t.lines.push({at,from:'manager',text:option.label},...answer.map(text=>({at,from:m.id,text})))
 t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 if(choice==='meet-later'){v.day=s.day+1;v.delayed=true;return true}
 delete b.invite
 if(choice==='meet-no')return true
 t.lines.push({at,from:'system',kind:'note',text:scene.note})
 b.personal=s.day
 meet(s,R,m.id,R.worldInvite.effects[scene.place]??{}) // 방문 감쇠(visitDays)에는 넣지 않는다
 share(s,m.id)
 note(s,b,scene.place+' · '+m.name+' · 먼저 온 연락을 받고 만났다.')
 return true
}
/** 밤 정산. 답하지 않은 제안은 불이익 없이 끝난다. 다른 연락에 가려 못 본 제안은 하루 더 남긴다. */
export function inviteNight(s:State,b:Book){
 sweepInvite(s)
 const v=b.invite
 if(!v||s.day<v.day)return
 const t=s.chat?.threads.find(t=>t.id===v.thread)
 if(t?.status==='wait'&&queued(s,'link:'+t.id)&&!v.held&&!weekend(s.day+1)){v.day=s.day+1;v.held=true;return}
 close(s,v)
}
