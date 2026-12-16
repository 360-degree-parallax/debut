// 13 콘서트 · 팬미팅(엔진만, 08-spec/systems/con-05-concert.md §1~4). 값은 rules.json `concert`.
// 돈 · 팬 · 체력을 바꾸는 계산은 함수로만 두고 기존 흐름에서 부르지 않는다(화면이 붙을 때 applyConcert를 부름).
// 재사용: 인지도 문(recognition-state) · 멤버 정산 비율(R.notebook.split) · 활동 기록(activity.stats). 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import { isCostume, recordWear } from './costumes';
import { clamp, type GameState } from './model';
import { tierAtLeast, type GateId } from './recognition-state';

export type ConcertKind = 'fanmeet' | 'concert';
export type PriceId = 'cheap' | 'normal' | 'high';
export type Rescue = 'discount' | 'invite' | 'cancel';
export interface TierDef {
  id: string; seats: number; openFandom: number; gate: GateId | null; needNominee: boolean; needWin: boolean; minCompanyTier: string | null;
  prepWeeks: number; prepCost: number; revenue: number; fandomHigh: number; fandomMid: number; sellFandom: number;
  needSuccessTier?: number; needOverseas?: boolean; perCity?: boolean;
}
export interface ConcertRules {
  tiers: TierDef[];
  sell: { base: number; perFandom: number; opinionRef: number; perOpinion: number; rivalPenalty: number; min: number; max: number };
  price: Record<PriceId, { sell: number; revenue: number }>;
  fanmeet: { cost: number; revenue: number; fandom: number; stamina: number; maxTier: number };
  concertStamina: number;
  result: { high: { min: number; opinion: number }; mid: { min: number; opinion: number }; low: { opinion: number; delayMonths: number } };
  flop: { discount: { sell: number; revenue: number; opinion: number }; invite: { sell: number; revenue: number; opinion: number }; cancel: { lossShare: number; opinion: number } };
  costSplit: { rent: number; production: number; labor: number };
}
export interface SetlistItem { song: string; members: string[] }
export interface ConcertPlan {
  /** 계단 번호 1~5 */ tier: number; kind: ConcertKind; day: number; price: PriceId; setlist: SetlistItem[]; costume?: string;
  /** 투어 도시 수(기본 1) */ cities?: number;
  /** 같은 주 라이벌 공연이 있나(부르는 쪽이 넘김) */ rival?: boolean;
  /** 표가 안 팔릴 때 고른 것 */ rescue?: Rescue;
}
export interface ConcertResult {
  tier: number; kind: ConcertKind; day: number; price: PriceId; cities: number; costume?: string; rescue?: Rescue;
  sell: number; revenue: number; cost: { rent: number; production: number; labor: number; total: number }; profit: number;
  memberPool: number; memberShares: Record<string, number>; companyNet: number;
  fandom: number; opinion: number; stamina: number;
  flop: boolean; cancelled: boolean; goalLine: boolean; goodReview: boolean; delayUntil: number | null;
}
export interface ConcertState { plan?: ConcertPlan; history: ConcertResult[] }
export interface ConcertOpts { overseas?: boolean }

export function ensureConcert(s: GameState): ConcertState {
  return (s.concert ??= { history: [] });
}

const T = (R: Rules, tier: number): TierDef | undefined => R.concert.tiers[tier - 1];
const debuted = (s: GameState) => typeof s.company.debutDay === 'number' && s.day >= s.company.debutDay;
const monthDays = (R: Rules) => R.idol.monthDays;

/** 계단이 안 열린 까닭(id 목록, 비면 열림). */
export function missingFor(s: GameState, R: Rules, tier: number, o: ConcertOpts = {}): string[] {
  const t = T(R, tier);
  if (!t) return ['tier'];
  const miss: string[] = [];
  if (!debuted(s)) miss.push('debut');
  if (s.group.fandom < t.openFandom) miss.push('fandom');
  if (!tierAtLeast(s, R, t.gate ?? undefined)) miss.push('gate');
  if (t.needNominee && (s.activity?.stats.nominees ?? 0) < 1) miss.push('nominee');
  if (t.needWin && (s.activity?.stats.wins ?? 0) < 1) miss.push('win');
  if (t.minCompanyTier && R.company.tiers.indexOf(s.company.tier) < R.company.tiers.indexOf(t.minCompanyTier)) miss.push('company');
  const hist = s.concert?.history ?? [];
  if (t.needSuccessTier && !hist.some((h) => h.tier >= t.needSuccessTier! && !h.flop)) miss.push('success');
  if (t.needOverseas && !o.overseas) miss.push('overseas');
  if (hist.some((h) => h.flop && h.tier + 1 === tier && h.delayUntil != null && s.day < h.delayUntil)) miss.push('delay');
  return miss;
}
/** 열린 계단 번호들. */
export const openTiers = (s: GameState, R: Rules, o: ConcertOpts = {}): number[] =>
  R.concert.tiers.map((_, i) => i + 1).filter((n) => missingFor(s, R, n, o).length === 0);

