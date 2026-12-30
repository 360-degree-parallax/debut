import {dailyCosts} from './fixed-cost';
// 회사 운영(con-05-manager-company §15-4 · con-05-opening §4). 화면 · 브라우저 API를 쓰지 않는다.
// 월말에 한 번: 데뷔 뒤 수입(음원 · 행사 · 굿즈) − 활동비 · 대출 상환 → 회사 월 손익 → 연속 플러스 · 잔고 마이너스 달 →
// 승급 제안 · 구조조정 · 투자 제안. 체급은 한 번 오르면 안 내려간다(§15-4) — 내려가는 대신 구조조정.
// 숫자는 모두 config/rules.json company(가안). 대표 성향 이름은 글에 쓰지 않는다.
import { RULES } from './config';
import { note } from './story-mark';
import type { Rules } from './config';
import { applyEvent, type Delta } from './events';
import { ensureLedger, sumOf, won } from './ledger';
import type { CompanyMonth, CompanyOps, GameState, Ledger, ReportLineKey } from './model';
import { dormMonth } from './dorm-state';
import { ceoStyleOf, ceoTrustChange } from './notebook';

export interface IncomeRule { base: number; perPopularity: number; perFandom: number; minFandom?: number }
export interface TierUpRule { to: string; plusMonths: number; opinionMin: number; opinionMonths: number; fixedMonths: number; goals: string[] }
export interface CutOption { id: string; label: string; cat: string; scale: number }
export interface CompanyRules {
  tiers: string[];
  income: Record<'music' | 'event' | 'goods', IncomeRule>;
  opinionFactor: { mid: number; perPoint: number; min: number; max: number };
  tierIncome: Record<string, number>;
  activityPerMonth: Record<string, number>;
  tierUp: TierUpRule[];
  tierDelay: Record<ReportLineKey, number>;
  restructure: { minusMonths: number; releasePlusMonths: number; options: CutOption[] };
  finance: {
    invest: { amount: number; minusMonths: number; styleTo: string; trust: number };
  };
  goalNeeds: Record<string, Partial<Record<'popularity' | 'fandom' | 'opinion' | 'plusMonths' | 'days', number>>>;
  breakdown: { stamina: number; mental: number };
  keepHistory: number;
  /** 업무 · 사건 · 공백기 행동이 버는 돈 배율(분류 없는 + 잔고 변화, events.ts). 없으면 1. */
  workIncome?: number;
  /** 코어팬 바닥(2026-12-12 손질 2): 수입 계산의 인기 · 팬덤 = max(그 값, 코어팬 1000명당 이 값). 무대로 모은 팬이 음원 · 굿즈를 받쳐 줌. 없으면 0. */
  coreFloor?: { popularity: number; fandom: number };
}

/** 장부 분류 이름(화면에 보임). */
export const INCOME_CAT = { music: '음원', event: '행사 · 출연', goods: '굿즈' } as const;
export const SPEND_CAT = { activity: '활동비', loan: '대출 상환' } as const;
/** 들어온 돈 중 번 돈이 아닌 분류(회사 월 손익 · 정산 매출에서 뺌, data/notebook.json notRevenue에도 있음). */
export const FINANCE_IN = ['대출', '투자'];

export function freshOps(): CompanyOps {
  return { plus: 0, bestPlus: 0, minus: 0, offer: null, cuts: {}, loan: null, invested: false, lastBreak: null, history: [] };
}
export function ensureOps(st: GameState): CompanyOps {
  return (st.ops ??= freshOps());
}

// ── 순수 계산 ─────────────────────────────────────
type Group = GameState['group'];

/** 여론 배율 = 1 + (여론 − mid) × perPoint, min~max. */
export function opinionFactor(opinion: number, C: CompanyRules): number {
  const O = C.opinionFactor;
  return Math.max(O.min, Math.min(O.max, 1 + (opinion - O.mid) * O.perPoint));
}

/** 수입에 쓰는 인기 · 팬덤: 코어팬(활동 무대로 모은 팬, 명) 바닥을 넣음. 화면 값(group)은 안 바뀜. */
export function incomeGroup(g: Group, coreFans: number, C: CompanyRules): Group {
  const F = C.coreFloor;
  if (!F || coreFans <= 0) return g;
  const k = coreFans / 1000;
  return { ...g, popularity: Math.max(g.popularity, k * F.popularity), fandom: Math.max(g.fandom, k * F.fandom) };
}

/**
 * 한 달 수입(원, 분류별). share = 그달 중 데뷔 뒤 날 비율(0~1).
 * (base + 인기 × perPopularity + 팬덤 × perFandom) × 여론 배율(음원 · 행사) × 체급 배율 × share. 굿즈는 팬덤 문턱.
 */
