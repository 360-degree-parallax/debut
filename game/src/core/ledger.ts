// 회사 장부(월말 노트북 회사 장부 탭). 잔고가 움직일 때마다 분류별로 적는다. 화면 · 브라우저 API를 쓰지 않는다.
// 분류: 사건이 정한 cat(고정비 · 정산) → 없으면 data/notebook.json의 사건 종류별 분류 → 기본값.
import nbJson from '../../data/notebook.json';
import type { GameState, Ledger } from './model';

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

/** 잔고 변화 by(원, 부호 있음)를 장부에 적음. */
export function noteMoney(st: GameState, by: number, cat: string | undefined, kind: string): void {
  if (!by) return;
  const L = ensureLedger(st);
  const c = cat ?? moneyCategory(kind, by);
  const since=st.day-st.day%7-21;
  if(!st.cashHistory)st.cashHistory=(st.dailyCash?.entries??[]).map(e=>({...e,day:st.dailyCash!.day}));
  if(st.cashHistory[0] && st.cashHistory[0].day<since)st.cashHistory=st.cashHistory.filter(e=>e.day>=since);
  st.cashHistory.push({day:st.day,label:c,by});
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
