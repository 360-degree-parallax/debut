import { earn } from '../exchange';
import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
const places=['편의점','연습실','카페','옥상']
export function location(s:State,id:string){
 const m=selected(s,id)
 return !m||m.state.stamina<35?'숙소':places[(s.members.indexOf(m)+s.day+week(s))%4]!
}
export const feature:Feature={title:'자유 시간',night(s,b,R){
 if(s.day%7!==5)return
 const free=s.members.filter(m=>m.state.stamina>=35&&b.numbers['due'+m.id]!==s.day)
 if(free.length<2)return
 const i=week(s)%free.length,a=free[i]!,c=free[(i+1)%free.length]!
 change(s,R,'outing',[{kind:'pair',a:a.id,b:c.id,axis:'combi',by:3}])
 note(s,b,a.name+' · '+c.name+' 둘이 카페에서 주말을 보냈다.')
},view(s,b,m,R){
 const place=location(s,m.id)
 return {detail:m.name+' · '+place+'에서 저녁을 보냅니다. 자유 시간은 쓰지 않아도 됩니다.',actions:[
 {id:'alone',personal:true,label:'혼자 쉬기',run(){note(s,b,'오늘은 업무 연락을 내려놓고 쉬었다.');b.numbers.tired=Math.max(0,val(b,'tired')-2)}},
 {id:'visit',personal:true,label:place+' 들르기',run(){
 note(s,b,place+'에서 '+m.name+'와 '+(place==='연습실'?'안무 영상을 돌려 봤다.':place==='숙소'?'따뜻한 차를 마셨다.':'내일 먹고 싶은 메뉴를 골랐다.'))
 earn(s,m.id,s.day%7>=5?'outing':'escort')
 change(s,R,'visit',[{kind:'mgr',member:m.id,axis:'chemi',by:1}])
 }}]}
}}
