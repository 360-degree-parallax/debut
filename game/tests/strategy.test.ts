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
