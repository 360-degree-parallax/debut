import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {ensureHand} from '../src/core/hand';

function setup(){
  const s=newStoryGame(3);
  act.nameCompany(s,'일신기획');
  act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);
  act.t4.nameGroup(s,'테스트');
  act.t4.done(s,false);
  s.day=7;s.hand=null;s.minute=R.dayStartMinute;s.phase='morning';ensureHand(s,R);
  return s;
}
import {draft,solo,routine} from '../src/core/studio';
import {preflight} from '../src/core/preflight';
import {knownSources,pastScenes} from '../src/core/book-pages';
import {recordSource,availableSources} from '../src/core/wordReview';
import {markSeen} from '../src/core/replay';

it('확인은 편성을 소비하지 않고 체력이 달라지면 이전 확인이 만료된다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[routine(),solo('T02')];
 const before=JSON.stringify([s,w]);
 const plan=preflight(s,w,R);
 expect(plan.state).toBe('normal');
 expect(plan.rows.map(r=>r.start)).toEqual([0,240]);
 expect(JSON.stringify([s,w])).toBe(before);
 s.members.find(m=>m.id==='T02')!.state.stamina=17;
 const low=preflight(s,w,R);
 expect(low.state).toBe('warning');
 expect(low.key).not.toBe(plan.key);
 expect(low.low.map(m=>m.id)).toContain('T02');
});
it('휴가 충돌은 함께 잡힌 연습 칸으로 보낸다',()=>{
 const s=setup(),w=draft(s,R);
 w.jobs=[{task:'care_leave',approach:'short',members:['T02']},solo('T02')];
 expect(preflight(s,w,R)).toMatchObject({state:'blocked',off:'T02',edit:{index:1,half:'pm'}});
});
it('기록한 단서만 한 번 읽고 처음 본 날짜를 유지한다',()=>{
 const s=setup(),c=availableSources(s)[0]!;
 expect(knownSources(s)).toHaveLength(0);
 recordSource(s,c.id,c.key);s.day++;recordSource(s,c.id,c.key);
 expect(knownSources(s)).toMatchObject([{id:c.id,day:7}]);
});
it('대본은 읽은 장면만 보이며 등장하지 않는 조합에는 표시하지 않는다',()=>{
 const s=setup();
 markSeen(s,'d2.office');
 const before=JSON.stringify(s);
 expect(pastScenes(s,R)[0]?.id).toBe('d2.office');
 expect(pastScenes(s,R,['T02','absent'])).toEqual([]);
 expect(JSON.stringify(s)).toBe(before);
});
