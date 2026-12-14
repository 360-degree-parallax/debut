// DEC-129 ① 돈으로 사는 업무(외부 레슨 · 병원 동행 · 짧은 휴가 · 회식)의 값 읽기. 가져오는 것이 적어 어디서든 불러도 고리가 안 생김.
// 효과 숫자는 모두 rules.json support(가안). data/tasks.json의 업무에는 paid 표시만 있고, 불러올 때 이 값으로 효과를 채움(tasks.ts).
import type { Effects } from './effects';
import type { Rules } from './config';

export type PaidKind = 'lesson' | 'clinic' | 'leave' | 'dinner';
export interface SupportRules {
  openFeature: string;
  programs: { id: string; task: string; approach: string }[];
  lesson: { cost: number; grow: number; growMult: number; stamina: number; motivation: number; managerEnergy: number; perWeek: number };
  clinic: { cost: number };
  leave: { cost: number; stamina: number; mental: number; motivation: number; rapport: number };
  dinner: { cost: number; motivation: number; mental: number; chemi: number; rapport: number };
  minBalance: number;
}

/** 이 종류의 한 번 값(원). */
export const paidKindCost = (kind: PaidKind, R: Pick<Rules, 'support'>): number => R.support[kind].cost;

/** 종류별 성공 효과(rules support). 클리닉은 업무 틀 그대로라 비어 있음. 돈은 접근 방식 always에 따로 붙임(결과와 상관없이 나가는 몫). */
export function paidSuccess(kind: PaidKind, R: Pick<Rules, 'support'>): Effects {
  const S = R.support;
  if (kind === 'lesson') return { 'm.grow': S.lesson.grow * S.lesson.growMult, 'm.stamina': S.lesson.stamina, 'm.motivation': S.lesson.motivation };
  if (kind === 'leave') return { 'm.stamina': S.leave.stamina, 'm.mental': S.leave.mental, 'm.motivation': S.leave.motivation, 'm.rapport': S.leave.rapport };
  if (kind === 'dinner') return { 'all.motivation': S.dinner.motivation, 'all.mental': S.dinner.mental, 'all.chemi': S.dinner.chemi, 'all.rapport': S.dinner.rapport };
  return {};
}
