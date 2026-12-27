import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'위기 대응',view(s,b,m,R){
 const actions:Action[]=[]
 if(s.company.balance<180000&&once(s,b,'work'))actions.push({id:'work',label:'외부 진행 보조 · 8만 원',personal:true,run(){
 b.numbers.work=week(s);change(s,R,'work',[{kind:'company',key:'balance',by:80000,cat:'외부 진행'}]);note(s,b,'외부 진행 보조비 8만 원이 들어왔다.')
 }})
 if(m.state.stamina<50&&once(s,b,'care'+m.id))actions.push({id:'care',personal:true,label:'회복 동행 · 체력 +20',run(){
 b.numbers['care'+m.id]=week(s);change(s,R,'care',[{kind:'state',member:m.id,stat:'stamina',by:20}]);note(s,b,m.name+'의 회복을 도왔다.')
 }})
 const fail=s.opening?.evals?.at(-1)
 if(fail&&!fail.pass&&b.numbers.coach!==fail.day)actions.push({id:'coach',label:'미달 과목 무료 보충',personal:true,run(){
 b.numbers.coach=fail.day
 const skill=(['dance','vocal','rap'] as const).reduce((a,k)=>m.skills[k]<m.skills[a]?k:a)
 change(s,R,'coach',[{kind:'skill',member:m.id,skill,by:1}]);note(s,b,m.name+'의 취약 과목을 보충했다.')
 }})
 return {detail:'잔액 18만 원 미만, 체력 50 미만, 평가 미달 시 비용 없이 대응할 수 있어요.',actions}
}}
