import {describe,it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {TEST_FIXTURE as F} from '../src/core/config'
import {book} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {riskLine,riskiest,tieOf,together} from '../src/core/life/bond'
import {required,rubric} from '../src/core/life/rubric'
import {buildEvent} from '../src/core/effects'
import {pairKey} from '../src/core/model'
import {readiness,readinessAfter} from '../src/core/readiness'
import {previewWeek,snapOf} from '../src/core/week-preview'
import {openingNight} from '../src/core/opening'
import {todayGoal} from '../src/core/today'
import {assignBlock} from '../src/core/week-blocks'
import {ensureHand} from '../src/core/hand'
import {draft} from '../src/core/studio'
import {serialize,deserialize} from '../src/core/save'
import type {GameState} from '../src/core/model'
function start(day=35,step=1){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=day;s.phase='night';s.opening!.step=step;s.checkpoint={day:56,name:'월말 평가',done:false,result:null}
 for(const p of Object.values(s.rel.pairs))Object.assign(p,{combi:45,crack:10,battle:20})
 return s
}
const pair=(s:GameState,a:string,b:string)=>s.rel.pairs[pairKey(a,b)]!
const growth=(s:GameState,ids:string[],kind='train_team4',field=false)=>buildEvent(s,{id:'x',day:s.day,minute:0,kind},{'m.grow@dance':1},{members:ids,scale:1,field},R).deltas.reduce((n,d)=>n+(d.kind==='skill'?d.by:0),0)
const ALL=['T01','T02','T03','T20']
describe('멤버 사이의 영향',()=>{
 it('평균에 묻힌 가장 약한 둘이 함께하는 성장을 정한다',()=>{
  const s=start(),base=growth(s,ALL),duo=growth(s,['T01','T02'],'train_joint');pair(s,'T01','T03').crack=55
  expect(riskiest(s,R)!.pair).toBe(pair(s,'T01','T03'));expect(growth(s,ALL)/base).toBeCloseTo(.85)
  expect(growth(s,['T01','T02'],'train_joint')).toBeCloseTo(duo);expect(growth(s,['T01'],'train_solo')).toBeGreaterThan(0)
  expect(together(s,['T01'],'train_solo',false,R)).toBe(1);expect(together(s,['T01','T03'],'late_night',false,R)).toBe(1)
  expect(together(s,ALL,'act_live',true,R)).toBe(.85)
 })
 it('중재하면 14일 동안 회복하고, 겨루기는 7일 동안 이어진다',()=>{
  const s=start(),p=pair(s,'T01','T03');p.crack=55;expect(chooseLife(s,'T01','pairT01/T03',R)).toBe(true)
  expect(p.crack).toBe(47);expect(tieOf(s,p,R)).toBe('mended');const t=deserialize(serialize(s));t.day+=13;expect(tieOf(t,pair(t,'T01','T03'),R)).toBe('mended')
  t.day++;expect(tieOf(t,pair(t,'T01','T03'),R)).not.toBe('mended')
  const u=start(),q=pair(u,'T01','T20');q.battle=65;expect(tieOf(u,q,R)).toBe('battle');expect(riskLine(u,R)).toContain('겨루기')
  chooseLife(u,'T20','pairT01/T20',R);expect(together(u,['T01','T20'],'train_joint',false,R)).toBe(1.08);u.day+=7;expect(tieOf(u,q,R)).toBe('battle')
 })
 it('평가 기준에는 다시 차감하지 않고, 실제 평가 · 홈 · 편성 예상이 같은 기준을 쓴다',()=>{
  const s=start();pair(s,'T01','T03').crack=60;pair(s,'T02','T20').combi=20;const extra=rubric(s).extra
  book(s).numbers['mended:'+pairKey('T01','T03')]=s.day;expect(rubric(s).extra).toBe(extra)
  const def=R.opening.checkpoints[1]!,target=required(s,def.target)
  expect(todayGoal(s,R).target).toBe(target);expect(readinessAfter(s,R,snapOf(s,R))).toEqual(readiness(s,R))
  for(const up of [-.5,.5]){
   const t=structuredClone(s);for(const m of t.members)for(const k of ['dance','vocal','rap'] as const)m.skills[k]=required(t,def.target)+up
   for(let i=0;i<4;i++)for(const m of t.members)for(const k of ['dance','vocal','rap'] as const)m.skills[k]=required(t,def.target)+up
   const ready=readiness(t,R)!.pass;t.day=56;openingNight(t,R,F);expect(t.opening!.evals!.at(-1)!.pass).toBe(ready)
  }
 })
 it('편성 예상도 가장 약한 둘을 반영한다',()=>{
  const s=start(35);s.phase='morning';s.hand=null;s.minute=R.dayStartMinute;s.calendar??={comebacks:[],day0Weekday:0} as never;s.firstWeek08??={personal:[],free:true} as never;ensureHand(s,R)
  let w=draft(s,R)
  ;['joint','joint','joint'].forEach((id,b)=>{const r=assignBlock(s,w,R,b,id);expect(r.error).toBe('');w=r.next})
  const run=()=>previewWeek(s,w,R,F).after.average,calm=run()
  for(const p of Object.values(s.rel.pairs))p.crack=60
  expect(run()).toBeLessThan(calm)
  for(const p of Object.values(s.rel.pairs))book(s).numbers['mended:'+pairKey(p.a,p.b)]=s.day
  expect(run()).toBeGreaterThan(calm)
 })
 it('같은 본업이 주력이면 센터 결정에 경쟁심이, 되풀이되면 갈등이 생긴다',()=>{
  const s=start(),m=(id:string)=>s.members.find(x=>x.id===id)!
  Object.assign(m('T01').skills,{vocal:40,dance:20,rap:20});Object.assign(m('T20').skills,{vocal:39,dance:20,rap:20});Object.assign(m('T02').skills,{vocal:20,dance:40,rap:20});Object.assign(m('T03').skills,{vocal:20,dance:20,rap:40})
  expect(views(s,'T01',R).find(v=>v.title==='무대 파트')!.detail).toContain('안준희의 주력이 표승재와')
  chooseLife(s,'T01','lead',R);expect(pair(s,'T01','T20').battle).toBe(28);expect(pair(s,'T01','T20').crack).toBe(10);expect(pair(s,'T01','T02').battle).toBe(20)
  s.day+=7;chooseLife(s,'T01','lead',R);expect(pair(s,'T01','T20').crack).toBe(14)
 })
 it('평가 일주일 전에 가장 걱정되는 둘을 한 번 알리고, 걱정이 없으면 알리지 않는다',()=>{
  const s=start(49);pair(s,'T01','T03').crack=55;const n=s.inbox.length;lifeNight(s,R);expect(s.inbox.slice(n).filter(m=>m.id.startsWith('pair:')).map(m=>m.text).join()).toContain('표승재와 남도하가')
  delete book(s).numbers.closed;lifeNight(s,R);expect(s.inbox.filter(m=>m.id.startsWith('pair:'))).toHaveLength(1)
  const t=start(49);lifeNight(t,R);expect(t.inbox.some(m=>m.id.startsWith('pair:'))).toBe(false)
  // 연장된 평가는 새 날짜로 다시 알린다
  s.day=70;s.checkpoint.day=77;lifeNight(s,R);expect(s.inbox.filter(m=>m.id.startsWith('pair:'))).toHaveLength(2)
 })
 it('떠난 멤버와의 사이는 위험한 둘에서 빠진다',()=>{
  const s=start();pair(s,'T01','T03').crack=80;s.members=s.members.filter(m=>m.id!=='T03');expect(riskiest(s,R)!.pair.b).not.toBe('T03');expect(riskLine(s,R)).not.toContain('남도하')
  s.members=s.members.slice(0,1);expect(riskiest(s,R)).toBeUndefined();expect(riskLine(s,R)).toBe('')
 })
})
