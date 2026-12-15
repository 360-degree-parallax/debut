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
import {noteMoney} from '../src/core/ledger';
import {cashFlow} from '../src/core/cash-flow';
it('마감일에 낸 비용을 예상 잔고에서 다시 빼지 않는다',()=>{
 const s=setup(27);s.company.balance=-500;s.processed.push('fx27');
 noteMoney(s,-450,undefined,'test');
 const f=cashFlow(s,R);
 expect(f.fixed).toBe(0);expect(f.remaining).toBe(-500);
 expect(f.weeks[0]).toMatchObject({income:0,spent:450});
});
it('동일 금액의 거래도 각각 기록하고 4주만 보인다',()=>{
 const s=setup(7);
 for(let d=7;d<42;d+=7){s.day=d;noteMoney(s,100,'정산','test');noteMoney(s,100,'정산','test')}
 const f=cashFlow(s,R);
 expect(f.weeks).toHaveLength(4);
 expect(f.weeks[0]?.income).toBe(200);
});
