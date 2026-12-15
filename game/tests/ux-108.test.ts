import {it,expect} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {draft} from '../src/core/studio';
import {ensureHand} from "../src/core/hand";
function setup(day=7,seed=3){
 const s=newStoryGame(seed);
 act.nameCompany(s,'일신기획');act.prologue(s,'매니저','f','nerve');act.t4.done(s,true);act.t4.nameGroup(s,'테스트');act.t4.done(s,false);
 s.day=day;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
 return s;
}
import {forecast} from '../src/core/week-forecast';
import {routine,solo,weeklyProgress} from '../src/core/studio';
it('선행 연습이 합동보다 먼저이며 예약만으로 달성되지 않는다',()=>{
 const s=setup(21),w=draft(s,R,3);
 w.groupOnly=false;
 w.jobs=[solo('T01')];w.calendar={1:solo('T02'),2:routine()};
 expect(forecast(s,w,R).objective).toBe('일정 조건 충족 예정');
 expect(weeklyProgress(w).reached).toBe(false);
 w.jobs=[routine()];w.calendar[2]=solo('T01');
 expect(forecast(s,w,R).objective).not.toBe('일정 조건 충족 예정');
});
it('피로 경고의 요일과 잔액을 확인한다',()=>{
 const s=setup(14),w=draft(s,R);s.members[0]!.state.stamina=1;w.calendar={2:routine()};
 const f=forecast(s,w,R);
 expect(f.warnings.some(v=>v.day===2&&v.text.includes(s.members[0]!.name))).toBe(true);
 expect(f.balance).toBe(s.company.balance-f.cost);
});
