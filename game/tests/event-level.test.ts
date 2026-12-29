// 이벤트 조건에 쓰는 레벨 세 값(멤버 레벨 · 현재 경험치 · 팀 기준 레벨): 게임의 판정, 이벤트 툴의 검사, 까닭 글.
import { afterAll, beforeEach, expect, it } from 'vitest';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check as checkDb, LEVELS } from '../tools/event-tool/check-db.mjs';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { eventStart } from '../src/core/event-run';
import { why } from '../src/core/event-why';
import { LEVEL_LABEL } from '../src/core/labels';
import { settleLevels } from '../src/core/member-level';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { joinMember, newGame, removeMember } from '../src/core/setup';
import { applySets, DB, gaugeOf, read, type Cond, type EventDef } from '../src/core/stat';
import { check } from '../src/core/story-mark';
import { monday } from './week1';

type Any = any;
const six = () => newGame(108, ['T01', 'T02', 'T03', 'T20', 'T04', 'T08'], R, F);
const levels = (s: GameState, ...l: number[]) => { s.members.forEach((m, i) => { m.progress!.level = l[i]!; }); return s; };
const T20 = (s: GameState) => s.members.find((m) => m.id === 'T20')!;
const doha: Cond = { who: 'T20', stat: 'memberLevel', min: 20, max: 39 }, team: Cond = { who: 'team', stat: 'teamLevel', min: 40 };
const was = structuredClone(DB.events);
const clear = () => { for (const k of Object.keys(DB.events)) delete DB.events[k]; };
beforeEach(clear);
afterAll(() => { clear(); Object.assign(DB.events, was); });

it('멤버 레벨 20~39: 19 · 20 · 39 · 40에서 거짓 · 참 · 참 · 거짓, 저장을 다시 열어도 같다', () => {
  const s = six();
  for (const [n, ok] of [[19, false], [20, true], [39, true], [40, false]] as const) {
    T20(s).progress!.level = n;
    expect(check(s, doha), String(n)).toBe(ok);
    expect(check(deserialize(serialize(s)), doha), `다시 연 ${n}`).toBe(ok);
  }
});

it('팀을 떠나면 값이 없어 「아니면」이어도 안 맞고, 돌아오면 전에 쌓은 레벨로 다시 맞는다', () => {
  const s = six(), back = structuredClone(T20(s));
  T20(s).progress!.level = 25;
  removeMember(s, 'T20');
  expect(read(s, 'T20', 'memberLevel')).toBeUndefined();
  expect(check(s, doha)).toBe(false);
  expect(check(s, { ...doha, not: true } as Cond)).toBe(false);
  expect(check(s, { who: 'T20', stat: 'memberXp', max: 99 })).toBe(false);
  joinMember(s, back, R, F);
  expect(read(s, 'T20', 'memberLevel')).toBe(25);
  expect(check(s, doha)).toBe(true);
});

it('팀 기준 레벨은 상위 네 명의 평균이고, 39.75는 40이 아니다', () => {
  const s = levels(six(), 42, 40, 39, 39, 30, 28);
  expect(read(s, 'team', 'teamLevel')).toBe(40);
  expect(check(s, team)).toBe(true);
  levels(s, 42, 40, 39, 38, 30, 28);
  expect(read(s, 'team', 'teamLevel')).toBe(39.75);
  expect(check(s, team)).toBe(false);
  s.members = [];
  expect(read(s, 'team', 'teamLevel')).toBeUndefined();
  expect(check(s, { who: 'team', stat: 'teamLevel', max: 100 })).toBe(false);
});

it('경험치 99에서 레벨이 오르면 99 조건은 풀리고, 최고 레벨에서는 다시 맞지 않는다', () => {
  const s = six(), m = T20(s), full: Cond = { who: 'T20', stat: 'memberXp', min: 99 };
  Object.assign(m.progress!, { level: 1, xp: 99 });
  expect(check(s, full)).toBe(true);
  m.skills.vocal += 0.05; settleLevels(s);
  expect([read(s, 'T20', 'memberLevel'), read(s, 'T20', 'memberXp')]).toEqual([2, 0]);
  expect(check(s, full)).toBe(false);
  Object.assign(m.progress!, { level: 99, xp: 99 });
  m.skills.vocal += 0.05; settleLevels(s);
  for (let i = 0; i < 5; i++) { m.skills.dance += 1; settleLevels(s); expect(check(s, full)).toBe(false); }
  expect([read(s, 'T20', 'memberLevel'), read(s, 'T20', 'memberXp')]).toEqual([100, 0]);
});

it('조건 갈래도 팀 평균을 올려 세지 않고, 이벤트로는 레벨을 못 바꾼다', () => {
  const say = (text: string) => ({ c: 'say' as const, who: 'T01', text });
  DB.events['e.lv'] = { title: '팀 레벨', kind: '장면', who: [], cmds: [{ c: 'if', stat: 'teamLevel', who: 'team', arms: [{ id: 'a', min: 40, go: 'e.hi' }, { id: 'b' }] }, say('아직이에요.')] } as EventDef;
  DB.events['e.hi'] = { title: '높음', kind: '장면', who: [], cmds: [say('40이에요.')] } as EventDef;
  const first = (...l: number[]) => { const s = levels(monday(), ...l); eventStart(s, R, 'e.lv'); return s.story!.runs['e.lv']!.log.map((x) => x.text); };
  expect(first(42, 40, 39, 39)).toEqual(['40이에요.']);
  expect(first(42, 40, 39, 38)).toEqual(['아직이에요.']);
  const s = six();
  expect(applySets(s, R, [{ stat: 'memberLevel', who: 'all', op: '+', a: 5 }, { stat: 'teamLevel', who: 'team', op: '=', a: { rand: [50, 60] } }], '')).toEqual([]);
  expect(read(s, 'T20', 'memberLevel')).toBe(1);
  expect(gaugeOf(s, R, 'T20', 'memberLevel', 1)).toBeNull();
});

