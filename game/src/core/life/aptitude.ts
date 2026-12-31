// P1-02 훈련 적성(#439). 성장은 effects.ts, 체력은 tasks.ts가 이 파일의 같은 판단을 쓴다. 값 = rules worldFit
import script from '../../../data/world-pair.json'
import {note as mark} from '../story-mark'
import {render} from '../../text/josa'
import {RULES} from '../config'
import {centerId} from '../team'
import {book,note,selected,type Feature,type State,val} from './shared'

const STYLES=['개인','단체','현장'] as const // 순서 = 이벤트맵의 FIT 번호
export type Style=typeof STYLES[number]
export interface WorldFitRules{
 style:Record<string,Style>
 /** 맞는 훈련의 성장 · 체력 소모, 현장 성장의 센터 · 나머지 배율 */
 grow:number;stamina:number;center:number;others:number
 /** 맞는 훈련을 몇 번 마치면 트레이너가 알려 주는지 */
 learn:number
}
const team=new Set(['practice_group','train_joint','train_team4'])
const styleOf=(id:string)=>RULES.worldFit.style[id]
/** 둘이 연습은 개인 연습 업무를 쓰지만 혼자 하는 연습이 아니라 뺀다 */
const kindOf=(task:string,field:boolean,duo:boolean):Style|''=>
 task==='train_solo'?(duo?'':'개인'):team.has(task)?'단체':field?'현장':''
export const known=(s:State,id:string)=>!!s.teamOps?.numbers['observe'+id]&&!!styleOf(id)
export const matched=(s:State,id:string,task:string,field=false,duo=false)=>known(s,id)&&kindOf(task,field,duo)===styleOf(id)
export function fit(s:State,id:string,task:string,field=false,duo=false){
 const F=RULES.worldFit
 if(!styleOf(id))return 1
 // 센터 = 컴백 회의에서 정한 센터. 옛 저장의 무대 파트 기록이 있으면 그것
 const cast=s.teamOps?.text.center?.split(',')??[centerId(s)].flatMap(x=>x??[])
 const center=field&&cast.length?(cast.includes(id)?F.center:F.others):1
 return center*(matched(s,id,task,field,duo)?F.grow:1)
}
/** 업무를 마칠 때마다 센다. 맞는 훈련을 learn번 마치면 그 멤버에게 맞는 연습을 알게 된다. */
export function learnFit(s:State,task:string,members:readonly string[],field:boolean,duo:boolean){
 if(s.opening?.flow!=='fixed4')return
 for(const id of members){
  const style=styleOf(id),m=selected(s,id)
  if(!style||!m||known(s,id)||kindOf(task,field,duo)!==style)continue
  const b=book(s),k='fit'+id
  b.numbers[k]=val(b,k)+1
  if(b.numbers[k]!<RULES.worldFit.learn)continue
  b.numbers['observe'+id]=1
  const text=script.fit[style]
  mark(s,RULES,'FIT/'+STYLES.indexOf(style))
  s.inbox.push({id:'fit:'+id,day:s.day,minute:s.minute,channel:'mail',from:'system',to:'manager',read:false,text:render(text,{이름:m.name})??text})
 }
}
/** 활동 이력에 보이는 두 줄. 아직 모르면 없음 */
export function fitLine(s:State,id:string):[string,string]|undefined{
 if(!known(s,id))return
 const F=RULES.worldFit,off=(n:number)=>String(Math.round(Math.abs(1-n)*100))
 return [script.fitLine[styleOf(id)!],script.fitEffect.replace('{n}',off(F.grow)).replace('{rest}',off(F.stamina))]
}
export const feature:Feature={title:'훈련 적성',view(s,b,m){
 const k='observe'+m.id,line=fitLine(s,m.id)
 return {detail:line?m.name+' · '+line.join(' · '):'트레이너와 함께 '+m.name+'의 연습 방식을 살펴봅니다.',actions:line||!styleOf(m.id)?[]:[{id:'observe',personal:true,label:'연습 방식 상담',run(){
 b.numbers[k]=1;note(s,b,m.name+'에게는 '+styleOf(m.id)+' 연습이 잘 맞습니다.')
 }}]}
}}
