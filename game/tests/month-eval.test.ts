// DEC-205 월말 평가 화면: 저장 값 · 진행 단계 · 의욕 한 번 · 연타 · 네 명이 아닌 팀 · 옛 저장 · 둘째 평가 네 조합.
import { describe, expect, it } from 'vitest';
import { RULES, TEST_FIXTURE } from '../src/core/config';
import { closeEval, finishPrologue, newOpeningGame, openEval, openingNight } from '../src/core/opening';
import { coreAverage, lineup, monthEvalCut, monthEvalFirst, monthEvalGo, monthEvalNext, monthEvalPhoto, monthEvalSkip, monthEvalStart, teamSoFar, turnOrder } from '../src/core/month-eval';
import { deserialize, serialize } from '../src/core/save';
import { MORNING, ceoLineKind } from '../src/core/morning';
import type { GameState } from '../src/core/model';

const R = { ...RULES };
const F = TEST_FIXTURE;
const C = R.opening.checkpoints;
const CORE = ['vocal', 'dance', 'rap'] as const;

function game(): GameState {
  const st = newOpeningGame(7, R, F, 'fixed4');
  finishPrologue(st, '한결', 'f', 'nerve', R, F);
  return st;
}
/** 팀 본업을 value로 맞추고 차례 step의 평가를 판정 */
function judge(st: GameState, step: 0 | 1, value: number) {
  for (const m of st.members) for (const k of CORE) m.skills[k] = value;
  // 둘째 평가의 라이브와 호흡에 쓰는 무대·조합도 같은 값으로 고정한다.
  if (step === 1) {
    for (const m of st.members) m.skills.stage = value;
    for (const pair of Object.values(st.rel.pairs)) pair.combi = value;
  }
  st.day = C[step]!.day;
  st.checkpoint = { day: st.day, name: C[step]!.name, done: false, result: null };
  st.opening!.step = step;
  openingNight(st, R, F);
  return openEval(st)!;
}

describe('월말 평가 화면 값', () => {
  it('사진을 다시 골라도 시작한 순간의 컷만 기록한다', () => {
    const s = game(); judge(s, 0, 50);
    s.lights = { lit: [], seen: [], claimed: true };
    monthEvalStart(s); monthEvalFirst(s, 'T01', R);
    for (const day of [4, null, 4]) expect(monthEvalPhoto(s, day)).toBe(true);
    expect(s.story?.seen['EVAL/month1#cut=photo']).toBeUndefined();
    expect(monthEvalGo(s, R)).toBe(true);
    expect(s.story?.seen['EVAL/month1#cut=photo']).toBe(s.day);
    expect(s.story?.seen['EVAL/month1#cut=four']).toBeUndefined();
  });
  it('첫 평가: from = 첫 주 기준, now = 평가 때 값, 평균은 판정 값 그대로', () => {
    const st = game();
    const base = st.opening!.baseline!.skills;
    const e = judge(st, 0, 50);
    expect(e.month!.members.map((m) => m.id).sort()).toEqual(['T01', 'T02', 'T03', 'T20']);
    for (const m of e.month!.members) {
      expect(m.from).toEqual({ vocal: base[m.id]!.vocal, dance: base[m.id]!.dance, rap: base[m.id]!.rap });
      expect(m.now).toEqual({ vocal: 50, dance: 50, rap: 50 });
    }
    expect(e.month!.fromAvg).toBe(Math.round(e.month!.members.reduce((a, m) => a + coreAverage(m.from), 0) / 4 * 10) / 10);
    expect(e.month).toMatchObject({ prev: null, first: null, stage: 'compare' });
  });

  it('데뷔 평가에는 화면 값이 없음', () => {
    const st = game();
    st.day = C[2]!.day;
    st.opening!.step = 2;
    st.checkpoint = { day: st.day, name: C[2]!.name, done: false, result: null };
    openingNight(st, R, F);
    expect(openEval(st)!.month).toBeUndefined();
  });

  it('미달은 반올림해도 기준과 같아 보이지 않음', () => {
    const e = judge(game(), 0, C[0]!.target - 0.01);
    expect(e.pass).toBe(false);
    expect(e.avg).toBeLessThan(e.target);
  });

  it('팀 원이 넷이 아니어도 있는 만큼만', () => {
    const st = game();
    st.members = st.members.slice(0, 3);
    const e = judge(st, 0, 60);
    expect(e.month!.members).toHaveLength(3);
    expect(teamSoFar(e, 3)).toBe(e.avg);
  });

  it.each([[true, true], [true, false], [false, true], [false, false]])('둘째 평가: 지난 %s · 이번 %s', (first, second) => {
    const st = game();
    const a = judge(st, 0, first ? 70 : 20);
    expect(a.pass).toBe(first);
    closeEval(st);
    const b = judge(st, 1, second ? 90 : 25);
    expect(b.pass).toBe(second);
    expect(b.month!.prev).toEqual({ pass: first });
    expect(b.month!.fromAvg).toBe(a.avg);
    for (const m of b.month!.members) expect(m.from).toEqual(a.month!.members.find((x) => x.id === m.id)!.now);
  });

  it('내린 값은 내린 대로', () => {
    const st = game();
    judge(st, 0, 70); closeEval(st);
    const b = judge(st, 1, 60);
    expect(b.month!.members[0]!.from.vocal).toBe(70);
    expect(b.month!.members[0]!.now.vocal).toBe(60);
  });
});

