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
import {growth,recordGrowth,trainingChoices} from '../src/core/team-growth';
it('마감 시점 차이만 표시하고 누락된 주를 만들지 않는다',()=>{
 const s=setup(13),m=s.members[0]!;
 recordGrowth(s);s.day++;m.skills.vocal+=2;
 expect(growth(s,m.id,'vocal',R)).toEqual([200,null,null,null]);
});
it('주간표에서 멤버와 실력을 선택해도 확정 전에는 저장하지 않는다',()=>{
 const s=setup(21),id=s.members[0]!.id,old=JSON.stringify(s);
 const choices=trainingChoices(s,id,'dance',R);
 expect(choices.length).toBeGreaterThan(0);
 expect(JSON.stringify(s)).toBe(old);
});
