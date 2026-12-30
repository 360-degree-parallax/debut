// 다른 회사 세 팀(ALT+1 · 런 온 레드 · ±0)의 한 주. NHF(nova.ts)와 같은 움직임 규칙을 쓰고 팀마다 습관만 다르다.
// 팀 = data/first-cast.json rivalPlan(소속 없는 연습생 여섯 명은 팀으로 묶지 않는다), 습관 = rules worldRival.groups, 기사 = data/world-rival.json groups(초안).
import script from '../../../data/world-rival.json'
import cast from '../../../data/first-cast.json'
import type {Rules} from '../config'
import {render} from '../../text/josa'
import {KEEP,nextWeek,rivalOpen,weekOf,type Habit,type NovaWeek} from './nova'
import type {Book,State} from './shared'
export interface Track{/** 지금 또는 다음 새 노래가 나오는 주 */come:number;weeks:NovaWeek[]}
type Copy={come:string[];same:string}
const COPY=script.groups as Record<string,Copy>
/** 이번 판에서 스스로 움직이는 팀. NHF는 nova.ts가 맡는다 */
export const groupsOf=(R:Rules)=>cast.rivalPlan.groups.filter(g=>g.id!=='nova'&&R.worldRival.groups[g.id])
const habit=(R:Rules,id:string):Habit=>{const W=R.worldRival,g=W.groups[id]!;return {start:W.start,week:W.week,rest:W.rest,promo:g.promo,comeback:{weeks:g.weeks,min:g.min,max:g.max,notice:W.comeback.notice}}}
/** through 주까지 채운다. 세 팀은 이미 데뷔해 활동 중이다 */
export function growRivals(s:State,b:Book,through:number,R:Rules){
 const seed=s.feed?.salt??s.rng>>>0,all=b.rivals??={}
 for(const {id} of groupsOf(R)){
  const t=all[id]??={come:R.worldRival.groups[id]!.first,weeks:[]},W=habit(R,id)
  for(let w=(t.weeks.at(-1)?.w??-1)+1;w<=through;w++){t.weeks.push(nextWeek(t,t.weeks.at(-1),w,0,W,(b.nova?.seed??seed)+':'+id+'-week:'));if(t.weeks.length>KEEP)t.weeks.shift()}
 }
 return all
}
export const rivalAt=(s:State,id:string,day:number):NovaWeek|undefined=>s.teamOps?.rivals?.[id]?.weeks.filter(x=>x.w<=weekOf(day)).at(-1)
/** 음악방송 순위 점수. 자란 만큼은 activity.json의 grow 비율로 줄인다. 아직 움직인 적이 없으면(옛 저장의 첫 밤 전) undefined */
export function rivalScore(s:State,r:{id:string;base:number;grow:number},per:number,off:number,day:number,R:Rules):number|undefined{
 const x=rivalAt(s,r.id,day),W=R.worldRival
 if(!x)return
 const grown=(x.skill+x.fame-W.start.skill-W.start.fame)/2
 return (r.base+W.score.growth*grown*r.grow/per)*(x.act==='come'?1:x.act==='promo'?W.promoScore:off)*(x.tired>=W.rest.at?W.score.tired:1)
}
/** 밤마다: 주가 바뀌면 세 팀이 움직이고, 새 노래가 나온 팀만 기사로 알린다(우리 데뷔 뒤). */
export function rivalsNight(s:State,b:Book,R:Rules){
 const w=weekOf(s.day+1),old=!b.rivals&&s.day>7,was=groupsOf(R).map(g=>b.rivals?.[g.id]?.weeks.at(-1)?.w??-1)
 const all=growRivals(s,b,w,R)
 if(old||!rivalOpen(s))return
 const a=s.activity,live=a?.comeback!=null&&s.day+1>=a.comeback&&s.day+1<a.comeback+R.offseason.calendar.activeDays
 groupsOf(R).forEach((g,i)=>{
  const t=all[g.id]!,c=COPY[g.id],id='rival:'+g.id+':d'+s.day
  if(was[i]!>=w||!c||t.come!==w||t.weeks.at(-1)!.act!=='come'||s.inbox.some(m=>m.id===id))return
  const text=live?c.same:c.come[Math.floor(w/R.worldRival.groups[g.id]!.min)%c.come.length]!
  s.inbox.push({id,day:s.day,minute:s.minute,channel:'news',from:'system',to:'manager',read:false,text:render(text,{그룹:s.group.name})??text})
 })
}
