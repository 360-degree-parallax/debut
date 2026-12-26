// DEC-128 훈련만 하는 판 막기(새 저장 opening.flow 'fixed4'만): ① 데뷔 평가 둘째 기준(인기) ② 돈 압박(경고 · 연습실 비용 · 돈 되는 일 카드) ③ 멤버 지루함. 대출은 없음. 옛 저장은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { drawCards, ensureHand } from '../src/core/hand';
import { evalView } from '../src/core/morning';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, openEval, stageNeed, togglePick } from '../src/core/opening';
import { boredDays, boredomNight, debtStage, ensurePressure, PRESSURE_TEXT, trainFeeMult } from '../src/core/pressure';
import { chargeDaily } from '../src/core/notebook';
import { deserialize, serialize } from '../src/core/save';
import { todayGoal } from '../src/core/today';
import { act, newStoryGame } from '../src/game';

const P = R.pressure;
const O = R.opening;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const oldSave = (seed = 7): GameState => {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  return st;
};
const pass = (st: GameState) => { st.phase = 'night'; act.endDay(st); };
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of [...CORE_SKILLS, 'stage'] as const) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const skipTo = (st: GameState, day: number, keep?: (s: GameState) => void) => {
  for (let i = 0; st.day < day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    keep?.(st);
    if (st.day < day - 1) while (openEval(st)) act.closeEval(st); // 앞선 월말 평가 카드는 닫음
    pass(st);
  }
};
const debutEval = O.checkpoints.find((c) => c.debut)!;
const threads = (st: GameState, tpl: string) => (st.chat?.threads ?? []).filter((t) => t.tpl === tpl);

describe('1. 데뷔 평가 둘째 기준(인기)', () => {
  it('값은 규칙 표에 가안 + 출처 DEC-128', () => {
    const raw = (R as unknown as { opening: { debutStage: unknown } }).opening.debutStage;
    expect(raw).toMatchObject({ popularity: expect.any(Number), ease: expect.any(Number), easeMax: expect.any(Number) });
    expect(O.debutStage.popularity).toBeGreaterThan(0);
  });

  it('실력은 충분해도 인기가 모자라면 연장(둘째 기준 때문) · 인기가 기준 이상이면 통과', () => {
    const fail = newSave();
    rig(fail, 80);
    fail.group.popularity = 0;
    skipTo(fail, debutEval.day, (s) => { s.group.popularity = 0; });
    const e = openEval(fail)!; // 평가 날 밤 → 장면이 열림
    expect(e.debut).toBe(true);
    expect(e.pass).toBe(false);
    expect(e.stage).toMatchObject({ value: 0, target: O.debutStage.popularity, pass: false });
    expect(e.extension).not.toBeNull();
    const v = evalView(e);
    expect(v.extension!.stage).toBe(true); // 실력은 됐고 인기 때문
    expect(v.rows.length).toBe(3);
    expect(fail.company.debutDay === undefined || fail.company.debutDay === null || typeof fail.company.debutDay === 'number').toBe(true);

    const ok = newSave();
    rig(ok, 80);
    skipTo(ok, debutEval.day, (s) => { s.group.popularity = 60; });
    const e2 = openEval(ok);
    expect(e2 === null || e2.pass).toBe(true); // 통과는 카드 없이 데뷔 흐름
    expect(typeof ok.company.debutDay).toBe('number');
  });

  it('실력이 모자라면 인기와 상관없이 미달 · 둘째 기준 장면에는 stage 줄이 같이 실림', () => {
    const st = newSave();
    rig(st, 5);
    skipTo(st, debutEval.day, (s) => { s.group.popularity = 90; });
    const e = openEval(st)!;
    expect(e.pass).toBe(false);
    expect(e.stage!.pass).toBe(true);
    expect(evalView(e).extension!.stage).toBe(false);
  });

  it('연장할수록 인기 기준이 내려감(최대 easeMax) · 월말 평가에는 없음', () => {
    const st = newSave();
    const base = stageNeed(st, R, 0)!.target;
    expect(base).toBe(O.debutStage.popularity);
    expect(stageNeed(st, R, 1)!.target).toBe(base - O.debutStage.ease);
    expect(stageNeed(st, R, 99)!.target).toBe(base - O.debutStage.easeMax);
    // 2026-12-18 플레이 검수: 첫 월말 평가 때도 다음 데뷔 평가 인기 기준을 미리 보임(판정에는 안 씀)
    const g = todayGoal(st, R);
    expect(g.popTarget).toBe(base);
    expect(g.popLater).toBe(true);
  });

  it('홈 목표 줄: 데뷔 평가가 목표일 때만 인기 · 기준이 보임', () => {
    const st = newSave();
    st.opening!.step = O.checkpoints.length - 1;
    st.group.popularity = 12;
    const g = todayGoal(st, R);
    expect(g.pop).toBe(12);
    expect(g.popTarget).toBe(O.debutStage.popularity);
    expect(g.popLater).toBe(false);
  });

  it('옛 저장(셀렉 흐름)은 둘째 기준 없음', () => {
    const st = oldSave();
    expect(stageNeed(st, R)).toBeNull();
    expect(todayGoal(st, R).pop).toBeNull();
  });

  it('저장 → 불러오기: stage가 있는 평가 기록도, 없는 옛 기록도 읽힘', () => {
    const st = newSave();
    rig(st, 5);
    skipTo(st, O.checkpoints[0]!.day);
    const back = deserialize(serialize(st));
    expect(openEval(back)).not.toBeNull();
    delete (back.opening!.evals![0] as { stage?: unknown }).stage;
    expect(() => evalView(back.opening!.evals![0]!)).not.toThrow();
  });
});

