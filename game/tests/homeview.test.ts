// 홈 개선(DEC-115 · DEC-118): 감 띠 · 표정 · 미리보기 한 줄 · 팀 등급 · 긴 시계. 숨김 값이 줄에 안 나옴.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { HAND_DATA, ensureHand, previewOrder } from '../src/core/hand';
import { GUT_BANDS, clockLabel, growRange, gutBand, gutSteps, moneyText, moodOf, moodsFor, motionOf, teamGrade, valueLine } from '../src/core/homeview';
import { newGame } from '../src/core/setup';
import { TASKS } from '../src/core/tasks';

const W = HAND_DATA.home.line;
const fresh = () => { const st = newGame(7, F.memberIds, R, F); ensureHand(st, R); return st; };

describe('감 띠', () => {
  it('경계마다 네 띠', () => {
    const g = R.hand.homeView.gut;
    expect(gutBand(g.high, R)).toBe('high');
    expect(gutBand(g.high - 1, R)).toBe('fair');
    expect(gutBand(g.fair, R)).toBe('fair');
    expect(gutBand(g.shaky, R)).toBe('shaky');
    expect(gutBand(g.shaky - 1, R)).toBe('hard');
    expect(gutBand(0, R)).toBe('hard');
    expect(GUT_BANDS.map(gutSteps)).toEqual([4, 3, 2, 1]);
  });
  it('화면 글은 4개, 비어 있지 않고 숫자 없음', () => {
    for (const b of GUT_BANDS) { expect(HAND_DATA.home.gut[b]).not.toMatch(/\d|%/); expect(HAND_DATA.home.gut[b].length).toBeGreaterThan(0); }
  });
});

describe('표정', () => {
  it('띠에서 시작, 공개 상태가 낮으면 한 단계 내려감', () => {
    expect(moodOf('high', false)).toBe('up');
    expect(moodOf('fair', false)).toBe('mid');
    expect(moodOf('shaky', false)).toBe('tense');
    expect(moodOf('hard', false)).toBe('tense');
    expect(moodOf('high', true)).toBe('mid');
    expect(moodOf('fair', true)).toBe('tense');
  });
  it('판정 없는 업무는 표정 없음 · 없는 멤버는 뺌', () => {
    const st = fresh();
    expect(moodsFor(st, [st.members[0]!.id], null, R)).toEqual([]);
    expect(moodsFor(st, ['없는id'], 90, R)).toEqual([]);
    expect(moodsFor(st, [st.members[0]!.id], 90, R)[0]!.mood).toMatch(/up|mid/);
  });
});

describe('카드 미리보기 한 줄', () => {
  it('연습 카드: 실력 범위 · 숨김 값 이름 없음, 기력 줄 없음', () => {
    const st = fresh();
    const pv = previewOrder(st, { task: 'train_solo', approach: TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, members: [st.members[0]!.id] }, R)!;
    const line = valueLine(pv, R, W)!;
    expect(line).toMatch(/^실력 \+\d+~\d+/);
    expect(line).not.toMatch(/기력/);
    expect(line).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|%/);
  });
  it('모든 업무 · 방식의 줄에 숨김 값 · 확률이 없음', () => {
    const st = fresh();
    for (const t of TASKS) for (const a of t.approaches) {
      const pv = previewOrder(st, { task: t.id, approach: a.id, members: st.members.slice(0, t.arity).map((m) => m.id) }, R);
      const line = valueLine(pv, R, W);
      if (line) expect(line).not.toMatch(/라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|센스|%/);
    }
  });
  it('실력 범위는 멤버 숨김 값에 안 흔들림', () => {
    const st = fresh();
    const a = growRange('train_solo', TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, R);
    for (const m of st.members) { m.sense = 99; m.potential.ceiling.vocal = 100; }
    expect(growRange('train_solo', TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, R)).toEqual(a);
    expect(a![0]).toBeLessThanOrEqual(a![1]);
  });
  it('성장 없는 업무는 실력 칸 없음 · 돈 표기', () => {
    expect(growRange('co_report', TASKS.find((t) => t.id === 'co_report')!.approaches[0]!.id, R)).toBeNull();
    expect(moneyText(-300000)).toBe('−30만');
    expect(moneyText(5000)).toBe('+5,000원');
  });
});

