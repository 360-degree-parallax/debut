// 14 매니저 커리어: 자리(매니저 → 선임 → 실장) · 월급 · 영향력. 화면 · 브라우저 API 없음.
// 숨김 값 규칙: 회사 신임 숫자는 구간 번호로만 읽고, 판정 함수는 단계(결과)만 돌려준다. 성공 확률 · 영향력 점수는 밖으로 내지 않음.
// 기존 흐름에서 부르지 않는다(화면이 붙을 때 부름). 실장 자리는 con-05-manager-company §15-4 체급 3(중견)부터. 숫자는 rules.json managerCareer(가안).
import { note } from './story-mark';
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { skillLevel } from './manager';
import type { GameState } from './model';

const C = rules.managerCareer;
export type Rank = 'manager' | 'senior' | 'chief';
export interface CareerEntry { day: number; kind: 'start' | 'promote' | 'raise'; rank: Rank; salary: number }
/** 월말 승진 자격 확인 기록. 있어야 승진 · 연봉 협상이 열림. */
export interface CareerReview { month: number; to: Rank; promoted: boolean; negotiated: boolean }
/** 업무 맡기기(⑦ delegated · 위임 한도 authority)는 2026-12-17 삭제 — 매니저 기력 폐지로 효과가 없어짐. 옛 저장의 값은 save.ts 16 → 17에서 버림. */
export interface CareerState { rank: Rank; salary: number; influence: number; history: CareerEntry[]; review?: CareerReview }
const RANKS = C.ranks.value as Rank[];

export function ensureCareer(s: GameState): CareerState {
  if (!s.career) {
    const salary = C.salary.value.manager;
    s.career = { rank: 'manager', salary, influence: 0, history: [{ day: 0, kind: 'start', rank: 'manager', salary }] };
  }
  return s.career;
}

const tierIndex = (s: GameState, R: Rules) => Math.max(0, R.company.tiers.indexOf(s.company.tier));
/** 회사 신임 구간 0(위험) ~ 4(아주 만족). 숫자는 밖으로 내지 않음. */
export const trustBand = (s: GameState): number => C.trustEdges.value.filter((e) => s.company.trust >= e).length;
const sinceDay = (c: CareerState) => c.history.filter((h) => h.kind !== 'raise').at(-1)?.day ?? 0;
/** 지금 자리에서 근속 달. */
export const tenureMonths = (s: GameState, R: Rules = RULES): number => Math.max(0, Math.floor((s.day + 1 - sinceDay(ensureCareer(s))) / R.idol.monthDays));
const winsOf = (s: GameState) => s.activity?.stats.wins ?? 0;
const prizesOf = (s: GameState) => s.activity?.awards.filter((a) => a.prize || a.prizes?.length).length ?? 0;

export interface PromotionCheck { to: Rank | null; ok: boolean; missing: ('tier' | 'months' | 'performance' | 'trust')[] }
/** 다음 자리 시험 조건: 체급 · 근속 · 성과(1위 횟수 또는 시상 한 번) · 신임 구간. */
export function promotionCheck(s: GameState, R: Rules = RULES): PromotionCheck {
  const c = ensureCareer(s);
  const to = RANKS[RANKS.indexOf(c.rank) + 1];
  if (!to) return { to: null, ok: false, missing: [] };
  const need = C.promotion.value[to as 'senior' | 'chief'];
  const missing: PromotionCheck['missing'] = [];
  if (tierIndex(s, R) < need.minTier) missing.push('tier');
  if (tenureMonths(s, R) < need.months) missing.push('months');
  if (winsOf(s) < need.wins && prizesOf(s) < 1) missing.push('performance');
  if (trustBand(s) < need.trustBand) missing.push('trust');
  return { to, ok: !missing.length, missing };
}

/**
 * 월말 승진 자격 확인(월말 정산 훅에서 한 번). 같은 달에 두 번 불러도 처음 결과 그대로. 자격이 있으면 review를 남겨 승진 · 연봉 협상을 열고, 없으면 닫음.
 * 자동 승진 없음(promote를 따로 불러야 함). month 기본 = 지금 날이 속한 달(1부터).
 */
