// 네 사람이 따로 보내는 주말(주말 1안 「네 칸」). 토요일에 넷이 저마다 할 일을 정하고, 매니저는 한 사람과 같이 가거나 혼자 쉰다.
// 이미 잡힌 일정과 약속이 먼저고, 그다음이 마음에 걸린 일 · 몸 상태 · 지난주에 한 말 · 둘이 보내는 시간 · 취미 순이다.
// 정한 것은 weekendRoom.now.four에 저장해 다시 열어도 같다. 효과는 settleFour 한 곳에서 한 번만 들어간다.
// 매니저 혼자 겪는 주말 사건(가게 · 공부 · 금요일 약속)은 weekend-room.ts 그대로다. 원고 = data/weekend-own.json(초안), 값 = rules worldWeekend
import script from '../../../data/weekend-own.json'
import {withJosa} from '../../text/josa'
import type {Rules} from '../config'
import {applyEvent,type Delta} from '../events'
import {absenceCase} from '../absence'
import {active} from '../recovery'
import {openRift} from '../team-care'
import {book,change,gains,meet,note,selected,share,type Gain,type State} from './shared'
import {runLife} from './index'
import {visitDays,visitRate} from './outing'
import {metAlready} from './invite'
import {note as mark,open as gate} from '../story-mark'

export type WishSkill='vocal'|'dance'|'rap'
export type OwnKind='job'|'promise'|'rest'|'walk'|'practice'|'pair'|'taste'
export interface OwnRow{
 id:string;kind:OwnKind
 /** 취미 · 둘이 보내는 시간의 원고 id, 연습이면 종목 */
 key?:string
 with?:string
 /** 까닭이 따로 있음: 마음에 걸린 일 · 지난주에 바란 연습을 했음 */
 why?:'trace'|'met'
 /** 실제로 바뀐 값 */
 got?:Partial<Record<'stamina'|'mental'|'motivation',number>>
}
export interface Wish{member:string;skill:WishSkill;week:number;from:Record<WishSkill,number>}
export interface FourState{
 rows:OwnRow[]
 /** 누구와 갔나. solo = 혼자 */
 choice?:string
 /** 같이 간 결과: 오른 관계(효율이 0이면 없음) */
 rel?:('chemi'|'rapport'|'guard')[]
 /** 지난주 바람을 들어줬나 */
 met?:WishSkill
 done?:true
}
export interface WorldWeekendRules{
 when:{stamina:number;mental:number;crack:number}
 effects:Record<'rest'|'walk'|'taste'|'practice'|'met',Gain>
 pair:number;join:Gain;joinSkill:string
}
type Entry={id:string;time:string;place:string;art:string;why:string;out:string;with?:string}
type Person={rest:Entry;walk:Entry;taste:Entry[];practice:{art:string;out:string;with:string};wish:Record<WishSkill,string>}
const PEOPLE=script.members as Record<string,Person|undefined>
const PAIRS=script.pairs as unknown as Record<string,(Omit<Entry,'out'|'with'>&{out:readonly string[]})[]|undefined>
const SKILLS:readonly WishSkill[]=['vocal','dance','rap']
const weekNo=(s:State)=>Math.floor(s.day/7)
const pairOf=(a:string,b:string)=>PAIRS[a+'-'+b]?a+'-'+b:b+'-'+a
const now=(s:State)=>{const n=s.weekendRoom?.now;return n?.week===weekNo(s)?n:undefined}
export const fourOf=(s:State):FourState|undefined=>now(s)?.four
/** 네 칸 화면에서 고르기를 기다리는 중 */
export const fourOpen=(s:State)=>{const n=now(s);return !!n?.four&&!n.four.choice&&n.stage==='news'}
/** 원고가 있는 첫 네 사람이 모두 있는 판 */
export const canFour=(s:State)=>s.opening?.flow==='fixed4'&&s.members.length===4&&s.members.every(m=>!!PEOPLE[m.id])

