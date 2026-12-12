// DEC-119(새 저장 opening.flow 'fixed4'만): 월말 미달 특별 훈련 주간 · 네 명 합동 연습 팀 반응 글 · 평가 대표 한마디. 옛 저장은 그대로.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureFeed, feedOnTask } from '../src/core/feed';
import { clearSlot, placeCard, placeFixed, placeProgram, drillMorning, SLOT_NAME } from '../src/core/hand';
import { MORNING, ceoLineKind, evalView } from '../src/core/morning';
import { CORE_SKILLS, type GameState, type Grade } from '../src/core/model';
import { closeWeekReport, confirmTeam, drillOn, finishPrologue, newOpeningGame, openEval, togglePick } from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import type { TaskResult } from '../src/core/tasks';
import { act, newStoryGame } from '../src/game';

const O = R.opening;
const D = O.drill;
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
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of CORE_SKILLS) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const skipTo = (st: GameState, day: number) => {
  for (let i = 0; st.day < day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    pass(st);
  }
};
const am = (st: GameState) => st.hand!.slots[D.slot];
const failMonth = (seed = 7): GameState => { const st = newSave(seed); rig(st, 5); skipTo(st, O.checkpoints[0]!.day); return st; };

describe('1. 특별 훈련 주간', () => {
  it('값은 규칙 표에 있다(가안 · 출처 DEC-119)', () => {
    expect(D).toMatchObject({ days: 7, slot: 'am', task: 'train_team4' });
    expect(D.closeMargin).toBe(2);
  });

  it('첫 월말 미달: 평가 날부터 7일 · 평가 기록에 남음', () => {
    const st = newSave();
    rig(st, 5);
    skipTo(st, O.checkpoints[0]!.day);
    const day = O.checkpoints[0]!.day;
    expect(st.opening!.drill).toEqual({ from: day, to: day + D.days - 1, task: D.task });
    const e = openEval(st)!;
    expect(e.pass).toBe(false);
    expect(e.drill).toEqual({ from: day, to: day + 6 });
    const v = evalView(e);
    expect(v.drill).toMatchObject({ from: day, to: day + 6, days: 7, head: MORNING.eval.drillHead });
    expect(v.drill!.text).toContain('7');
    expect(drillOn(st)).toBe(true);
  });

  it('통과하면 없음 · 옛 저장은 미달이어도 없음', () => {
    const ok = newSave();
    rig(ok, 80);
    skipTo(ok, O.checkpoints[0]!.day);
    expect(openEval(ok)!.pass).toBe(true);
    expect(ok.opening!.drill).toBeUndefined();
    expect(openEval(ok)!.drill).toBeUndefined();
    expect(evalView(openEval(ok)!).drill).toBeNull();
    expect(am(ok)).toBeNull();

    const old = oldSave();
    rig(old, 5);
    skipTo(old, O.checkpoints[0]!.day);
    expect(old.opening!.drill).toBeUndefined();
    expect(drillOn(old)).toBe(false);
    drillMorning(old, R);
    expect(old.hand!.slots.am?.type ?? null).not.toBe('fixed');
  });

  it('둘째 달 미달도 시작 · 데뷔 평가 미달은 시작하지 않음(연장 규칙 그대로)', () => {
    const st = newSave();
    rig(st, 80);
    skipTo(st, O.checkpoints[0]!.day);
    rig(st, 5);
    skipTo(st, O.checkpoints[1]!.day);
    expect(st.opening!.drill).toMatchObject({ from: O.checkpoints[1]!.day, to: O.checkpoints[1]!.day + 6 });
    const second = st.opening!.drill;
    const last = O.checkpoints.at(-1)!;
    skipTo(st, last.day + 1);
    const debutEval = st.opening!.evals!.find((e) => e.debut)!;
    expect(debutEval.pass).toBe(false);
    expect(debutEval.drill).toBeUndefined();
    expect(st.opening!.extensions).toBe(1); // 연장은 데뷔 평가만
    expect(st.opening!.drill).toEqual(second);
  });

  it('오전 칸이 정확히 7일 동안 잠기고 바뀌지 않음 · 오후는 자유', () => {
    const st = failMonth();
    const from = st.day;
    const locked: boolean[] = [];
    for (let d = 0; d < D.days + 1; d++) {
      expect(st.day).toBe(from + d);
      const p = am(st);
      locked.push(p?.type === 'fixed');
      if (p?.type === 'fixed') {
        expect(p).toMatchObject({ task: D.task, drill: true, label: MORNING.drill.label });
        expect(p.members).toHaveLength(4);
        // 바꾸기 · 비우기 · 대체 모두 안 됨
        const card = st.hand!.cards[0];
        if (card) expect(placeCard(st, 'am', card.uid, R)).toBe(false);
        expect(placeFixed(st, 'am', { type: 'practice' })).toBe(false);
        expect(placeProgram(st, 'am', 'x', [], R)).toBe(false);
        clearSlot(st, 'am');
        expect(am(st)!.type).toBe('fixed');
        // 오후는 고를 수 있음
        expect(placeFixed(st, 'pm', { type: 'practice' })).toBe(true);
        st.hand!.slots.pm = null;
      }
      clearUrgent(st);
      pass(st);
    }
    expect(locked).toEqual([true, true, true, true, true, true, true, false]);
    expect(drillOn(st)).toBe(false);
  });

  it('하루 시작: 잠긴 칸이 큐에 걸림 · 안내 건너뛰기 · 저장 불러오기에도 그대로', () => {
    const st = failMonth();
    clearUrgent(st);
    act.skipTips(st);
    expect(am(st)!.type).toBe('fixed');
    const back = deserialize(serialize(st));
    expect(back.opening!.drill).toEqual(st.opening!.drill);
    expect(back.hand!.slots.am).toEqual(st.hand!.slots.am);
    expect(act.hand.start(back)).toBe(true);
    expect(back.running!.order).toMatchObject({ task: D.task, slot: 'am' }); // 첫 칸이 곧 돎
    expect(back.queue.find((q) => q.slot === 'pm')).toBeTruthy(); // 오후도 걸림(고르지 않으면 연습 맡기기)
    // 다음 날 아침에도(저장 → 불러오기 → 하루 넘기기)
    act.finishAll(back);
    clearUrgent(back);
    pass(back);
    expect(back.hand!.slots.am).toMatchObject({ type: 'fixed', task: D.task });
  });
});

