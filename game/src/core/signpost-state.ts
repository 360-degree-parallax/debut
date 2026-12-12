// DEC-131 목표 미리 알기: 가벼운 값 읽기(가져오는 것이 적어 어디서든 불러도 고리가 안 생김). 밤 처리 · 카드 · 장면은 signpost.ts.
// 예보 줄(인기가 기준에 닿을까) · 대표 / 멤버 알림 · 모의 평가 · 큰 예산 저금 막대 · 튜토리얼 홍보 일. 새 저장(opening.flow 'fixed4')만.
// 보이는 값(인기 · 남은 날 · 잔고 · 고정비)만 읽는다. 숨김 값(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐 · 성공 % · 대표 성향 · 신임)은 안 읽음.
import signpostJson from '../../data/signpost.json';
import type { Rules } from './config';
import type { GameState, SignpostState } from './model';
import { isFixed4, stageNeed } from './opening';

export interface SignpostRulesValue {
  forecast: { windowDays: number; minSpanDays: number; upRatio: number; tightRatio: number };
  ceoDown: { days: number; cooldown: number };
  boredOut: { every: number };
  mock: { daysBefore: number; popTask: string; popApproach: string; skillTask: string; skillApproach: string; cardDays: number };
  saving: { bigLevel: 'big'; fixedMonths: number };
  tutPromo: { days: number[]; task: string; approach: string; tasks: string[]; cardDays: number };
}
export type SignpostRules = SignpostRulesValue;

export type Bucket = 'up' | 'tight' | 'down';
export const SIGNPOST_TEXT = signpostJson as unknown as {
  forecast: { up: string; tight: string; down: string; hint: string; label: string };
  ceo: { down: string[]; big: string[]; barFull: string[] };
  boredOut: string[];
  mock: { row: string; who: string; open: string[]; pass: string; short: string; criteria: { avg: string; pop: string }; close: string; card: { pop: { title: string; reason: string }; skill: { title: string; reason: string } } };
  saving: { lockReason: string };
  promo: { nudge: string; gate: string; card: { title: string; reason: string } };
};

/** 새 저장(opening.flow 'fixed4')만. 옛 저장 · 빠른 시작은 늘 꺼짐. */
export const signpostOn = (st: GameState): boolean => isFixed4(st);
export function ensureSignpost(st: GameState): SignpostState {
  return (st.signpost ??= { pop: [], down: 0, mock: {} });
}

/** 인기 목표가 있는 때(데뷔 평가가 목표 · 아직 안 끝남)의 평가 날 · 기준. 없으면 null. 보이는 값만. */
export function popGoal(st: GameState, R: Rules, day = st.day): { evalDay: number; target: number; pop: number; left: number; cycle: number } | null {
  const o = st.opening;
  if (!signpostOn(st) || !o || o.stage !== 'play' || st.checkpoint.done) return null;
  const C = R.opening.checkpoints;
  const def = C[Math.min(o.step, C.length - 1)];
  if (!def?.debut) return null;
  const sn = stageNeed(st, R);
  if (!sn) return null;
  return { evalDay: st.checkpoint.day, target: sn.target, pop: sn.value, left: st.checkpoint.day - day, cycle: o.extensions };
}

/** 지난 windowDays 안의 하루 평균 인기 증가(없으면 null: 기록이 minSpanDays보다 짧음). 어제까지의 기록과 지금 값을 비교. */
export function popRate(st: GameState, R: Rules, day = st.day): number | null {
  const F = R.signpost.forecast;
  const hist = st.signpost?.pop ?? [];
  const from = hist.find((h) => h.d >= day - F.windowDays);
  if (!from) return null;
  const span = day - from.d;
  if (span < F.minSpanDays) return null;
  return (st.group.popularity - from.v) / span;
}

/**
 * 예보: 최근 7일 인기 증가 속도 × 평가까지 남은 날이 모자란 인기(기준 − 지금)를 채우나 → 세 칸(숫자 · 확률 없음).
 * up 닿을 듯 · tight 빠듯함 · down 이대로면 못 닿음. 인기 목표가 없거나 기록이 짧으면 null.
 */
export function forecastBucket(st: GameState, R: Rules, day = st.day): Bucket | null {
  const g = popGoal(st, R, day);
  if (!g) return null;
  const gap = g.target - g.pop;
  if (gap <= 0) return 'up';
  const rate = popRate(st, R, day);
  if (rate === null) return null;
  if (g.left <= 0) return 'down';
  const ratio = (Math.max(0, rate) * g.left) / gap;
  const F = R.signpost.forecast;
  return ratio >= F.upRatio ? 'up' : ratio >= F.tightRatio ? 'tight' : 'down';
}

/** 대표가 「다음엔 크게」를 말한 뒤 · 크게가 결재되기 전(홈 막대는 없음 — 사용자 결정, 막대는 주간 스튜디오 화면 쪽). 목표 금액 계산은 budget.ts savingTarget. */
export const savingActive = (st: GameState): boolean => signpostOn(st) && !!st.signpost?.bigTold && !st.signpost.bigDone;
