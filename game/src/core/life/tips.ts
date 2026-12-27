import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'정보 수집',view(s,b,m){
 const k='tip'+m.id,rel=s.rel.mgr[m.id]
 const day=b.numbers[k]
 const actions:Action[]=[]
 if(day!==s.day){
 const insights=[['coach','트레이너','다음 연습에서 '+(m.state.stamina<=45?'회복을 우선하세요.':'짧은 실전 훈련도 가능합니다.')],['staff','업계 동향',s.activity?.ranks.length?'최근 경쟁 상위권 · '+s.activity.ranks.at(-1)!.top.join(', '):'공식 순위 발표 전입니다.']]
 if(rel&&rel.rapport>=30)insights.push(['interview','개인 면담',m.state.mental<45?'실수에 대한 불안이 큽니다. 쉬는 시간을 잡아 주세요.':'지금은 새로운 역할을 이야기하기 좋습니다.'])
 for(const [id,label,clue] of insights)actions.push({id:id!,label:label!,personal:true,run(){
 b.numbers[k]=s.day;b.text[k]=clue!;note(s,b,m.name+' · '+clue)
 }})
 }
 return {detail:day===undefined?'조언을 구하지 않아도 일정 편성과 휴식은 가능합니다.':'D'+(day+1)+' · '+b.text[k],actions}
}}