/** 이벤트맵의 id와 대목. 잡힌 일정 · 약속은 그쪽 이벤트가 따로 있다 */
const OWN=(id:string)=>'WEEKEND/own-'+id,DUO=(key:string)=>'WEEKEND/duo-'+key
const beatOf=(r:OwnRow)=>r.kind==='practice'?'practice-'+r.key:r.kind==='taste'?r.key!:r.kind
/** 툴에서 이 대목에 더한 조건과 옮긴 때에 맞나 */
const may=(s:State,ev:string,beat:string)=>gate(s,ev)&&gate(s,ev,beat)
/** 본 주말과 고른 답을 적고, 툴에서 더한 지표를 준다 */
function markFour(s:State,R:Rules,four:FourState,teller:string){
 for(const r of four.rows){
  if(r.kind==='job'||r.kind==='promise'||r.kind==='pair')continue
  mark(s,R,OWN(r.id),four.choice===r.id?'join':'alone',beatOf(r));mark(s,R,OWN(r.id))
 }
 const pair=four.rows.find(r=>r.with)
 if(pair){const ev=DUO(pairOf(pair.id,pair.with!));mark(s,R,ev,undefined,pair.key);mark(s,R,ev)}
 mark(s,R,OWN(teller),undefined,'wish')
}

/** 지난주에 한 말을 들어줬나: 그 뒤로 본업 셋 가운데 그 종목이 가장 많이 늘었음 */
function wishKept(s:State,w:Wish){
 const m=selected(s,w.member)
 if(!m)return false
 const up=(k:WishSkill)=>m.skills[k]-w.from[k]
 return up(w.skill)>0&&SKILLS.every(k=>up(k)<=up(w.skill))
}
/** 이번 주말에 넷이 할 일. 저장된 값만 보고 정하므로 다시 정해도 같다. */
export function planFour(s:State,R:Rules):FourState{
 const W=R.worldWeekend.when,b=book(s),week=weekNo(s),sat=week*7+5,rows=new Map<string,OwnRow>()
 const wish=s.weekendRoom?.wish?.week===week-1?s.weekendRoom.wish:undefined,kept=!!wish&&wishKept(s,wish)
 for(const m of s.members){
  const id=m.id,due=b.numbers['due'+id]
  const booked=(s.urgentBooked??[]).some(x=>!x.done&&(x.day===sat||x.day===sat+1)&&x.card.members.includes(id))
  const trace=!!absenceCase(s,id)||!!openRift(s,id)||(['stage','practice','conflict'] as const).some(d=>{const x=active(m,d,s.day);return x&&!x.ready})
  if(booked)rows.set(id,{id,kind:'job'})
  else if(due!==undefined&&due>=sat&&due<=sat+1)rows.set(id,{id,kind:'promise'})
  else if(m.state.stamina<W.stamina&&may(s,OWN(id),'rest'))rows.set(id,{id,kind:'rest'})
  else if((trace||m.state.mental<W.mental)&&may(s,OWN(id),'walk'))rows.set(id,{id,kind:'walk',...(trace?{why:'trace' as const}:{})})
  else if(wish?.member===id&&!kept&&may(s,OWN(id),'practice-'+wish.skill))rows.set(id,{id,kind:'practice',key:wish.skill})
 }
 // 둘이 보내는 시간은 한 주에 한 쌍. 할 일이 이미 정해진 사람과 사이가 틀어진 둘은 빼고 차례로 돈다
 const free=s.members.filter(m=>!rows.has(m.id)&&!(kept&&wish?.member===m.id))
 const pairs=free.flatMap((a,i)=>free.slice(i+1).map(c=>[a.id,c.id] as const)).filter(([a,c])=>{
  const rel=Object.values(s.rel.pairs).find(p=>p.a===a&&p.b===c||p.a===c&&p.b===a)
  return duoOf(s,pairOf(a,c)).length>0&&(rel?.crack??0)<W.crack
 })
 const pair=pairs[week%Math.max(1,pairs.length)]
 if(pair){
  const list=duoOf(s,pairOf(...pair)),key=list[Math.floor(week/6)%list.length]!.id
  rows.set(pair[0],{id:pair[0],kind:'pair',with:pair[1],key});rows.set(pair[1],{id:pair[1],kind:'pair',with:pair[0],key})
 }
 for(const m of s.members)if(!rows.has(m.id))rows.set(m.id,taste(s,m.id,kept&&wish?.member===m.id))
 // 둘이 보내는 두 사람은 나란히 놓는다(그림 한 장이 두 칸에 걸침)
 const order=s.members.map(m=>m.id)
 if(pair){order.splice(order.indexOf(pair[1]),1);order.splice(order.indexOf(pair[0])+1,0,pair[1])}
 return {rows:order.map(id=>rows.get(id)!),...(kept?{met:wish!.skill}:{})}
}
const duoOf=(s:State,key:string)=>(PAIRS[key]??[]).filter(x=>may(s,DUO(key),x.id))
function taste(s:State,id:string,met=false):OwnRow{
 // 취미가 모두 닫혀도 빈 칸이 되지 않게 원래 목록으로 돌아간다
 const all=PEOPLE[id]!.taste,open=all.filter(x=>may(s,OWN(id),x.id)),list=open.length?open:all,i=s.members.findIndex(m=>m.id===id)
 return {id,kind:'taste',key:list[(weekNo(s)+i)%list.length]!.id,...(met?{why:'met' as const}:{})}
}
/** 금요일에 받아 둔 약속이 있으면 매니저는 그리로 간다 */
export const managerBooked=(s:State)=>!!now(s)?.pick.startsWith('meet-')
/** 같이 갈 수 있나. 잡힌 일정이 있는 멤버 · 이번 주에 너무 자주 만난 멤버 · 오늘 이미 저녁을 쓴 날은 안 된다 */
export function joinState(s:State,id:string,R:Rules):'ok'|'booked'|'often'|'no'{
 const row=fourOf(s)?.rows.find(r=>r.id===id)
 if(!row||!fourOpen(s)||managerBooked(s)||s.teamOps?.personal===s.day)return 'no'
 if(row.kind==='job')return 'booked'
 return row.kind==='promise'||visitRate(visitDays(s,id,R).length,R)>0?'ok':'often'
}
/** 토요일에 고른다. 누구와 가면 이번 주말의 다른 사건은 다음 차례로 미뤄 둔다 */
export function chooseFour(s:State,R:Rules,choice:string):boolean{
 const n=now(s),four=n?.four
 if(!n||!four||!fourOpen(s)||s.day!==n.week*7+5)return false
 if(choice==='solo'){four.choice='solo';if(!n.pick){n.stage='night';settleFour(s,R)}return true}
 if(joinState(s,choice,R)!=='ok')return false
 four.choice=choice
 const row=four.rows.find(r=>r.id===choice)!
 // 둘이 나가려던 사람과 가면 남은 한 사람은 자기 취미로 하루를 보낸다
 if(row.with){
  const i=four.rows.findIndex(r=>r.id===row.with);four.rows[i]=taste(s,row.with)
  four.rows[four.rows.indexOf(row)]=taste(s,choice)
 }
 s.weekendRoom!.turn=n.from??s.weekendRoom!.turn
 n.pick='';delete n.story;n.stage='night'
 settleFour(s,R)
 return true
}
/** 넷의 주말을 한 번에 반영한다. 고르지 않고 넘긴 주말은 혼자 쉰 것으로 본다. */
export function settleFour(s:State,R:Rules):boolean{
 const n=now(s),four=n?.four
 if(!n||!four||four.done)return false
 four.done=true;four.choice??='solo'
 const W=R.worldWeekend,b=book(s),deltas:Delta[]=[],pair=four.rows.find(r=>r.with)
 for(const r of four.rows){
  const g=r.kind==='rest'||r.kind==='walk'||r.kind==='taste'||r.kind==='practice'?W.effects[r.kind]:undefined
  if(g)deltas.push(...gains(r.id,g))
  if(r.why==='met')deltas.push(...gains(r.id,W.effects.met))
 }
 if(pair)deltas.push({kind:'pair',a:pair.id,b:pair.with!,axis:'combi',by:W.pair})
 const before=s.members.map(m=>({...m.state}))
 change(s,R,'weekend',deltas)
 for(const r of four.rows){
  const i=s.members.findIndex(m=>m.id===r.id),m=s.members[i]!
  for(const k of ['stamina','mental','motivation'] as const){
   const by=Math.round(m.state[k])-Math.round(before[i]![k])
   if(by)(r.got??={})[k]=by
  }
 }
 if(pair)note(s,b,withJosa(selected(s,pair.id)!.name,'과/와')+' '+withJosa(selected(s,pair.with!)!.name,'이/가')+' 주말을 같이 보냈다.')
 if(four.choice!=='solo')join(s,R,four,four.choice)
 // 다음 주로 이어지는 말. 같이 간 사람이 먼저, 혼자 쉰 주는 차례로 한 사람
 const teller=selected(s,four.choice)??s.members[n.week%s.members.length]!
 const from=Object.fromEntries(SKILLS.map(k=>[k,teller.skills[k]])) as Wish['from']
 const sorted=[...SKILLS].sort((x,y)=>from[x]-from[y])
 s.weekendRoom!.wish={member:teller.id,skill:sorted[n.week%2]!,week:n.week,from}
 markFour(s,R,four,teller.id)
 return true
}
function join(s:State,R:Rules,four:FourState,id:string){
 const m=selected(s,id)!,row=four.rows.find(r=>r.id===id)!,b=book(s),W=R.worldWeekend
 if(row.kind==='promise'){
  // 약속은 이미 있는 「지키기」 한 길로만 끝낸다
  runLife(s,id,'keep',R);four.rel=Object.keys(R.worldAsk.effects.keep) as FourState['rel']
 }else{
  const days=visitDays(s,id,R),rate=visitRate(days.length,R)
  b.text['visitDays'+id]=[...days,s.day].join(',');b.personal=s.day
  metAlready(s,id);meet(s,R,id,W.join,rate);share(s,id)
  four.rel=Object.keys(W.join) as FourState['rel']
  note(s,b,withJosa(m.name,'과/와')+' 주말을 보냈다.')
 }
 // 매니저 역량은 주말 사건과 같은 발생 ID를 써서 한 주에 한 번만 오른다
 applyEvent(s,{id:'weekend:'+s.day+':am',kind:'weekend',day:s.day,minute:s.minute,deltas:[{kind:'xp',skill:W.joinSkill,by:R.weekendRoom.xp.outing}],contacts:[],memories:[]},R)
}

