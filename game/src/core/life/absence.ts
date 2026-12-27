import {withJosa} from '../../text/josa'
import {book,change,note,val,type State,type Feature} from './shared'
export function previous(s:State,id:string){
 const b=s.teamOps
 if(!b||s.day-val(b,'absDay'+id)>21)return ''
 const last=b.text['abs'+id]
 return last==='ask'?'지난번 면담 뒤에도 피로가 남았다고 합니다.':last==='penalty'?'지난 벌점 뒤로 연습실에 들어오는 걸 두려워합니다.':last==='ignore'?'답을 기다리던 트레이너가 정식 면담을 요청했습니다.':''
}
export function remember(s:State,id:string,key:string){
 if(s.opening?.flow!=='fixed4')return
 const b=book(s),reason=previous(s,id)
 if(reason&&!b.text['case'+id]){
  b.text['case'+id]=reason
  note(s,b,reason+' 연습 불참에서 대책을 정해 주세요.')
 }
 b.text['abs'+id]=key;b.numbers['absDay'+id]=s.day
}
export const feature:Feature={title:'연습 불참',view(s,b,m,R){
 const id=m.id,k='case'+id,reason=b.text[k],until=val(b,'safe'+id)
 if(!reason)return {detail:s.day<until?'일정 조정 중 · D'+(until+1)+'부터 다시 확인합니다.':previous(s,id)||'최근 반복된 불참이 없습니다.',actions:[]}
 function solve(rest:boolean){
  delete b.text[k];delete b.text['abs'+id]
  b.numbers['safe'+id]=s.day+28
  change(s,R,'absence'+id,rest?
   [{kind:'state',member:id,stat:'stamina',by:15},{kind:'state',member:id,stat:'motivation',by:5}]:
   [{kind:'mgr',member:id,axis:'guard',by:-5},{kind:'mgr',member:id,axis:'rapport',by:3}])
  note(s,b,(rest?m.name+'의 저녁 연습을 쉬게 했다.':withJosa(m.name,'과/와')+' 트레이너 사이를 중재했다.')+' 4주 뒤 다시 확인한다.')
 }
 return {detail:m.name+' · '+reason+' 해결하면 28일간 불참 보고가 멈춥니다.',actions:[
  {id:'absRest',personal:true,label:'저녁 휴식 · 체력 +15, 의욕 +5',run:()=>solve(true)},
  {id:'absTalk',personal:true,label:'동석 면담 · 경계 -5, 신뢰 +3',run:()=>solve(false)}
 ]}
}}
