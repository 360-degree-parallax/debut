// 회사 통장 표시: 카드 → 상세 → 예약 → 결과가 같은 함수로 글을 만든다(순수 함수, 화면 · 브라우저 API 없음).
// 부호: 음수 −(U+2212) · 양수 + · 0은 부호 없이 0원. 색이 없어도 「지출 · 수입 · 순수입 · 예상」 낱말과 부호로 구분된다.
import text from '../../data/offer-card.json';
import { won } from './ledger';

export const SETTLE_TEXT = text.money;
/** neg 지출 · pos 수입 · zero 0원 · mixed 결과에 따라 달라짐(고정 수익 색 금지) · unknown 미정 */
export type SettleTone = 'neg' | 'pos' | 'zero' | 'mixed' | 'unknown';
export type SettleKind = 'none' | 'unknown' | 'expense' | 'income' | 'net' | 'range';
/** cost = 먼저 나가는 돈(0 이상) · in = 결과에 따른 수입 범위(0 이상) · net = in − cost */
export interface Settle { kind: SettleKind; cost: number; inLo: number; inHi: number; netLo: number; netHi: number }
export interface SettleLine { label: string; text: string; tone: SettleTone }

const r = (v: number) => Math.round(v);
/** known=false면 정산 미정(0원 · 무료로 단정하지 않음). 금액은 원 단위. */
export function makeSettle(known: boolean, cost: number, inLo: number, inHi: number): Settle {
  const c = Math.max(0, r(cost)), lo = r(Math.min(inLo, inHi)), hi = r(Math.max(inLo, inHi));
  const netLo = lo - c, netHi = hi - c;
  const kind: SettleKind = !known ? 'unknown' : lo !== hi ? 'range' : hi === 0 && c === 0 ? 'none' : hi === 0 ? 'expense' : c === 0 ? 'income' : 'net';
  return { kind, cost: c, inLo: lo, inHi: hi, netLo, netHi };
}
/** 금액 하나: 「−3만원」 · 「+5만원」 · 「0원」. */
export const signed = (v: number): string => won(v === 0 ? 0 : v, true);
const tone = (v: number): SettleTone => (v < 0 ? 'neg' : v > 0 ? 'pos' : 'zero');
/** 「−3만~+5만원」: 둘 다 만원 단위면 앞 단위를 생략. */
export function signedRange(lo: number, hi: number): string {
  const a = signed(lo), b = signed(hi);
  return a.endsWith('만원') && b.endsWith('만원') ? `${a.slice(0, -1)}~${b}` : `${a}~${b}`;
}
const named = (label: string, name?: string, extra = '') => (name ? `${label} · ${name}${extra}` : `${label}${extra}`);
/** 카드 한 줄. item = 항목 이름(예: 대관비 · 출연료, 없으면 생략). */
export function settleLine(st: Settle, item?: { expense?: string; income?: string }): SettleLine {
  const T = SETTLE_TEXT;
  switch (st.kind) {
    case 'none': return { label: T.title, text: T.none, tone: 'zero' };
    case 'unknown': return { label: T.title, text: T.unknown, tone: 'unknown' };
    case 'expense': return { label: T.title, text: `${T.expense} · ${item?.expense ? item.expense + ' ' : ''}${signed(-st.cost)}`, tone: 'neg' };
    case 'income': return { label: T.title, text: `${T.income} · ${item?.income ? item.income + ' ' : ''}${signed(st.inHi)}`, tone: 'pos' };
    case 'net': {
      const n = st.netHi;
      const word = n > 0 ? T.netIn : n < 0 ? T.netOut : T.netZero;
      return { label: T.title, text: `${word} ${signed(n)}`, tone: tone(n) };
    }
    case 'range': return { label: T.title, text: `${T.range} ${signedRange(st.netLo, st.netHi)}`, tone: 'mixed' };
  }
}
/** 상세: 지출 · 수입 항목을 따로, 그 아래 합계. 카드 줄과 같은 낱말 · 부호. */
export function settleDetail(st: Settle, item?: { expense?: string; income?: string }): SettleLine[] {
  const T = SETTLE_TEXT;
  if (st.kind === 'none' || st.kind === 'unknown') return [settleLine(st, item)];
  const out: SettleLine[] = [];
  if (st.cost > 0) out.push({ label: T.expense, text: named(T.expense, item?.expense, ` ${signed(-st.cost)}`), tone: 'neg' });
  if (st.inHi > 0) out.push({ label: T.income, text: named(T.income, item?.income, ` ${st.inLo === st.inHi ? signed(st.inHi) : signedRange(st.inLo, st.inHi)}`), tone: st.inLo === st.inHi ? 'pos' : 'mixed' });
  if (st.cost > 0 && st.inHi > 0) out.push(settleLine(st, item));
  return out;
}
/** 예약 전 선지출 검사에 쓰는 값: 먼저 나가는 돈. */
export const upfront = (st: Settle): number => st.cost;
