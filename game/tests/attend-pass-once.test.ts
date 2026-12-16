// 출석과 패스 일일분은 같은 실제 날짜에 두 번 지급하지 않는다(UX 인계 02-shell P1). 게임 속 주차가 넘어가도 실제 날짜가 같으면 그대로.
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/config';
import { attendancePreview, buyPass, checkIn, claimPass, dailyDue, newWallet } from '../src/core/wallet';
import { pendingReward } from '../src/ui/wallet-store';

const W = RULES.wallet;
const DAY = '2026-12-16';

describe('출석 · 패스 일일분 중복 지급 방지', () => {
  for (const tier of ['silver', 'gold'] as const) {
    it(`${tier}: 출석으로 받은 날 상점에서 다시 받아도 일일분은 한 번`, () => {
      const w = newWallet();
      buyPass(w, DAY, W, tier);
      const before = w.chatFree;
      const total = attendancePreview(w, DAY, W).total;
      const check = checkIn(w, DAY, W);
      expect(check.ok).toBe(true);
      const daily = claimPass(w, DAY, W);
      expect(daily).toBeGreaterThan(0);
      expect(w.chatFree - before).toBe(total); // 미리 보여 준 합계와 실제 지급이 같다
      const after = w.chatFree;
      expect(claimPass(w, DAY, W)).toBe(0);            // 상점 「오늘 대화권 받기」 다시
      expect(checkIn(w, DAY, W)).toEqual({ ok: false, why: 'already' });
      expect(claimPass(w, DAY, W)).toBe(0);
      expect(dailyDue(w, DAY, W)).toBe(0);
      expect(w.chatFree).toBe(after);
      expect(pendingReward(w, DAY)).toBe(0);
    });
    it(`${tier}: 상점에서 일일분을 먼저 받은 날 출석은 출석분만`, () => {
      const w = newWallet();
      buyPass(w, DAY, W, tier);
      const first = claimPass(w, DAY, W);
      const mid = w.chatFree;
      const preview = attendancePreview(w, DAY, W);
      expect(preview.daily).toBe(0);
      expect(pendingReward(w, DAY)).toBe(preview.base + preview.bonus);
      const check = checkIn(w, DAY, W);
      expect(check.ok).toBe(true);
      expect(claimPass(w, DAY, W)).toBe(0);
      expect(w.chatFree - mid).toBe(preview.base + preview.bonus);
      expect(first).toBeGreaterThan(0);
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
});
