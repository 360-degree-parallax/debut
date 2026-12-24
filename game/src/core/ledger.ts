// 회사 장부(월말 노트북 회사 장부 탭). 잔고가 움직일 때마다 분류별로 적는다. 화면 · 브라우저 API를 쓰지 않는다.
// 분류: 사건이 정한 cat(고정비 · 정산) → 없으면 data/notebook.json의 사건 종류별 분류 → 기본값.
import nbJson from '../../data/notebook.json';
import type { GameState, Ledger } from './model';
import { RULES } from './config';

const NB = nbJson as unknown as { spendCategory: Record<string, string>; incomeCategory: Record<string, string>; notRevenue: string[] };

export function moneyCategory(kind: string, by: number): string {
  const map = by < 0 ? NB.spendCategory : NB.incomeCategory;
  return map[kind] ?? map._default ?? '기타';
}

export function freshLedger(st: GameState): Ledger {
  return {
    from: st.day, out: {}, in: {},
    start: { balance: st.company.balance, popularity: st.group.popularity, fandom: st.group.fandom, opinion: st.group.opinion },
  };
}

export function ensureLedger(st: GameState): Ledger {
  if (!st.ledger) st.ledger = freshLedger(st);
  return st.ledger;
}

export interface CashRow { day: number; label: string; by: number }
/** 닫힌 한 달(28일, DEC-239). 한 번 만들면 다시 계산하지 않음. 분류는 cashLabels 번호 */
export interface CashMonth {
  m: number; start: number; end: number;
  in: [label: number, sum: number][]; out: [label: number, sum: number][];
  /** [날, 분류, 금액]. 같은 날 · 같은 분류 · 같은 방향은 한 줄 */
  rows: [day: number, label: number, by: number][];
}

/** 최근 거래 목록(이번 주와 앞 3주)에서 읽기. from ~ to 날(둘 다 포함). 읽는 곳은 모두 이것을 씀 */
export function cashRows(st: GameState, from = 0, to = Infinity): CashRow[] {
  const d = st.dailyCash;
  const all = st.cashHistory ?? d?.entries.map((e) => ({ ...e, day: d.day })) ?? [];
  return all.filter((e) => e.day >= from && e.day <= to);
}

/**
 * 지난 달 가운데 아직 안 닫힌 것을 닫음. 날이 넘어간 직후(그날 고정비까지 잔고에 들어간 뒤)와
 * 새 거래를 적기 전에 부름. 여러 달을 건너뛰어도 차례로 한 번씩.
 */
export function closeMonths(st: GameState, days = RULES.idol.monthDays): void {
  const done = st.cashMonths?.at(-1);
  const now = Math.floor(st.day / days);
  for (let m = done ? done.m + 1 : Math.floor((st.cashFrom ?? 0) / days); m < now; m++) {
    const from = m * days, to = from + days - 1;
    const names = (st.cashLabels ??= []);
    const rows: CashMonth['rows'] = [];
    const sums = [new Map<number, number>(), new Map<number, number>()];
    let net = 0;
    for (const e of cashRows(st, from, to)) {
      let n = names.indexOf(e.label);
      if (n < 0) n = names.push(e.label) - 1;
      net += e.by;
      const side = sums[e.by > 0 ? 0 : 1]!;
      side.set(n, (side.get(n) ?? 0) + Math.abs(e.by));
      const same = rows.find((r) => r[0] === e.day && r[1] === n && r[2] > 0 === e.by > 0);
      if (same) same[2] += e.by; else rows.push([e.day, n, e.by]);
    }
    const end = st.company.balance - cashRows(st, to + 1).reduce((a, e) => a + e.by, 0);
    (st.cashMonths ??= []).push({ m, start: end - net, end, in: [...sums[0]!], out: [...sums[1]!], rows });
  }
}

/** 잔고 변화 by(원, 부호 있음)를 장부에 적음. */
export function noteMoney(st: GameState, by: number, cat: string | undefined, kind: string): void {
  if (!by) return;
  const L = ensureLedger(st);
  const c = cat ?? moneyCategory(kind, by);
  // 최근 목록은 4주만. 지우기 전에 지난 달을 닫음(닫힌 달은 cashMonths에 남음)
  closeMonths(st);
  const since = st.day - st.day % 7 - 21;
  if (!st.cashHistory) st.cashHistory = cashRows(st);
  if (st.cashHistory[0] && st.cashHistory[0].day < since) st.cashHistory = st.cashHistory.filter((e) => e.day >= since);
  st.cashHistory.push({ day: st.day, label: c, by });
  if (st.dailyCash?.day !== st.day) st.dailyCash = { day: st.day, entries: [] };
  st.dailyCash.entries.push({ label: c, by });
  const side = by < 0 ? L.out : L.in;
  side[c] = (side[c] ?? 0) + Math.abs(by);
}

export const sumOf = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

/** 그룹 매출 = 들어온 돈 중 매출이 아닌 분류(아낀 돈 등)를 뺀 것. */
export function revenueOf(L: Pick<Ledger, 'in'>): number {
  return Object.entries(L.in).filter(([k]) => !NB.notRevenue.includes(k)).reduce((a, [, v]) => a + v, 0);
}

/** 원 → 짧은 글(만원 단위). 엔진 글에 씀. */
export function won(v: number, sign = false): string {
  const pre = sign && v > 0 ? '+' : v < 0 ? '−' : '';
  const a = Math.abs(Math.round(v));
  if (a < 10000) return `${pre}${a.toLocaleString('ko-KR')}원`;
  const man = a >= 100000 ? Math.round(a / 10000) : Math.round(a / 1000) / 10;
  return `${pre}${man.toLocaleString('ko-KR')}만원`;
}
