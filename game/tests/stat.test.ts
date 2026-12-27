// 지표 하나로 읽고 쓰기: 있던 값과 새 지표, 여섯 셈, 저장에 남는 값
import { afterAll, beforeEach, expect, it } from 'vitest';
import { R } from '../src/game';
import { payFx } from '../src/core/choice-fx';
import { deserialize, serialize } from '../src/core/save';
import { applySets, DB, dice, gaugeOf, joinGauges, read, startValues, storyOf, write, type StatDef, type StatSet, type Val } from '../src/core/stat';
import type { GameState } from '../src/core/model';
import { monday } from './week1';

const was = structuredClone(DB);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
const num = (o: Partial<StatDef> = {}): StatDef => ({ name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100, ...o });
beforeEach(() => {
  put(DB.stats, { 'v.a': num(), 'v.b': num({ name: '연습량', who: 'member', init: 7, min: -50, max: 50 }), 'v.on': num({ name: '비밀을 앎', type: 'flag', max: 1 }) });
  put(DB.start, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.start, was.start); });

const first = monday(), game = (): GameState => structuredClone(first);
const reload = (s: GameState) => deserialize(serialize(s));
const A = 'T01', B = 'T02';
const set = (stat: string, who: string, op: StatSet['op'], a: Val): StatSet => ({ stat, who, op, a });

it('여섯 셈 × 숫자 · 랜덤 · 다른 지표. 새 지표도 있던 지표도 같다', () => {
  const want: Record<StatSet['op'], number> = { '=': 7, '+': 57, '-': 43, '*': 100, '/': 7, '%': 1 };
  for (const [op, end] of Object.entries(want) as [StatSet['op'], number][]) {
    for (const a of [7, { rand: [7, 7] }, { stat: 'v.b', who: B }] as Val[]) {
      const s = game();
      write(s, R, 'team', 'v.a', 50);
      applySets(s, R, [set('v.a', 'team', op, a)], '');
      expect(read(s, 'team', 'v.a'), `v.a 50 ${op} ${JSON.stringify(a)}`).toBe(end);
      s.rel.mgr[A]!.chemi = 50;
      applySets(s, R, [set('chemi', A, op, a)], '');
      expect(read(s, A, 'chemi'), `chemi 50 ${op} ${JSON.stringify(a)}`).toBe(end);
    }
  }
});

it('나누기 · 나머지는 소수를 버리고, 0으로 나누면 그대로 둔다', () => {
  const s = game();
  write(s, R, A, 'v.b', -15);
  for (const [op, a, end] of [['/', 0, -15], ['%', 0, -15], ['/', 4, -3], ['%', 2, -1]] as const) {
    applySets(s, R, [set('v.b', A, op, a)], '');
    expect(read(s, A, 'v.b'), `${op} ${a}`).toBe(end);
  }
});

it('최소 · 최대를 넘지 않고, 켜짐/꺼짐은 0과 1뿐이다', () => {
  const s = game();
  expect(applySets(s, R, [set('v.a', 'team', '+', 500)], '')).toEqual([{ who: 'team', key: 'v.a', label: '녹음 결과', by: 100, now: 100, max: 100 }]);
  expect(applySets(s, R, [set('v.b', A, '-', 500)], '')).toEqual([{ who: A, key: 'v.b', label: '연습량', by: -57, now: -50, min: -50, max: 50 }]);
  expect(applySets(s, R, [set('v.on', 'team', '+', 9)], '')).toEqual([]); // 켜짐/꺼짐은 막대로 보이지 않는다
  expect(read(s, 'team', 'v.on')).toBe(1);
  applySets(s, R, [set('v.on', 'team', '=', 0)], '');
  expect(read(s, 'team', 'v.on')).toBe(0);
  applySets(s, R, [set('stamina', A, '+', 999), set('mental', A, '-', 999)], '');
  expect([read(s, A, 'stamina'), read(s, A, 'mental')]).toEqual([100, 0]);
});

it('멤버마다 따로 있는 지표와 팀 지표는 서로 섞이지 않는다', () => {
  const s = game();
  applySets(s, R, [set('v.b', A, '+', 3), set('v.a', 'team', '=', { stat: 'v.b', who: A })], '');
  expect([read(s, A, 'v.b'), read(s, B, 'v.b'), read(s, 'team', 'v.a')]).toEqual([10, 7, 10]);
});

it('랜덤은 양 끝을 모두 내고, 게임의 난수를 건드리지 않으며, 저장하면 이어진다', () => {
  const s = game(), rng = s.rng, seen = new Set(Array.from({ length: 200 }, () => dice(s, 1, 3)));
  expect([...seen].sort()).toEqual([1, 2, 3]);
  expect(s.rng).toBe(rng);
  const copy = reload(s);
  expect(Array.from({ length: 20 }, () => dice(copy, 0, 99))).toEqual(Array.from({ length: 20 }, () => dice(s, 0, 99)));
});

it('실력은 타고난 천장까지만 오르고, 성장 기록이 남으며, 게이지는 다른 화면과 같은 눈금이다', () => {
  const s = game(), m = s.members.find((x) => x.id === A)!, top = m.potential.ceiling.vocal, from = m.skills.vocal, n = s.processed.length;
  const [g] = applySets(s, R, [set('vocal', A, '+', 500)], '');
  expect(m.skills.vocal).toBeCloseTo(top, 5);
  expect(g).toMatchObject({ who: A, key: 'vocal', label: '보컬', max: 10000 });
  expect(g!.by).toBe(Math.round((top - from) * 100));
  expect(s.processed.length).toBe(n + 1);
  applySets(s, R, [set('vocal', A, '=', 0)], '');
  expect(read(s, A, 'vocal')).toBe(0);
});

