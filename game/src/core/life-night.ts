// DEC-093 묶음의 밤 정산과 화면 대기열. day.ts endDay가 활동 밤(activityNight) 바로 뒤에 부름(공백기 주간도 같은 길).
import type { Rules } from './config';
import { annualNight, pendingAnnual, type AnnualScene } from './annual';
import { exitNight } from './exit';
import { alumniNight } from './alumni-night';
import { pressNight } from './press';
import { bondNight, pendingBond, type BondPending } from './bond-scenes';
import { pendingSeen, type SeenNight } from './seen';
import type { GameState } from './model';

export function lifeNight(st: GameState, R: Rules): void {
  if (!st.members.length) return;
  if (st.opening && (st.opening.stage === 'prologue' || st.opening.stage === 'select')) return;
  exitNight(st, R);
  pressNight(st, R);
  annualNight(st, R);
  alumniNight(st, R); // 떠난 멤버 근황(DEC-098)
  bondNight(st, R); // 관계 장면 B01~B18(원화 25장)
}

/** 화면이 띄울 장면 하나: 「할 얘기 있어요」가 먼저, 그다음 오늘 직접 본 장면(DEC-341), 연례 행사, 그다음 관계 장면. */
export function pendingLife(st: GameState): { kind: 'exit' } | AnnualScene | ({ kind: 'bond' } & BondPending) | ({ kind: 'seen' } & SeenNight) | null {
  if (st.life?.exit) return { kind: 'exit' };
  const seen = pendingSeen(st); // 그날 밤에만
  if (seen) return { kind: 'seen', ...seen };
  const bond = pendingBond(st);
  return pendingAnnual(st) ?? (bond ? { kind: 'bond', ...bond } : null);
}
