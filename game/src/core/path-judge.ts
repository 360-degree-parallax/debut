// 결말 판정. 저장을 읽기만 하고 바꾸지 않는다(정한 결과를 적는 것은 path-end.ts).
// 차례: 강제(X1 → X2 → X7) → 특별 제안(고르거나 거절) → 고른 분야에서 먼저 볼 것(D4 · C4 · A4) → 앞 번호부터 첫 결말 → 그 분야의 기본.
import json from '../../data/endings.json';
import type { GameState } from './model';
import { owes, PATH, score, tagged, type Field, type WorkTable } from './path';
import type { Cond } from './stat';
import { check } from './story-mark';

export type Need = { t: string } & ({ field: Field; min: number } | { work: string; not?: true } | { tag: string; min: number } | { debt: string; not?: true } | { if: Cond });
export interface Line { text: string; who?: string; if?: Cond }
export interface ResultDef {
  id: string; group: Field | 'X'; order: number;
  /** forced 강제 → offer 고르거나 거절 → urgent 그 분야에서 먼저 → field 차례대로 → base 그 분야의 기본 */
  kind: 'forced' | 'offer' | 'urgent' | 'field' | 'base';
  title: string; /** 마지막 질문의 짧은 이름 · 하는 일 */ name: string; act: string; art: string; pos?: string;
  hint: string; need: Need[]; preview: string; lines: Line[]; four: Record<string, Line[]>;
  /** 갖추지 못하면 대신 갈 결말(F5 → A5) */ instead?: string;
}
export interface EndingTable extends WorkTable { ui: Record<string, string>; results: ResultDef[]; mine: Record<string, { near: string; far: string }> & { near: number } }
/** 결말(data/endings.json)과 기록(data/work-log.json)을 함께 본다 */
export const END = { ...PATH, ...json } as unknown as EndingTable;

export interface Verdict { id: string; rule: ResultDef['kind'] | 'instead'; /** 갖춘 조건 */ proof: string[]; /** 근거가 된 기록 */ works: string[] }
export interface Out { id: string; miss: string[]; /** 기록을 시작하기 전의 일이라 알 수 없는 조건 */ unknown?: true }
export interface Judged { forced?: Verdict; offers: Verdict[]; fields: Partial<Record<Field, Verdict>>; out: Out[] }

function met(s: GameState, n: Need, t: EndingTable): boolean {
  if ('field' in n) return score(s, n.field, t) >= n.min;
  if ('work' in n) return !!s.path?.works[n.work] !== !!n.not;
  if ('tag' in n) return tagged(s, n.tag, t) >= n.min;
  if ('debt' in n) return owes(s, n.debt, t) !== !!n.not;
  return check(s, n.if);
}
const worksOf = (s: GameState, r: ResultDef, t: EndingTable): string[] => [...new Set(r.need.flatMap((n) =>
  'work' in n && s.path?.works[n.work] ? [n.work] : 'tag' in n || 'field' in n
    ? Object.keys(s.path?.works ?? {}).filter((id) => ('tag' in n ? t.works[id]?.tag === n.tag : t.works[id]?.field === n.field)) : []))];

export function judge(s: GameState, t: EndingTable = END): Judged {
  const out: Out[] = [], ok = new Map<string, Verdict>();
  const sorted = [...t.results].sort((a, b) => a.order - b.order), late = (s.path?.from ?? 1) > t.spans[0]![1];
  for (const r of sorted) {
    const miss = r.need.filter((n) => !met(s, n, t));
    if (miss.length) out.push({ id: r.id, miss: miss.map((n) => n.t), ...(late && miss.some((n) => 'field' in n || 'work' in n && !n.not) ? { unknown: true as const } : {}) });
    else ok.set(r.id, { id: r.id, rule: r.kind, proof: r.need.map((n) => n.t), works: worksOf(s, r, t) });
  }
  const of = (kind: ResultDef['kind'], group?: string) => sorted.filter((r) => r.kind === kind && (!group || r.group === group) && ok.has(r.id)).map((r) => ok.get(r.id)!);
  const fields: Judged['fields'] = {};
  for (const f of t.fields) {
    const v = of('urgent', f.id)[0] ?? of('field', f.id)[0] ?? of('base', f.id)[0];
    // 기본 결말도 조건을 못 갖추면 다른 분야의 기본으로(F5 인수 서명이 없으면 A5)
    const base = sorted.find((r) => r.kind === 'base' && r.group === f.id), other = !v && base?.instead ? ok.get(base.instead) : undefined;
    if (v) fields[f.id] = v; else if (other) fields[f.id] = { ...other, rule: 'instead' };
  }
  const forced = of('forced')[0];
  return { ...(forced ? { forced } : {}), offers: of('offer'), fields, out };
}
/** 고른 것(분야 또는 특별 제안의 id)으로 정해지는 결말. 강제가 있으면 무엇을 골라도 그것 */
export function resolve(s: GameState, pick: string, t: EndingTable = END): Verdict | undefined {
  const j = judge(s, t);
  return j.forced ?? j.offers.find((v) => v.id === pick) ?? j.fields[pick as Field];
}
export const resultOf = (id: string, t: EndingTable = END): ResultDef | undefined => t.results.find((r) => r.id === id);