export interface OwnView{id:string;name:string;time:string;place:string;art:string;why:string;out:string;tag?:'booked'|'promise';joined:boolean;with?:string;got:OwnRow['got']}
/** 화면에 보일 네 칸. 토요일에는 까닭, 일요일 밤에는 결과를 쓴다. */
export function fourView(s:State):OwnView[]{
 const four=fourOf(s)
 if(!four)return []
 return four.rows.flatMap(r=>{
  const m=selected(s,r.id),p=PEOPLE[r.id]
  if(!m||!p)return []
  const joined=four.choice===r.id,base={id:r.id,name:m.name,joined,with:r.with,got:r.got}
  if(r.kind==='job'||r.kind==='promise'){
   const x=script[r.kind],job=r.kind==='job'
   return [{...base,time:x.time,place:x.place,why:x.why,art:job?'escort-'+r.id:p.walk.art,out:joined?script.promise.with:x.out,tag:job?'booked' as const:'promise' as const}]
  }
  if(r.kind==='practice'){
   const x=script.practice
   return [{...base,time:x.time,place:x.place,art:p.practice.art,why:x[r.key as WishSkill],out:joined?p.practice.with:p.practice.out}]
  }
  if(r.kind==='pair'){
   const k=pairOf(r.id,r.with!),e=PAIRS[k]!.find(x=>x.id===r.key)??PAIRS[k]![0]!
   return [{...base,time:e.time,place:e.place,art:e.art,why:e.why,out:e.out[k.startsWith(r.id)?0:1]!}]
  }
  const e=r.kind==='taste'?p.taste.find(x=>x.id===r.key)??p.taste[0]!:p[r.kind]
  const why=r.why==='trace'?script.trace:r.why==='met'&&four.met?script.met[four.met]:e.why
  return [{...base,time:e.time,place:e.place,art:e.art,why,out:joined?e.with??e.out:e.out}]
 })
}
/** 월요일로 이어지는 일 한 줄 */
export function wishLine(s:State):string{
 const w=s.weekendRoom?.wish
 return w&&w.week===weekNo(s)?PEOPLE[w.member]?.wish[w.skill]??'':''
}
export const weekendUi=script.ui
