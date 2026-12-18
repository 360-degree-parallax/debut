import { expect, it } from 'vitest';
import { act, enterMain, newStoryGame, R } from '../src/game';
import { declineCall } from '../src/core/chat';
import { deserialize, serialize } from '../src/core/save';
import { draft } from '../src/core/studio';
import { assignBlock } from '../src/core/week-blocks';
import { confirmWeek, saveEdit } from '../src/core/week-plan';
import { snap } from '../src/core/week-auto';
import { canResume, paused, runWeek, weekCard } from '../src/ui/week-run';

function freeFirstWeek() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '테스트');
  act.t4.done(s, true);
  enterMain(s);
  let plan = draft(s, R);
  for (const [block, activity] of [[0,'live'], [1,'practice'], [2,'practice']] as const) {
    const r = assignBlock(s, plan, R, block, activity);
    expect(r.error).toBe('');
    plan = r.next;
  }
  expect(saveEdit(s, draft(s, R), plan, R)).toBe('');
  expect(confirmWeek(s, s.studio!, R)).toBe(true);
  return s;
}

it('첫날에 멈춰도 첫 주 기록을 만들고, 단톡을 끝내면 재접속 뒤에도 일일 마감 없이 재개한다', () => {
  let s = freeFirstWeek();
  const before = snap(s);
  const first = act.week.run(s);
  expect(first.days).toBe(0);
  expect(s.day).toBe(0);
  expect(s.phase).toBe('night');
  expect(paused(s)?.from).toBe(0);
  expect(paused(s)?.before).toEqual(before);
  expect(weekCard(s)).toBeUndefined();
  if (s.chat?.call) declineCall(s, R);
  expect(canResume(s)).toBe(false);
  expect(act.tut.done(s, 'd1.leave')).toBe(true);
  expect(act.tut.done(s, 'd1.group')).toBe(false); // 선톡을 읽기 전엔 단톡으로 건너뛸 수 없음
  expect(canResume(s)).toBe(false);
  act.tut.choose(s, 'd1.dm', 'heart');
  expect(act.tut.done(s, 'd1.dm')).toBe(true);
  s = deserialize(serialize(s));
  expect(canResume(s)).toBe(false);
  expect(act.tut.done(s, 'd1.group')).toBe(true);
  expect(act.tut.done(s, 'd1.group')).toBe(false);
  const dayOneWork = s.results.filter(c => c.day === 0 && (c.work || c.slot));
  expect(dayOneWork.length).toBeGreaterThan(0);
  s = deserialize(serialize(s));
  expect(canResume(s)).toBe(true);
  // DayHand의 재개 효과가 사용하는 것과 동일한 함수. 별도 act.endDay 호출 없음.
  runWeek(f => f(s));
  expect(s.day).toBeGreaterThan(0);
  expect(s.studio!.runLog?.before).toEqual(before);
  expect(s.results.filter(c => c.day === 0 && (c.work || c.slot)).map(c => c.id)).toEqual(dayOneWork.map(c => c.id));
  expect(s.chat?.threads.filter(t => t.id === 'intro:d1.group')).toHaveLength(1);
  const after = deserialize(serialize(s));
  if (canResume(after)) runWeek(f => f(after));
  expect(after.results.filter(c => c.day === 0 && (c.work || c.slot))).toEqual(dayOneWork);
});
