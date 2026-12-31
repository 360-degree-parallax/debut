// P1-04 약속과 비밀의 결과. 실제로 지키거나 어긴 일만 기억으로 남기고, 평가 전 · 불참 면담 전 · 개인 이야기 갈등에서 한 번씩 돌아온다.
// 원고 = data/world-memo.json(초안), 조건 · 효과 = rules worldMemo. 14일 뒤 회상 보상(promise.ts)과 쓴 기록을 나눈다.
import {withJosa} from '../../text/josa'
import script from '../../../data/world-memo.json'
import type {Rules} from '../config'
import type {ChatThread} from '../chat-model'
import {open as gate} from '../story-mark'
import {absNow,ensureChat,isClosed,roomTail} from '../chat'
import {book,change,gains,note,selected,val,type Book,type Gain,type State} from './shared'

export type MemoKind='kept'|'broken'|'secret'|'leak'
export type MemoSite='eve'|'absence'|'goal'|'quiet'
export interface Memo{
 id:number;member:string;kind:MemoKind;day:number
 /** 다시 꺼낸 날과 자리. 기억 하나는 한 번만 쓴다. */
 used?:{day:number;site:MemoSite}
}
export interface WorldMemoRules{
 /** 평가 며칠 전부터 · 좋은 기억이 남는 날 수 · 답을 기다리는 날 수 · 팀 간격 · 사과한 뒤 풀리기까지 */
 when:{eve:number;keep:number;expire:number;gap:number;mend:number;/** 별일 없는 밤에 꺼내기까지: 좋은 기억 · 어긴 일 */quiet:number;sore:number}
 /** 함께한 날로 세는 업무 */
 share:string[]
 gains:Record<MemoKind|'mend',Gain>
}
const prefix='memo:',SITES:MemoSite[]=['eve','absence','goal','quiet']
const lines=(site:MemoSite,kind:MemoKind,id:string)=>(script.open[site][kind] as Record<string,readonly string[]|undefined>)[id]
const answer=(kind:MemoKind,id:string)=>(script.answer[kind] as Record<string,{label:string;reply:readonly string[]}|undefined>)[id]
export const isMemoThread=(t:ChatThread)=>!!t.life?.startsWith(prefix)

