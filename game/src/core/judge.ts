// 판정: 기술 단계 + 자질 (+ 관계) → 성공 가능성(%) · d100 · 4단계. 식은 가안, 공개는 DEC-073.
import type { Rules } from './config';
import { adjustment } from './recovery';
import { skillLevel } from './manager';
import type { GameState, Grade, Roll } from './model';
import type { Rng } from './rng';

export interface CheckSpec { task?: string; partner?: string; skill: string | null; apt?: string; mod?: number; members?: string[] }

export function chance(st: GameState, c: CheckSpec, R: Rules): number {
  const J = R.judge;
  let t = J.base + (c.mod ?? 0);
  if (c.skill) t += skillLevel(st, c.skill, R) * J.perLevel;
  if (c.apt) t += ((st.manager.apt[c.apt] ?? 50) - 50) * J.aptWeight;
  if (c.members?.length) {
    const avg = c.members.reduce((a, id) => a + (st.rel.mgr[id]?.rapport ?? 50), 0) / c.members.length;
    t += (avg - 50) * J.relWeight;
  }
  if (c.task) t += c.partner ? adjustment(st, 'train_joint', [...(c.members ?? []), c.partner]) : adjustment(st, c.task, c.members ?? []); // 지난 실패의 부담 · 회복 준비
  return Math.round(Math.max(J.min, Math.min(J.max, t)));
}

export function gradeOf(target: number, roll: number, R: Rules): Grade {
  const J = R.judge;
  if (roll <= Math.max(1, Math.round(target * J.greatShare))) return 'great';
  if (roll <= target) return 'success';
  if (roll > 100 - Math.max(1, Math.round((100 - target) * J.botchShare))) return 'botch';
  return 'fail';
}

export function rollCheck(st: GameState, c: CheckSpec, rng: Rng, R: Rules): Roll {
  const target = chance(st, c, R);
  const roll = rng.int(1, 100);
  return { target, roll, grade: gradeOf(target, roll, R), skill: c.skill };
}

export const GRADE_NAME: Record<Grade, string> = { great: '대성공', success: '성공', fail: '실패', botch: '대실패' };
