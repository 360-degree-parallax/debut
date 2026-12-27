import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
const style:Record<string,string>={T01:'개인',T02:'단체',T03:'현장',T20:'개인'}
export function fit(s:State,id:string,task:string,field=false){
 if(!style[id])return 1
 const cast=s.teamOps?.text.center?.split(',')
 if(field&&cast?.length)return cast.includes(id)?1.08:0.98
 if(!s.teamOps?.numbers['observe'+id])return 1
 const kind=task==='train_solo'?'개인':task==='practice_group'||task==='train_joint'?'단체':field?'현장':''
 return kind===style[id]?1.08:1
}
export const feature:Feature={title:'훈련 적성',view(s,b,m){
 const k='observe'+m.id,known=val(b,k)
 return {detail:known?m.name+' · '+style[m.id]+' 훈련에서 성장량이 8% 늘어요. 다른 과목에도 같은 기준을 적용해요.':'트레이너와 함께 '+m.name+'의 연습 방식을 살펴봅니다.',actions:known||!style[m.id]?[]:[{id:'observe',personal:true,label:'연습 방식 상담',run(){
 b.numbers[k]=1;note(s,b,m.name+'에게는 '+style[m.id]+' 연습이 잘 맞습니다.')
 }}]}
}}
