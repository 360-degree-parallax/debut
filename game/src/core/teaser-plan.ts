// 컴백 티저 일정(09, 09-handoff/engine-backlog-20261216.md). 화면 · 브라우저 API 없음. 순수 함수 + 선택 칸 GameState.teasers.
// 기존 feedTeaser(콘셉트 정할 때 티저 1개)는 그대로. proposeShift 결과는 부르는 쪽이 shiftTeasers로 넘김(여기서 자동으로 부르지 않음).
import type { Rules } from './config';
import type { GameState } from './model';

export type TeaserStep = 'concept_photo' | 'tracklist' | 'teaser' | 'mv';
export interface TeaserRules {
  order: TeaserStep[];
  daysBefore: Record<TeaserStep, number>;
  gapIdeal: number;
  gapBuzzMax: number;
}
export interface TeaserItem { step: TeaserStep; day: number; published: boolean; publishedDay?: number }
export interface TeaserPlan { comeback: number; items: TeaserItem[] }

export const ensureTeasers = (s: GameState): Record<string, TeaserPlan> => (s.teasers ??= {});
const TR = (R: Rules) => R.teasers;

/** 일정 검사. 오류 코드: 'order' · 'sameDay' · 'afterComeback' · 'steps'. */
export function checkTeaserPlan(plan: TeaserPlan, R: Rules): string[] {
  const order = TR(R).order;
  const errs: string[] = [];
  if (plan.items.length !== order.length || plan.items.some((it, i) => it.step !== order[i])) return ['steps'];
  for (let i = 1; i < plan.items.length; i++) {
    const a = plan.items[i - 1]!.day, b = plan.items[i]!.day;
    if (a === b && !errs.includes('sameDay')) errs.push('sameDay');
    if (b < a && !errs.includes('order')) errs.push('order');
  }
  if (plan.items.some((it) => it.day > plan.comeback)) errs.push('afterComeback');
  return errs;
}

/** 기본 일정(컴백 날 기준 며칠 전). 오늘 이전은 오늘로 당기고, 순서 · 날 겹침은 하루씩 뒤로 밀어 맞춤. 자리가 없으면 null. 저장하지 않음. */
export function defaultTeaserItems(comeback: number, today: number, R: Rules): TeaserItem[] | null {
  const T = TR(R);
  const items: TeaserItem[] = [];
  let prev = today - 1;
  for (const step of T.order) {
    const day = Math.max(comeback - T.daysBefore[step], prev + 1);
    items.push({ step, day, published: false });
    prev = day;
  }
  return prev > comeback ? null : items;
}

/** 이 컴백의 티저 일정을 만든다(이미 있으면 그대로). 자리가 없으면 null. */
export function startTeaserPlan(s: GameState, comeback: number, R: Rules): TeaserPlan | null {
  const have = s.teasers?.[String(comeback)];
  if (have) return have;
  const items = defaultTeaserItems(comeback, s.day, R);
  if (!items) return null;
  const p: TeaserPlan = { comeback, items };
  ensureTeasers(s)[String(comeback)] = p;
  return p;
}

/** 아직 안 나간 단계 하나의 날을 바꿈. 오류 코드 또는 null(바뀐 일정이 규칙에 맞을 때만 적용). */
export function setTeaserDay(s: GameState, comeback: number, step: TeaserStep, day: number, R: Rules): string | null {
  const p = s.teasers?.[String(comeback)];
  const it = p?.items.find((x) => x.step === step);
  if (!p || !it) return 'none';
  if (it.published) return 'published';
  if (!Number.isInteger(day) || day < s.day) return 'past';
  const next: TeaserPlan = { ...p, items: p.items.map((x) => (x === it ? { ...x, day } : x)) };
  const errs = checkTeaserPlan(next, R);
  if (errs.length) return errs[0]!;
  it.day = day;
  return null;
}

/** 나갔다고 기록. 이미 나갔으면 false(한 번만). */
export function markPublished(s: GameState, comeback: number, step: TeaserStep, day: number): boolean {
  const it = s.teasers?.[String(comeback)]?.items.find((x) => x.step === step);
  if (!it || it.published) return false;
  it.published = true;
  it.publishedDay = day;
  return true;
}

/** day까지 나갔어야 하는데 아직 안 나간 단계(날짜 순). */
export function dueTeasers(s: GameState, day: number): { comeback: number; step: TeaserStep; day: number }[] {
  const out: { comeback: number; step: TeaserStep; day: number }[] = [];
  for (const p of Object.values(s.teasers ?? {})) for (const it of p.items) if (!it.published && it.day <= day) out.push({ comeback: p.comeback, step: it.step, day: it.day });
  return out.sort((a, b) => a.day - b.day || a.comeback - b.comeback);
}

/**
 * 컴백이 from → to로 바뀌었을 때(proposeShift 수락 뒤) 안 나간 단계만 같은 간격(to − from)으로 옮김. 나간 단계는 그대로.
 * 오늘 · 마지막으로 나간 날 이전으로는 못 가고, 겹치면 하루씩 밀거나 당겨 맞춤. 자리가 없으면 아무것도 바꾸지 않고 'noRoom'.
 */
export function shiftTeasers(s: GameState, from: number, to: number, R: Rules): string | null {
  const key = String(from);
  const p = s.teasers?.[key];
  if (!p) return null;
  const delta = to - from;
  const lastPub = p.items.reduce((a, it) => (it.published ? Math.max(a, it.day) : a), s.day - 1);
  const days: number[] = [];
  let prev = Math.max(lastPub, s.day - 1);
  for (const it of p.items) {
    if (it.published) { days.push(it.day); prev = Math.max(prev, it.day); continue; }
    const d = Math.max(it.day + delta, prev + 1);
    days.push(d);
    prev = d;
  }
  let ceil = to;
  for (let i = p.items.length - 1; i >= 0; i--) {
    if (p.items[i]!.published) { ceil = p.items[i]!.day - 1; continue; }
    if (days[i]! > ceil) days[i] = ceil;
    ceil = days[i]! - 1;
  }
  const next: TeaserPlan = { comeback: to, items: p.items.map((it, i) => (it.published ? { ...it } : { ...it, day: days[i]! })) };
  const bad = next.items.some((it, i) => !it.published && (days[i]! < s.day || days[i]! > to || (i > 0 && days[i]! <= next.items[i - 1]!.day)));
  if (bad || checkTeaserPlan(next, R).length) return 'noRoom';
  delete s.teasers![key];
  s.teasers![String(to)] = next;
  return null;
}

/** 화제 보너스 0~gapBuzzMax: 이웃 단계 사이 간격이 gapIdeal 이상이면 만점, 하루면 거의 0. 간격 평균. 함수로만(지금 흐름엔 적용 안 함). */
export function teaserBuzz(plan: TeaserPlan, R: Rules): number {
  const T = TR(R);
  const gaps: number[] = [];
  for (let i = 1; i < plan.items.length; i++) gaps.push(plan.items[i]!.day - plan.items[i - 1]!.day);
  if (!gaps.length) return 0;
  const f = gaps.reduce((a, g) => a + Math.min(1, Math.max(0, (g - 1) / Math.max(1, T.gapIdeal - 1))), 0) / gaps.length;
  return f * T.gapBuzzMax;
}
