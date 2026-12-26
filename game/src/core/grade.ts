// 실력 → 등급 글자. 화면 없는 순수 함수.
// 실력 등급(수첩 · 연습 결과): 표시 점수(10,000점, 내부 실력 × pointScale)를 반올림한 값으로 가름(DEC-108, 2026-12-14 9단).
// 반올림한 표시 점수로 가르므로 6500으로 보이면 늘 A — 경계에서 점수와 등급이 어긋나지 않음. 경계 = config notebook.skillGrade.
export const SKILL_GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'] as const;
export type SkillGradeLetter = (typeof SKILL_GRADES)[number];
export type SkillGradeFloors = Record<SkillGradeLetter, number>;

/** 표시 점수(반올림한 정수) → 등급. 0 아래는 F. */
export function gradeOfScore(score: number, floors: SkillGradeFloors): SkillGradeLetter {
  let out: SkillGradeLetter = 'F';
  for (const g of SKILL_GRADES) if (score >= floors[g]) out = g;
  return out;
}

/** 내부 실력 값 → 등급(표시 점수와 같은 반올림 기준). */
export function skillGrade(value: number, floors: SkillGradeFloors, pointScale: number): SkillGradeLetter {
  return gradeOfScore(Math.round(value * pointScale), floors);
}

/** 다음 등급 글자(최고면 null). */
export const nextGrade = (g: SkillGradeLetter): SkillGradeLetter | null => SKILL_GRADES[SKILL_GRADES.indexOf(g) + 1] ?? null;

/** 반 단계: 한 등급 구간의 위쪽 절반이면 「+」. 최고 등급에는 없다. 등급이 오르는 사건(축하 · 대사)은 글자 등급만 본다. */
export interface GradeStep { grade: SkillGradeLetter; plus: boolean; /** 화면 글 「E+」 */ label: string }
export function gradeStep(score: number, floors: SkillGradeFloors): GradeStep {
  const grade = gradeOfScore(score, floors), next = nextGrade(grade);
  const plus = !!next && score >= (floors[grade] + floors[next]) / 2;
  return { grade, plus, label: grade + (plus ? '+' : '') };
}

/** 팀 등급(홈 상단): 팀 본업 평균 ÷ 평가 기준 비율을 S~D 5단으로 — 실력 등급과 별개. */
export type TeamGradeLetter = 'S' | 'A' | 'B' | 'C' | 'D';
export interface TeamGradeEdges { S: number; A: number; B: number; C: number }
export function ratioGrade(value: number, edges: TeamGradeEdges): TeamGradeLetter {
  if (value >= edges.S) return 'S';
  if (value >= edges.A) return 'A';
  if (value >= edges.B) return 'B';
  if (value >= edges.C) return 'C';
  return 'D';
}
