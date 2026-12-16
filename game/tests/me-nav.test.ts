import { describe, expect, it } from 'vitest';
import { requestMePage, takeMeRequest } from '../src/ui/me-nav';

describe('출석 · 상점 요청 신호(DEC-148 ③ → 02-shell)', () => {
  it('요청은 한 번만 꺼내진다', () => {
    requestMePage('shop');
    expect(takeMeRequest()).toBe('shop');
    expect(takeMeRequest()).toBe(null);
  });
});
