import {withJosa} from '../../text/josa'
import type {Rules} from '../config'
import {type Feature, type State, change, meet, note, val, week, selected} from './shared'
import {openScene,placeActions,placeText} from './place'
import {inviteNight,metAlready} from './invite'
const places=['편의점','연습실','카페','옥상']
export function location(s:State,id:string){
 const m=selected(s,id)
 return !m||m.state.stamina<35?'숙소':places[(s.members.indexOf(m)+s.day+week(s))%4]!
}
/** 최근 며칠 동안 효과가 있었던 방문 날(#438) */
export const visitDays=(s:State,id:string,R:Rules)=>(s.teamOps?.text['visitDays'+id]??'').split(',').filter(Boolean).map(Number).filter(d=>d>s.day-R.worldPlace.visit.days&&d<=s.day)
/** 그동안 만난 횟수에 따른 효과(0~1). 표를 넘으면 0 */
export const visitRate=(count:number,R:Rules)=>(R.worldPlace.visit.rate[count]??0)/100
export const feature:Feature={title:'자유 시간',night(s,b,R){
 inviteNight(s,b)
 // 네 칸 주말은 weekend-own.ts가 둘이 보낸 시간까지 이미 반영했다
 if(s.day%7!==5||s.weekendRoom?.now?.week===week(s)&&s.weekendRoom.now.four)return
 const free=s.members.filter(m=>m.state.stamina>=35&&b.numbers['due'+m.id]!==s.day)
 if(free.length<2)return
 const i=week(s)%free.length,a=free[i]!,c=free[(i+1)%free.length]!
 change(s,R,'outing',[{kind:'pair',a:a.id,b:c.id,axis:'combi',by:3}])
 note(s,b,a.name+' · '+c.name+' 둘이 카페에서 주말을 보냈다.')
},view(s,b,m,R){
 const place=location(s,m.id),days=visitDays(s,m.id,R),rate=visitRate(days.length,R),scene=placeText(s,b,m.id)
 return {detail:m.name+' · '+place+' · 최근 '+R.worldPlace.visit.days+'일 방문 '+days.length+'회 · 효과 '+Math.round(rate*100)+'%'+(scene?'\n\n'+scene:''),actions:[
 ...placeActions(s,b,m.id,R),
 {id:'alone',personal:true,label:'혼자 쉬기',run(){note(s,b,'오늘은 업무 연락을 내려놓고 쉬었다.');b.numbers.tired=Math.max(0,val(b,'tired')-2)}},
 {id:'visit',personal:true,label:place+' 들르기',run(){
  // 효과가 없는 방문은 함께한 날로도 세지 않는다
  if(!rate){note(s,b,withJosa(m.name,'과/와')+' 잠깐 인사만 나눴다.');return}
  b.text['visitDays'+m.id]=[...days,s.day].join(',')
  metAlready(s,m.id)
  openScene(s,b,m.id,place,rate,R)
  note(s,b,place+'에서 '+withJosa(m.name,'과/와')+' 저녁을 보냈다.')
  meet(s,R,m.id,R.worldPlace.effects[place]??{},rate)
 }}]}
}}
