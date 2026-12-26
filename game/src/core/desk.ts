// DEC-223 기본 화면에 필요한 읽기 · 작은 기록. 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import { levelView } from './group-level';
import type { GameState } from './model';

/** 그룹 레벨이 오른 날, 아직 축하 화면을 안 봤는지. */
export function levelUpDue(s: GameState, R: Rules): boolean {
  const v = levelView(s, R);
  return v.raised && !v.graduation && (s.groupLevel?.celebrated ?? 0) < v.level;
}
export function markLevelSeen(s: GameState, R: Rules): void {
  if (s.groupLevel) s.groupLevel.celebrated = levelView(s, R).level;
}
