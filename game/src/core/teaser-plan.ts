// 컴백 티저 일정(09, 08-spec/systems/backlog-engine.md). 화면 · 브라우저 API 없음. 순수 함수 + 선택 칸 GameState.teasers.
// 기존 feedTeaser(콘셉트를 정할 때 나가는 공식 글 + BUZZ)의 콘셉트 포토를 「첫 공개」로 인정한다(다시 올리지 않음).
// 순서: 콘셉트 포토 → 트랙리스트 → 영상 티저 → (뮤비는 선택, 필수 아님). 남은 날이 하루면 트랙리스트 + 영상 통합 공개 허용.
// 나간 단계는 다시 나가지 않는다(markPublished 한 번만). proposeShift 결과는 부르는 쪽이 relinkComeback으로 넘김.
import type { Rules } from './config';
import { TEASER_PHOTO } from './feed';
import type { GameState } from './model';
import { albumDraft } from './album-aim';
import { planFor } from './team';

export type TeaserStep = 'concept_photo' | 'tracklist' | 'teaser' | 'mv';
export interface TeaserRules {
  /** 단계 순서(고정). 일정은 이 순서의 부분 수열 */
  order: TeaserStep[];
  /** 필수가 아닌 단계(뮤비 별도 공개는 미확정) */
  optional: TeaserStep[];
  /** 기본 일정에 선택 단계를 넣을지 */
  optionalDefault: boolean;
  daysBefore: Record<TeaserStep, number>;
  /** 컴백까지 이 날 이하로 남았으면 트랙리스트 + 영상 티저를 같은 날 통합 공개해도 됨 */
  combineWithinDays: number;
  gapIdeal: number;
  gapBuzzMax: number;
}
export interface TeaserItem { step: TeaserStep; day: number; published: boolean; publishedDay?: number;
  /** #378 영상 티저에 담을 · 담긴 장면(teaser 단계만, album-aim.ts). 없음 = 아직 안 고름, null = 담지 않기 */
  scene?: import('./album-aim').Scene | null }
export interface TeaserPlan { comeback: number; items: TeaserItem[] }

export const ensureTeasers = (s: GameState): Record<string, TeaserPlan> => (s.teasers ??= {});
const TR = (R: Rules) => R.teasers;

/** 통합 공개가 가능한 쌍(트랙리스트 + 영상 티저)이고, 컴백까지 남은 날이 combineWithinDays 이하인가. */
const canCombine = (a: TeaserStep, b: TeaserStep, day: number, comeback: number, R: Rules) =>
  a === 'tracklist' && b === 'teaser' && comeback - day <= TR(R).combineWithinDays;

/** 일정 검사. 오류 코드: 'steps' · 'order' · 'sameDay' · 'afterComeback'. 같은 날은 통합 공개 쌍만 허용. */
export function checkTeaserPlan(plan: TeaserPlan, R: Rules): string[] {
  const T = TR(R);
  const errs: string[] = [];
  let at = -1;
  for (const it of plan.items) { const i = T.order.indexOf(it.step); if (i <= at) return ['steps']; at = i; }
  if (T.order.some((st) => !T.optional.includes(st) && !plan.items.some((it) => it.step === st))) return ['steps'];
  for (let i = 1; i < plan.items.length; i++) {
    const a = plan.items[i - 1]!, b = plan.items[i]!;
    if (a.day === b.day && !canCombine(a.step, b.step, b.day, plan.comeback, R) && !errs.includes('sameDay')) errs.push('sameDay');
    if (b.day < a.day && !errs.includes('order')) errs.push('order');
  }
  if (plan.items.some((it) => it.day > plan.comeback)) errs.push('afterComeback');
  return errs;
}

/** 기존 feedTeaser의 공식 콘셉트 포토를 낸 날(없으면 null). 콘셉트를 정한 날(plan.day)에 올라간 공식 글만 인정. */
export function conceptPhotoDay(s: GameState, comeback: number): number | null {
  const plan = planFor(s, comeback);
  if (!plan) return null;
  const post = s.feed?.posts.find((p) => p.kind === 'official' && p.photo === TEASER_PHOTO && Math.floor(p.at / 1440) === plan.day);
  return post ? plan.day : null;
}

/** 기본 일정(컴백 날 기준 며칠 전). photoDay가 있으면 콘셉트 포토는 이미 나간 것. 오늘 이전은 오늘로 당기고, 날 겹침은 하루씩 뒤로 밀며
 *  자리가 없을 때만 트랙리스트 + 영상 티저를 통합 공개(같은 날). 그래도 안 되면 null. 저장하지 않음. */