export function monthlyIncome(g: Group, tier: string, C: CompanyRules, share = 1): Record<'music' | 'event' | 'goods', number> {
  const tm = C.tierIncome[tier] ?? 1;
  const of = opinionFactor(g.opinion, C);
  const one = (k: 'music' | 'event' | 'goods') => {
    const r = C.income[k];
    if (r.minFandom !== undefined && g.fandom < r.minFandom) return 0;
    const raw = r.base + g.popularity * r.perPopularity + g.fandom * r.perFandom;
    return Math.max(0, Math.round(raw * (k === 'goods' ? 1 : of) * tm * share));
  };
  return { music: one('music'), event: one('event'), goods: one('goods') };
}

/** 체급 한 달 고정비(구조조정 배율 반영). notebook.fixedCostPerDay × monthDays. */
export function fixedPerMonth(company: Pick<GameState,'company'|'opening'>|string, R: Rules, cuts: Record<string, number> = {}): number {
  const day = Object.entries(dailyCosts(company,R)).reduce((a, [cat, v]) => a + v * (cuts[cat] ?? 1), 0);
  return day * R.idol.monthDays;
}

export const nextTier = (tier: string, C: CompanyRules): string | null => {
  const i = C.tiers.indexOf(tier);
  return i >= 0 && i + 1 < C.tiers.length ? C.tiers[i + 1]! : null;
};

/** 다음 체급 조건을 모두 채웠는지 + 못 채운 것(글). goalsDone = 이룬 목표 id. */
export function tierUpCheck(
  st: Pick<GameState, 'company'>, ops: CompanyOps, goalsDone: Set<string>, R: Rules,
): { to: string | null; ok: boolean; missing: string[] } {
  const C = R.company;
  const to = nextTier(st.company.tier, C);
  const rule = C.tierUp.find((x) => x.to === to);
  if (!to || !rule) return { to: null, ok: false, missing: [] };
  const missing: string[] = [];
  // DEC-159(2026-12-14 사용자): 「n달 연속 플러스」 → 「지금 체급에서 최근 n달 손익 합이 플러스」.
  // 컴백 앨범 제작비 · 멤버 정산이 번갈아 나가 잔고가 늘어도 두 달에 한 번꼴 적자 달이 되어, 연속 조건이 거의 안 채워졌음.
  if (rule.plusMonths > 0) {
    const recentNet = ops.history.filter((h) => h.tier === st.company.tier).slice(-rule.plusMonths);
    if (recentNet.length < rule.plusMonths || recentNet.reduce((a, h) => a + h.net, 0) <= 0) missing.push(`최근 ${rule.plusMonths}달 손익 합 플러스`);
  }
  const recent = ops.history.slice(-rule.opinionMonths);
  if (recent.length < rule.opinionMonths || recent.some((h) => h.opinion < rule.opinionMin)) missing.push('바깥 평판');
  if (rule.fixedMonths > 0 && st.company.balance < fixedPerMonth(st, R, ops.cuts) * rule.fixedMonths) missing.push(`고정비 ${rule.fixedMonths}달치 잔고`);
  for (const g of rule.goals) if (!goalsDone.has(g)) missing.push(g);
  return { to, ok: missing.length === 0, missing };
}

/** 보기용: 다음 체급 조건 전체(채운 것 · 남은 것). 판정은 tierUpCheck 하나이고, 여기서는 그 missing과 같은 글을 늘어놓기만 함. 순서는 확정 시안(목표 먼저). */
export function tierUpConditions(
  st: Pick<GameState, 'company'>, ops: CompanyOps, goalsDone: Set<string>, R: Rules,
): { key: string; ok: boolean }[] {
  const { to, missing } = tierUpCheck(st, ops, goalsDone, R);
  const rule = R.company.tierUp.find((x) => x.to === to);
  if (!to || !rule) return [];
  const keys = [
    ...rule.goals,
    ...(rule.plusMonths > 0 ? [`최근 ${rule.plusMonths}달 손익 합 플러스`] : []),
    '바깥 평판',
    ...(rule.fixedMonths > 0 ? [`고정비 ${rule.fixedMonths}달치 잔고`] : []),
  ];
  return keys.map((key) => ({ key, ok: !missing.includes(key) }));
}

// ── 월말 ──────────────────────────────────────────
function apply(st: GameState, id: string, kind: string, deltas: Delta[], R: Rules) {
  if (deltas.length) applyEvent(st, { id, day: st.day, minute: st.minute, kind, deltas, contacts: [], memories: [] }, R);
}