it('안 나온 까닭에 이름과 지금 값을 적고, 39.75를 40으로 올려 적지 않는다', () => {
  const s = levels(monday(), 42, 40, 39, 38);
  DB.events['e.a'] = { title: '가', kind: '장면', who: ['T20'], cond: { all: [team, { who: 'T20', stat: 'memberLevel', min: 50 }] }, cmds: [{ c: 'say', who: 'T20', text: '네.' }] } as EventDef;
  expect(why(s, R, 'e.a').reasons.slice(-2)).toEqual(['팀 기준 레벨 값이 40 이상이어야 해요 (지금 39.75)', `안준희의 멤버 레벨 값이 50 이상이어야 해요 (지금 ${read(s, 'T20', 'memberLevel')})`]);
});

// ── 툴의 검사
const say = { c: 'say', who: 'T01', text: '안녕하세요' };
const db = (e: Any, more: Any = {}) => ({ stats: {}, maps: {}, events: { 'e.a': { title: '제목', kind: '장면', who: ['T01'], cmds: [say], ...e } }, start: {}, marks: {}, lines: {}, ...more });
const texts = (e: Any, more?: Any): string[] => checkDb(db(e, more), { 'e.a': { spot: 'night' } }, {}).filter((x: Any) => !x.soft).map((x: Any) => x.text);

it('이름은 게임과 같고, 정수 범위 안의 숫자 조건은 그대로 저장된다', () => {
  expect(Object.fromEntries(Object.entries(LEVELS as Any).map(([k, d]: Any) => [k, d.name]))).toEqual(LEVEL_LABEL);
  for (const cond of [doha, team, { who: 'T20', stat: 'memberXp', min: 0, max: 99 }, { who: 'team', stat: 'teamLevel', max: 1 }]) {
    expect(texts({ cond })).toEqual([]);
    expect(JSON.parse(JSON.stringify(db({ cond }))).events['e.a'].cond).toEqual(cond);
  }
});

it('범위 밖 · 소수 · 등급 · 지표끼리 견주기 · 값 없는 조건은 막는다', () => {
  const range = '「멤버 레벨」 값은 1~100 사이의 정수로 적어 주세요.';
  for (const x of [{ min: 0 }, { max: 101 }, { min: 20.5 }, {}]) expect(texts({ cond: { who: 'T20', stat: 'memberLevel', ...x } }), JSON.stringify(x)).toEqual([range]);
  expect(texts({ cond: { who: 'T20', stat: 'memberXp', min: 100 } })).toEqual(['「현재 경험치」 값은 0~99 사이의 정수로 적어 주세요.']);
  expect(texts({ cond: { who: 'T20', stat: 'memberLevel', grade: 'B', fallback: 20 } })).toHaveLength(1);
  expect(texts({ cond: { who: 'T20', stat: 'memberLevel', cmp: '>', to: { who: 'T01', stat: 'memberLevel' } } })[0]).toContain('정한 숫자하고만');
  expect(texts({ cond: { who: 'team', stat: 'memberLevel', min: 1 } })[0]).toContain('누구 값인지');
  expect(texts({ cmds: [{ c: 'if', stat: 'teamLevel', who: 'team', arms: [{ id: 'a', min: 140 }, { id: 'b' }] }, say] })).toEqual(['「팀 기준 레벨」 값은 1~100 사이의 정수로 적어 주세요.']);
});

it('바꾸기 · 모두 올리기 · 랜덤 · 값 가져오기 · 시작값 · 글에는 못 쓴다', () => {
  const only = (n: string) => `「${n}」 지표는 조건에서만 쓸 수 있어요. 다른 지표를 골라 주세요.`;
  const set = (x: Any) => ({ cmds: [say, { c: 'set', op: '+', a: 1, ...x }] });
  expect(texts(set({ stat: 'memberLevel', who: 'T20' }))).toEqual([only('멤버 레벨')]);
  expect(texts(set({ stat: 'memberXp', who: 'all' }))).toEqual([only('현재 경험치')]);
  expect(texts(set({ stat: 'teamLevel', who: 'team', op: '=', a: { rand: [1, 9] } }))).toEqual([only('팀 기준 레벨')]);
  expect(texts(set({ stat: 'vocal', who: 'T20', a: { stat: 'memberLevel', who: 'T20' } }))).toEqual([only('멤버 레벨')]);
  expect(texts({}, { start: { T01: { memberLevel: 5 } } })).toEqual([only('멤버 레벨')]);
  expect(texts({ cmds: [{ ...say, text: '{@teamLevel:team}' }] })).toEqual([only('팀 기준 레벨')]);
});
