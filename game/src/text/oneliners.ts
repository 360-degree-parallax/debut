// 관계 한줄평(87개). 셀 = 대상 유형 × 띠. 기억 조건 문장 우선, 없으면 기본 2개 중 결정적 선택.
// 선택은 저장하고, 같은 셀이면 다시 뽑지 않는다(새로고침 재추첨 없음). 숫자 · 꼬리표 이름은 내보내지 않음.
import data from '../../data/oneliners.json';
import type { Rules } from '../core/config';
import { usableMemories } from '../core/memory';
import { pairKey, type GameState } from '../core/model';
import { band3, loyalStep, mgrType, pairType } from '../core/relations';
import { hashStr } from '../core/rng';
import { render } from './josa';

export interface OneLiner {
  id: string;
  target: 'manager' | 'pair' | 'company';
  state: string;
  band: string;
  memory_any: string[];
  text: string;
  weight: number;
}
export const ONELINERS = data as OneLiner[];

export type Subject =
  | { target: 'manager'; member: string }
  | { target: 'company'; member: string }
  | { target: 'pair'; a: string; b: string };

/** 지금 값으로 셀(state, band)을 계산. */
export function cellOf(st: GameState, s: Subject, R: Rules): { state: string; band: string } {
  if (s.target === 'manager') {
    const rel = st.rel.mgr[s.member]!;
    return { state: mgrType(rel), band: `가드_${band3(rel.guard, R.guardCrackBands)}` };
  }
  if (s.target === 'company') {
    const step = loyalStep(st.rel.loyal[s.member] ?? 0, R.loyalBands);
    return { state: step, band: `로열_${step}` };
  }
  const rel = st.rel.pairs[pairKey(s.a, s.b)]!;
  return { state: pairType(rel, st, R), band: `크랙_${band3(rel.crack, R.guardCrackBands)}` };
}

function subjectKey(s: Subject): string {
  return s.target === 'pair' ? `pair:${pairKey(s.a, s.b)}` : `${s.target}:${s.member}`;
}

/** 이 문장의 기억 조건이 지금 충족되는가(주체가 실제로 아는 활성/미해결 기억). */
function memoryOk(st: GameState, s: Subject, line: OneLiner): boolean {
  if (line.memory_any.length === 0) return true;
  const owners: [string, string][] =
    s.target === 'manager' ? [[s.member, 'manager']]
      : s.target === 'company' ? [[s.member, 'company']]
        : [[s.a, s.b], [s.b, s.a]];
  return owners.some(([o, t]) => usableMemories(st, o, t).some((m) => line.memory_any.includes(m.tag)));
}

function nameOf(st: GameState, id: string): string {
  return st.members.find((m) => m.id === id)?.name ?? id;
}

export interface PickedLine { id: string; text: string; cell: string }

/** 한줄평 고르기. save=true면 선택을 state.textPicks에 저장. */
export function pickOneLiner(st: GameState, s: Subject, R: Rules, save = true): PickedLine | null {
  const cell = cellOf(st, s, R);
  const cellKey = `${cell.state}|${cell.band}`;
  const sk = subjectKey(s);
  const pool = ONELINERS.filter((l) => l.target === s.target && l.state === cell.state && l.band === cell.band);
  if (pool.length === 0) return null;
  const prev = st.textPicks[sk];
  if (prev && prev.key === cellKey) {
    const line = pool.find((l) => l.id === prev.id);
    // 기억 문장인데 그 기억이 해결 · 만료됐으면 사실이 아니게 됨 → 기본형으로 교체
    if (line && memoryOk(st, s, line)) return finish(st, s, line, cellKey);
  }
  const memLines = pool.filter((l) => l.memory_any.length > 0 && memoryOk(st, s, l));
  const basic = pool.filter((l) => l.memory_any.length === 0);
  const cands = memLines.length ? memLines : basic;
  const line = cands[hashStr(`${sk}|${cellKey}|${st.day}`) % cands.length]!;
  if (save) st.textPicks[sk] = { key: cellKey, id: line.id };
  return finish(st, s, line, cellKey);
}

function finish(st: GameState, s: Subject, line: OneLiner, cellKey: string): PickedLine {
  const vars: Record<string, string> =
    s.target === 'pair' ? { 이름A: nameOf(st, s.a), 이름B: nameOf(st, s.b) } : { 이름: nameOf(st, s.member) };
  const text = render(line.text, vars) ?? '관계에 특별히 적을 만한 변화는 없다.';
  return { id: line.id, text, cell: cellKey };
}
