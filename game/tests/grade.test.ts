import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { SKILL_GRADES, gradeOfScore, nextGrade, ratioGrade, skillGrade } from '../src/core/grade';
import { SKILLS } from '../src/core/model';
import { points } from '../src/core/points';

const FL = R.notebook.skillGrade;
const SC = R.studio.pointScale;

describe('실력 등급 9단(표시 1,000점)', () => {
  it('경계는 사용자 확정 값', () => {
    expect(FL).toEqual({ F: 0, E: 100, D: 200, C: 350, B: 500, A: 650, S: 800, SS: 900, SSS: 1000 });
    expect(SKILL_GRADES.map((g) => FL[g])).toEqual([0, 100, 200, 350, 500, 650, 800, 900, 1000]);
  });
  it('경계 점수가 그 등급, 1점 아래는 바로 아래 등급', () => {
    SKILL_GRADES.forEach((g, i) => {
      expect(gradeOfScore(FL[g], FL)).toBe(g);
      if (i > 0) expect(gradeOfScore(FL[g] - 1, FL)).toBe(SKILL_GRADES[i - 1]);
    });
    expect(gradeOfScore(0, FL)).toBe('F');
    expect(gradeOfScore(-5, FL)).toBe('F');
  });
  it('내부 값은 표시 점수와 같은 반올림 — 650으로 보이면 A, 649로 보이면 B', () => {
    for (const g of SKILL_GRADES.slice(1)) {
      const edge = FL[g] / SC;
      expect(skillGrade(edge, FL, SC)).toBe(g);
      expect(skillGrade(edge - 0.04, FL, SC)).toBe(g); // 64.96 → 650점으로 보임
      expect(points(edge - 0.04, R)).toBe(FL[g]);
      expect(skillGrade(edge - 0.06, FL, SC)).not.toBe(g); // 64.94 → 649점으로 보임
      expect(points(edge - 0.06, R)).toBe(FL[g] - 1);
    }
    expect(skillGrade(99.96, FL, SC)).toBe('SSS');
    expect(skillGrade(100, FL, SC)).toBe('SSS');
  });
  it('어느 값에서도 보이는 점수와 등급이 같은 칸', () => {
    for (let v = 0; v <= 100; v += 0.01) {
      const score = points(v, R);
      const g = skillGrade(v, FL, SC);
      const n = nextGrade(g);
      expect(score).toBeGreaterThanOrEqual(FL[g]);
      if (n) expect(score).toBeLessThan(FL[n]);
    }
  });
  it('다음 등급', () => {
    expect(nextGrade('F')).toBe('E');
    expect(nextGrade('SS')).toBe('SSS');
    expect(nextGrade('SSS')).toBeNull();
  });
});

describe('팀 등급(비율, 실력 등급과 별개)', () => {
  it('경계 이상이 그 등급', () => {
    const E = { S: 1.15, A: 1, B: 0.9, C: 0.75 };
    expect([1.2, 1.15, 1.14, 1, 0.9, 0.75, 0.74].map((v) => ratioGrade(v, E))).toEqual(['S', 'S', 'A', 'A', 'B', 'C', 'D']);
  });
});

describe('고정 4인 시작 실력(opening.fixed4Start)', () => {
  const bands = { weak: [30, 80], lacking: [80, 150], avg: [150, 230], strong: [250, 350], sign: [400, 450] } as const;
  const vals = Object.entries(R.opening.fixed4Start).flatMap(([id, row]) => SKILLS.map((k) => ({ id, k, p: points(row[k]!, R) })));
  it('네 명 × 7개 = 28개', () => {
    expect(Object.keys(R.opening.fixed4Start)).toEqual(['T01', 'T02', 'T03', 'T20']);
    expect(vals).toHaveLength(28);
  });
  it('모두 약점 ~ 대표 강점 띠(30~450) 안, 띠 사이 빈 값(230~250 · 350~400)은 없음', () => {
    for (const v of vals) {
      expect(v.p, `${v.id} ${v.k}`).toBeGreaterThanOrEqual(30);
      expect(v.p, `${v.id} ${v.k}`).toBeLessThanOrEqual(450);
      expect(v.p > 230 && v.p < 250, `${v.id} ${v.k} ${v.p}`).toBe(false);
      expect(v.p > 350 && v.p < 400, `${v.id} ${v.k} ${v.p}`).toBe(false);
    }
  });
  it('띠마다 하나 이상 있고 대부분이 D 이하(내려간 척도)', () => {
    const inBand = ([a, b]: readonly [number, number]) => vals.filter((v) => v.p >= a && v.p <= b).length;
    for (const b of Object.values(bands)) expect(inBand(b)).toBeGreaterThan(0);
    const sorted = vals.map((v) => v.p).sort((a, b) => a - b);
    expect(sorted[13]!).toBeLessThanOrEqual(200); // 중앙값 D 이하
    expect(sorted[13]!).toBeGreaterThanOrEqual(150);
  });
  it('시그니처: 진태건 댄스 · 남도하 매혹이 가장 높은 값, 래핑은 넷 모두 약한 쪽', () => {
    const S = R.opening.fixed4Start;
    expect(points(S.T02!.dance!, R)).toBeGreaterThanOrEqual(400);
    expect(points(S.T03!.allure!, R)).toBeGreaterThanOrEqual(400);
    for (const id of Object.keys(S)) {
      const row = S[id]!;
      expect(points(row.rap!, R)).toBeLessThanOrEqual(100);
    }
    expect(Object.entries(S.T02!).sort((a, b) => b[1] - a[1])[0]![0]).toBe('dance');
    expect(Object.entries(S.T03!).sort((a, b) => b[1] - a[1])[0]![0]).toBe('allure');
  });
});
