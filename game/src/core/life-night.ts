// DEC-093 묶음의 밤 정산과 화면 대기열. day.ts endDay가 활동 밤(activityNight) 바로 뒤에 부름(공백기 주간도 같은 길).
import type { Rules } from './config';
import { annualNight, pendingAnnual, type AnnualScene } from './annual';
import { exitNight } from './exit';
import { alumniNight } from './alumni-night';
import { pressNight } from './press';
import type { GameState } from './model';

export function lifeNight(st: GameState, R: Rules): void {
  if (!st.members.length) return;
  if (st.opening && (st.opening.stage === 'prologue' || st.opening.stage === 'select')) return;
  exitNight(st, R);
  pressNight(st, R);
  annualNight(st, R);
  alumniNight(st, R); // 떠난 멤버 근황(DEC-098)
}

/** 화면이 띄울 장면 하나: 「할 얘기 있어요」가 먼저, 그다음 연례 행사. */
export function pendingLife(st: GameState): { kind: 'exit' } | AnnualScene | null {
  if (st.life?.exit) return { kind: 'exit' };
  return pendingAnnual(st);
}
