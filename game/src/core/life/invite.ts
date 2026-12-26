// P1-01 멤버가 먼저 제안하는 만남. 밤에 LINK 개인톡으로 오고, 수락하면 그날 저녁을 쓴다.
// 원고 = data/world-invite.json(초안), 조건 · 효과 = rules worldInvite. 난수를 쓰지 않아 다시 불러와도 같은 사람이 연락한다.
import script from '../../../data/world-invite.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {queued} from '../contact-queue'
import type {Delta} from '../events'
import {book,change,note,selected,share,tally,val,week,type Book,type State} from './shared'

export type Context='tired'|'goal'|'away'|'usual'
export interface Invite{member:string;ctx:Context;/** 만나자고 한 날 */day:number;thread:string;delayed?:boolean}
export interface InviteEffect{chemi?:number;rapport?:number;guard?:number}
export interface WorldInviteRules{
 /** 며칠째부터 · 신뢰 이상 또는 함께한 날 이상 · 팀 주간 상한 · 같은 멤버 간격 · 소홀했다고 보는 날 수 */
 when:{fromDay:number;rapport:number;shared:number;perWeek:number;gap:number;away:number;stamina:number}
 effects:Record<string,InviteEffect>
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
const sentThisWeek=(s:State,b:Book)=>(b.text.inviteDays??'').split(',').filter(x=>x&&Math.floor(Number(x)/7)===week(s)).length

/** 오늘 만나자고 할 사람. 오래 못 본 사람이 먼저, 이야기가 진행 중이거나 지친 멤버는 사흘 앞당겨 본다. */
export function inviter(s:State,R:Rules){
 const W=R.worldInvite.when,b=book(s)
 if(s.opening?.flow!=='fixed4'||s.day<W.fromDay||b.invite||b.personal===s.day||sentThisWeek(s,b)>=W.perWeek)return
 const list=s.members.flatMap((m,i)=>{
  const rel=s.rel.mgr[m.id],last=b.numbers['invited'+m.id]
  if(!rel||!rowOf(m.id)||isClosed(s,m.id)||waits(s,m.id)||b.numbers['due'+m.id]!==undefined)return []
  if(last!==undefined&&s.day-last<W.gap||rel.sharedLast===s.day)return []
  if(rel.rapport<W.rapport&&(rel.sharedDays??0)<W.shared)return []
  const ctx=context(s,b,m.id,R)
  return [{id:m.id,ctx,score:s.day-lastShared(s,m.id)+(ctx==='tired'||ctx==='goal'?3:0),i:(i+week(s))%s.members.length}]
 })
 return list.sort((x,y)=>y.score-x.score||x.i-y.i)[0]
}
function send(s:State,id:string,ctx:Context,lines:readonly string[]){
 const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 const t:ChatThread={id:'life:'+ch.seq++,tpl:'life:'+prefix+ctx,life:prefix+ctx,kind:'life',room:id,members:[id],at,
  lines:lines.map(text=>({at,from:id,text})),turn:0,status:'wait',read:false,chosen:[],vars:{}}
 ch.threads.push(t)
 return t.id
}
/** 떠났거나 LINK를 닫은 멤버의 제안을 치운다. */
export function sweepInvite(s:State){
 const b=s.teamOps,v=b?.invite
 if(!v||selected(s,v.member)&&!isClosed(s,v.member))return
 const t=s.chat?.threads.find(t=>t.id===v.thread)
 if(t?.status==='wait'){t.status='ignored';t.turn=-1;t.read=true}
 delete b.invite
}
/** 하루 미룬 만남은 다음 날 밤에 그 멤버가 다시 묻는다. 하루 한 통 제한보다 먼저 지킨다. */
export function resumeInvite(s:State):boolean{
 const v=s.teamOps?.invite
 if(!v?.delayed||v.day!==s.day||s.phase!=='night'||s.chat?.threads.some(t=>t.id===v.thread&&t.status==='wait'))return false
 v.thread=send(s,v.member,v.ctx,rowOf(v.member)![v.ctx].again)
 return true
}
export function sendInvite(s:State,R:Rules):boolean{
 if(s.phase!=='night')return false
 const next=inviter(s,R)
 if(!next)return false
 const b=book(s)
 b.invite={member:next.id,ctx:next.ctx,day:s.day,thread:send(s,next.id,next.ctx,rowOf(next.id)![next.ctx].lines)}
 b.numbers['invited'+next.id]=s.day
 b.text.inviteDays=[...(b.text.inviteDays??'').split(',').filter(x=>Number(x)>s.day-14&&x),s.day].join(',')
 tally(b,'inviteSent')
 return true
}
export function inviteOptions(s:State,t:ChatThread){
 const b=s.teamOps,v=b?.invite
 if(!v||v.thread!==t.id||v.day!==s.day||s.phase!=='night'||!selected(s,v.member))return []
 return [
  ...(b.personal===s.day?[]:[{id:'meet-yes',label:rowOf(v.member)![v.ctx].accept,line:false}]),
  ...(v.delayed?[]:[{id:'meet-later',label:script.choices.delay,line:false}]),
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
 if(choice==='meet-later'){v.day=s.day+1;v.delayed=true;tally(b,'inviteLater');return true}
 delete b.invite
 if(choice==='meet-no'){tally(b,'inviteNo');return true}
 t.lines.push({at,from:'system',kind:'note',text:scene.note})
 b.personal=s.day
 const e=R.worldInvite.effects[scene.place]??{}
 const deltas:Delta[]=(['chemi','rapport','guard'] as const).flatMap(axis=>e[axis]?[{kind:'mgr' as const,member:m.id,axis,by:e[axis]!}]:[])
 change(s,R,'invite'+m.id,deltas) // 방문 감쇠(visitDays)에는 넣지 않는다
 share(s,m.id)
 note(s,b,scene.place+' · '+m.name+' · 먼저 온 연락을 받고 만났다.')
 tally(b,'inviteYes')
 return true
}
/** 밤 정산. 답하지 않은 제안은 불이익 없이 끝난다. 다른 연락에 가려 못 본 제안은 하루 더 남긴다. */
export function inviteNight(s:State,b:Book){
 sweepInvite(s)
 const v=b.invite
 if(!v||s.day<v.day)return
 const t=s.chat?.threads.find(t=>t.id===v.thread)
 if(t&&t.status==='wait'&&queued(s,'link:'+t.id)&&val(b,'inviteHeld')!==v.day){
  // 제안 하나당 한 번만 하루를 미룬다. 직접 미룬 횟수로는 세지 않는다.
  v.day=s.day+1;b.numbers.inviteHeld=v.day
  return
 }
 if(t?.status==='wait'){t.status='ignored';t.turn=-1}
 delete b.invite;tally(b,'inviteMissed')
}
export function inviteLine(s:State,id:string){
 const v=s.teamOps?.invite
 if(v?.member!==id)return ''
 return v.day>s.day?'만남을 내일로 미뤘어요. ':'만나자는 연락이 왔어요. LINK에서 답할 수 있어요. '
}
/** 이번 주에 보낸 만남 제안 수 */
export const invitesSent=(s:State)=>s.teamOps?sentThisWeek(s,s.teamOps):0
