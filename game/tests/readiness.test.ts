import { phaseGoal } from '../src/core/weekly-agenda';
// 평가 준비도(시안 2안): openingNight 판정과 같은지, 내림 · 99 상한, 인원 · 인기 몫, 팀 실력 반 단계.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { openingNight, stageNeed, teamSize } from '../src/core/opening';
import { gradeStep } from '../src/core/grade';
import { readiness, readinessAfter, teamSkills, weakest, type TeamSkill } from '../src/core/readiness';
import { evalAverage, snapOf } from '../src/core/week-preview';
import { act, newStoryGame } from '../src/game';

const C = R.opening.checkpoints;
const PS = R.studio.pointScale;
const MONTH = C.findIndex((c) => !c.debut);
const DEBUT = C.findIndex((c) => c.debut);
const base = (): GameState => {
  const st = newStoryGame(7);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of CORE_SKILLS) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
/** 평가 step의 아침(평가 n일 전) */
const at = (step: number, skill: number, pop = 90, ext = 0, before = 3): GameState => {
  const st = base();
  st.opening!.step = step;
  st.opening!.extensions = ext;
  st.checkpoint = { day: C[step]!.day, name: C[step]!.name, done: false, result: null };
  st.day = C[step]!.day - before;
  rig(st, skill);
  // 기본 기준과 연장·인기만 비교하는 판에서는 무대와 컨디션을 확보한다.
  for(const m of st.members){m.skills.stage=40;m.state.stamina=100;m.state.mental=100}
  st.group.popularity = pop;
  return st;
};
/** 같은 상태를 복사해 실제 평가를 돌린 결과 */
const night = (st: GameState): boolean => {
  const s = structuredClone(st);
  s.day = s.checkpoint.day;
  openingNight(s, R, F);
  return s.opening!.evals!.at(-1)!.pass;
};
const agree = (st: GameState) => {
  const r = readiness(st, R)!;
  expect(r.pass).toBe(night(st));
  expect(r.percent === 100).toBe(r.pass);
  return r;
};
const debutBase = C[DEBUT]!.target;
const eased = (n: number) => debutBase - Math.min(R.opening.extension.easeMax ?? 0, (R.opening.extension.ease ?? 0) * n);

describe('월말 평가', () => {
  const T = C[MONTH]!.target;
  it('미달 · 정확히 기준', () => {
    const low = agree(at(MONTH, T / 2));
    expect(low).toMatchObject({ kind: 'month', left: 3, percent: 50, pass: false, skill: 50, pop: null, short: 'skill' });
    expect(agree(at(MONTH, T))).toMatchObject({ percent: 100, pass: true, skill: 100, pop: null });
  });
  it('반올림하면 같아 보이는 바로 아래 값은 99', () => {
    const st = at(MONTH, T - 0.4 / PS);
    expect(Math.round(evalAverage(st, R) * PS)).toBe(Math.round(T * PS));
    expect(agree(st)).toMatchObject({ percent: 99, pass: false, skill: 99 });
  });
  it('인기는 몫에 안 들어감 · 지난 날은 0', () => {
    expect(agree(at(MONTH, T, 0))).toMatchObject({ pass: true, pop: null });
    const st = at(MONTH, T);
    st.day = st.checkpoint.day + 2;
    expect(readiness(st, R)!.left).toBe(0);
  });
});

describe('데뷔 평가', () => {
  it('여러 상태에서 openingNight 판정과 같음(연장 뒤 포함)', () => {
    for (const ext of [0, 1, 2, 99]) {
      const need = stageNeed(at(DEBUT, 0, 0, ext), R)!.target;
      for (const skill of [eased(ext) - 1, eased(ext) - 0.4 / PS, eased(ext), eased(ext) + 1])
        for (const pop of [0, need - 0.1, need - 0.04, need, need + 1]) agree(at(DEBUT, skill, pop, ext));
    }
  });
  it('연장하면 낮춘 기준으로 참', () => {
    expect(eased(1)).toBeLessThan(debutBase);
    expect(agree(at(DEBUT, eased(1), 90, 1)).pass).toBe(true);
    expect(agree(at(DEBUT, eased(1), 90, 0)).pass).toBe(false);
  });
  it('인기 부족', () => {
    const need = R.opening.debutStage.popularity;
    expect(agree(at(DEBUT, debutBase, need / 2))).toMatchObject({ kind: 'debut', percent: 50, skill: 100, pop: 50, short: 'pop', pass: false });
  });
  it('인기 기준이 0이면 인기 몫은 찬 것', () => {
    const zero = structuredClone(R);
    zero.opening.debutStage.popularity = 0;
    expect(readiness(at(DEBUT, debutBase, 0), zero)).toMatchObject({ pop: 100, percent: 100, pass: true });
  });
  it('인원 부족은 100이 되지 않음', () => {
    const st = at(DEBUT, debutBase + 5, 90);
    expect(phaseGoal(st, R)?.detail).not.toContain('부족');
    st.members.pop();
    expect(phaseGoal(st, R)).toMatchObject({pass:false,detail:expect.stringMatching(/데뷔조 1명 부족.*보충 캐스팅/)});
    const n = teamSize(st, R);
    expect(agree(st)).toMatchObject({ pass: false, short: 'members', percent: Math.floor((100 * (n - 1)) / n), skill: 100, pop: 100 });
  });
  it('endDay로 넘긴 판정과 같고, 데뷔 뒤에는 null', () => {
    for (const skill of [eased(0) - 1, eased(0) + 5]) {
      const st = at(DEBUT, skill, 90, 0, 1);
      for (const i of st.incidents) if (i.status === 'open') i.status = 'done';
      if (st.chat) st.chat.call = null;
      st.phase = 'night';
      act.endDay(st);
      expect(st.day).toBe(C[DEBUT]!.day);
      const passed = st.company.debutDay != null;
      expect(passed).toBe(skill >= eased(0));
      if (passed) expect(readiness(st, R)).toBeNull();
      else expect(readiness(st, R)).toMatchObject({ kind: 'debut', left: R.opening.extension.days });
    }
  });
});

