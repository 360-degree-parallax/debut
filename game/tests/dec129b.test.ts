// DEC-129 ② 컴백 제작 예산(기본 · 보통 · 크게) + 대표 결재(품의). 값은 rules.json budget(가안).
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import budgetJson from '../data/budget.json';
import { ensureActivity, stageChance, type ActivityState, type CycleRecord } from '../src/core/activity';
import {
  budgetResult, budgetVerdict, budgetView, productionCostAt, recentSupport, submitBudget, BUDGET_TEXT,
} from '../src/core/budget';
import { conceptMeetingOpen, conceptMeetingView, decideConcept, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { RULES as R, type Rules } from '../src/core/config';
import { SAVE_VERSION, type CeoStyle, type GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { PART_AXES, centerId, conceptEffect, ensureTeam, partsOf, type RoleDraft } from '../src/core/team';
import { act, newStoryGame } from '../src/game';

const B = R.budget;
const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|기질|화법|포텐|말수|근성|기복|고집|성향|실리|명분|인정|완성도|맞음|fit|숨김|대중 인지|코어팬|신임/;

function debuted(seed = 7, comebackIn = 21): GameState {
  const st = newStoryGame(seed, 'select');
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  expect(act.confirmTeam(st)).toBeNull();
  act.skipTips(st);
  st.company.debutDay = st.day;
  st.opening!.stage = 'done';
  st.calendar = { comebacks: [st.day + 1 + comebackIn], day0Weekday: 0 };
  st.phase = 'night';
  act.endDay(st);
  return st;
}
function draft(st: GameState): RoleDraft {
  const parts = partsOf(st);
  for (const ax of PART_AXES) {
    const sorted = [...st.members].sort((a, b) => b.skills[ax] - a.skills[ax]);
    for (const m of st.members) parts[ax][m.id] = '서브';
    parts[ax][sorted[0]!.id] = '메인';
    parts[ax][sorted[1]!.id] = '리드';
  }
  return { leader: st.members[0]!.id, center: st.members[1]!.id, parts };
}
/** 새 저장 규칙(fixed4)으로 컴백 회의를 연 판. step = 센터 다음(budget)까지. */
function budgetGame(seed = 7, style: CeoStyle = '실리'): GameState {
  const st = debuted(seed);
  act.team.roles(st, draft(st));
  st.team!.meeting = null;
  st.opening!.flow = 'fixed4';
  st.company.ceoStyle = style;
  const mt = openConceptMeeting(st, R, st.activity!.comeback!)!;
  expect(pickCenter(st, centerId(st)!, null, R)).toBeNull();
  expect(mt.step).toBe('budget');
  return st;
}
const withBudget = (f: (b: Rules['budget']) => void): Rules => { const RR = structuredClone(R) as Rules; f(RR.budget); return RR; };
const money = (st: GameState, balance: number, trust: number) => { st.company.balance = balance; st.company.trust = trust; };
const meeting = (st: GameState) => conceptMeetingOpen(st)!;

describe('값', () => {
  it('rules.json budget: 값마다 가안 · 출처 DEC-129 ②, 기본 = 지금 제작비 그대로(더 싸지지 않음)', () => {
    const raw = (rulesJson as unknown as { budget: Record<string, unknown> }).budget;
    for (const [k, v] of Object.entries(raw)) if (!k.startsWith('_')) expect(v, k).toMatchObject({ status: '가안', source: expect.stringContaining('DEC-129 ②') });
    expect(B.levels.basic).toMatchObject({ costMult: 1, album: 1, pub: 1, core: 1, stage: 0, extraCard: false });
    expect(B.levels.normal.costMult).toBeGreaterThan(1);
    expect(B.levels.big.costMult).toBeGreaterThan(B.levels.normal.costMult);
    expect(B.levels.big.stage).toBeGreaterThan(B.levels.normal.stage);
    expect(B.levels.big.extraCard).toBe(true);
    expect(B.levels.normal.extraCard).toBe(false);
  });
  it('글: _todo codex 표시 + 빈칸 없음, 숨김 낱말 · 숫자 없음', () => {
    expect((budgetJson as { _todo?: string })._todo).toBe('codex');
    const texts: string[] = [];
    const walk = (o: unknown, k = '') => { if (typeof o === 'string') { if (!k.startsWith('_') && k !== 'status') texts.push(o); } else if (o && typeof o === 'object') for (const [kk, v] of Object.entries(o)) walk(v, kk); };
    walk(budgetJson);
    for (const t of texts.filter((x) => !x.startsWith('draft'))) { expect(t.trim().length).toBeGreaterThan(0); expect(t).not.toMatch(/자리글/); expect(t).not.toMatch(HIDDEN); expect(t).not.toMatch(/[0-9]/); }
  });
});

describe('제작비', () => {
  it('기본 = 자동 제작비 그대로, 보통 · 크게는 배율만큼 더', () => {
    const st = budgetGame(7);
    const base = Math.round((R.activity.settle.productionByTier[st.company.tier] ?? 0) * (st.activity!.records.length === 0 ? R.activity.settle.debutProduction ?? 1 : 1));
    expect(productionCostAt(st, 'basic', R)).toBe(base);
    expect(productionCostAt(st, 'normal', R)).toBe(Math.round(base * B.levels.normal.costMult));
    expect(productionCostAt(st, 'big', R)).toBe(Math.round(base * B.levels.big.costMult));
    expect(productionCostAt(st, 'big', R)).toBeGreaterThan(productionCostAt(st, 'normal', R));
  });
});

describe('회의 단계', () => {
  it('새 저장: 센터 다음에 제작 예산 단계, 크게 예산이 열 카드는 아직 카드에 없음', () => {
    const st = budgetGame(8);
    const mt = meeting(st);
    expect(mt.budgetOn).toBe(true);
    expect(mt.extra).toBeTruthy();
    expect(mt.cards).not.toContain(mt.extra);
    expect(mt.cards).toHaveLength(R.team.concept.cards);
  });
  it('옛 저장(fixed4 아님) · 옛 회의: 제작 예산 단계 없음 → 센터 다음이 콘셉트(늘 기본)', () => {
    const st = debuted(9);
    act.team.roles(st, draft(st));
    const mt = openConceptMeeting(st, R, st.activity!.comeback!)!;
    expect(mt.budgetOn).toBeUndefined();
    expect(pickCenter(st, centerId(st)!, null, R)).toBeNull();
    expect(mt.step).toBe('concept');
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(pickTitle(st, 'mass', R)).toBeNull();
    const plan = st.team!.plans.at(-1)!;
    expect(plan.budget).toBeUndefined();
    expect(conceptEffect(st, plan.comeback, R)).toEqual(conceptEffect({ ...st, team: { ...st.team!, plans: [{ ...plan, budget: undefined }] } } as GameState, plan.comeback, R));
  });
  it('예산을 안 정하고 콘셉트로 넘어오면 기본(막힘 없음)', () => {
    const st = budgetGame(10);
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(meeting(st).budget).toMatchObject({ level: 'basic' });
    expect(meeting(st).step).toBe('title');
  });
  it('기본은 결재 없이 바로, 카드 늘지 않음', () => {
    const st = budgetGame(11);
    expect(submitBudget(st, 'basic', R)).toBeNull();
    expect(meeting(st).step).toBe('concept');
    expect(meeting(st).budget).toMatchObject({ asked: 'basic', level: 'basic' });
    expect(meeting(st).cards).toHaveLength(R.team.concept.cards);
  });
});

describe('대표 결재', () => {
  it('결재: 잔고 넉넉 · 신임 높음 → 보통 승인, 크게 승인이면 카드 한 장 더 + 제작 · 무대 효과가 계획에 남음', () => {
    for (const lvl of ['normal', 'big'] as const) {
      const st = budgetGame(12, '명분');
      money(st, 80_000_000, 90);
      expect(submitBudget(st, lvl, R)).toBeNull();
      const mt = meeting(st);
      expect(mt.step).toBe('concept');
      expect(mt.budget).toMatchObject({ asked: lvl, level: lvl, verdict: 'approve' });
      expect(mt.cards).toHaveLength(R.team.concept.cards + (lvl === 'big' ? 1 : 0));
      expect(conceptMeetingView(st)!.cards.filter((c) => c.extra)).toHaveLength(lvl === 'big' ? 1 : 0);
      expect(decideConcept(st, 'ceo', null, R)).toBeNull();
      expect(pickTitle(st, 'mass', R)).toBeNull();
      const plan = st.team!.plans.at(-1)!;
      expect(plan.budget?.level).toBe(lvl);
      const e = conceptEffect(st, plan.comeback, R);
      const e0 = conceptEffect({ ...st, team: { ...st.team!, plans: [{ ...plan, budget: undefined }] } } as GameState, plan.comeback, R);
      expect(e.album / e0.album).toBeCloseTo(B.levels[lvl].album, 6);
      expect(e.pub / e0.pub).toBeCloseTo(B.levels[lvl].pub, 6);
      expect(e.core / e0.core).toBeCloseTo(B.levels[lvl].core, 6);
      // 무대 성공 가산(이번 컴백 활동 중)
      const a = ensureActivity(st, R)!;
      a.comeback = plan.comeback;
      const withB = stageChance(st, R);
      plan.budget = undefined;
      expect(withB).toBeGreaterThanOrEqual(stageChance(st, R));
      if (lvl === 'big') expect(withB).toBeGreaterThan(stageChance(st, R));
    }
  });
  it('반려: 잔고가 모자라면 크게 → 보통 → 기본으로 떨어짐(결재 없이 기본), 글이 남음', () => {
    const st = budgetGame(13);
    money(st, productionCostAt(st, 'basic', R) + 100_000, 50);
    expect(submitBudget(st, 'big', R)).toBeNull();
    const mt = meeting(st);
    expect(mt.step).toBe('concept');
    expect(mt.budget).toMatchObject({ asked: 'big', level: 'basic' });
    expect(mt.cards).toHaveLength(R.team.concept.cards);
    expect(mt.lines.filter((l) => l.startsWith('대표:'))).toHaveLength(2); // 크게 반려 + 보통 반려
  });
  it('크게는 반려돼도 보통은 결재될 수 있음(한 단계 낮춰 바로 다시 판정)', () => {
    const st = budgetGame(14, '인정');
    const RR = withBudget((b) => { b.approve.approveBar = 0.2; });
    money(st, 30_000_000, 100);
    const big = budgetVerdict(st, 'big', RR), normal = budgetVerdict(st, 'normal', RR);
    // 점수만 맞추기 어려우니 규모 취향으로 갈라 둠: 인정 성향은 크게보다 보통에 후함
    expect(normal.score).toBeGreaterThan(big.score);
    const RR2 = withBudget((b) => { b.approve.approveBar = (big.score + normal.score) / 2; b.approve.holdBar = -9; });
    expect(budgetVerdict(st, 'big', RR2).verdict).toBe('hold');
    expect(budgetVerdict(st, 'normal', RR2).verdict).toBe('approve');
    const RR3 = withBudget((b) => { b.approve.approveBar = (big.score + normal.score) / 2; b.approve.holdBar = (big.score + normal.score) / 2 - 0.0001; });
    expect(budgetVerdict(st, 'big', RR3).verdict).toBe('reject');
    expect(submitBudget(st, 'big', RR3)).toBeNull();
    expect(meeting(st).budget).toMatchObject({ asked: 'big', level: 'normal', verdict: 'approve' });
  });
  it('보류: 그 단계는 잠기고 낮은 단계를 다시 고름(회의는 그대로 예산 단계)', () => {
    const st = budgetGame(15);
    const RR = withBudget((b) => { b.approve.approveBar = 99; b.approve.holdBar = -99; });
    money(st, 40_000_000, 60);
    expect(submitBudget(st, 'normal', RR)).toBeNull();
    const mt = meeting(st);
    expect(mt.step).toBe('budget');
    expect(mt.budgetHeld?.asked).toBe('normal');
    expect(submitBudget(st, 'normal', RR)).toBe(BUDGET_TEXT.ui.hold);
    const v = budgetView(st, R)!;
    expect(v.held).toBe(mt.budgetHeld!.line);
    expect(v.levels.find((l) => l.id === 'normal')!.held).toBe(true);
    expect(submitBudget(st, 'basic', RR)).toBeNull();
    expect(meeting(st).budget).toMatchObject({ level: 'basic' });
    expect(meeting(st).budgetHeld).toBeUndefined();
  });
  it('숨은 성향: 같은 판 · 같은 돈이라도 성향마다 점수가 다름(실리는 큰 지출에 인색, 명분은 후함) · 말투도 다름', () => {
    const st = budgetGame(16);
    money(st, 30_000_000, 60);
    const sc = (s: CeoStyle) => { st.company.ceoStyle = s; return budgetVerdict(st, 'big', R).score; };
    expect(sc('명분')).toBeGreaterThan(sc('실리'));
    const lines = new Set(['실리', '인정', '명분'].map((s) => BUDGET_TEXT.ceo.reject[s as CeoStyle]));
    expect(lines.size).toBe(3);
  });
  it('보고서 작성 · 대표 면담을 해 두면 점수 +(기간 안에서만, 한 번씩)', () => {
    const st = budgetGame(17);
    money(st, 30_000_000, 60);
    st.day = 100;
    const s0 = budgetVerdict(st, 'normal', R).score;
    st.processed.push(`d${st.day - 3}:co_report.polish:T01:x`);
    expect(recentSupport(st, R)).toEqual({ report: true, ceo: false });
    expect(budgetVerdict(st, 'normal', R).score).toBeCloseTo(s0 + B.support.report, 6);
    st.processed.push(`d${st.day - 2}:co_ceo.deal:T01:y`, `d${st.day - 1}:co_ceo.push:T01:z`);
    expect(budgetVerdict(st, 'normal', R).score).toBeCloseTo(s0 + B.support.report + B.support.ceo, 6);
    st.processed.length = 0;
    st.processed.push(`d${st.day - B.support.reportDays - 1}:co_report.polish:T01:old`);
    expect(budgetVerdict(st, 'normal', R).score).toBeCloseTo(s0, 6);
  });
  it('화면 값: 숨김 낱말 · 점수 · 신임 없음, 단계마다 제작비(돈 글)만', () => {
    const st = budgetGame(18);
    const v = budgetView(st, R)!;
    expect(v.levels.map((l) => l.id)).toEqual(['basic', 'normal', 'big']);
    expect(v.levels.map((l) => l.approval)).toEqual([false, true, true]);
    const json = JSON.stringify(v);
    expect(json).not.toMatch(HIDDEN);
    expect(json).not.toMatch(/score|trust|verdict/);
    expect(Object.keys(v).sort()).toEqual(['head', 'held', 'intro', 'levels', 'lines', 'reportHint', 'sendLabel']);
  });
});

/** 결산 장면 흉내: 활동 상태에 무대 기록을 채우고 결산 기록을 만든 뒤 결과를 부름. */
function settle(st: GameState, level: 'normal' | 'big', grades: ('great' | 'success' | 'fail' | 'botch')[], nominee = false) {
  const a = ensureActivity(st, R) as ActivityState;
  const t = ensureTeam(st);
  t.plans = [{ comeback: 500, day: 1, concept: 'x', title: 'mass', fit: 0.5, repeat: false, wanted: false, how: 'ceo', budget: { asked: level, level, verdict: 'approve', day: 1 } }];
  a.comeback = 500;
  a.stages = grades.map((g, i) => ({ day: i, pts: 1, grade: g, show: null }));
  const rec = { nominee, win: false } as CycleRecord;
  const t0 = st.company.trust;
  budgetResult(st, a, rec, R);
  return { delta: st.company.trust - t0, plan: t.plans[0]! };
}

describe('결과 → 대표 신임', () => {
  it('잘됨(무대 성공 비율 높음 또는 1위 후보) → 신임 +, 크게가 더 큼 · 한 번만', () => {
    const st = budgetGame(19);
    st.company.trust = 50;
    const r = settle(st, 'normal', ['great', 'success', 'success', 'fail']);
    expect(r.delta).toBeCloseTo(B.result.trustGood.normal, 6);
    expect(r.plan.budget!.settled).toBe(true);
    const a = st.activity!;
    const t1 = st.company.trust;
    budgetResult(st, a, { nominee: true, win: false } as CycleRecord, R);
    expect(st.company.trust).toBe(t1);
    const st2 = budgetGame(19);
    st2.company.trust = 50;
    expect(settle(st2, 'big', ['fail', 'fail', 'fail'], true).delta).toBeCloseTo(B.result.trustGood.big, 6);
    expect(B.result.trustGood.big).toBeGreaterThan(B.result.trustGood.normal);
  });
  it('망함(후보도 없고 성공 비율 낮음) → 신임 −, 그 사이는 변화 없음, 기본은 변화 없음', () => {
    const st = budgetGame(20);
    st.company.trust = 50;
    expect(settle(st, 'big', ['fail', 'botch', 'fail', 'fail', 'success']).delta).toBeCloseTo(B.result.trustBad.big, 6);
    const mid = budgetGame(20);
    mid.company.trust = 50;
    expect(settle(mid, 'normal', ['success', 'success', 'fail', 'fail', 'fail']).delta).toBe(0); // 비율 0.4 ≥ badRatio
    const basic = budgetGame(20);
    basic.company.trust = 50;
    const a = ensureActivity(basic, R)!;
    ensureTeam(basic).plans = [{ comeback: 500, day: 1, concept: 'x', title: 'mass', fit: 0.5, repeat: false, wanted: false, how: 'ceo', budget: { asked: 'basic', level: 'basic', verdict: null, day: 1 } }];
    a.comeback = 500; a.stages = [{ day: 1, pts: 1, grade: 'botch', show: null }];
    budgetResult(basic, a, { nominee: false, win: false } as CycleRecord, R);
    expect(basic.company.trust).toBe(50);
  });
});

describe('저장', () => {
  it('저장 → 불러오기: 예산 기록이 그대로(버전 6, 새 칸은 선택)', () => {
    const st = budgetGame(21, '명분');
    money(st, 80_000_000, 90);
    submitBudget(st, 'big', R);
    decideConcept(st, 'ceo', null, R);
    pickTitle(st, 'mass', R);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.team!.plans.at(-1)!.budget).toMatchObject({ level: 'big', verdict: 'approve' });
  });
  it('옛 저장(예산 칸 없음): 불러와도 기본 · 예산 단계 없음, 회의 중간 저장도 그대로 이어짐', () => {
    const st = debuted(22);
    act.team.roles(st, draft(st));
    openConceptMeeting(st, R, st.activity!.comeback!);
    const back = deserialize(serialize(st));
    const mt = conceptMeetingOpen(back)!;
    expect(mt.budgetOn).toBeUndefined();
    expect(pickCenter(back, centerId(back)!, null, R)).toBeNull();
    expect(mt.step).toBe('concept');
    expect(decideConcept(back, 'ceo', null, R)).toBeNull();
    expect(pickTitle(back, 'skill', R)).toBeNull();
    expect(back.team!.plans.at(-1)!.budget).toBeUndefined();
    expect(budgetView(back, R)).toBeNull();
  });
});
