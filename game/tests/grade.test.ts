import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { growthAmount } from '../src/core/effects';
import { SKILL_GRADES, gradeOfScore, nextGrade, ratioGrade, skillGrade } from '../src/core/grade';
import { SKILLS } from '../src/core/model';
import { points } from '../src/core/points';
import { finishPrologue, newOpeningGame } from '../src/core/opening';
import { TEST_FIXTURE as F } from '../src/core/config';

const FL = R.notebook.skillGrade;
const SC = R.studio.pointScale;

describe('실력 등급 9단(표시 10,000점)', () => {
  it('경계는 사용자 확정 값', () => {
    expect(FL).toEqual({ F: 0, E: 1000, D: 2000, C: 3500, B: 5000, A: 6500, S: 8000, SS: 9000, SSS: 10000 });
    expect(SKILL_GRADES.map((g) => FL[g])).toEqual([0, 1000, 2000, 3500, 5000, 6500, 8000, 9000, 10000]);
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
      expect(skillGrade(edge - 0.004, FL, SC)).toBe(g); // 64.996 → 650점으로 보임
      expect(points(edge - 0.004, R)).toBe(FL[g]);
      expect(skillGrade(edge - 0.006, FL, SC)).not.toBe(g); // 64.994 → 649점으로 보임
      expect(points(edge - 0.006, R)).toBe(FL[g] - 1);
    }
    expect(skillGrade(99.996, FL, SC)).toBe('SSS');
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

describe('첫 주 성장(DEC-237)', () => {
  it('1주차(내부 날 0~6)의 성장은 2주차와 같음', () => {
    const st = newOpeningGame(5, R, F, 'fixed4');
    finishPrologue(st, 'x', 'f', 'nerve', R, F);
    st.firstWeek08 = { personal: [] } as never;
    st.day = 0; const a = growthAmount(st, 'T01', 'vocal', 1, R);
    st.day = 7; expect(growthAmount(st, 'T01', 'vocal', 1, R)).toBeCloseTo(a, 10);
  });
});

describe('고정 4인 시작 실력(opening.fixed4Start)', () => {
  const bands = { weak: [300, 500], lacking: [500, 1200], avg: [1200, 2000], strong: [2200, 3200], sign: [3700, 4200] } as const;
  const vals = Object.entries(R.opening.fixed4Start).flatMap(([id, row]) => SKILLS.map((k) => ({ id, k, p: points(row[k]!, R) })));
  it('네 명 × 7개 = 28개', () => {
    expect(Object.keys(R.opening.fixed4Start)).toEqual(['T01', 'T02', 'T03', 'T20']);
    expect(vals).toHaveLength(28);
  });
  it('모두 약점 ~ 대표 강점 띠(300~4200) 안, 띠 사이 빈 값(2000~2200 · 3200~3700)은 없음', () => {
    for (const v of vals) {
      expect(v.p, `${v.id} ${v.k}`).toBeGreaterThanOrEqual(300);
      expect(v.p, `${v.id} ${v.k}`).toBeLessThanOrEqual(4200);
      expect(v.p > 2000 && v.p < 2200, `${v.id} ${v.k} ${v.p}`).toBe(false);
      expect(v.p > 3200 && v.p < 3700, `${v.id} ${v.k} ${v.p}`).toBe(false);
    }
  });
  it('띠마다 하나 이상 있고 대부분이 D 이하(내려간 척도)', () => {
    const inBand = ([a, b]: readonly [number, number]) => vals.filter((v) => v.p >= a && v.p <= b).length;
    for (const b of Object.values(bands)) expect(inBand(b)).toBeGreaterThan(0);
    const sorted = vals.map((v) => v.p).sort((a, b) => a - b);
    expect(sorted[13]!).toBeLessThanOrEqual(1700); // 중앙값 D 이하
    expect(sorted[13]!).toBeGreaterThanOrEqual(1200);
  });
  it('개인 총점과 본업 격차는 100점 이내, 팀 총점과 본업 총점은 유지', () => {
    const rows = Object.values(R.opening.fixed4Start);
    const total = rows.map(row => SKILLS.reduce((n,k) => n + row[k]!, 0));
    const core = rows.map(row => row.vocal! + row.dance! + row.rap!);
    for (const values of [total,core]) {
      expect(points(Math.max(...values) - Math.min(...values), R)).toBeLessThanOrEqual(100);
    }
    expect(total.reduce((a,b) => a+b,0)).toBe(506);
    expect(core.reduce((a,b) => a+b,0)).toBe(211);
  });
  it('승재 보컬 · 태건 댄스 · 도하 매혹 · 준희 랩이 각각 유일한 대표 강점', () => {
    for (const [id,skill] of Object.entries({T01:'vocal',T02:'dance',T03:'allure',T20:'rap'})) {
      const high = vals.filter(v => v.id === id && v.p >= 3700);
      expect(high).toEqual([{id,k:skill,p:3700}]);
    }
  });
  it('시작 값이 포텐 천장에 막히지 않음(새 저장 시드 여러 개) · 안준희 래핑 천장은 시작 값보다 높음', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const st = newOpeningGame(seed, R, F, 'fixed4');
      finishPrologue(st, 'x', 'f', 'nerve', R, F);
      for (const m of st.members) for (const k of SKILLS) expect(m.skills[k], `${seed} ${m.id} ${k}`).toBe(R.opening.fixed4Start[m.id]![k]);
      const t20 = st.members.find((m) => m.id === 'T20')!;
      expect(t20.potential.ceiling.rap).toBeGreaterThanOrEqual(80);
    }
  });
});

describe('사용자 2026-12-14 밸런스: 매력 현장 성장 · 900점 위 둔화', () => {
  const mk = () => { const st = newOpeningGame(5, R, F, 'fixed4'); finishPrologue(st, 'x', 'f', 'nerve', R, F); st.day = 30; return st; };
  it('값', () => {
    expect(R.growth.innateFactor.allure).toBe(0.3);
    expect(R.growth.fieldFactor!.allure).toBe(2.2); // 2026-12-14 4차: 1 → 2.2
    expect(R.growth.top).toEqual({ from: 90, factor: 0.7 });
    expect(R.growth.motivationFactor).toMatchObject({ at0: 0.5, at100: 1.5 });
  });
  it('매력: 연습 경로는 innateFactor 0.3, 현장 경로는 fieldFactor 2.2 (배율 7.33배)', () => {
    const st = mk();
    const practice = growthAmount(st, 'T03', 'allure', 1, R);
    const field = growthAmount(st, 'T03', 'allure', 1, R, true);
    expect(field / practice).toBeCloseTo(2.2 / 0.3, 10);
    // 다른 축은 현장 값이 없으면 같음
    expect(growthAmount(st, 'T03', 'vocal', 1, R, true)).toBe(growthAmount(st, 'T03', 'vocal', 1, R));
  });
  it('내부 90(화면 900) 이상이면 성장에 0.7을 곱함 · 89.9는 안 곱함', () => {
    const st = mk();
    const m = st.members.find((x) => x.id === 'T01')!;
    m.potential.ceiling.vocal = 100;
    m.skills.vocal = 89.9; const lo = growthAmount(st, 'T01', 'vocal', 1, R);
    m.skills.vocal = 90; const hi = growthAmount(st, 'T01', 'vocal', 1, R);
    const c = m.potential.ceiling.vocal;
    expect(hi / lo).toBeCloseTo(0.7 * ((c - 90) / (c - 89.9)), 6);
  });
});

it('새 팀의 28축을 각각 300점 낮추고 동일 조건에서 연습과 현장 최초 성장량은 유지한다',()=>{
  for(let seed=1;seed<=30;seed++){
    const s=newOpeningGame(seed,R,F,'fixed4');
    finishPrologue(s,'x','f','nerve',R,F);
    const prior=structuredClone(s);
    for(const m of prior.members)for(const k of SKILLS){
      const old=R.opening.fixed4GrowthStart![m.id]![k]!;
      expect(points(old-m.skills[k],R)).toBe(300);
      prior.opening!.baseline!.skills[m.id]![k]=m.skills[k]=old;
      for(const field of [false,true])expect(growthAmount(s,m.id,k,1,R,field)).toBeCloseTo(growthAmount(prior,m.id,k,1,R,field),10);
    }
  }
});

it('PR #411 전의 값으로 시작한 저장은 그때와 같은 보정으로 자란다',()=>{
  const prev=R.opening.fixed4Prev!;
  expect(prev.start.T01!.vocal).toBe(19);
  expect(prev.growthStart.T01!.vocal).toBe(22);
  // 예전 판의 규칙(지금 값 자리에 예전 값, 예전 값 묶음 없음)
  const before={...R,opening:{...R.opening,fixed4Start:prev.start,fixed4GrowthStart:prev.growthStart,fixed4Prev:undefined}};
  const s=newOpeningGame(1,R,F,'fixed4');
  finishPrologue(s,'x','f','nerve',R,F);
  for(const m of s.members)for(const k of SKILLS)s.opening!.baseline!.skills[m.id]![k]=m.skills[k]=prev.start[m.id]![k]!;
  for(const m of s.members)for(const k of SKILLS)for(const field of [false,true])
    expect(growthAmount(s,m.id,k,1,R,field),`${m.id} ${k}`).toBe(growthAmount(s,m.id,k,1,before,field));
  const got=growthAmount(s,'T01','vocal',1,R);
  s.opening!.baseline=null;
  expect(got).toBeLessThan(growthAmount(s,'T01','vocal',1,R)); // 보정이 실제로 붙어 있었음
});