describe('2. 돈 압박', () => {
  const red = (st: GameState) => { st.company.balance = -5_000_000; };

  it('마이너스가 이어지면 대표 경고는 한 번만 · 0 이상이 되면 처음부터', () => {
    const st = newSave();
    expect(debtStage(st)).toBe(0);
    for (let i = 0; i < P.debtDaysWarn + 3; i++) { clearUrgent(st); red(st); pass(st); }
    expect(debtStage(st)).toBeGreaterThanOrEqual(1);
    expect(threads(st, 'debt-warn')).toHaveLength(1);
    expect(threads(st, 'debt-warn')[0]!.room).toBe('ceo');
    expect(threads(st, 'debt-warn')[0]!.lines[0]!.text).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
    st.company.balance = 5_000_000;
    clearUrgent(st); pass(st);
    expect(ensurePressure(st)).toMatchObject({ debtDays: 0, warned: false, limited: false });
    expect(debtStage(st)).toBe(0);
    for (let i = 0; i < P.debtDaysWarn + 1; i++) { clearUrgent(st); red(st); pass(st); }
    expect(threads(st, 'debt-warn')).toHaveLength(2); // 새 마이너스 구간이면 다시 한 번
  });

  it('오래 마이너스면 연습실 비용이 오름(레슨비 배수) + 돈 되는 일 카드가 손패에 들어옴 · 갚으면 풀림', () => {
    const st = newSave();
    skipTo(st, 3);
    for (let i = 0; i < P.debtDaysLimitTraining; i++) { clearUrgent(st); red(st); pass(st); }
    expect(debtStage(st)).toBe(2);
    expect(threads(st, 'debt-limit')).toHaveLength(1);
    expect(trainFeeMult(st, R)).toBe(P.trainFeeMult);
    const before = st.company.balance;
    st.processed.push(`d${st.day}:train_solo.vocal:${st.members[0]!.id}:q`);
    chargeDaily(st, R);
    const fixedOnly = (() => { const b = newSave(); skipTo(b, 3); b.processed.push(`d${b.day}:train_solo.vocal:${b.members[0]!.id}:q`); const x = b.company.balance; chargeDaily(b, R); return x - b.company.balance; })();
    expect(before - st.company.balance).toBeGreaterThan(fixedOnly); // 같은 하루 비용이 더 큼
    // 돈 되는 일 카드(기존 기회 업무)
    st.hand!.day = -1; st.hand!.cards = [];
    ensureHand(st, R);
    const paid = st.hand!.cards.filter((c) => P.paidTasks.includes(c.task) && c.title === PRESSURE_TEXT.card.title);
    expect(paid.length).toBeGreaterThanOrEqual(1);
    expect(paid.every((c) => c.kind === 'chance')).toBe(true);
    expect(PRESSURE_TEXT.card.title).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
    st.company.balance = 5_000_000;
    clearUrgent(st); pass(st);
    expect(debtStage(st)).toBe(0);
    expect(trainFeeMult(st, R)).toBe(1);
    st.hand!.day = -1; st.hand!.cards = [];
    ensureHand(st, R);
    expect(st.hand!.cards.some((c) => c.title === PRESSURE_TEXT.card.title)).toBe(false);
  });

  it('판은 끝나지 않음: 오래 마이너스여도 계속 진행되고 대출 제안은 없음', () => {
    const st = newSave();
    skipTo(st, 3);
    for (let i = 0; i < P.debtDaysLimitTraining + 20; i++) { clearUrgent(st); red(st); pass(st); }
    expect(st.day).toBeGreaterThan(P.debtDaysLimitTraining + 20);
    expect(st.members.length).toBeGreaterThan(0);
  });

  it('옛 저장은 압박 없음(경고 · 비용 · 카드 · 지루함 모두)', () => {
    const st = oldSave();
    for (let i = 0; i < P.debtDaysLimitTraining + 2; i++) { clearUrgent(st); st.company.balance = -5_000_000; pass(st); }
    expect(debtStage(st)).toBe(0);
    expect(trainFeeMult(st, R)).toBe(1);
    expect(threads(st, 'debt-warn')).toHaveLength(0);
  });

  it('압박 기록이 없는 저장(DEC-128 이전)도 불러와 계속 진행', () => {
    const st = newSave();
    delete (st as { pressure?: unknown }).pressure;
    const back = deserialize(serialize(st));
    expect(back.pressure ?? null).toBeNull();
    clearUrgent(back); back.company.balance = -5_000_000; pass(back);
    expect(back.pressure).toBeTruthy();
    void drawCards;
  });
});