export function defaultTeaserItems(comeback: number, today: number, R: Rules, photoDay: number | null = null): TeaserItem[] | null {
  const T = TR(R);
  const items: TeaserItem[] = [];
  let prev = today - 1;
  let prevStep: TeaserStep | null = null;
  for (const step of T.order) {
    if (T.optional.includes(step) && !T.optionalDefault) continue;
    if (step === 'concept_photo' && photoDay != null) {
      items.push({ step, day: photoDay, published: true, publishedDay: photoDay });
      prev = Math.max(prev, photoDay); prevStep = step;
      continue;
    }
    let day = Math.max(comeback - T.daysBefore[step], prev + 1);
    if (day > comeback && prevStep && prev <= comeback && canCombine(prevStep, step, prev, comeback, R)) day = prev;
    if (day > comeback) return null;
    items.push({ step, day, published: false });
    prev = day; prevStep = step;
  }
  return items;
}

/** 이 컴백의 티저 일정을 만든다(이미 있으면 그대로). 기존 콘셉트 포토가 나갔으면 첫 단계로 인정. 자리가 없으면 null. */
export function startTeaserPlan(s: GameState, comeback: number, R: Rules): TeaserPlan | null {
  const have = s.teasers?.[String(comeback)];
  if (have) return have;
  const items = defaultTeaserItems(comeback, s.day, R, conceptPhotoDay(s, comeback));
  if (!items) return null;
  const p: TeaserPlan = { comeback, items };
  ensureTeasers(s)[String(comeback)] = p;
  return p;
}

/** 이 단계가 이미 나갔는가(공식 글 · BUZZ를 다시 올리면 안 됨). */
export const isPublished = (s: GameState, comeback: number, step: TeaserStep): boolean =>
  !!s.teasers?.[String(comeback)]?.items.find((x) => x.step === step)?.published;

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

/** 선택 단계(뮤비)를 일정에 넣는다. 오류 코드 또는 null. 필수 단계 · 이미 있는 단계는 'steps'. */
export function addOptionalStep(s: GameState, comeback: number, step: TeaserStep, day: number, R: Rules): string | null {
  const p = s.teasers?.[String(comeback)];
  if (!p) return 'none';
  if (!TR(R).optional.includes(step) || p.items.some((x) => x.step === step)) return 'steps';
  if (!Number.isInteger(day) || day < s.day) return 'past';
  const items = [...p.items, { step, day, published: false }].sort((a, b) => TR(R).order.indexOf(a.step) - TR(R).order.indexOf(b.step));
  const errs = checkTeaserPlan({ ...p, items }, R);
  if (errs.length) return errs[0]!;
  p.items = items;
  return null;
}

/** 선택 단계를 일정에서 뺀다(나간 단계 · 필수 단계는 못 뺌). 오류 코드 또는 null. */
export function removeOptionalStep(s: GameState, comeback: number, step: TeaserStep, R: Rules): string | null {
  const p = s.teasers?.[String(comeback)];
  const it = p?.items.find((x) => x.step === step);
  if (!p || !it) return 'none';
  if (!TR(R).optional.includes(step)) return 'steps';
  if (it.published) return 'published';
  p.items = p.items.filter((x) => x !== it);
  return null;
}

/** 나갔다고 기록. 이미 나갔거나 앞 단계가 안 나갔으면 false(한 번만 · 순서대로). 통합 공개는 트랙리스트 → 영상 티저 순으로 두 번 부름. */
export function markPublished(s: GameState, comeback: number, step: TeaserStep, day: number): boolean {
  const items = s.teasers?.[String(comeback)]?.items;
  const i = items?.findIndex((x) => x.step === step) ?? -1;
  if (!items || i < 0 || items[i]!.published) return false;
  if (items.slice(0, i).some((x) => !x.published)) return false;
  items[i]!.published = true;
  items[i]!.publishedDay = day;
  return true;
}

export interface DueTeaser { comeback: number; step: TeaserStep; day: number; /** 트랙리스트 + 영상 티저를 같은 날 묶어 내는 쌍인가 */ combined: boolean }
/** day까지 나갔어야 하는데 아직 안 나간 단계(날짜 순). 나간 단계는 나오지 않음. */
export function dueTeasers(s: GameState, day: number): DueTeaser[] {
  const out: DueTeaser[] = [];
  for (const p of Object.values(s.teasers ?? {})) for (const it of p.items) {
    if (it.published || it.day > day) continue;
    const pair = it.step === 'tracklist' ? 'teaser' : it.step === 'teaser' ? 'tracklist' : null;
    const mate = pair ? p.items.find((x) => x.step === pair) : undefined;
    out.push({ comeback: p.comeback, step: it.step, day: it.day, combined: !!mate && !mate.published && mate.day === it.day });
  }
  return out.sort((a, b) => a.day - b.day || a.comeback - b.comeback);
}

