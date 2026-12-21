import { expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { recordTaskPerformance } from '../src/core/activity';
import { closeLevelDay, concert } from '../src/core/group-level';

it.each(['act_showcase','act_prerec','act_live','act_fansign','fan_meeting','concert_door'])(
  '%s 성과는 해당 턴 상한 안에서 한 번만 반영한다', task => {
    const s = newTestGame(7);
    s.company.debutDay = 83;
    s.day = 85;
    recordTaskPerformance(s, R, task, 'success');
    recordTaskPerformance(s, R, task, 'great');
    expect(s.groupLevel?.pending).toBe(R.groupLevel.great);
    closeLevelDay(s, R);
    closeLevelDay(s, R);
    expect(s.groupLevel?.bonus).toBe(Math.floor(R.groupLevel.base * R.groupLevel.bonusPercent / 100));
  }
);

it('녹음과 실패한 무대에는 공연 점수를 주지 않는다', () => {
  const s = newTestGame(7);
  s.day = 85;
  recordTaskPerformance(s, R, 'act_prep_record', 'great');
  recordTaskPerformance(s, R, 'act_live', 'fail');
  expect(s.groupLevel?.pending ?? 0).toBe(0);
});

it('2주년 공연 당일 필요한 마지막 1점으로 공연장이 달라진다', () => {
  const s = newTestGame(7);
  s.company.debutDay = 83;
  const c = R.groupLevel;
  s.day = 83 + R.idol.monthDays * c.months;
  const needed = c.thresholds[c.thresholds.length - 1]! - c.totalTurns * c.base;
  s.groupLevel = {turns:c.totalTurns, bonus:needed-1, pending:0, closed:s.day-1};
  expect(concert(s,R)?.venue).toBe('small');
  s.groupLevel.bonus++;
  expect(concert(s,R)?.venue).toBe('large');
});
