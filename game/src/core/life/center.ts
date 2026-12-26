import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export function split(ids:string[],leads:string[]){
 const weights=ids.map(id=>leads.includes(id)?2:1)
 const total=weights.reduce((a,b)=>a+b,0)
 let used=0
 return weights.map(x=>{const start=used;used+=x;return Math.round(100*used/total)-Math.round(100*start/total)})
}
export const feature:Feature={title:'무대 파트',view(s,b,m,R){
 const ids=s.members.map(x=>x.id)
 const leads=(b.text.center??'').split(',').filter(id=>ids.includes(id))
 const shares=split(ids,leads)
 const detail=s.members.map((x,i)=>x.name+' '+shares[i]+'%'+(leads.includes(x.id)?' 센터':'')).join(' · ')+'\n주 1회 결정합니다. 같은 센터를 세 번 연속 선택하면 소외된 멤버가 반응합니다.'
 const best=[...s.members].sort((a,b)=>b.skills.stage-a.skills.stage)[0]!
 const pick=(key:string,label:string,next:string[]):Action=>({id:key,label,run(){
 const old=b.text.center
 b.text.center=next.join(',');b.numbers.centerWeek=week(s)
 b.numbers.streak=old===b.text.center?val(b,'streak')+1:1
 const repeated=b.numbers.streak>=3
 const parts=split(ids,next)
 change(s,R,'center',s.members.map((x,i)=>({kind:'state',member:x.id,stat:'motivation',by:next.includes(x.id)?3:repeated&&x.skills.stage>20?-5:0})))
 note(s,b,label+' · '+s.members.map((x,i)=>x.name+' '+parts[i]+'%').join(' / ')+(repeated?' · 다른 멤버들의 의욕도 살펴보자.':''))
 }})
 return {detail,actions:once(s,b,'centerWeek')?[pick('lead',m.name+' 단독',[m.id]),pick('open','무대 점수로 선발 · '+best.name,[best.id]),...s.members.filter(x=>x!==m).map(x=>pick('duo'+x.id,x.name+'와 더블 센터',[m.id,x.id]))]:[]}
}}
