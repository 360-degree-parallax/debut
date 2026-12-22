// 출석 도장(활력)과 패스 일일 대화권은 서로 묶이지 않는다(DEC-187). 같은 실제 날짜에 각각 한 번만.
import { describe, expect, it, vi } from 'vitest';
import { RULES } from '../src/core/config';
import { attendancePreview, buyPass, checkIn, claimPass, dailyDue, newWallet } from '../src/core/wallet';
import { attendBadge, pendingVigor } from '../src/ui/wallet-store';

// 출석 · 활력은 무료판(DEC-189의 free)의 동작: 개발용 ?edition=free 로 확인
vi.stubGlobal('location', { search: '?edition=free', hash: '', hostname: 'localhost' });

const W = RULES.wallet;
const DAY = '2026-12-16';

describe('출석 도장 · 패스 일일분 따로 지급', () => {
  for (const tier of ['silver', 'gold'] as const) {
    it(`${tier}: 출석을 해도 패스 대화권을 대신 받지 않고, 상점에서 한 번만 받는다`, () => {
      const w = newWallet();
      buyPass(w, DAY, W, tier);
      const before = w.chatFree;
      expect(checkIn(w, DAY, W).ok).toBe(true);
      expect(w.chatFree).toBe(before);
      const daily = dailyDue(w, DAY, W);
      expect(daily).toBeGreaterThan(0);
      expect(claimPass(w, DAY, W)).toBe(daily);
      expect(claimPass(w, DAY, W)).toBe(0);
      expect(checkIn(w, DAY, W)).toEqual({ ok: false, why: 'already' });
      expect(dailyDue(w, DAY, W)).toBe(0);
      expect(w.chatFree).toBe(before + daily);
    });
    it(`${tier}: 상점에서 일일분을 먼저 받아도 출석 도장은 그대로 받는다`, () => {
      const w = newWallet();
      buyPass(w, DAY, W, tier);
      claimPass(w, DAY, W);
      const preview = attendancePreview(w, DAY, W);
      expect(preview.vigor).toBe(1);
      expect(pendingVigor(w, DAY)).toBe(1);
      expect(checkIn(w, DAY, W)).toEqual({ ok: true, reward: { stamp: 1, vigor: 1 } });
      expect(pendingVigor(w, DAY)).toBe(0);
    });
    it(`${tier}: 같은 날 패스를 연장해도 일일분은 다시 나오지 않고, 다음 날에는 다시 받는다`, () => {
      const w = newWallet();
      buyPass(w, DAY, W, tier);
      claimPass(w, DAY, W);
      buyPass(w, DAY, W, tier); // 연장
      expect(dailyDue(w, DAY, W)).toBe(0);
      expect(claimPass(w, DAY, W)).toBe(0);
      expect(dailyDue(w, '2026-12-17', W)).toBeGreaterThan(0);
    });
  }
  it('메뉴 점: 도장이나 패스 일일분 중 받을 것이 하나라도 있으면', () => {
    vi.stubGlobal('location', { search: '?edition=free', hash: '', hostname: 'localhost' });
    const w = newWallet();
    expect(attendBadge(w)).toEqual({ kind: 'dot' });
    checkIn(w, new Date().toLocaleDateString('sv'), W);
    expect(attendBadge(w)).toBeNull();
    vi.unstubAllGlobals();
  });
});