describe('2. 네 명 합동 연습 팀 반응 글', () => {
  const result = (id: string, grade: Grade, members: string[], n = 1): TaskResult => ({
    order: { uid: `u${n}`, task: id, approach: 'order', members, minutes: 180 }, def: { id, name: id === 'train_team4' ? '합동 연습(네 명)' : '합동 연습', area: '실력' },
    roll: { target: 50, roll: 10, grade, skill: null }, event: { id: `d:${id}:${n}` },
  } as unknown as TaskResult);
  const ready = () => { const st = newSave(); skipTo(st, 6); ensureFeed(st, R); return st; };
  const teamPosts = (st: GameState) => st.feed!.posts.filter((p) => p.signal?.startsWith('team:'));

  it('성공(great · success)이면 PULSE 글 하나, 같은 날 또 해도 하나', () => {
    const st = ready();
    const ids = st.members.map((m) => m.id);
    const n0 = st.feed!.posts.length;
    feedOnTask(st, R, result('train_team4', 'success', ids));
    expect(teamPosts(st)).toHaveLength(1);
    expect(st.feed!.posts.length).toBe(n0 + 1);
    expect(st.feed!.signals.some((s) => s.kind === 'team')).toBe(true);
    const p = teamPosts(st)[0]!;
    expect(p.kind).toBe('fan');
    expect(p.text.startsWith('(자리글)')).toBe(true);
    expect(JSON.stringify(p)).not.toMatch(/신임|라포|케미|가드|포텐/);
    feedOnTask(st, R, result('train_team4', 'great', ids, 2));
    expect(teamPosts(st)).toHaveLength(1);
    pass(st);
    feedOnTask(st, R, result('train_team4', 'great', ids, 3));
    expect(teamPosts(st)).toHaveLength(2); // 다음 날은 다시
  });

  it('실패 · 대실패는 없음 · 옛 train_joint(2명)는 팀 글이 아님', () => {
    const st = ready();
    const ids = st.members.map((m) => m.id);
    feedOnTask(st, R, result('train_team4', 'fail', ids));
    feedOnTask(st, R, result('train_team4', 'botch', ids, 2));
    feedOnTask(st, R, result('train_joint', 'success', ids.slice(0, 2), 3));
    expect(teamPosts(st)).toHaveLength(0);
    expect(st.feed!.signals.some((s) => s.kind === 'team')).toBe(false);
    expect(st.feed!.signals.some((s) => s.kind === 'combi')).toBe(true); // 기존 둘 조합 신호는 그대로
  });
});

describe('3. 평가 대표 한마디(데이터만)', () => {
  it('경계: 통과 · 미달 모두 차이가 closeMargin 이하면 아슬아슬', () => {
    const m = D.closeMargin;
    const e = (pass: boolean, avg: number) => ({ pass, avg, target: 41 });
    expect(ceoLineKind(e(true, 41 + m + 0.1))).toBe('pass');
    expect(ceoLineKind(e(true, 41 + m))).toBe('close');
    expect(ceoLineKind(e(true, 41))).toBe('close');
    expect(ceoLineKind(e(false, 41 - 0.1))).toBe('close');
    expect(ceoLineKind(e(false, 41 - m))).toBe('close');
    expect(ceoLineKind(e(false, 41 - m - 0.1))).toBe('fail');
    expect(ceoLineKind(e(true, 90))).toBe('pass');
    expect(ceoLineKind(e(false, 5))).toBe('fail');
  });

  it('평가 장면 view에 종류와 글 key가 실림 · 글은 자리글', () => {
    const st = failMonth();
    const v = evalView(openEval(st)!);
    expect(v.ceoLine.kind).toBe('fail');
    expect(v.ceoLine.text).toBe(MORNING.eval.ceo.fail);
    for (const k of ['pass', 'close', 'fail'] as const) expect(MORNING.eval.ceo[k].startsWith('(자리글)')).toBe(true);
    const ok = newSave();
    rig(ok, 80);
    skipTo(ok, O.checkpoints[0]!.day);
    expect(evalView(openEval(ok)!).ceoLine.kind).toBe('pass');
  });

  it('SLOT_NAME 사용(오전)', () => { expect(SLOT_NAME[D.slot]).toBe('오전'); });
});
