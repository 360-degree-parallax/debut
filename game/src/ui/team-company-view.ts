// TEAM 「회사 성장」(DEC-383) 화면에 쓸 값. 읽기만 함: 판정은 tierUpCheck, 살 수 있는지는 buyBlock 그대로.
// 바깥 평판의 숫자는 숨김이라 이뤘는지만 냄.
import type { GameState } from '../core/model';
import { R } from '../game';
import { buyBlock, facilityCount, type FacilityId } from '../core/company-growth';
import { ensureOps, fixedPerMonth, tierUpCheck } from '../core/company';
import { GOALS } from '../core/notebook';
import { won } from '../core/ledger';
import rules from '../../config/rules.json';
import { TEAM, fill } from './team-view';
import { OFFICE_BG, ROOM_ART } from './new-art';

const T = TEAM.office;
/** 이 화면의 돈 표기: 「540만원」 → 「540만」(만 원 아래는 그대로) */
export const man = (v: number) => won(v === 0 ? 0 : v).replace(/만원$/, '만');
/** 뒤에 흐리게 깔리는 사무실 그림(체급마다) */
export const COMPANY_ART: Record<string, string> = { 신생: ROOM_ART.office!, 중소: OFFICE_BG, 중견: OFFICE_BG, 대형: OFFICE_BG, 공룡: OFFICE_BG };
export const FACILITY_ART: Record<FacilityId, string> = { practice: ROOM_ART.day!, booth: ROOM_ART.record! };

/** 조건 한 줄. fill = 막대(0~1). 셀 수 있는 것은 have / need, 아니면 말(value) */
export interface Condition { name: string; done: boolean; fill: number; value?: string; have?: string; need?: string }

/** 다음 체급 조건 하나씩. 가장 큰 회사면 to = null */
export function conditions(s: GameState): { to: string | null; rows: Condition[] } {
  const ops = s.ops ?? ensureOps({ ...s } as GameState);
  const goalsDone = new Set(Object.keys(s.goals ?? {}));
  const up = tierUpCheck(s, ops, goalsDone, R);
  const rule = R.company.tierUp.find((x) => x.to === up.to);
  if (!up.to || !rule) return { to: null, rows: [] };
  const yesNo = (name: string, done: boolean): Condition => ({ name, done, fill: done ? 1 : 0, value: done ? T.done : T.notYet });
  const rows = rule.goals.map((g) => yesNo(GOALS.find((x) => x.id === g)?.label ?? g, goalsDone.has(g)));
  if (rule.plusMonths > 0) {
    const n = rule.plusMonths;
    const recent = ops.history.filter((h) => h.tier === s.company.tier).slice(-n);
    const name = fill(T.net, { n });
    const done = !up.missing.includes(`최근 ${n}달 손익 합 플러스`);
    if (done) rows.push(yesNo(name, true));
    else if (recent.length < n) rows.push({ name, done, fill: recent.length / n, have: String(recent.length), need: fill(T.months, { n }) });
    else rows.push({ name, done, fill: 0, value: man(recent.reduce((a, h) => a + h.net, 0)) });
  }
  if (rule.opinionMonths > 0) rows.push(yesNo(T.opinion, !up.missing.includes('바깥 평판')));
  if (rule.fixedMonths > 0) {
    const need = fixedPerMonth(s.company.tier, R, ops.cuts) * rule.fixedMonths;
    rows.push({ name: T.cash, done: !up.missing.includes(`고정비 ${rule.fixedMonths}달치 잔고`), fill: need > 0 ? Math.max(0, Math.min(1, s.company.balance / need)) : 1, have: man(s.company.balance), need: man(need) });
  }
  return { to: up.to, rows };
}

/** 올라가면 수입이 몇 배인지(다음 체급이 없으면 0) */
export function incomeTimes(s: GameState, to: string | null): number {
  const income = R.company.tierIncome;
  return to ? Math.round((income[to]! / income[s.company.tier]!) * 10) / 10 : 0;
}

export interface FacilityCard { id: FacilityId; name: string; fx: string; art: string; price: string; state: 'open' | 'money' | 'full'; /** 모자란 돈 */ short: string; /** 설치 후 잔고 */ rest: string }
export function facilityCards(s: GameState): FacilityCard[] {
  const items = rules.companyGrowth.facilities.value;
  return (Object.keys(items) as FacilityId[]).map((id) => {
    const item = items[id];
    return {
      id, name: T[id], fx: T[`${id}Fx`], art: FACILITY_ART[id],
      price: item.upkeep ? man(item.price) + ' · ' + fill(T.upkeep, { target: man(item.upkeep) }) : man(item.price),
      state: buyBlock(s, id) ?? 'open',
      short: man(item.price + rules.companyGrowth.buyMinBalance.value - s.company.balance),
      rest: man(s.company.balance - item.price),
    };
  });
}

/** 사무실 작은 글에 쓰는, 지금 살 수 있는 첫 시설 */
export function buyableFacility(s: GameState): { name: string; price: string } | null {
  const items = rules.companyGrowth.facilities.value;
  const id = (Object.keys(items) as FacilityId[]).find((x) => !facilityCount(s, x) && !buyBlock(s, x));
  return id ? { name: T[id], price: man(items[id].price) } : null;
}
