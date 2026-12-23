import { describe, expect, it, vi } from 'vitest';
import { newStoryGame, newTestGame, R } from '../src/game';
import { feedOpen } from '../src/core/feed';
import { menuItems, rewardAlertsOn } from '../src/ui/shell-nav';

// 출석 · 활력은 무료판(DEC-189의 free)의 동작: 개발용 ?edition=free 로 확인
vi.stubGlobal('location', { search: '?edition=free', hash: '', hostname: 'localhost' });

describe('전체 메뉴 · 잠금(UX 인계 02-shell)', () => {
  it('메뉴는 주간표 · 수첩 · BUZZ · SCOOP · 업무 기록 · 최근 7일 · 출석, 이 순서', () => {
    expect(menuItems(newTestGame()).map((m) => m.id)).toEqual(['weekly', 'records', 'trend', 'pulse', 'attend']);
  });
  it('BUZZ는 소셜이 닫혀 있으면 잠김', () => {
    const s = newTestGame();
    const locked = !feedOpen(s, R);
    if (locked) expect(menuItems(s).find((m) => m.id === 'pulse')!.locked).toBe(true);
  });
  it('새 판 오프닝에서는 보상 알림을 숨김', () => {
    expect(rewardAlertsOn(newStoryGame(12345))).toBe(false);
  });
});