/**
 * buildMonthReport가 장부를 닫기 전에 부름(같은 날 두 번 부르면 아무것도 안 함).
 * L = 이달 장부. goalsDone = 이 시점에 이룬 목표 id. 돌려주는 글은 월말 노트북 notes 줄(숫자는 원 단위 장부 값만).
 */
export function runCompanyMonth(st: GameState, R: Rules, month: number, goalsDone: Set<string>): string[] {
  const C = R.company;
  const ops = ensureOps(st);
  if (ops.history.some((h) => h.day === st.day)) return [];
  const L: Ledger = ensureLedger(st);
  const notes: string[] = [];
  const id = `co${month}:${st.day}`;
  // 1) 데뷔 뒤 수입 · 활동비(그달 중 데뷔 뒤 날 비율만큼)
  const debut = st.company.debutDay;
  const from = Math.max(L.from, typeof debut === 'number' ? debut : Infinity);
  const days = Math.max(0, st.day - from);
  const share = Math.min(1, days / R.idol.monthDays);
  if (share > 0) {
    const a = st.activity;
    const coreFans = a ? st.members.reduce((x, m) => x + (a.core[m.id] ?? 0), 0) * R.activity.fans.perCore : 0; // activity.ts fansOf의 core와 같은 식
    const inc = monthlyIncome(incomeGroup(st.group, coreFans, C), st.company.tier, C, share);
    const deltas: Delta[] = [];
    for (const k of ['music', 'event', 'goods'] as const) if (inc[k]) deltas.push({ kind: 'company', key: 'balance', by: inc[k], cat: INCOME_CAT[k] });
    const act = Math.round((C.activityPerMonth[st.company.tier] ?? 0) * share);
    if (act) deltas.push({ kind: 'company', key: 'balance', by: -act, cat: SPEND_CAT.activity });
    apply(st, `${id}:income`, 'company_income', deltas, R);
  }
  // 2) 대출 상환
  if (ops.loan) {
    apply(st, `${id}:loan`, 'company_loan', [{ kind: 'company', key: 'balance', by: -ops.loan.perMonth, cat: SPEND_CAT.loan }], R);
    ops.loan.left -= 1;
    if (ops.loan.left <= 0) { ops.loan = null; notes.push('대출을 다 갚았다.'); }
  }
  // 2b) 숙소 유지비(DEC-129 ④): 못 내면 한 단계 내려감. 이달 손익에 들어감
  notes.push(...dormMonth(st, R));
  // 3) 이달 회사 손익 · 연속 달
  const net = sumOf(L.in) - sumOf(L.out) - FINANCE_IN.reduce((a, k) => a + (L.in[k] ?? 0), 0); // 빌린 돈 · 투자는 번 돈이 아님
  ops.plus = share > 0 && net > 0 ? ops.plus + 1 : 0;
  ops.bestPlus = Math.max(ops.bestPlus, ops.plus);
  ops.minus = st.company.balance < 0 ? ops.minus + 1 : 0;
  const rec: CompanyMonth = { month, day: st.day, income: { ...L.in }, spend: { ...L.out }, net, tier: st.company.tier, opinion: st.group.opinion };
  ops.history.push(rec);
  if (ops.history.length > C.keepHistory) ops.history.splice(0, ops.history.length - C.keepHistory);
  // 4) 구조조정: 답하지 않은 안은 첫 안으로 · 플러스가 이어지면 풀림
  if (ops.offer?.kind === 'restructure') chooseCut(st, R, C.restructure.options[0]!.id, true);
  if (Object.keys(ops.cuts).length && ops.plus >= C.restructure.releasePlusMonths) { ops.cuts = {}; notes.push('살림이 펴졌다. 줄였던 것을 되돌렸다.'); }
  // 5) 제안(한 번에 하나): 투자 > 구조조정 > 승급
  if (ops.minus >= C.finance.invest.minusMonths && !ops.invested) {
    ops.offer = { kind: 'invest' };
    notes.push('대표가 투자 이야기를 꺼냈다. 회사 돈이 오래 바닥이다.');
  } else if (ops.minus >= C.restructure.minusMonths && !Object.keys(ops.cuts).length) {
    ops.offer = { kind: 'restructure' };
    notes.push('잔고가 두 달째 바닥이다. 무엇을 줄일지 정해야 한다.');
  } else if (!ops.offer) {
    const t = tierUpCheck(st, ops, goalsDone, R);
    if (t.ok && t.to) { ops.offer = { kind: 'tier', to: t.to }; notes.push(`대표: 「이사 가자. 이제 ${t.to}${josaRo(t.to)} 간다.」`); }
  }
  return notes;
}
const josaRo = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; const jong = c >= 0 && c < 11172 ? c % 28 : 0; return jong === 0 || jong === 8 ? '로' : '으로'; };

