import { describe, expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { feedOpen } from '../src/core/feed';
import { menuItems } from '../src/ui/shell-nav';

describe('전체 메뉴 · 잠금(UX 인계 02-shell)', () => {
  it('메뉴는 주간표 · 저장 · 팀 기록 · 앞에 설 멤버 · PULSE, 이 순서', () => {
    expect(menuItems(newTestGame()).map((m) => m.id)).toEqual(['weekly', 'save', 'record', 'front', 'pulse']);
  });
  it('BUZZ는 소셜이 닫혀 있으면 잠김', () => {
    const s = newTestGame();
    const locked = !feedOpen(s, R);
    if (locked) expect(menuItems(s).find((m) => m.id === 'pulse')!.locked).toBe(true);
  });
});