const kindMul = (R: Rules, kind: ConcertKind) => (kind === 'fanmeet' ? R.concert.fanmeet : null);
const citiesOf = (R: Rules, p: ConcertPlan) => (T(R, p.tier)?.perCity ? Math.max(1, Math.floor(p.cities ?? 1)) : 1);

/** 계획 검사: 문제 id 또는 null. 날짜는 준비 주를 채워야 함. */
export function checkPlan(s: GameState, R: Rules, p: ConcertPlan, o: ConcertOpts = {}): string | null {
  const t = T(R, p.tier);
  if (!t) return 'tier';
  if (!openTiers(s, R, o).includes(p.tier)) return 'closed';
  if (p.kind !== 'fanmeet' && p.kind !== 'concert') return 'kind';
  if (p.kind === 'fanmeet' && p.tier > R.concert.fanmeet.maxTier) return 'fanmeet_tier';
  if (!Object.hasOwn(R.concert.price, p.price)) return 'price';
  if (!Number.isInteger(p.day) || p.day < s.day + t.prepWeeks * 7) return 'day';
  if (p.setlist.some((x) => !x.song || x.members.some((m) => !s.members.some((y) => y.id === m)))) return 'setlist';
  if (p.costume !== undefined && !isCostume(p.costume)) return 'costume';
  return null;
}
/** 계획 만들기(저장은 setPlan). 문제가 있으면 error id. */
export function makePlan(s: GameState, R: Rules, input: Pick<ConcertPlan, 'tier' | 'kind' | 'day' | 'price'> & Partial<ConcertPlan>, o: ConcertOpts = {}): { plan: ConcertPlan } | { error: string } {
  const plan: ConcertPlan = { setlist: [], ...input };
  const error = checkPlan(s, R, plan, o);
  return error ? { error } : { plan };
}
export function setPlan(s: GameState, plan: ConcertPlan): void { ensureConcert(s).plan = plan; }
/** 준비가 시작되는 날. */
export const prepStartDay = (R: Rules, p: ConcertPlan): number => p.day - (T(R, p.tier)?.prepWeeks ?? 0) * 7;

/** 멤버별 무대 몫(0~1, 합 1). 세트리스트가 비면 전원 같은 몫. */
export function stageShares(s: GameState, p: ConcertPlan): Record<string, number> {
  const n = p.setlist.reduce((a, x) => a + x.members.length, 0);
  return Object.fromEntries(s.members.map((m) => [m.id, n ? p.setlist.reduce((a, x) => a + x.members.filter((y) => y === m.id).length, 0) / n : 1 / (s.members.length || 1)]));
}
/** 무대 쏠림 0(고름) ~ 1(한 사람만). 질투 · 기대 사건이 읽을 값. */
export function stageSkew(s: GameState, p: ConcertPlan): number {
  const k = s.members.length;
  if (k < 2) return 0;
  const max = Math.max(...Object.values(stageShares(s, p)));
  return clamp((max - 1 / k) / (1 - 1 / k), 0, 1);
}

/** 표가 안 팔림 고르기를 하기 전의 판매율(0.2~1). */
export function baseSell(s: GameState, R: Rules, p: ConcertPlan): number {
  const t = T(R, p.tier)!, S = R.concert.sell;
  const v = S.base + (s.group.fandom - t.sellFandom) * S.perFandom + (s.group.opinion - S.opinionRef) * S.perOpinion
    + R.concert.price[p.price].sell - (p.rival ? S.rivalPenalty : 0);
  return clamp(v, S.min, S.max);
}
/** 판매율. 고른 할인 · 초대권이 있으면 더함. */
export function sellThrough(s: GameState, R: Rules, p: ConcertPlan): number {
  const F = R.concert.flop;
  const add = p.rescue === 'discount' ? F.discount.sell : p.rescue === 'invite' ? F.invite.sell : 0;
  return clamp(baseSell(s, R, p) + add, R.concert.sell.min, R.concert.sell.max);
}
export const isFlop = (s: GameState, R: Rules, p: ConcertPlan): boolean => baseSell(s, R, p) < R.concert.result.mid.min;