export function monthEndReview(s: GameState, R: Rules = RULES, month = Math.floor(s.day / R.idol.monthDays) + 1): PromotionCheck {
  const c = ensureCareer(s);
  const chk = promotionCheck(s, R);
  if (c.review?.month === month) return { to: c.review.to, ok: true, missing: [] };
  if (chk.ok && chk.to) c.review = { month, to: chk.to, promoted: false, negotiated: false };
  else delete c.review;
  return chk;
}

/** 승진: 월말 확인으로 자격이 열렸고 지금도 조건이 맞을 때만. */
export function promote(s: GameState, R: Rules = RULES): boolean {
  const c = ensureCareer(s);
  const chk = promotionCheck(s, R);
  if (!c.review || c.review.promoted || !chk.ok || !chk.to || chk.to !== c.review.to) return false;
  c.rank = chk.to;
  c.salary = Math.max(c.salary, C.salary.value[chk.to]);
  c.history.push({ day: s.day, kind: 'promote', rank: chk.to, salary: c.salary });
  c.review.promoted = true;
  note(s, R, 'CAREER/promotion', 'yes', chk.to); note(s, R, 'CAREER/promotion');
  return true;
}

/** 연봉 협상이 열려 있는지: 월말 승진 자격 확인 뒤, 이번 확인에서 아직 협상 안 했을 때만. */
export const canNegotiate = (s: GameState): boolean => !!s.career?.review && !s.career.review.negotiated;

function influenceScore(s: GameState, R: Rules): number {
  const W = C.influence.value;
  const v = trustBand(s) * W.trustBand + winsOf(s) * W.wins + prizesOf(s) * W.prizes + tenureMonths(s, R) * W.months + skillLevel(s, 'negotiate', R) * W.negotiate;
  return Math.max(0, Math.min(W.max, v));
}
/** 영향력 구간 0~3(숫자는 안 냄). */
export const influenceBand = (s: GameState, R: Rules = RULES): number => C.influenceEdges.value.filter((e) => influenceScore(s, R) >= e).length;
/** 저장 칸의 영향력을 지금 값으로 맞춤(내부 값, 화면에 내지 않음). */
export function refreshInfluence(s: GameState, R: Rules = RULES): void { ensureCareer(s).influence = Math.round(influenceScore(s, R)); }

export type NegotiationStage = 'accepted' | 'partial' | 'refused' | 'offended' | 'closed';
/** 월급을 askPercent(%) 올려 달라는 요구 → 결과 단계만. */
export function negotiate(s: GameState, askPercent: number, R: Rules = RULES): NegotiationStage {
  if (!Number.isInteger(askPercent) || askPercent < 0 || !canNegotiate(s)) return 'closed';
  const N = C.negotiation.value;
  const allowed = influenceScore(s, R) * N.percentPerInfluence;
  if (askPercent > N.offendedPercent) return 'offended';
  if (askPercent <= allowed) return 'accepted';
  return askPercent <= allowed * N.partialFactor ? 'partial' : 'refused';
}
/** 협상 결과를 월급에 반영(받아들임 = 요구대로, 일부 = 허용 폭만큼). 바뀐 단계를 돌려줌. */
export function raiseSalary(s: GameState, askPercent: number, R: Rules = RULES): NegotiationStage {
  const stage = negotiate(s, askPercent, R);
  const c = ensureCareer(s);
  if (stage === 'closed') return stage;
  c.review!.negotiated = true; // 확인 한 번에 협상 한 번(결과가 거절 · 불쾌여도 소진)
  note(s, R, 'CAREER/pay', String(askPercent), 'ask'); note(s, R, 'CAREER/pay');
  const pct = stage === 'accepted' ? askPercent : stage === 'partial' ? Math.floor(influenceScore(s, R) * C.negotiation.value.percentPerInfluence) : 0;
  if (pct > 0) { c.salary = Math.round(c.salary * (1 + pct / 100)); c.history.push({ day: s.day, kind: 'raise', rank: c.rank, salary: c.salary }); }
  return stage;
}
