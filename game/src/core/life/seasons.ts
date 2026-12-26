import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'활동 목표',view(s,b,m,R){
 const a=s.activity
 if(!a||s.company.debutDay==null||a.cycle<1)return {detail:'데뷔하고 첫 활동을 시작하면 목표가 열립니다.',actions:[]}
 const n=a.cycle,idx=Math.min(n,4)-1
 const label=['첫 정산 확인','팬미팅 개최','단독 콘서트','재계약 면담'][idx]!
 const k='cycle'+n
 const ready=[!!s.reports?.some(x=>x.sheets?.some(y=>y.paid>0)),s.group.fandom>=10,s.company.balance>=300000,s.members.every(x=>(s.rel.mgr[x.id]?.rapport??0)>=35)][idx]
 const condition=['정산 지급 이력 필요','팬덤 10 이상 · 체력 소모','제작비 30만 원','전원 신뢰 35 이상'][idx]
 return {detail:n+'번째 활동 · '+label+' · '+(b.numbers[k]?'완료':condition),actions:!ready||b.numbers[k]?[]:[{id:'milestone',personal:true,label,run(){
 b.numbers[k]=1;b.numbers.goals=val(b,'goals')+1
 change(s,R,k,[...(idx===2?[{kind:'company' as const,key:'balance' as const,by:-300000,cat:'공연'}]:[]),
 ...s.members.map(x=>({kind:'state' as const,member:x.id,stat:idx===1?'stamina' as const:'motivation' as const,by:idx===1?-5:4})),
 {kind:'group',key:'fandom',by:idx===2?10:3}])
 note(s,b,label+' · '+['처음 입금된 내역을 다 같이 확인했다.','팬들이 보내 준 질문으로 한 시간을 채웠다.','마지막 곡에서 객석이 후렴을 이어 불렀다.','멤버별로 다음 계약에서 원하는 조건을 적었다.'][idx])
 }}]}
}}