/** 옛 저장: 날짜가 남아 있는 일만 기억으로 옮긴다. 지어내지 않는다. */
export function memos(s:State,b:Book):Memo[]{
 if(b.memos)return b.memos
 b.memos=[]
 for(const m of s.members){
  const due=b.numbers['recall'+m.id],miss=b.numbers['miss'+m.id]
  if(due!==undefined)remember(s,b,m.id,'kept',due-14)
  if(miss!==undefined)remember(s,b,m.id,'broken',miss)
 }
 return b.memos
}
export function remember(s:State,b:Book,member:string,kind:MemoKind,day=s.day){
 const list=memos(s,b)
 // 비밀이 새면 아직 꺼내지 않은 「지켜 준 비밀」은 더는 좋은 기억이 아니다
 if(kind==='leak'){
  b.memos=list.filter(m=>m.member!==member||m.kind!=='secret'||!!m.used)
  delete b.numbers['mend'+member]
 }
 if(kind==='broken')delete b.numbers['mend'+member]
 // 같은 날 같은 일은 한 번만 적는다(옛 저장을 옮긴 직후 포함)
 if(b.memos!.some(m=>m.member===member&&m.kind===kind&&m.day===day))return
 b.memos!.push({id:Math.max(0,...b.memos!.map(m=>m.id),val(b,'memoSeq'))+1,member,kind,day})
 b.numbers.memoSeq=b.memos!.at(-1)!.id
 // 쓴 기억은 최근 40개까지만 둔다
 const old=b.memos!.filter(m=>m.used)
 if(old.length>40){const cut=new Set(old.slice(0,old.length-40));b.memos=b.memos!.filter(m=>!cut.has(m))}
}
const rank:Record<MemoKind,number>={leak:0,broken:1,secret:2,kept:3}
/** 그 멤버와 있었던 일 중 지금 꺼낼 것. 풀지 못한 일이 먼저다. */
export function memoFor(s:State,b:Book,id:string,R:Rules):Memo|undefined{
 return memos(s,b).filter(m=>m.member===id&&!m.used&&m.day<s.day&&(rank[m.kind]<2||s.day-m.day<=R.worldMemo.when.keep))
  .sort((x,y)=>rank[x.kind]-rank[y.kind]||y.day-x.day)[0]
}
/** 지금 그 멤버에게 있는 일. 평가 전 → 불참 면담 전 → 개인 이야기 갈등 순 */
export function siteOf(s:State,b:Book,id:string,R:Rules):MemoSite|undefined{
 const left=s.checkpoint.day-s.day
 if(s.company.debutDay==null&&!s.checkpoint.done&&left>0&&left<=R.worldMemo.when.eve)return 'eve'
 if(b.text['case'+id])return 'absence'
 if(val(b,'story'+id)===4)return 'goal'
 // 평가가 가까우면 그때 꺼내도록 남겨 둔다
 if(s.company.debutDay==null&&!s.checkpoint.done&&left>0&&left<=R.worldMemo.when.quiet)return
 // 사과를 받고 마음을 정리하는 동안에는 다른 기억을 꺼내지 않는다
 if(b.numbers['mend'+id]!==undefined)return
 const m=memoFor(s,b,id,R)
 return m&&s.day-m.day>=(rank[m.kind]<2?R.worldMemo.when.sore:R.worldMemo.when.quiet)?'quiet':undefined
}
const memoId=(t:ChatThread)=>Number(t.vars.memo)
const siteIn=(t:ChatThread)=>t.life!.slice(prefix.length) as MemoSite
const find=(b:Book,t:ChatThread)=>b.memos?.find(m=>m.id===memoId(t)&&m.member===t.room&&!m.used)
export function sweepMemo(s:State,R:Rules){
 for(const t of s.chat?.threads??[])if(isMemoThread(t)&&t.status==='wait'){
  const b=book(s)
  if(selected(s,t.room)&&!isClosed(s,t.room)&&find(b,t)&&siteOf(s,b,t.room,R)===siteIn(t)&&s.day-Math.floor(t.at/1440)<R.worldMemo.when.expire)continue
  t.status='ignored';t.turn=-1;t.read=true
 }
}
function push(s:State,id:string,life:string,text:readonly string[],wait:boolean,vars:Record<string,string>={}){
 const ch=ensureChat(s),at=Math.max(absNow(s),roomTail(s,id))
 ch.threads.push({id:'life:'+ch.seq++,tpl:'life:'+life,life,kind:'life',room:id,members:[id],at,
  lines:text.map(line=>({at,from:id,text:line})),turn:wait?0:-1,status:wait?'wait':'done',read:false,chosen:[],vars})
}
export function sendMemo(s:State,R:Rules):boolean{
 if(s.phase!=='night'||s.opening?.flow!=='fixed4')return false
 const b=book(s),W=R.worldMemo.when
 const open=s.members.filter(m=>!!s.rel.mgr[m.id]&&!isClosed(s,m.id)&&!s.chat?.threads.some(t=>t.room===m.id&&t.status==='wait'))
 // 사과한 뒤 다시 어기지 않고 시간이 지나면 먼저 말해 준다
 const mended=open.find(m=>b.numbers['mend'+m.id]!==undefined&&s.day>=b.numbers['mend'+m.id]!)
 const word=mended&&(script.mend as Record<string,readonly string[]|undefined>)[mended.id]
 if(mended&&word){
  delete b.numbers['mend'+mended.id];b.numbers.memoDay=s.day;b.text['secret'+mended.id]='다시 믿음'
  push(s,mended.id,'mend',word,false);gain(s,b,mended.id,'mend',R)
  note(s,b,withJosa(mended.name,'과/와')+'의 서운함이 풀렸다.')
  return true
 }
 const list=open.flatMap(m=>{
  const site=siteOf(s,b,m.id,R),memo=site&&memoFor(s,b,m.id,R)
  // 같은 자리에서 답을 못 받았다면 다시 보내지 않는다
  if(!site||!memo||!lines(site,memo.kind,m.id)||b.text['memoAsk'+m.id]===site+memo.id||!gate(s,'MEMO/'+site+'-'+m.id))return []
  if(site!=='eve'&&s.day-(b.numbers.memoDay??-99)<W.gap)return []
  return [{m,site,memo}]
 }).sort((x,y)=>SITES.indexOf(x.site)-SITES.indexOf(y.site)||x.m.state.mental-y.m.state.mental)
 const next=list[0]
 if(!next)return false
 b.text['memoAsk'+next.m.id]=next.site+next.memo.id;b.numbers.memoDay=s.day
 push(s,next.m.id,prefix+next.site,lines(next.site,next.memo.kind,next.m.id)!,true,{memo:String(next.memo.id),kind:next.memo.kind})
 return true
}
export function memoOptions(s:State,t:ChatThread,R:Rules){
 const b=s.teamOps,m=b&&find(b,t),a=m&&answer(m.kind,t.room)
 if(!b||!a||!selected(s,t.room)||siteOf(s,b,t.room,R)!==siteIn(t))return []
 return [{id:'memo-yes',label:a.label,line:false},{id:'memo-later',label:script.later,line:true}]
}
export function replyMemo(s:State,t:ChatThread,choice:string,at:number,R:Rules):boolean{
 const o=memoOptions(s,t,R).find(x=>x.id===choice),b=s.teamOps,m=b&&find(b,t),id=t.room
 if(!o||!b||!m)return false
 t.lines.push({at,from:'manager',text:o.label});t.chosen.push(choice);t.status='done';t.turn=-1;t.read=true
 if(choice==='memo-later')return true
 use(s,b,m,siteIn(t),R)
 t.lines.push(...answer(m.kind,id)!.reply.map(text=>({at,from:id,text})))
 return true
}
/** 기억 하나를 쓴다. 비밀을 흘린 일은 바로 풀리지 않고, 시간이 지나야 신뢰가 돌아온다. */
function use(s:State,b:Book,m:Memo,site:MemoSite,R:Rules){
 m.used={day:s.day,site}
 if(m.kind==='leak'){
  b.numbers['mend'+m.member]=s.day+R.worldMemo.when.mend
  // 한 번 사과하면 그 전에 흘린 일까지 함께 다룬다
  for(const x of b.memos!)if(x.member===m.member&&x.kind==='leak'&&!x.used)x.used={day:s.day,site}
 }
 gain(s,b,m.member,m.kind,R)
 note(s,b,selected(s,m.member)!.name+' · '+{kept:'지난 약속을 떠올리며 긴장을 풀었다.',secret:'지켜 준 비밀 덕분에 속마음을 들었다.',broken:'지키지 못한 약속을 사과했다.',leak:'비밀을 흘린 일을 사과했다.'}[m.kind])
}
function gain(s:State,b:Book,id:string,kind:MemoKind|'mend',R:Rules){
 b.numbers.memoUsed=val(b,'memoUsed')+1
 change(s,R,'memo-'+kind+id,gains(id,R.worldMemo.gains[kind]))
}