/**
 * 컴백이 from → to로 바뀌었을 때(proposeShift 수락 뒤) 안 나간 단계만 같은 간격(to − from)으로 옮김. 나간 단계는 그대로.
 * 오늘 · 마지막으로 나간 날 이전으로는 못 가고, 겹치면 하루씩 밀거나 당겨 맞춤(통합 공개 쌍은 같은 날 유지). 자리가 없으면 아무것도 바꾸지 않고 'noRoom'.
 */
function shiftedPlan(s: GameState, from: number, to: number, R: Rules): TeaserPlan | 'noRoom' | null {
  const key = String(from);
  const p = s.teasers?.[key];
  if (!p) return null;
  if (from === to) return null;
  if (s.teasers?.[String(to)]) return 'noRoom';
  const delta = to - from;
  const lastPub = p.items.reduce((a, it) => (it.published ? Math.max(a, it.day) : a), s.day - 1);
  const days: number[] = [];
  let prev = Math.max(lastPub, s.day - 1);
  p.items.forEach((it, i) => {
    if (it.published) { days.push(it.day); prev = Math.max(prev, it.day); return; }
    const before = p.items[i - 1];
    const tied = !!before && !before.published && before.day === it.day && canCombine(before.step, it.step, it.day + delta, to, R); // 통합 공개 쌍은 같은 날 유지
    const d = tied ? Math.max(it.day + delta, days[i - 1]!) : Math.max(it.day + delta, prev + 1);
    days.push(d);
    prev = d;
  });
  let ceil = to;
  for (let i = p.items.length - 1; i >= 0; i--) {
    if (p.items[i]!.published) { ceil = p.items[i]!.day - 1; continue; }
    if (days[i]! > ceil) days[i] = ceil;
    const a = p.items[i - 1], b = p.items[i]!;
    const pair = a && !a.published && canCombine(a.step, b.step, days[i]!, to, R);
    // 이미 묶인 공개일 또는 별도 공개가 불가능한 마지막 날짜만 합친다.
    const floor = Math.max(s.day, lastPub + 1);
    const earlier = p.items.slice(0, i).filter(item => !item.published).length;
    const combine = pair && (a.day === b.day || days[i]! - floor < earlier);
    ceil = days[i]! - (combine ? 0 : 1);
    if (combine) days[i - 1] = ceil;
  }
  const next: TeaserPlan = { comeback: to, items: p.items.map((it, i) => (it.published ? { ...it } : { ...it, day: days[i]! })) };
  const bad = next.items.some((it) => !it.published && (it.day < s.day || it.day > to));
  if (bad || checkTeaserPlan(next, R).length) return 'noRoom';
  return next;
}

export function canRelinkComeback(s: GameState, from: number, to: number, R: Rules): boolean {
  if (from === to) return true;
  return !s.producing?.[String(to)] && !s.teasers?.[String(to)] &&
    !s.team?.plans.some(p => p.comeback === to) && shiftedPlan(s, from, to, R) !== 'noRoom';
}

export function shiftTeasers(s: GameState, from: number, to: number, R: Rules): string | null {
  const next = shiftedPlan(s, from, to, R);
  if (!next || next === 'noRoom') return next;
  delete s.teasers![String(from)];
  s.teasers![String(to)] = next;
  const i = s.processed.indexOf(albumDraft('teaser', from));
  if (i >= 0) s.processed[i] = albumDraft('teaser', to);
  return null;
}

/**
 * proposeShift가 컴백 날을 from → to로 바꾼 뒤, 그 컴백에 걸린 기록을 같이 옮긴다(activity.ts의 proposeShift가 수락 때 한 번 부름).
 * - 콘셉트 계획(team.plans의 comeback) · 열린 회의의 comeback: 안 옮기면 planFor(to)가 비어 앨범 · 콘셉트 효과 · 결산 앨범 정보가 사라짐.
 * - 프로듀싱(producing)의 키 · comeback.
 * - 티저 일정(shiftTeasers): 안 나간 단계만. 자리가 없으면 'noRoom'(일정은 from 키에 그대로 남음).
 * 다른 값은 바꾸지 않음.
 */
export function relinkComeback(s: GameState, from: number, to: number, R: Rules): string | null {
  if (from === to) return null;
  if (!canRelinkComeback(s, from, to, R)) return 'noRoom';
  for (const p of s.team?.plans ?? []) if (p.comeback === from) p.comeback = to;
  if (s.team?.meeting && s.team.meeting.comeback === from) {
    s.team.meeting.comeback = to;
    const i = s.processed.indexOf(albumDraft('aim', from));
    if (i >= 0) s.processed[i] = albumDraft('aim', to);
  }
  const prod = s.producing?.[String(from)];
  if (prod && !s.producing![String(to)]) { delete s.producing![String(from)]; prod.comeback = to; s.producing![String(to)] = prod; }
  return shiftTeasers(s, from, to, R);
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
