import {pairMail,pairsOf,riskLine,tieLine} from './bond'
import {pairKey} from '../model'
import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export function response(battle:number,crack:number){
 return crack>=50?'중재':battle>=60?'경쟁':'합동'
}
export const feature:Feature={title:'멤버 사이',night(s,b,R){pairMail(s,b,R)},view(s,b,m,R){
 const pairs=Object.values(s.rel.pairs).filter(p=>[p.a,p.b].includes(m.id)&&selected(s,p.a)&&selected(s,p.b))
 return {detail:[riskLine(s,R),'선택한 두 사람은 이번 주 한 번 함께 시간을 보냅니다. 함께하는 연습과 무대는 가장 약한 둘에 맞춰집니다.',...pairsOf(s).filter(p=>[p.a,p.b].includes(m.id)).map(p=>tieLine(s,p,R))].filter(Boolean).join('\n'),actions:pairs.flatMap(p=>{
 const peer=selected(s,p.a===m.id?p.b:p.a)!,k='pair'+[p.a,p.b].sort().join('/')
 if(!once(s,b,k))return []
 const mode=response(p.battle,p.crack)
 return [{id:k,personal:true,label:peer.name+' · '+(mode==='중재'?'갈등 조정':mode==='경쟁'?'서로 실력 겨루기':'함께 연습'),run(){
 b.numbers[k]=week(s)
 if(mode==='중재')b.numbers['mended:'+pairKey(p.a,p.b)]=s.day
 if(mode==='경쟁')b.numbers['spar:'+pairKey(p.a,p.b)]=s.day
 change(s,R,k,[{kind:'pair',a:p.a,b:p.b,axis:mode==='중재'?'crack':'combi',by:mode==='중재'?-8:4},
 ...[p.a,p.b].map(member=>({kind:'state' as const,member,stat:mode==='경쟁'?'motivation' as const:'mental' as const,by:mode==='경쟁'?6:3}))])
 note(s,b,m.name+' · '+peer.name+' — '+(mode==='중재'?'서로 서운했던 일을 정리했다.':mode==='경쟁'?'서로의 기록을 보며 다시 의욕을 냈다.':'후렴에 들어가는 타이밍을 맞췄다.'))
 }}]
 })}
}}
