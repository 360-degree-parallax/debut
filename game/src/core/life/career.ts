import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'매니저 생활',night(s,b){
 if(s.day%7!==6||b.numbers.pay===week(s))return
 b.numbers.pay=week(s);b.numbers.wallet=val(b,'wallet')+50000
 b.numbers.tired=Math.max(0,val(b,'tired')-1)
},view(s,b,m,R){
 const actions:Action[]=[],tired=val(b,'tired'),cash=val(b,'wallet')
 const paths=[['deal','협상'],['care','심리'],['press','홍보']] as const
 if(tired<5)for(const [key,name] of paths){
 const xp=val(b,key)
 if(xp<2)actions.push({id:'train'+key,label:name+' 수업 '+xp+'/2',personal:true,run(){
 b.numbers[key]=xp+1;b.numbers.tired=tired+1;note(s,b,name+(xp?' 전문 활동을 열었다.':' 수업을 들었다.'))
 }})
 else if(once(s,b,'pro'))actions.push({id:'pro'+key,label:key==='deal'?'행사비 협상':key==='care'?m.name+' 심리 상담':'홍보 자료 배포',personal:true,run(){
 b.numbers.pro=week(s);b.numbers.tired=tired+2
 change(s,R,'pro',[key==='deal'?{kind:'company',key:'balance',by:40000,cat:'협상'}:key==='care'?{kind:'state',member:m.id,stat:'mental',by:12}:{kind:'group',key:'popularity',by:2}])
 note(s,b,name+' 업무를 마쳤다.')
 }})
 }
 if(cash>=20000)actions.push({id:'vacation',label:'휴가 · 개인 비용 2만 원',personal:true,run(){
 b.numbers.wallet=cash-20000;b.numbers.tired=0;note(s,b,'휴가를 다녀왔다.')
 }})
 return {detail:'개인 잔액 '+cash.toLocaleString()+'원 · 매주 일요일 5만 원 지급\n피로 '+tired+' · '+(tired>=5?'쉬어야 합니다. 자유 시간에서 무료로 쉴 수 있어요.':'분야별 수업 두 번으로 전문 활동을 엽니다.'),actions}
}}