// ── 선택 ──────────────────────────────────────────
/** 승급 제안에 답함. 미루면 돈 쪽 대표는 좋게, 체면 쪽은 나쁘게(tierDelay 점수 → 신임). */
export function answerTier(st: GameState, R: Rules, accept: boolean): string | null {
  const ops = ensureOps(st);
  const o = ops.offer;
  if (o?.kind !== 'tier') return null;
  ops.offer = null;
  note(st, R, 'COMPANY/tier', accept ? 'go' : 'stay'); note(st, R, 'COMPANY/tier');
  if (accept) {
    st.company.tier = o.to;
    ops.plus = 0; // 새 체급에서 다시 셈
    return `회사가 ${o.to}${josaRo(o.to)} 올라섰다. 새 사무실 사진이 올라왔다.`;
  }
  const trust = ceoTrustChange(ceoStyleOf(st), R.company.tierDelay, R);
  if (trust) apply(st, `tier-delay:${st.day}:${o.to}`, 'tier_delay', [{ kind: 'company', key: 'trust', by: trust }], R);
  return '이사는 미뤘다. 「아직 아니다.」';
}

export const cutOptions = (R: Rules) => R.company.restructure.options;

/** 구조조정 안 하나를 고름(그 분류 고정비 × scale). */
export function chooseCut(st: GameState, R: Rules, cutId: string, auto = false): boolean {
  const ops = ensureOps(st);
  const opt = R.company.restructure.options.find((x) => x.id === cutId);
  if (ops.offer?.kind !== 'restructure' || !opt) return false;
  ops.cuts[opt.cat] = opt.scale;
  ops.offer = null;
  if (!auto) { note(st, R, 'COMPANY/cut', cutId); note(st, R, 'COMPANY/cut'); }
  return true;
}

export interface FinanceOption { id: 'invest'; label: string; amount: number; text: string }

/** 지금 고를 수 있는 돈 구하기: 투자 = 투자 제안이 왔을 때. 대출은 없앰(DEC-128 뒤 사용자 2026-12-12) — 옛 저장에 남은 대출만 ops.loan으로 월말마다 갚음. */
export function financeOptions(st: GameState, R: Rules): FinanceOption[] {
  const F = R.company.finance;
  const ops = ensureOps(st);
  const out: FinanceOption[] = [];
  if (ops.offer?.kind === 'invest') out.push({ id: 'invest', label: '투자 받기', amount: F.invest.amount, text: `${won(F.invest.amount)}이 들어온다. 대신 대표가 숫자를 더 챙길 것이다.` });
  return out;
}
/** 투자 받기. 투자는 대표 성향을 돈 쪽으로 바꿈(숨김 값, 글에 이름 없음). */
export function takeFinance(st: GameState, R: Rules, kind: 'invest'): boolean {
  const F = R.company.finance;
  const ops = ensureOps(st);
  if (!financeOptions(st, R).some((o) => o.id === kind)) return false;
  const deltas: Delta[] = [{ kind: 'company', key: 'balance', by: F.invest.amount, cat: FINANCE_IN[1]! }];
  if (F.invest.trust) deltas.push({ kind: 'company', key: 'trust', by: F.invest.trust });
  apply(st, `invest:${st.day}`, 'company_invest', deltas, R);
  st.company.ceoStyle = F.invest.styleTo;
  ops.invested = true;
  ops.offer = null;
  ops.minus = 0;
  note(st, R, 'COMPANY/invest', kind); note(st, R, 'COMPANY/invest');
  return true;
}

/** 대답 기다리는 투자 제안을 거절. */
export function declineOffer(st: GameState): void {
  const ops = ensureOps(st);
  if (ops.offer?.kind !== 'invest') return;
  ops.offer = null;
  note(st, RULES, 'COMPANY/invest', 'no'); note(st, RULES, 'COMPANY/invest');
}

/** 밤마다(chargeDaily): 멤버가 무너졌는지(체력 · 멘탈이 breakdown 미만) 기록. */
export function noteBreakdown(st: GameState, R: Rules): void {
  const B = R.company.breakdown;
  if (st.members.some((m) => m.state.stamina < B.stamina || m.state.mental < B.mental)) ensureOps(st).lastBreak = st.day;
}

/** 지금 떠 있는 회사 제안(없으면 null). */
export const companyOffer = (s: GameState) => s.ops?.offer ?? null;
