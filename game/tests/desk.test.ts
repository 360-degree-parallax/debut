import { describe, expect, it } from 'vitest';
import { levelUpDue, markLevelSeen } from '../src/core/desk';
import { levelView } from '../src/core/group-level';
import { serialize } from '../src/core/save';
import { newStoryGame, R } from '../src/game';
import desk from '../data/desk.json';

describe('DEC-223 기본 화면', () => {
  it('그룹 레벨 축하는 오른 날 한 번만', () => {
    const s = newStoryGame(5);
    expect(levelUpDue(s, R)).toBe(false);
    s.day = 40;
    s.groupLevel = { turns: 40, bonus: 600, pending: 0, closed: 39, raisedDay: 40 };
    expect(levelView(s, R).level).toBeGreaterThan(1);
    expect(levelUpDue(s, R)).toBe(true);
    markLevelSeen(s, R);
    expect(levelUpDue(s, R)).toBe(false);
    expect(serialize(s)).toContain('celebrated');
    s.day = 41; s.groupLevel.celebrated = 0;
    expect(levelUpDue(s, R)).toBe(false); // 오른 날이 아니면 안 띄움
  });
  it('새 화면 글에 자리글 표시가 없고 codex 표시가 있음', () => {
    const t = JSON.stringify(desk);
    expect(t).not.toContain('(자리글)');
    expect(t).toContain('codex');
  });
});