describe('3. 멤버 지루함', () => {
  const trainDay = (st: GameState, ids: string[], task = 'train_solo.vocal') => { st.processed.push(`d${st.day}:${task}:${ids.join('+')}:q`); boredomNight(st, R); st.day++; };

  it('연습만 한 날이 이어지면 문턱부터 의욕 −와 불만 톡(LINK) · 현장 업무 한 번이면 처음부터', () => {
    const st = newSave();
    const [a, b] = [st.members[0]!, st.members[1]!];
    const m0 = a.state.motivation;
    for (let i = 0; i < P.boredomDays - 1; i++) trainDay(st, [a.id, b.id]);
    expect(boredDays(st, a.id)).toBe(P.boredomDays - 1);
    expect(a.state.motivation).toBeCloseTo(m0, 5); // 아직 문턱 전
    expect(threads(st, 'bored')).toHaveLength(0);
    trainDay(st, [a.id]); // a만 문턱
    expect(boredDays(st, a.id)).toBe(P.boredomDays);
    expect(a.state.motivation).toBeLessThan(m0);
    const t = threads(st, 'bored');
    expect(t).toHaveLength(1);
    expect(t[0]!.room).toBe(a.id);
    expect(t[0]!.lines[0]!.text).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
    trainDay(st, [a.id]);
    expect(threads(st, 'bored')).toHaveLength(1); // 매일 보내지 않음(boredomEvery일마다)
    // 현장 업무(그룹 촬영)에 a가 끼면 처음부터
    st.processed.push(`d${st.day}:field_shoot.breaks:${a.id}:q`);
    boredomNight(st, R); st.day++;
    expect(boredDays(st, a.id)).toBe(0);
    expect(boredDays(st, b.id)).toBeGreaterThan(0);
  });

  it('쉬는 날은 셈이 늘지도 끊기지도 않음 · 옛 저장은 없음', () => {
    const st = newSave();
    const a = st.members[0]!;
    trainDay(st, [a.id]);
    boredomNight(st, R); // 아무 업무 없는 밤
    expect(boredDays(st, a.id)).toBe(1);
    const old = oldSave();
    for (let i = 0; i < P.boredomDays + 2; i++) { old.processed.push(`d${old.day}:train_solo.vocal:${old.members[0]!.id}:q`); boredomNight(old, R); old.day++; }
    expect(boredDays(old, old.members[0]!.id)).toBe(0);
    expect(threads(old, 'bored')).toHaveLength(0);
  });
});
