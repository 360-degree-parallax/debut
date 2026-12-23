import { describe, expect, it } from 'vitest';
import { heardLine, levelUpDue, markLevelSeen } from '../src/core/desk';
import { levelView } from '../src/core/group-level';
import { serialize } from '../src/core/save';
import { newStoryGame, R } from '../src/game';
import desk from '../data/desk.json';

describe('DEC-223 기본 화면', () => {
  it('들은 말: 그 멤버가 LINK에서 실제로 한 말만, 가장 최근 것 · 없으면 null', () => {
    const s = newStoryGame(5);
    s.day = 3; s.minute = 600;
    s.chat ??= { threads: [] } as never;
    s.chat!.threads = [{ id: 'T01', lines: [
      { from: 'T01', text: '커피 마셨어요', at: 100 },
      { from: 'T01', text: '커피 또 생각나요', at: 200 },
      { from: 'T02', text: '커피 좋죠', at: 300 },
      { from: 'T01', text: '내일 커피 마셔요', at: 99999999 },
    ] }] as never;
    expect(heardLine(s, R, 'T01', ['커피'])).toBe('커피 또 생각나요');
    expect(heardLine(s, R, 'T01', ['모자'])).toBeNull();
    expect(heardLine(s, R, 'T03', ['커피'])).toBeNull();
  });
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
