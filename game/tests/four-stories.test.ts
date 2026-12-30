import { expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { DB, read } from '../src/core/stat';
import { eventStart, eventChoose, eventDone, ready } from '../src/core/event-run';

function team() {
  const s = newGame(2,['T01','T02','T03','T20'],R,F);
  s.company.debutDay = 10;
  s.day = 60;
  s.four={shows:[60],meal:{key:'x',day:61,orders:80,applicants:23,late:1,choices:['a','b','c'],price:12000},
    ad:{month:2,extra:false,shoot:63,status:'pending',fee:100,partnerFee:100}};
  s.life={sports:[{key:'x',members:['T20'],status:'picked'}]} as unknown as typeof s.life;
  s.phase = 'night';
  s.mode = 'active';
  s.firstWeek08 = {free:true} as NonNullable<typeof s.firstWeek08>;
  return s;
}

it('모든 분기에서 실제 지표를 한 번씩만 변경하고 재선택을 막는다', () => {
  let count = 0;
  for (const [id,ev] of Object.entries(DB.events)) {
    if (!id.startsWith('e.cFour')) continue;
    for (const cmd of ev.cmds) if (cmd.c === 'ask') for (const o of cmd.opts) {
      count++;
      const s = team();
      for (const m of s.members) m.state.stamina = m.state.mental = 50;
      eventStart(s,R,id);
      const fx = o.fx ?? [];
      expect(fx.length).toBeGreaterThan(0);
      const before = fx.map(f => read(s,f.who,f.stat));
      expect(eventChoose(s,R,id,o.id)).toBe(true);
      expect(eventChoose(s,R,id,o.id)).toBe(false);
      fx.forEach((f,i) => expect(read(s,f.who,f.stat)).toBeCloseTo(before[i]! + Number(f.a)));
      expect(eventDone(s,R,id)).toBe(true);
      expect(ready(s,id)).toBe(false);
    }
  }
  expect(count).toBe(9);
});


it('공동 출연일에만 선택한 후속을 연다',()=>{
  const s=team(), id='e.cFourDance';
  eventStart(s,R,id);
  eventChoose(s,R,id,'a');
  eventDone(s,R,id);
  expect(ready(s,id+'a1')).toBe(true);
  expect(ready(s,id+'b1')).toBe(false);
  eventStart(s,R,id+'a1');
  eventDone(s,R,id+'a1');
  s.day++;
  expect(ready(s,id+'a2')).toBe(false);
  s.four!.shows!.push(s.day);
  expect(ready(s,id+'a2')).toBe(true);
});