describe('팀 등급', () => {
  it('비율 경계로 S~D', () => {
    const st = fresh();
    const g0 = teamGrade(st, R)!;
    expect(['S', 'A', 'B', 'C', 'D']).toContain(g0.letter);
    for (const m of st.members) { m.skills.vocal = 100; m.skills.dance = 100; m.skills.rap = 100; }
    expect(teamGrade(st, R)!.letter).toBe('S');
    for (const m of st.members) { m.skills.vocal = 1; m.skills.dance = 1; m.skills.rap = 1; }
    expect(teamGrade(st, R)!.letter).toBe('D');
  });
  it('멤버 없으면 null', () => {
    const st = fresh();
    st.members = [];
    expect(teamGrade(st, R)).toBeNull();
  });
});

describe('긴 시계', () => {
  it('데뷔 전 = 데뷔 평가까지 · 데뷔 뒤 = 계약 n년차', () => {
    const st = fresh();
    st.company.debutDay = null;
    st.opening = { extensions: 0 } as never;
    const last = R.opening.checkpoints.find((c) => c.debut)!;
    st.day = 10;
    expect(clockLabel(st, R)).toEqual({ kind: 'debut', n: last.day - 10 });
    st.opening = { extensions: 1 } as never;
    expect(clockLabel(st, R)).toEqual({ kind: 'debut', n: last.day + R.opening.extension.days - 10 });
    st.opening = null;
    expect(clockLabel(st, R)).toBeNull();
    st.company.debutDay = 100;
    st.day = 100;
    expect(clockLabel(st, R)).toEqual({ kind: 'year', year: 1 });
    st.day = 100 + R.hand.homeView.contractYearDays;
    expect(clockLabel(st, R)).toEqual({ kind: 'year', year: 2 });
    st.day = 100 + 99 * R.hand.homeView.contractYearDays;
    expect(clockLabel(st, R)).toEqual({ kind: 'year', year: R.contractYears });
  });
});

describe('움직임', () => {
  it('업무 id → id 앞 낱말 → 기본', () => {
    const T = HAND_DATA.home.motion;
    expect(motionOf('train_solo', T).css).toBe('bounce');
    expect(motionOf('sched_rest', T).css).toBe('breathe');
    expect(motionOf('co_ceo', T)).toEqual(T.default);
  });

  it('데뷔 전에는 「계약 n년차」가 안 나옴(새 저장 · 옛 흐름 · 빠른 시작 · 데뷔 뒤)', () => {
    const last = R.opening.checkpoints.find((c) => c.debut)!;
    // 새 fixed4 저장: opening 있음 · debutDay null
    const a = fresh();
    a.company.debutDay = null; a.opening = { extensions: 0 } as never; a.day = 0;
    expect(clockLabel(a, R)).toEqual({ kind: 'debut', n: last.day });
    // 빠른 시작(시험 멤버) DAY 1: opening 없음 · debutDay 0 자리값 · 첫 평가 전 → 예전 줄(null), 년차 아님
    const q = fresh();
    expect(q.opening).toBeNull(); expect(q.company.debutDay).toBe(0); q.day = 0;
    expect(clockLabel(q, R)).toBeNull();
    q.day = 3;
    expect(clockLabel(q, R)).toBeNull();
    // 옛 흐름: 평가 끝난 저장은 년차
    q.checkpoint = { ...q.checkpoint, done: true };
    expect(clockLabel(q, R)?.kind).toBe('year');
    // 데뷔한 창업 저장(데뷔일 > 0)은 년차
    const d = fresh();
    d.opening = { extensions: 0 } as never; d.company.debutDay = 50; d.day = 49;
    expect(clockLabel(d, R)).toEqual({ kind: 'debut', n: 1 });
    d.day = 50;
    expect(clockLabel(d, R)).toEqual({ kind: 'year', year: 1 });
  });
});
