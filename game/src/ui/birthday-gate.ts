// 하루를 마치기 전에 생일 장면(DEC-232)을 먼저 보여 줌. 장면이 끝나면 미뤄 둔 마치기를 이어 감.
// 장면 상태는 저장에 있고(bonds.party), 이어 갈 일만 여기 둠: 다시 연 판에서는 「하루 마치기」를 한 번 더 누름.
import { birthdayDue, openBirthday } from '../core/birthday';
import type { GameState } from '../core/model';
import { R } from '../game';

let after: (() => void) | null = null;
export function holdForBirthday(s: GameState, run: (f: (x: GameState) => void) => void, resume: () => void): boolean {
  const kind = birthdayDue(s, R);
  if (!kind) return false;
  after = resume;
  run((x) => { openBirthday(x, R, kind); });
  return true;
}
export function resumeDay(): void {
  const f = after;
  after = null;
  f?.();
}
