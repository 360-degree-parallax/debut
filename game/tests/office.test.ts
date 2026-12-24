import { describe, expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { memberCards, moneyView } from '../src/ui/notebook-view';
import { requestMePage, takeMeRequest } from '../src/ui/me-nav';

describe('OFFICE 관리와 SHOP 진입', () => {
  it('현재 멤버 순서와 실제 잔고를 읽고 게임을 변경하지 않는다', () => {
    const s = newTestGame();
    s.company.balance = 123456;
    const before = JSON.stringify(s);
    expect(memberCards(s, R).map(m => m.id)).toEqual(s.members.map(m => m.id));
    expect(moneyView(s).balance).toBe(123456);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('SHOP · 대화권 진입 요청을 한 번씩만 소비한다', () => {
    for (const page of ['shop', 'tickets'] as const) {
      requestMePage(page);
      expect(takeMeRequest()).toBe(page);
      expect(takeMeRequest()).toBeNull();
    }
  });
});
