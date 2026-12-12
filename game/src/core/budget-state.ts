// DEC-129 ② 컴백 제작 예산(기본 · 보통 · 크게)의 값 읽기. 가져오는 것이 적어 team · activity 어디서든 불러도 고리가 안 생김.
// 고르기 · 대표 결재 판정은 budget.ts. 값은 rules.json budget(가안), 글은 data/budget.json(자리글). 화면 · 브라우저 API 없음.
import budgetJson from '../../data/budget.json';
import type { Rules } from './config';
import type { GameState } from './model';

export type BudgetLevel = 'basic' | 'normal' | 'big';
export const BUDGET_LEVELS: BudgetLevel[] = ['basic', 'normal', 'big'];
export type BudgetVerdict = 'approve' | 'hold' | 'reject';
export type BudgetStyle = '실리' | '인정' | '명분';

export interface LevelRule { costMult: number; album: number; pub: number; core: number; stage: number; extraCard: boolean }
export interface BudgetRules {
  levels: Record<BudgetLevel, LevelRule>;
  approve: { approveBar: number; holdBar: number; monthsMid: number; monthsSpan: number; trustMid: number; trustSpan: number };
  style: Record<BudgetStyle, { months: number; trust: number; normal: number; big: number }>;
  support: { reportDays: number; report: number; ceo: number };
  result: { goodRatio: number; badRatio: number; trustGood: Record<'normal' | 'big', number>; trustBad: Record<'normal' | 'big', number> };
}

/** 컴백 계획에 남는 예산 기록(숫자 없음). level = 실제 적용 단계, asked = 처음 올린 단계. 결산 신임은 settled가 한 번만 막음. */
export interface BudgetPick { asked: BudgetLevel; level: BudgetLevel; verdict: BudgetVerdict | null; day: number; settled?: boolean }

export const BUDGET_TEXT = budgetJson as unknown as {
  ui: { head: string; intro: string; costLine: string; needsOk: string; hold: string; send: string; reportHint: string; extraTag: string; fallbackTag: string; held: string };
  levels: Record<BudgetLevel, { name: string; what: string }>;
  ceo: Record<BudgetVerdict, Record<BudgetStyle, string>>;
  reason: Record<'money' | 'months' | 'trust', string>;
  fall: { normal: string; basic: string };
  basic: string;
  result: Record<'good' | 'bad', string>;
};

/** 새 저장(opening.flow 'fixed4')만 결재 단계가 열림. 옛 저장은 늘 기본. */
export const budgetOn = (st: GameState): boolean => st.opening?.flow === 'fixed4';

export const levelRule = (level: BudgetLevel | undefined, R: Pick<Rules, 'budget'>): LevelRule => R.budget.levels[level ?? 'basic'] ?? R.budget.levels.basic;
export const needsApproval = (level: BudgetLevel): boolean => level !== 'basic';
export const lowerLevel = (level: BudgetLevel): BudgetLevel => (level === 'big' ? 'normal' : 'basic');
