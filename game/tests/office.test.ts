import { describe, expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { memberCards, moneyView } from '../src/ui/notebook-view';

describe('OFFICE 관리', () => {
  it('현재 멤버 순서와 실제 잔고를 읽고 게임을 변경하지 않는다', () => {
    const s = newTestGame();
    s.company.balance = 123456;
    const before = JSON.stringify(s);
    expect(memberCards(s, R).map(m => m.id)).toEqual(s.members.map(m => m.id));
    expect(moneyView(s).balance).toBe(123456);
    expect(JSON.stringify(s)).toBe(before);
  });
});
