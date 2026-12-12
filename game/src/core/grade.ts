// 실력 값 → 등급 글자(와이어프레임 v2 ⑥, DEC-108). 화면 없는 순수 함수. 경계는 config notebook.skillGrade.
export type SkillGradeLetter = 'S' | 'A' | 'B' | 'C' | 'D';
export interface SkillGradeEdges { S: number; A: number; B: number; C: number }

/** 경계 이상이면 그 등급, C 경계 미만은 D. */
export function skillGrade(value: number, edges: SkillGradeEdges): SkillGradeLetter {
  if (value >= edges.S) return 'S';
  if (value >= edges.A) return 'A';
  if (value >= edges.B) return 'B';
  if (value >= edges.C) return 'C';
  return 'D';
}
