import { describe, expect, it } from 'vitest';
import { attendPopAllowed, attendPopShown, markAttendPop, requestMePage, takeMeRequest } from '../src/ui/me-nav';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe('출석 팝업 하루 한 번 · 요청 신호(DEC-148 ③)', () => {
  it('같은 날은 한 번, 다음 날은 다시', () => {
    const s = mem();
    expect(attendPopShown('2026-12-13', s)).toBe(false);
    markAttendPop('2026-12-13', s);
    expect(attendPopShown('2026-12-13', s)).toBe(true);
    expect(attendPopShown('2026-12-14', s)).toBe(false);
  });
  it('저장소가 없어도 죽지 않음', () => {
    expect(attendPopShown('2026-12-13', null)).toBe(false);
    expect(() => markAttendPop('2026-12-13', null)).not.toThrow();
  });
  it('webdriver에서는 ?attendpop 있을 때만', () => {
    expect(attendPopAllowed(false, '')).toBe(true);
    expect(attendPopAllowed(true, '?dev')).toBe(false);
    expect(attendPopAllowed(true, '?dev&attendpop')).toBe(true);
  });
  it('요청은 한 번만 꺼내진다', () => {
    requestMePage('shop');
    expect(takeMeRequest()).toBe('shop');
    expect(takeMeRequest()).toBe(null);
  });
});