/** 표가 안 팔릴 때 고를 수 있는 것과 각각의 판매율(안 팔림이 아니면 빈 목록). */
export function flopChoices(s: GameState, R: Rules, p: ConcertPlan): { choice: Rescue; sell: number }[] {
  if (!isFlop(s, R, p)) return [];
  return (['discount', 'invite', 'cancel'] as Rescue[]).map((choice) => ({ choice, sell: sellThrough(s, R, { ...p, rescue: choice }) }));
}
export function chooseRescue(s: GameState, R: Rules, rescue: Rescue): boolean {
  const p = s.concert?.plan;
  if (!p || !isFlop(s, R, p)) return false;
  p.rescue = rescue;
  return true;
}

/** 결산 계산(바꾸는 것 없음). */
export function settleConcert(s: GameState, R: Rules, p: ConcertPlan): ConcertResult {
  const C = R.concert, t = T(R, p.tier)!;
  const fm = kindMul(R, p.kind);
  const cities = citiesOf(R, p);
  const prep = Math.round(t.prepCost * (fm?.cost ?? 1) * cities);
  const cancelled = p.rescue === 'cancel' && isFlop(s, R, p);
  const sell = cancelled ? 0 : sellThrough(s, R, p);
  const resc = p.rescue && !cancelled ? C.flop[p.rescue as 'discount' | 'invite'] : undefined;
  const revenue = cancelled ? 0 : Math.round(t.revenue * (fm?.revenue ?? 1) * cities * sell * C.price[p.price].revenue * (resc?.revenue ?? 1));
  const total = cancelled ? Math.round(prep * C.flop.cancel.lossShare) : prep;
  const sp = C.costSplit;
  const rent = Math.round(total * sp.rent), production = Math.round(total * sp.production);
  const cost = { rent, production, labor: total - rent - production, total };
  const profit = revenue - total;
  const memberPool = Math.round(Math.max(0, profit) * R.notebook.split.member);
  const shares = stageShares(s, p);
  const memberShares = Object.fromEntries(Object.entries(shares).map(([id, w]) => [id, Math.round(memberPool * w)]));
  const flop = cancelled || sell < C.result.mid.min;
  const band = sell >= C.result.high.min ? 'high' : sell >= C.result.mid.min ? 'mid' : 'low';
  let fandom = 0;
  let opinion = cancelled ? C.flop.cancel.opinion : C.result[band].opinion;
  if (band === 'high') fandom = t.fandomHigh; else if (band === 'mid') fandom = t.fandomMid;
  fandom = cancelled ? 0 : Math.round(fandom * (fm?.fandom ?? 1) * 10) / 10;
  if (!cancelled && p.rescue === 'invite') opinion += C.flop.invite.opinion;
  if (!cancelled && p.rescue === 'discount') opinion += C.flop.discount.opinion;
  return {
    tier: p.tier, kind: p.kind, day: p.day, price: p.price, cities, ...(p.costume ? { costume: p.costume } : {}), ...(p.rescue ? { rescue: p.rescue } : {}),
    sell, revenue, cost, profit, memberPool, memberShares, companyNet: profit - memberPool,
    fandom, opinion, stamina: fm?.stamina ?? C.concertStamina,
    flop, cancelled, goalLine: !cancelled && band === 'high', goodReview: !cancelled && band === 'high',
    delayUntil: flop ? p.day + C.result.low.delayMonths * monthDays(R) : null,
  };
}

/** 결산을 장부에 넣음: 잔고 · 팬덤 · 여론 · 체력 · 기록. 같은 공연(날 · 계단 · 종류)은 한 번만. 넣었으면 true. */
export function applyConcert(s: GameState, R: Rules, p: ConcertPlan): boolean {
  const c = ensureConcert(s);
  if (c.history.some((h) => h.day === p.day && h.tier === p.tier && h.kind === p.kind)) return false;
  const r = settleConcert(s, R, p);
  s.company.balance += r.companyNet;
  s.group.fandom = clamp(s.group.fandom + r.fandom);
  s.group.opinion = clamp(s.group.opinion + r.opinion);
  if (!r.cancelled) for (const m of s.members) m.state.stamina = clamp(m.state.stamina + r.stamina);
  if (r.costume && !r.cancelled) for (const m of s.members) recordWear(s, R, { day: r.day, member: m.id, costume: r.costume, stage: 'concert' });
  c.history.push(r);
  if (c.plan && c.plan.day === p.day && c.plan.tier === p.tier) delete c.plan;
  return true;
}
