import { expect, it } from 'vitest';
import { act, newTestGame } from '../src/game';
import { noteMoney } from '../src/core/ledger';
import { serialize, deserialize } from '../src/core/save';
import { cashToday, completed, epilogue, kindOf, pendingWork } from '../src/ui/work-summary';

it('같은 칸에서 끝난 업무도 각각 보존하고 다시 열어도 효과를 지급하지 않는다',()=>{
  const s=newTestGame(1);
  expect(act.enqueue(s,'field_shoot','breaks',[])).toBeNull();
  expect(act.enqueue(s,'care_talk','listen',[s.members[0]!.id])).toBeNull();
  act.start(s); act.finishAll(s);
  expect(completed(s).map(kindOf)).toEqual(['field_shoot','care_talk']);
  const shoot=pendingWork(s)!.work!;
  expect(shoot.after.balance-shoot.before.balance).toBe(cashToday(s).total);
  shoot.viewed=true;
  const copy=deserialize(serialize(s));
  const talk=pendingWork(copy)!.work!;
  expect(talk.task).toBe('care_talk');
  expect(talk.after.people[0]!.chemi).toBe(copy.rel.mgr[copy.members[0]!.id]!.chemi);
  const before=serialize(copy);
  expect(epilogue(completed(copy))).toContain('종이컵');
  expect(serialize(copy)).toBe(before);
  copy.members[0]!.state.stamina=0;
  expect(shoot.after.people[0]!.stamina).toBeGreaterThan(0);
  talk.viewed=true;
  expect(pendingWork(copy)).toBeUndefined();
});
it('날짜가 바뀌면 이전 현금 흐름을 다시 합산하지 않는다',()=>{
  const s=newTestGame();
  const start=s.company.balance;
  s.company.balance+=500;noteMoney(s,500,'입금','task');
  s.company.balance-=100;noteMoney(s,-100,'지출','task');
  expect(cashToday(s)).toMatchObject({start,total:400});
  s.day++;
  expect(cashToday(s)).toEqual({entries:[],start:start+400,total:0});
});
it.each([['pr_fan','live',1],['rest_dorm','dorm',0],['ext_meeting','small',0]] as const)('%s 실제 완료 후 결과와 날짜를 확인한다',(task,approach,n)=>{
  const s=newTestGame(11);
  expect(act.enqueue(s,task,approach,n?[s.members[0]!.id]:[])).toBeNull();
  act.start(s);act.finishAll(s);
  const c=pendingWork(s)!;
  expect(kindOf(c)).toBe(task);
  expect(c.work?.after.balance).toBe(s.company.balance);
  expect(c.work?.after.people.length).toBe(n||s.members.length);
  s.day++;
  expect(completed(s)).toHaveLength(0);
});
