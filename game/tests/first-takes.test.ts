import {expect,it} from 'vitest';
import {act,newStoryGame,R} from '../src/game';
import {applyEvent,type GameEvent} from '../src/core/events';
import {serialize,deserialize} from '../src/core/save';

function team() {
  const s=newStoryGame(8);
  act.nameCompany(s,'일신기획');act.prologue(s,'한결','f','nerve');
  act.t4.done(s,true);act.t4.nameGroup(s,'연습');act.t4.done(s,false);
  return s;
}
const event=(kind:string,deltas:GameEvent['deltas']=[],day=2):GameEvent=>({
  id:'d'+day+':'+kind+'.routine::1',kind,deltas,day,minute:1030,contacts:[],memories:[]
});
it('기준 기록 없이 시작한 저장본도 실제 점수 경계를 넘은 순간만 한 번 저장',()=>{
  const s=deserialize(serialize(team())),m=s.members[0]!;
  expect(s.firstTakes).toBeUndefined();
  m.skills.rap=19;m.potential.ceiling.rap=21;
  const d={kind:'skill',member:m.id,skill:'rap',by:1} as const;
  const ev=event('train_solo',[d,{...d,by:5}]);
  applyEvent(s,ev,R);applyEvent(s,ev,R);
  const row=s.firstTakes?.[m.id]!;
  expect(row.promotions).toEqual([{event:ev.id,day:2,minute:1030,task:ev.kind,skill:'rap',before:1900,after:2100}]);
  expect(row.practice?.event).toBe(ev.id);
  expect(s.firstTakes?.[s.members[1]!.id]).toBeUndefined();
  m.potential.ceiling.rap=80;
  applyEvent(s,event('train_solo',[{...d,by:20}],5),R);
  expect(deserialize(serialize(s)).firstTakes?.[m.id]).toEqual({...row,promotions:[row.promotions[0]]});
  expect(row.practice?.day).toBe(2);
});
it('표시 반올림과 실제 상한을 반영하고 같은 사건의 여러 항목을 구별',()=>{
  const s=team(),m=s.members[0]!;
  m.skills.vocal=19.94;m.skills.rap=19;m.skills.dance=34;
  m.potential.ceiling.vocal=20;m.potential.ceiling.rap=19;m.potential.ceiling.dance=40;
  applyEvent(s,event('practice_group',(['vocal','rap','dance'] as const).map(skill=>({kind:'skill',member:m.id,skill,by:2}))),R);
  expect(s.firstTakes?.[m.id]?.promotions.map(x=>[x.skill,x.before,x.after])).toEqual([['vocal',1994,2000],['dance',3400,3600]]);
});
it('리허설은 첫 무대에서 제외하고 쇼케이스의 전체 출연진을 기록',()=>{
  const s=team();
  applyEvent(s,event('act_showcase_rehearsal'),R);
  expect(s.firstTakes).toBeUndefined();
  applyEvent(s,event('act_showcase',[],92),R);
  applyEvent(s,event('act_live',[],96),R);
  for(const m of s.members)expect(s.firstTakes?.[m.id]?.stage?.day).toBe(92);
});

it('18판의 표시 기록만 10배로 옮기고 실력 원값과 재저장 결과는 유지한다',()=>{
 const s=team(),m=s.members[0]!;
 const save={...s,version:18,firstTakes:{[m.id]:{promotions:[{skill:'dance',before:349,after:352}]}},
  studio:{expectedGrowth:{[m.id]:{low:12,high:35}}},
  duo:[{gains:[{before:190,regular:3,bonus:2}]}],
  weeklyRecord:{rows:[{after:{members:[{score:455}]}}]}};
 const next=deserialize(JSON.stringify(save));
 expect(next.members[0]!.skills).toEqual(m.skills);
 expect(next.firstTakes?.[m.id]?.promotions[0]).toMatchObject({before:3490,after:3520});
 expect(next.studio?.expectedGrowth?.[m.id]).toEqual({low:120,high:350});
 expect(next.duo?.[0]?.gains[0]).toEqual({before:1900,regular:30,bonus:20});
 expect(next.weeklyRecord?.rows[0]?.after.members[0]?.score).toBe(4550);
 expect(deserialize(serialize(next))).toEqual(next);
});
