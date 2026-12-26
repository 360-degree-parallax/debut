import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export function epilogue(s:State){
 const b=s.teamOps
 const group=s.company.debutDay==null?'데뷔 준비 중':(s.activity?.ranks??[]).some(r=>r.rank===1)?'첫 1위 달성':'데뷔 후 활동 중'
 const company=s.company.balance<0?'운영 자금 부족':'운영 자금 확보'
 return [s.group.name+' · '+group+' · '+company,...s.members.map(m=>{
 const r=s.rel.mgr[m.id],goal=b?.text['final'+m.id]??b?.text['outcome'+m.id]
 const personal=goal??(r&&r.rapport>=50?'다음 무대도 함께 준비하기로 했다.':'각자의 다음 목표를 생각하고 있다.')
 return m.name+' · '+personal+(b?.text['secret'+m.id]==='공유됨'?' 비밀을 지키지 못한 일이 남았다.':(b?.numbers['kept'+m.id]??0)>0?' 지킨 약속을 기억하고 있다.':'')
 })]
}
export const feature:Feature={title:'우리의 기록',view(s){return {detail:epilogue(s).join('\n'),actions:[]}}}