it('돈은 장부에 남고 막대로 보이지 않는다', () => {
  const s = game(), had = s.company.balance;
  expect(applySets(s, R, [set('balance', 'company', '-', 30000)], '')).toEqual([]);
  expect(s.company.balance).toBe(had - 30000);
});

it('관계를 바꾸면 관계 단계를 다시 세고, 경계심이 오른 날을 적고, 고른 답이 최근 행동에 남는다', () => {
  const s = game(), r = s.rel.mgr[A]!, stage = r.stage;
  applySets(s, R, [set('chemi', A, '=', 100), set('rapport', A, '=', 100), set('guard', A, '=', 0)], '같이 가자');
  expect(r.stage).not.toBe(stage);
  expect(s.talk!.recent[A]!.label).toBe('같이 가자');
  s.day = 9;
  applySets(s, R, [set('guard', A, '+', 5)], '');
  expect(r.guardUpDay).toBe(9);
  expect(s.talk!.recent[A]!.day).toBe(0); // 고른 답이 없으면 최근 행동을 바꾸지 않는다
});

it('같은 지표를 여러 번 바꾸면 한 줄로 합치고, 결국 그대로면 보이지 않는다', () => {
  const s = game();
  s.rel.mgr[A]!.chemi = 40;
  expect(applySets(s, R, [set('chemi', A, '+', 3), set('chemi', A, '+', 2)], '')).toEqual([{ who: A, key: 'chemi', label: '호감도', by: 5, now: 45 }]);
  expect(applySets(s, R, [set('chemi', A, '+', 3), set('chemi', A, '-', 3)], '')).toEqual([]);
  const row = (key: string, by: number, now: number) => ({ who: A, key, label: key, by, now });
  expect(joinGauges([row('chemi', 2, 42), row('guard', 1, 5), row('rapport', 3, 9)], [row('chemi', 3, 45), row('rapport', -3, 6)])).toEqual([row('guard', 1, 5), row('chemi', 5, 45)]);
});

it('떠난 멤버 · 없는 지표 · 숨긴 값은 읽지도 바꾸지도 않는다', () => {
  const s = game();
  s.members = s.members.filter((m) => m.id !== A);
  const text = JSON.stringify(s);
  for (const [who, k] of [[A, 'chemi'], [A, 'vocal'], [A, 'v.b'], ['team', 'chemi'], [B, '없는 것'], ['company', 'trust'], ['manager', 'conscience']] as const) {
    expect(read(s, who, k), `${who}.${k}`).toBeUndefined();
    expect(applySets(s, R, [set(k, who, '+', 5)], '')).toEqual([]);
    expect(gaugeOf(s, R, who, k, 5)).toBeNull();
  }
  expect(applySets(s, R, [set('v.a', 'team', '+', { stat: 'chemi', who: A })], '')).toEqual([]); // 견줄 값이 없으면 아무 일도 없다
  expect(JSON.stringify(s)).toBe(text);
});

it('옛 저장에는 기록 칸이 없어도 처음 값으로 읽히고, 읽기만 해서는 칸이 생기지 않는다', () => {
  const s = game();
  delete s.story;
  const back = reload(s);
  expect(back.story).toBeUndefined();
  expect([read(back, 'team', 'v.a'), read(back, A, 'v.b')]).toEqual([0, 7]);
  expect(back.story).toBeUndefined();
  write(back, R, A, 'v.b', 12);
  expect(read(reload(back), A, 'v.b')).toBe(12);
});

it('저장에 NaN이 들어가지 않는다. 대본 답의 지표도 실력을 다룬다', () => {
  const s = game();
  applySets(s, R, [set('v.a', 'team', '+', NaN), set('chemi', A, '*', Infinity)], '');
  const [g] = payFx(s, [{ who: A, key: 'vocal', by: 1 }], R, '노래부터 하자');
  expect(g).toMatchObject({ who: A, key: 'vocal', by: 100 });
  payFx(s, [{ who: A, key: 'v.b', by: 2 }], R, '');
  expect(read(s, A, 'v.b')).toBe(9);
  expect(Object.values(storyOf(s).vars).every(Number.isFinite)).toBe(true);
  expect(Object.values(s.rel.mgr[A]!).filter((x) => typeof x === 'number').every(Number.isFinite)).toBe(true);
});

it('시작값은 표가 비면 아무것도 바꾸지 않는다', () => {
  put(DB.stats, {});
  const s = game(), text = JSON.stringify(s);
  startValues(s, R);
  expect(JSON.stringify(s)).toBe(text);
});

it('시작값은 새 지표의 처음 값까지 적어, 나중에 표를 고쳐도 하던 판은 그대로다', () => {
  put(DB.start, { T01: { vocal: 40, chemi: 90, rapport: 90, guard: 0, 'v.b': 3 }, team: { 'v.a': 5 }, T99: { vocal: 10 } });
  const s = game(), stage = s.rel.mgr[A]!.stage;
  startValues(s, R);
  expect([read(s, A, 'vocal'), read(s, A, 'v.b'), read(s, B, 'v.b'), read(s, 'team', 'v.a'), read(s, 'team', 'v.on')]).toEqual([40, 3, 7, 5, 0]);
  expect(s.rel.mgr[A]!.stage).not.toBe(stage);
  DB.stats['v.b']!.init = 30;
  expect(read(s, B, 'v.b')).toBe(7);
});
