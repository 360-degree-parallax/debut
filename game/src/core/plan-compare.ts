import type {GameState} from './model'
import type {Rules} from './config'
import type {StudioState} from './studio'
import {halfViews,assignBlock} from './week-blocks'
import {book} from './life/shared'
export function rememberPlan(s:GameState,w:StudioState,R:Rules){
 if(s.opening?.flow!=='fixed4')return
 const b=book(s)
 b.numbers.plan=w.week
 for(let d=0;d<5;d++)for(const h of halfViews(s,w,R,d)){
  b.text['plan'+d+h.half]=h.job&&!h.job.company&&!h.job.card?h.act:''
 }
}
export function copyOpen(s:GameState,w:StudioState,R:Rules){
 let next=structuredClone(w),count=0
 const b=s.teamOps
 if(!b||b.numbers.plan!==w.week-1||w.plan)return {next,count}
 for(let d=0;d<5;d++)for(const h of halfViews(s,next,R,d)){
  const id=b.text['plan'+d+h.half]
  if(!id||h.fixed||h.past||h.job)continue
  const prior=halfViews(s,next,R,d)
  const r=assignBlock(s,next,R,d,id,undefined,undefined,undefined,{half:h.half})
  if(r.error||r.skipped.length)continue
  const after=halfViews(s,r.next,R,d)
  if(prior.some((v,i)=>v.half!==h.half&&JSON.stringify(v.job)!==JSON.stringify(after[i]?.job)))continue
  next=r.next;count++
 }
 return {next,count}
}
