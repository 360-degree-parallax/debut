// U7 관계 지도의 「이번 주 변화」 기준(DEC-150): 주 시작 때의 공개 값만 보관한다. 화면 · 브라우저 API 없음.
// 보관: 매니저↔멤버 호감도 · 신뢰도 · 경계심(공개 값, DEC-138)과 단계 이름. 콤비 · 크랙 · 충성 같은 숨김 값은 담지 않는다.
import relmap from '../../data/relmap.json';
import { weekStartOf, calOf } from './calendar';
import type { Rules } from './config';
import type { GameState } from './model';
import { mgrType, pairType } from './relations';

export interface RelSnap {
  /** 이 보관본이 가리키는 주의 첫날(날짜 번호) */
  day: number;
  /** 멤버 id → 공개 세 값(반올림) + 단계 이름(분류 전이면 null) */
  mgr: Record<string, { chemi: number; rapport: number; guard: number; stage: string | null }>;
  /** 쌍 키 → 단계 이름(분류 전이면 null) */
  pairs: Record<string, string | null>;
}

const ARROW = relmap.arrow as { min: number };
const STAGES = relmap.stages as unknown as { mgr: Record<string, { rank: number }>; pair: Record<string, { rank: number }>; none: { rank: number } };

export type Arrow = 'up' | 'down' | null;

/** 지금 공개 값을 담은 보관본(주 시작 날짜 day). */
export function takeRelSnap(st: GameState, R: Rules, day: number): RelSnap {
  const mgr: RelSnap['mgr'] = {};
  for (const [id, r] of Object.entries(st.rel.mgr)) mgr[id] = { chemi: Math.round(r.chemi), rapport: Math.round(r.rapport), guard: Math.round(r.guard), stage: r.high ? mgrType(r) : null };
  const pairs: RelSnap['pairs'] = {};
  for (const [k, r] of Object.entries(st.rel.pairs)) pairs[k] = r.high ? pairType(r, st, R) : null;
  return { day, mgr, pairs };
}

/** 주가 바뀌었거나 보관본이 없으면 지금 값으로 새로 담는다(하루가 넘어간 뒤 부름). 같은 주에는 그대로 둠(멱등). */
export function rollRelSnap(st: GameState, R: Rules, F: { calendar: Parameters<typeof calOf>[1]['calendar'] }): void {
  const wk = weekStartOf(st.day, calOf(st, F));
  if (!st.relSnap || st.relSnap.day !== wk) st.relSnap = takeRelSnap(st, R, wk);
}

/** 매니저 선 점수: (신뢰도 + 호감도 − 경계심) / 2. 세 값 모두 공개 값. */
export const mgrScore = (v: { chemi: number; rapport: number; guard: number }): number => (v.rapport + v.chemi - v.guard) / 2;

/** 매니저 선 화살표: 점수가 주 시작보다 min 이상 오르면 up, 내리면 down. 기준 전이면 null. */
export function mgrArrow(before: { chemi: number; rapport: number; guard: number } | undefined, now: { chemi: number; rapport: number; guard: number } | undefined): Arrow {
  if (!before || !now) return null;
  const d = mgrScore(now) - mgrScore(before);
  return d >= ARROW.min ? 'up' : d <= -ARROW.min ? 'down' : null;
}

const pairRank = (label: string | null | undefined): number => (label ? STAGES.pair[label]?.rank ?? STAGES.none.rank : STAGES.none.rank);
/** 멤버 조합 선 화살표: 단계 순서가 올랐으면 up, 내렸으면 down. 기준 전(보관본에 쌍이 없음)이면 null. */
export function pairArrow(snap: RelSnap | null | undefined, key: string, now: string | null): Arrow {
  if (!snap || !(key in snap.pairs)) return null;
  const d = pairRank(now) - pairRank(snap.pairs[key]);
  return d > 0 ? 'up' : d < 0 ? 'down' : null;
}
