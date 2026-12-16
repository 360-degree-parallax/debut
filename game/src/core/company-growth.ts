// 15 회사 경영: 시설(연습실 · 녹음 부스 · 스태프) 구입 · 유지비 · 효과, 사옥 단계, 회사 장부 요약. 화면 · 브라우저 API 없음.
// 값은 rules.json companyGrowth(08-spec/systems/late-game-spending.md B, 가안). 구입 · 유지비 청구만 잔고를 바꾸고(기존 applyEvent · 장부 그대로 씀),
// 나머지는 순수 조회. 기존 흐름에서 부르지 않는다. 장부 요약은 ledger · ops.history · CycleRecord를 읽기만 하고 새 장부를 만들지 않는다.
import rules from '../../config/rules.json';
import { RULES, type Rules } from './config';
import { applyEvent } from './events';
import type { GameState } from './model';

const C = rules.companyGrowth;
export type FacilityId = keyof typeof C.facilities.value;
/** bought = 산 날, upkeep = 산 때 정한 매달 유지비(원) */
export interface Facility { id: FacilityId; bought: number; upkeep: number }

export const facilitiesOf = (s: GameState): Facility[] => s.facilities ?? [];
export const facilityCount = (s: GameState, id: FacilityId): number => facilitiesOf(s).filter((f) => f.id === id).length;
export const staffCount = (s: GameState): number => facilityCount(s, 'staff');
const limitOf = (s: GameState, id: FacilityId): number => id === 'staff' ? C.staffSlots.value[s.company.tier as keyof typeof C.staffSlots.value] ?? 0 : C.facilities.value[id].max;

export type BuyBlock = 'full' | 'money';
/** 못 사는 까닭(없으면 null). full = 칸이 다 참, money = 산 뒤 잔고가 모자람. */
export function buyBlock(s: GameState, id: FacilityId): BuyBlock | null {
  if (facilityCount(s, id) >= limitOf(s, id)) return 'full';
  return s.company.balance - C.facilities.value[id].price < C.buyMinBalance.value ? 'money' : null;
}
export function buyFacility(s: GameState, id: FacilityId, R: Rules = RULES): boolean {
  if (buyBlock(s, id)) return false;
  const F = C.facilities.value[id];
  const n = facilitiesOf(s).length;
  if (F.price > 0) applyEvent(s, { id: `facility:${id}:${n}:${s.day}`, day: s.day, minute: s.minute, kind: 'facility_buy', deltas: [{ kind: 'company', key: 'balance', by: -F.price, cat: '시설 구입' }], contacts: [], memories: [] }, R);
  (s.facilities ??= []).push({ id, bought: s.day, upkeep: F.upkeep });
  return true;
}

/** 매달 나가는 유지비 합(원). */
export const upkeepPerMonth = (s: GameState): number => facilitiesOf(s).reduce((a, f) => a + f.upkeep, 0);
/** 이 달 유지비를 한 번 청구(같은 달 두 번 불러도 한 번만). */
export function chargeUpkeep(s: GameState, month: number, R: Rules = RULES): number {
  const by = upkeepPerMonth(s);
  if (!by) return 0;
  const r = applyEvent(s, { id: `facility:upkeep:${month}`, day: s.day, minute: s.minute, kind: 'facility_upkeep', deltas: [{ kind: 'company', key: 'balance', by: -by, cat: '시설 유지비' }], contacts: [], memories: [] }, R);
  return r.applied ? by : 0;
}

const E = C.effects.value;
/** 연습 성장 배수. */
export const practiceMult = (s: GameState): number => 1 + (facilityCount(s, 'practice') ? E.practiceGain : 0);
/** 녹음 · 스튜디오 일 걸리는 시간 배수. */
export const studioTimeMult = (s: GameState): number => 1 + (facilityCount(s, 'booth') ? E.studioTime : 0);
/** 매니저 하루 기력에 더하는 값. */
export const energyBonus = (s: GameState): number => staffCount(s) * E.energyPerStaff;

/** 사옥 단계 id: 체급 번호 + (시설 수가 문턱 이상이면 한 칸 위). 표시 글 없음. */
export function officeStage(s: GameState, R: Rules = RULES): string {
  const O = C.office.value;
  const t = Math.max(0, R.company.tiers.indexOf(s.company.tier));
  const up = facilitiesOf(s).length >= O.facilityBonusAt ? 1 : 0;
  return O.stages[Math.min(O.stages.length - 1, t + up)]!;
}

export interface CompanySummary {
  /** 월말 손익(ops.history 그대로) */
  months: { month: number; income: number; spend: number; net: number }[];
  /** 컴백(활동 순환)별 제작비 · 매출 · 차액(CycleRecord) */
  comebacks: { cycle: number; comeback: number; production: number; revenue: number; net: number }[];
  invested: boolean;
  totals: { net: number; production: number; revenue: number };
}
/** 장부 요약: 읽기만 함. 새 장부 없음. */
export function companySummary(s: GameState): CompanySummary {
  const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
  const months = (s.ops?.history ?? []).map((h) => ({ month: h.month, income: sum(h.income), spend: sum(h.spend), net: h.net }));
  const comebacks = (s.activity?.records ?? []).map((r) => ({ cycle: r.cycle, comeback: r.comeback, production: r.production, revenue: r.revenue, net: r.revenue - r.production }));
  return {
    months, comebacks, invested: !!s.ops?.invested,
    totals: { net: months.reduce((a, m) => a + m.net, 0), production: comebacks.reduce((a, c) => a + c.production, 0), revenue: comebacks.reduce((a, c) => a + c.revenue, 0) },
  };
}
