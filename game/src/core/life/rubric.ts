import type {GameState} from '../model'
import {RULES,type Rules} from '../config'
import {trainingDays} from '../debut-training'
const mean=(a:number[])=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length)
const gap=(x:number,max:number)=>Math.min(max,Math.max(0,x))
export function rubric(s:GameState,R:Rules=RULES){
 const step=s.opening?.step??0
 const ms=s.members
 if(s.opening?.flow!=='fixed4'||!ms.length||!step)return {extra:0,detail:'첫 평가에서는 보컬·춤·랩 평균을 봅니다.'}
 const pairs=Object.values(s.rel.pairs)
 const team=mean(pairs.map(p=>p.combi-p.crack/2))
 const live=mean(ms.map(m=>m.skills.vocal*.7+m.state.stamina*.15+m.state.mental*.15))
 const stage=mean(ms.map(m=>m.skills.stage))
 const parts:[string,number][]=step===1?
  [['팀워크',gap((55-team)*.14,3.2)],['라이브',gap((46-live)*.30,2.8)]]:
  [['무대',gap((38-stage)*.27,3.4)],['라이브',gap((48-live)*.18,2.2)]]
 const total=parts.reduce((x,p)=>x+Math.round(p[1]*100),0)
 const rule=R.opening.debutTraining
 const days=step===2?trainingDays(s,R):0
 const credit=Math.min(total,rule.max,Math.max(0,days-rule.days)*rule.perDay)
 const extra=(total-credit)/100
 const summary=parts.map(([k,v])=>k+' 부족 +'+Math.round(v*100)+'점').join(' · ')
 const practice='연습 '+days+'일'+(credit?' · 기준 −'+credit+'점':'')
 const tip=step===1?'함께 연습하고 갈등을 풀어 주세요.':
   practice+(s.day>R.opening.checkpoints[2]!.day?'':' / '+rule.days+'일을 채우면 12주차까지 연습 효과가 이어져요. 오전·오후 첫 일정이 연습이면 성공 시 부족한 인기도 올라요.')
 return {extra,detail:summary+' / '+tip+' 보컬·체력·멘탈이 라이브에 반영됩니다.'}
}
export function required(s:GameState,base:number,R:Rules=RULES){
 return Math.round((base+rubric(s,R).extra)*100)/100
}
export function preview(s:GameState,R:Rules){
 const o=s.opening
 if(!o||o.stage!=='play')return ''
 const r=rubric(s,R)
 return '다음 평가 · 본업 기준 +'+Math.round(r.extra*R.studio.pointScale)+'점 · '+r.detail
}
