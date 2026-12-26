import {it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {desk,exam,visit,intimacy,gain,follow,settleNight} from '../src/core/manager-desk'
import {serialize,deserialize} from '../src/core/save'
import {reportAudit} from '../src/core/month-report'
import type {MonthReport} from '../src/core/model'
function game(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결엔터');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night';return s
}
it('휴식과 숙련 보정',()=>{
 const s=game()
 expect(gain(s,40,55)).toBeCloseTo(.42)
 s.day=20;expect(gain(s,40,55)).toBe(1)
})
it('호흡 하한과 평균 점수를 따로 기록한다',()=>{
 const s=game()
 for(const m of s.members){Object.assign(m.skills,{vocal:80,dance:15,stage:90,rap:85});m.state.stamina=85}
 for(const p of Object.values(s.rel.pairs))p.combi=20
 expect(exam(s,1).avg).toBeGreaterThan(26);expect(exam(s,1).ok).toBe(false)
})
it('이전 저장 이관, 약속 보존과 일일 중복 방지',()=>{
 const s=game(),id=s.members[0]!.id
 delete s.desk
 Object.assign(s.rel.mgr[id]!,{chemi:42,rapport:42,guard:37,story:undefined})
 const old=deserialize(serialize(s))
 expect(intimacy(old.rel.mgr[id]!)).toBe(3)
 visit(old,id,'ask',R)
 const y=deserialize(serialize(old))
 expect(y.rel.mgr[id]!.story!.invite).toBe(30)
 y.day++;visit(y,id,'walk',R);const before=serialize(y);visit(y,id,'meal',R)
 expect(serialize(y)).toBe(before);expect(y.rel.mgr[id]!.story?.kept).toBe(true)
})
it('미달 협상과 계약 거래는 한 번만 반영한다',()=>{
 const s=game(),cash=s.company.balance
 desk(s).room={base:99,day:s.day,cut:false}
 settleNight(s,R);expect(s.desk?.room?.result).toBe('협상')
 follow(s,'room','share',R);follow(s,'room','share',R)
 expect(s.company.balance).toBe(cash+120000)
})
it('보고서에서 지출이 커도 표현 변경만으로 통과하지 않는다',()=>{
 const rep={ceo:{question:'얼마 남았지?'},topics:[{kind:'money'},{kind:'goal'}],book:{start:280000,in:{},out:{a:280000},end:0,days:28}} as unknown as MonthReport
 expect(reportAudit(rep,[{kind:'money',way:'spin'}]).ok).toBe(false)
 expect(reportAudit(rep,[{kind:'money',way:'plain'},{kind:'goal',way:'plain'}]).ok).toBe(true)
})
it('불참 후 회복한 멤버는 추가 상담비가 없다',()=>{
 const s=game(),m=s.members[0]!,before=s.company.balance
 desk(s).cases[m.id]={day:s.day,mode:'ask'};m.state.stamina=80;m.state.motivation=80
 settleNight(s,R);follow(s,m.id,'coach',R)
 expect(s.company.balance).toBe(before);expect(s.desk!.cases[m.id]!.closed).toBe(true)
})

it('준희는 승재 집중 주간에 역할 면담을 요청한다',()=>{
 const s=game(),sj=s.members.find(m=>m.name.includes('승재'))!,jh=s.members.find(m=>m.name.includes('준희'))!
 for(const day of [28,29,30]){s.day=day;visit(s,sj.id,'hi',R)}
 s.day++;visit(s,jh.id,'role',R);expect(s.rel.mgr[jh.id]!.story?.sj).toBe(1)
})
it('보완 심사 신뢰 변화는 한 번만 반영된다',()=>{
 const s=game();s.company.trust=50;desk(s).review={step:0,due:s.day}
 for(const m of s.members){m.state.stamina=90;Object.assign(m.skills,{vocal:60,dance:60,rap:60})}
 settleNight(s,R);settleNight(s,R);expect(s.company.trust).toBe(53)
})
