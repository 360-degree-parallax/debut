// 시계 판(DEC-464): 자리 계산과 저녁 칸
import { expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { deserialize, serialize } from '../src/core/save';
import { openDay } from '../src/core/day-flow';
import { ensureChat } from '../src/core/chat';
import { book } from '../src/core/life/shared';
import { eveningChoice, eveningOpen, eveningPlan, keepTonight, passEvening } from '../src/core/life/evening-slot';
import { nameAt, orbAt, pull, settle, textAt, wedge } from '../src/ui/day-dial-view';

const night = (day = 31) => {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, false);
  s.day = day; s.phase = 'night'; s.minute = 21 * 60; s.incidents = []; s.checkpoint.day = 200; ensureChat(s).threads = [];
  for (const m of s.members) m.state.stamina = 80;
  openDay(s);
  return s;
};

it('밀다 만 판은 제자리로, 넘긴 판은 옆 칸으로. 양 끝을 넘지 않음', () => {
  expect(settle(0, .1, 0, 2)).toBe(0); expect(settle(0, .3, 0, 2)).toBe(1); expect(settle(1, .6, 0, 2)).toBe(0);
  expect(settle(2, 2.09, 0, 2)).toBe(2); expect(settle(0, 1.8, 0, 2)).toBe(2);
  expect(pull(3, 0, 2)).toBeLessThan(2.1); expect(pull(-2, 0, 2)).toBeGreaterThan(-.1);
});
it('다음 칸의 이름이 화면 끝에 걸쳐 보이고, 글은 두 칸까지만', () => {
  expect(nameAt(1)).toBeGreaterThan(15); expect(nameAt(1)).toBeLessThan(27); expect(nameAt(-1)).toBeGreaterThan(-28);
  expect(textAt(0).o).toBe(1); expect(textAt(1).o).toBe(1); expect(textAt(2).o).toBe(0); expect(textAt(-1).o).toBe(0);
  expect(orbAt(0).moon).toBe(false); expect(orbAt(2).moon).toBe(true); expect(wedge(5, 5)).toBe('polygon(0 0,0 0,0 0)');
});
it('약속이 있으면 저녁 칸에 그 사람이, 없으면 비어 있음. 저녁을 쓰면 쉼', () => {
  const s = night();
  expect(eveningPlan(s, R)).toEqual({ kind: 'open' });
  book(s).numbers.dueT02 = 32; book(s).numbers.dueT01 = 31;
  expect(eveningPlan(s, R)).toEqual({ kind: 'promise', id: 'T01', due: 31 });
  book(s).numbers.dueT01 = 30; expect(eveningPlan(s, R).id).toBe('T02'); // 지난 약속은 빠짐
  book(s).personal = 31; expect(eveningPlan(s, R).kind).toBe('rest'); expect(eveningOpen(s, R)).toBe(false);
});
it('주말과 만남이 열리기 전 주에는 저녁 칸을 묻지 않음', () => {
  expect(eveningPlan(night(33), R).kind).toBe('rest'); expect(eveningOpen(night(33), R)).toBe(false);
  expect(eveningOpen(night(R.worldInvite.when.fromDay - 1), R)).toBe(false);
});
it('쉬고 지나가도 저녁은 쓰지 않은 채이고, 저장해도 다시 묻지 않음', () => {
  const s = night(); expect(eveningOpen(s, R)).toBe(true); passEvening(s);
  const x = deserialize(serialize(s))!; expect(eveningOpen(x, R)).toBe(false); expect(x.teamOps?.personal).not.toBe(x.day);
  openDay(Object.assign(x, { day: 32 })); expect(eveningOpen(x, R)).toBe(true);
});
it('「나중에」라고 한 약속도 그날 저녁 칸에서 다시 열 수 있고, 연락은 하나만', () => {
  const s = night(); book(s).numbers.dueT01 = 31; book(s).numbers.askDueT01 = 31;
  expect(eveningChoice(s, 'T01', R).act).toBe('keep'); expect(keepTonight(s, 'T01', R)).toBe(true);
  expect(eveningChoice(s, 'T01', R).act).toBe('reply'); expect(s.teamOps?.personal).not.toBe(31);
  keepTonight(s, 'T01', R); expect(s.chat!.threads.filter((t) => t.life === 'ask:due' && t.status === 'wait')).toHaveLength(1);
});