describe('null', () => {
  it('창업 판 아님 · play 아님 · 끝난 평가 · 데뷔 뒤', () => {
    const ok = at(MONTH, 1);
    expect(readiness(ok, R)).not.toBeNull();
    for (const cut of [
      (s: GameState) => { delete s.opening; },
      (s: GameState) => { s.opening!.stage = 'done'; },
      (s: GameState) => { s.checkpoint.done = true; },
      (s: GameState) => { s.company.debutDay = 3; },
    ]) {
      const st = structuredClone(ok);
      cut(st);
      expect(readiness(st, R)).toBeNull();
      expect(readinessAfter(st, R, { average: 99, popularity: 99 })).toBeNull();
    }
  });
});

describe('예상 준비도', () => {
  it('평균 · 인기만 바꿔 같은 계산 · 상태는 그대로', () => {
    const need = R.opening.debutStage.popularity;
    const st = at(DEBUT, debutBase / 2, need / 4);
    const before = JSON.stringify(st);
    expect(readinessAfter(st, R, snapOf(st, R))).toEqual(readiness(st, R));
    expect(readinessAfter(st, R, { average: debutBase, extra:0, popularity: need / 2 })).toMatchObject({ percent: 50, skill: 100, pop: 50, short: 'pop' });
    expect(readinessAfter(st, R, { average: debutBase, extra:0, popularity: need })).toMatchObject({ percent: 100, pass: true });
    expect(JSON.stringify(st)).toBe(before);
  });
});

describe('팀 실력', () => {
  const floors = R.notebook.skillGrade;
  it('멤버 평균 원래값 × pointScale 반올림, 보컬 · 댄스 · 래핑 순서', () => {
    const st = base();
    const list = teamSkills(st.members, R);
    expect(list.map((t) => t.skill)).toEqual([...CORE_SKILLS]);
    for (const t of list) {
      const score = Math.round((st.members.reduce((a, m) => a + m.skills[t.skill], 0) / st.members.length) * PS);
      expect(t.score).toBe(score);
      expect(t.step).toEqual(gradeStep(score, floors));
    }
    expect(teamSkills([], R)).toEqual([]);
  });
  it('가장 부족한 능력 · 동점은 앞 순서 · 없으면 null', () => {
    const mk = (v: number, d: number, r: number): TeamSkill[] => [v, d, r].map((score, i) => ({ skill: CORE_SKILLS[i]!, score, step: gradeStep(score, floors) }));
    expect(weakest(mk(3, 2, 1))).toBe('rap');
    expect(weakest(mk(3, 1, 1))).toBe('dance');
    expect(weakest(mk(2, 2, 2))).toBe('vocal');
    expect(weakest([])).toBeNull();
  });
  it('반 단계 경계', () => {
    for (const [score, label] of [[1499, 'E'], [1500, 'E+'], [2000, 'D'], [2749, 'D'], [2750, 'D+']] as const) expect(gradeStep(score, floors).label).toBe(label);
    expect(gradeStep(floors.SSS, floors).label).toBe('SSS');
    expect(gradeStep(floors.SSS * 2, floors)).toMatchObject({ grade: 'SSS', plus: false });
  });
});

it('무대 준비가 부족하면 같은 본업으로도 데뷔를 미루고 편성 예상에 반영한다',()=>{
 const st=at(DEBUT,debutBase,90)
 for(const m of st.members)m.skills.stage=10
 expect(agree(st).pass).toBe(false)
 expect(readinessAfter(st,R,snapOf(st,R))?.pass).toBe(false)
 expect(readinessAfter(st,R,{...snapOf(st,R),extra:0})?.pass).toBe(true)
})
