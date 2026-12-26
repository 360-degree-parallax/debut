import {it,expect} from 'vitest'
import {act,newStoryGame,R} from '../src/game'
import {book,val} from '../src/core/life/shared'
import {chooseLife,lifeNight,views} from '../src/core/life/index'
import {serialize,deserialize} from '../src/core/save'
function start(){
 const s=newStoryGame(7)
 act.nameCompany(s,'온결');act.prologue(s,'한결','f','nerve')
 act.t4.next(s);act.t4.done(s,false);act.t4.nameGroup(s,'온새미');act.t4.done(s,false)
 s.day=29;s.phase='night';return s
}
import {required} from '../src/core/life/rubric'
it('첫 달 기준 유지, 다음 달 합과 라이브 준비로 부담 완화',()=>{
 const s=start()
 s.opening!.step=0
 expect(required(s,23.5)).toBe(23.5)
 s.opening!.step=1
 for(const p of Object.values(s.rel.pairs))p.combi=0
 expect(required(s,26)).toBeGreaterThan(26)
 for(const p of Object.values(s.rel.pairs)){p.combi=80;p.crack=0}
 for(const m of s.members)m.skills.vocal=90
 expect(required(s,26)).toBe(26)
})
import {remember,previous} from '../src/core/life/absence'
it('벌점 후 재발과 면담 기록 보존',()=>{
 const s=start(),id=s.members[0]!.id
 remember(s,id,'penalty');s.day+=7
 expect(previous(s,id)).toContain('벌점')
 remember(s,id,'ask')
 expect(chooseLife(s,id,'absTalk',R)).toBe(true)
 expect(deserialize(serialize(s)).teamOps?.numbers['safe'+id]).toBe(s.day+28)
 expect(previous(s,id)).toBe('')
})
import {stage} from '../src/core/relations'
it('함께한 날과 개인 목표가 관계에 반영되고 경계가 높으면 보정 해제',()=>{
 const r={chemi:38,rapport:41,guard:59,sharedDays:8,personalGoal:true}
 expect(stage(r,R)).toBe(2)
 expect(stage({...r,guard:80},R)).toBeLessThan(2)
 expect(stage({...r,guard:50,rapport:55,promisesKept:2},R)).toBeGreaterThanOrEqual(3)
})
import {visitRate} from '../src/core/life/outing'
it('방문 효과는 일주일 단위로 회복되고 다른 멤버와 분리',()=>{
 expect(visitRate([1,2,3,4],5)).toBe(0)
 expect(visitRate([1,2,3,4],8)).toBe(.2)
 const s=start(),id=s.members[0]!.id
 chooseLife(s,id,'visit',R)
 expect(book(s).text['visitDays'+id]).toBe('29')
 expect(book(s).text['visitDays'+s.members[1]!.id]).toBeUndefined()
})
it('효과 없는 방문은 다음 주 회복을 막지 않는다',()=>{
 const s=start(),id=s.members[0]!.id
 for(let d=29;d<=36;d++){s.day=d;expect(chooseLife(s,id,'visit',R)).toBe(true)}
 expect(book(s).text['visitDays'+id]).toBe('30,31,32,36')
 expect(s.rel.mgr[id]?.sharedDays).toBe(5)
})
import {fit,matched} from '../src/core/life/aptitude'
it('단체 훈련과 현장 적성은 센터 효과와 독립',()=>{
 const s=start(),b=book(s)
 b.numbers.observeT02=1;b.numbers.observeT03=1;b.text.center='T03'
 expect(matched(s,'T02','train_team4')).toBe(true)
 expect(matched(s,'T02','train_solo')).toBe(false)
 expect(fit(s,'T03','live',true)).toBeCloseTo(1.08*1.08)
})
