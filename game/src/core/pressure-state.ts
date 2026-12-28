// DEC-128 돈 압박 · 멤버 지루함의 가벼운 값 읽기(가져오는 것이 적어 어디서든 불러도 고리가 안 생김). 밤 처리는 pressure.ts.
import pressureJson from '../../data/pressure.json';
import type { Rules } from './config';
import type { GameState, PressureState } from './model';

export interface PressureRulesValue {
  debtDaysWarn: number; debtDaysLimitTraining: number; trainFeeMult: number; extendedDebtDays:number; extendedFeeMult:number;
  paidCards: number; paidCardDays: number; paidTasks: string[];
  boredomDays: number; boredomDrop: number; boredomEvery: number;
}
export type PressureRules = PressureRulesValue;
export const PRESSURE_TEXT = pressureJson as unknown as {
  debt: { warn: string[]; limit: string[] };
  card: { title: string; reason: string[] };
  bored: string[];
  goal: { pop: string };
  evalStage: { label: string; fail: string; later: string; how?: string };
};

/** 새 저장(opening.flow 'fixed4')만. */
export const pressureOn = (st: GameState): boolean => st.opening?.flow === 'fixed4';
export function ensurePressure(st: GameState): PressureState {
  return (st.pressure ??= { debtDays: 0, warned: false, limited: false, bored: {}, told: {} });
}
/** 돈 압박 단계: 0 없음 · 1 경고(대표가 말함) · 2 제한(연습실 비용 오름 · 돈 되는 일 카드). 새 저장만. */
export function debtStage(st: GameState): 0 | 1 | 2 {
  if (!pressureOn(st) || !st.pressure) return 0;
  return st.pressure.limited ? 2 : st.pressure.warned ? 1 : 0;
}
/** 연습 업무 레슨비 배수(둘째 단계에서만 오름). */
export const trainFeeMult = (st: GameState, R: Rules): number => debtStage(st)!==2?1:(st.pressure?.debtDays??0)>=R.pressure.extendedDebtDays?R.pressure.extendedFeeMult:R.pressure.trainFeeMult;
/** 멤버가 지금 지루함이 이어진 날 수(테스트 · 화면은 숫자로 안 보임). */
export const boredDays = (st: GameState, id: string): number => st.pressure?.bored[id] ?? 0;
