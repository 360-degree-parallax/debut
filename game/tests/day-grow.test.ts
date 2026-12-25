// DEC-272: 밤에 켜지는 칸은 오늘 결과에 적힌 실력만 읽는다.
import { describe, expect, it } from 'vitest';
import { newTestGame } from '../src/game';
import { SKILL_LABEL } from '../src/core/labels';
import { growToday } from '../src/ui/day-grow';

describe('growToday', () => {
  it('오늘 자란 실력만, 큰 것부터. 지어낸 값 없음', () => {
    const s = newTestGame(8, ['T01', 'T02']);
    const m = s.members[0]!;
    expect(growToday(s).size).toBe(0);
    const card = (day: number, changes: { label: string; by: number }[]) => s.results.push({ day, changes } as never);
    card(s.day, [{ label: `${m.name} ${SKILL_LABEL.vocal}`, by: 3 }, { label: `${m.name} ${SKILL_LABEL.dance}`, by: 9 }, { label: `${m.name} 체력`, by: 5 }, { label: `${s.members[1]!.name} ${SKILL_LABEL.vocal}`, by: -2 }]);
    card(s.day - 1, [{ label: `${m.name} ${SKILL_LABEL.rap}`, by: 7 }]);
    const g = growToday(s);
    expect([...g.keys()]).toEqual([m.id]);
    expect(g.get(m.id)!.map((x) => [x.skill, x.value])).toEqual([['dance', 9], ['vocal', 3]]);
    for (const x of g.get(m.id)!) { expect(x.from).toBeGreaterThanOrEqual(0); expect(x.to).toBeGreaterThanOrEqual(x.from); }
  });
});
