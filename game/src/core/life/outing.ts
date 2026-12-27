import {withJosa} from '../../text/josa'
import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
import {openScene,placeActions,placeText} from './place'
import {inviteLine,inviteNight} from './invite'
const places=['편의점','연습실','카페','옥상']
export function location(s:State,id:string){
 const m=selected(s,id)
 return !m||m.state.stamina<35?'숙소':places[(s.members.indexOf(m)+s.day+week(s))%4]!
}
export function visitRate(days:number[],day:number){
 return [1,.8,.5,.2][days.filter(d=>d>day-7&&d<=day).length]??0
}
export const feature:Feature={title:'자유 시간',night(s,b,R){
 inviteNight(s,b)
 if(s.day%7!==5)return
 const free=s.members.filter(m=>m.state.stamina>=35&&b.numbers['due'+m.id]!==s.day)
 if(free.length<2)return
 const i=week(s)%free.length,a=free[i]!,c=free[(i+1)%free.length]!
 change(s,R,'outing',[{kind:'pair',a:a.id,b:c.id,axis:'combi',by:3}])
 note(s,b,a.name+' · '+c.name+' 둘이 카페에서 주말을 보냈다.')
},view(s,b,m,R){
 const place=location(s,m.id)
 const k='visitDays'+m.id
 const days=(b.text[k]??'').split(',').filter(Boolean).map(Number).filter(d=>d>s.day-7)
 const rate=visitRate(days,s.day)
 const rest=place==='숙소',practice=place==='연습실'
 const effect=rest?'경계 완화':practice?'신뢰 쌓기':'호감 쌓기'
 const scene=placeText(s,b,m.id)
 return {detail:inviteLine(s,m.id)+m.name+' · '+place+' · '+effect+' · 최근 7일 유효 방문 '+days.length+'회 · 효과 '+Math.round(rate*100)+'%. 약속과 개인 목표에는 적용되지 않아요.'+(scene?'\n\n'+scene:''),actions:[
 ...placeActions(s,b,m.id,R),
 {id:'alone',personal:true,label:'혼자 쉬기',run(){note(s,b,'오늘은 업무 연락을 내려놓고 쉬었다.');b.numbers.tired=Math.max(0,val(b,'tired')-2)}},
 {id:'visit',personal:true,label:place+' 들르기',run(){
 if(!rate){note(s,b,withJosa(m.name,'과/와')+' 잠깐 인사만 나눴다.');return}
 b.text[k]=[...days,s.day].join(',')
 if(openScene(s,b,m.id,place,rate,R))note(s,b,place+'에서 '+withJosa(m.name,'과/와')+' 저녁을 보냈다.')
 else note(s,b,place+'에서 '+withJosa(m.name,'과/와')+' '+(place==='연습실'?'안무 영상을 돌려 봤다.':place==='숙소'?'따뜻한 차를 마셨다.':'내일 먹고 싶은 메뉴를 골랐다.'))
 change(s,R,'visit',[{kind:'mgr',member:m.id,axis:rest?'guard':practice?'rapport':'chemi',by:(rest?-1:practice?1:2)*rate}])
 }}]}
}}