describe('진행', () => {
  it('순서: 고른 멤버 먼저, 나머지는 T01 → T02 → T03 → T20', () => {
    const e = judge(game(), 0, 50);
    expect(lineup(e.month!)).toEqual(['T01', 'T02', 'T03', 'T20']);
    e.month!.first = 'T03';
    expect(turnOrder(e.month!)).toEqual(['T03', 'T01', 'T02', 'T20']);
  });

  // DEC-343 첫 평가는 시작 전까지 순서를 바꿀 수 있고, 의욕은 시작할 때 한 번. 둘째 평가와 옛 저장(staged 없음)은 고르는 순간 시작.
  it('첫 평가: 순서는 몇 번이든 바꾸고 의욕은 시작할 때 한 번만 · 평가 값은 그대로 · 새로고침 뒤에도 같은 단계', () => {
    let st = game();
    const e = judge(st, 0, 50);
    const mot = () => st.members.map((x) => x.state.motivation), before = mot();
    const { avg, pass } = e;
    expect(monthEvalFirst(st, 'T20', R)).toBe(false); // 첫 화면에서는 못 고름
    expect(monthEvalStart(st)).toBe(true);
    expect(monthEvalStart(st)).toBe(false);
    expect(monthEvalGo(st, R)).toBe(false); // 순서를 고르기 전에는 시작 못 함
    expect(monthEvalFirst(st, 'T99', R)).toBe(false);
    for (const id of ['T20', 'T01', 'T20']) expect(monthEvalFirst(st, id, R)).toBe(true);
    st = deserialize(serialize(st));
    expect([openEval(st)!.month!.stage, openEval(st)!.month!.first, mot()]).toEqual(['order', 'T20', before]);
    expect(monthEvalGo(st, R)).toBe(true);
    expect(monthEvalGo(st, R)).toBe(false); // 연타
    expect(st.story?.seen['EVAL/month1#cut=four']).toBe(st.day);
    expect(monthEvalNext(st, 0)).toBe(true);
    expect(monthEvalNext(st, 0)).toBe(false);
    st = deserialize(serialize(st));
    expect(openEval(st)!.month).toMatchObject({ stage: 'grow', at: 1, first: 'T20', boost: 4, cut: { key: 'default' } });
    expect([monthEvalFirst(st, 'T01', R), monthEvalPhoto(st, null), monthEvalGo(st, R)]).toEqual([false, false, false]);
    expect(mot()).toEqual(before.map((v, i) => v + (st.members[i]!.id === 'T20' ? R.opening.evalFirst.motivation : 0)));
    for (const at of [1, 2, 3]) expect(monthEvalNext(st, at)).toBe(true);
    expect(openEval(st)!.month!.stage).toBe('cut');
    expect([monthEvalCut(st), monthEvalCut(st)]).toEqual([true, false]);
    expect(openEval(st)).toMatchObject({ avg, pass, month: { stage: 'result' } });
  });

  it.each(['둘째 평가', '평가를 보던 옛 저장'])('%s: 고르는 순간 시작하고 의욕도 그때 한 번 · 마지막 장면 없음', (which) => {
    const st = game();
    judge(st, 0, 50);
    if (which === '둘째 평가') { closeEval(st); judge(st, 1, 60); } else delete openEval(st)!.month!.staged;
    const m = st.members.find((x) => x.id === 'T20')!, before = m.state.motivation;
    expect(openEval(st)!.month!.staged).toBeUndefined();
    monthEvalStart(st);
    expect([monthEvalGo(st, R), monthEvalPhoto(st, null)]).toEqual([false, false]);
    expect([monthEvalFirst(st, 'T20', R), monthEvalFirst(st, 'T01', R)]).toEqual([true, false]);
    expect(m.state.motivation).toBe(before + R.opening.evalFirst.motivation);
    for (const at of [0, 1, 2, 3]) expect(monthEvalNext(st, at)).toBe(true);
    expect(openEval(st)!.month!.stage).toBe('result');
  });

  it('의욕이 가득이면 오른 만큼만 · 결과만 보기(성장 · 마지막 장면 어디서든)', () => {
    for (const at of [0, 4]) {
      const st = game();
      judge(st, 0, 50);
      st.members[0]!.state.motivation = 99;
      monthEvalStart(st);
      monthEvalFirst(st, st.members[0]!.id, R);
      monthEvalGo(st, R);
      expect(openEval(st)!.month!.boost).toBe(1);
      for (let i = 0; i < at; i++) monthEvalNext(st, i);
      expect(monthEvalSkip(st)).toBe(true);
      expect(monthEvalSkip(st)).toBe(false);
      expect(openEval(st)!.month!.cut!.key).toBe('default');
    }
  });

  it('팀 점수는 차례로 쌓이고 마지막에 판정 평균과 같음', () => {
    const st = game();
    const e = judge(st, 0, 50);
    e.month!.first = 'T01';
    expect(teamSoFar(e, 0)).toBe(0);
    expect(teamSoFar(e, 1)).toBeCloseTo(e.avg / 4);
    expect(teamSoFar(e, 4)).toBe(e.avg);
  });

  it('옛 저장(22판)은 열리고, 화면 값이 없는 기록은 예전 화면으로', () => {
    const st = game();
    judge(st, 0, 50);
    delete st.opening!.evals![0]!.month;
    const back = deserialize(JSON.stringify({ ...st, version: 22 }));
    expect(openEval(back)!.month).toBeUndefined();
    expect(monthEvalStart(back)).toBe(false);
  });

  it('글: 카드 한마디 자리는 비어 있고(집필 전) 멤버 넷 × 두 번', () => {
    for (const id of ['T01', 'T02', 'T03', 'T20']) expect(MORNING.eval.turn[id]).toEqual(['', '']);
    expect(ceoLineKind({ pass: false, avg: 40.9, target: 41 })).toBe('close');
  });
});

describe('월말 평가 화면 그림(DEC-275)', () => {
  it('옛 화풍 단체 원화를 쓰지 않고, 있는 장소 그림 + 새 반신만 씀', async () => {
    const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { existsSync, readFileSync } = await import(/* @vite-ignore */ spec);
    const src: string = readFileSync('src/ui/MonthEval.tsx', 'utf8');
    expect(src).not.toMatch(/storyPath\(|monthly-(great|close|retry|clear)|vn-1221|link-live/);
    for (const f of ['monthly-stage', 'practice-room', 'practice-small-night']) expect(existsSync(`public/scene/portrait/${f}.webp`), f).toBe(true);
  });
});
