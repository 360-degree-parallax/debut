// 조건 분기: 지표 · 가진 돈 · 팀에 있는지 · 본 이벤트 · 고른 답. 위에서부터 처음 맞는 갈래
import { afterAll, beforeEach, expect, it } from 'vitest';
import { R } from '../src/game';
import { eventChoose, eventStart, eventView, ready } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { applySets, DB, read, type Arm, type Cmd, type Cond, type EventDef } from '../src/core/stat';
import { check, note } from '../src/core/story-mark';
import { monday } from './week1';

const was = structuredClone(DB);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => { put(DB.stats, { 'v.a': { name: '표시', who: 'team', type: 'num', init: 3, min: 0, max: 100 } }); put(DB.events, {}); put(DB.marks, {}); });
afterAll(() => { put(DB.stats, was.stats); put(DB.events, was.events); put(DB.marks, was.marks); });

const first = monday(), game = (): GameState => structuredClone(first);
const ev = (cmds: Cmd[], x: Partial<EventDef> = {}): EventDef => ({ title: 't', kind: '장면', cmds, ...x });
const say = (text: string) => ({ c: 'say' as const, who: '', text });
/** 갈래마다 제 이름을 말하는 이벤트로 가고, 가지 않으면 다음 줄 「통과」 */
function fork(arms: Arm[], head: { stat?: string; who?: string } = {}) {
  for (const a of arms) if (a.go) DB.events[a.go] = ev([say(a.id)]);
  DB.events['e.a'] = ev([{ c: 'if', ...head, arms }, say('통과')]);
}
const taken = (s: GameState) => { const x = structuredClone(s); eventStart(x, R, 'e.a'); return eventView(x, R, 'e.a')!.lines.map((l) => l.text); };
const arm = (id: string, when?: Cond): Arm => ({ id, go: 'e.' + id, ...(when ? { if: when } : {}) });

it('본 이벤트 · 고른 답 · 팀에 있는지 · 가진 돈 · all · any · 그 밖', () => {
  fork([
    arm('ans', { ev: 'e.x', ans: 'p' }),
    arm('saw', { ev: 'e.x' }),
    arm('both', { all: [{ in: 'T01' }, { stat: 'balance', who: 'company', min: 1000 }] }),
    arm('either', { any: [{ in: 'T01', not: true }, { stat: 'v.a', who: 'team', min: 50 }] }),
    arm('else'),
  ]);
  const s = game();
  s.company.balance = 999;
  expect(taken(s)).toEqual(['else']);
  s.company.balance = 1000;
  expect(taken(s)).toEqual(['both']);
  s.members = s.members.filter((m) => m.id !== 'T01');
  expect(taken(s)).toEqual(['either']);
  note(s, R, 'e.x', 'q');
  expect(taken(s)).toEqual(['saw']);
  note(s, R, 'e.x', 'p');
  expect(taken(s)).toEqual(['ans']);
});

it('팀에 있는지: 있음 · 없음 · 떠난 멤버. 떠난 멤버의 지표는 거짓', () => {
  const s = game(), all = () => ([{ in: 'T02' }, { in: 'T02', not: true }, { stat: 'chemi', who: 'T02', min: 0 }] as Cond[]).map((c) => check(s, c));
  expect(all()).toEqual([true, false, true]);
  s.members = s.members.filter((m) => m.id !== 'T02');
  expect(all()).toEqual([false, true, false]);
  DB.events['e.a'] = ev([say('a')], { cond: { in: 'T02' } });
  expect(ready(s, 'e.a')).toBe(false);
});

it('지표의 not은 그 범위가 아니면. 값이 없으면 not이어도 거짓', () => {
  const s = game(), at = (x: object) => check(s, { stat: 'v.a', who: 'team', ...x } as Cond);
  expect([at({ min: 3, max: 3 }), at({ min: 3, max: 3, not: true }), at({ min: 4, not: true }), at({ max: 2, not: true })]).toEqual([true, false, true, true]);
  s.members = s.members.filter((m) => m.id !== 'T02');
  expect(check(s, { stat: 'chemi', who: 'T02', min: 0, not: true })).toBe(false);
  expect(check(s, { stat: 'v.없음', who: 'team', min: 0, not: true })).toBe(false);
});

it('가진 돈: 조건 · 분기 · 지표 바꾸기', () => {
  const s = game();
  s.company.balance = 5000;
  applySets(s, R, [{ stat: 'balance', who: 'company', op: '-', a: 1200 }], '');
  expect(read(s, 'company', 'balance')).toBe(3800);
  expect(check(s, { stat: 'balance', who: 'company', min: 3800, max: 3800 })).toBe(true);
  DB.events['e.pay'] = ev([{ c: 'set', stat: 'balance', who: 'company', op: '+', a: 200 }, say('넣었어요')]);
  eventStart(s, R, 'e.pay');
  expect(s.company.balance).toBe(4000);
  fork([{ id: 'rich', min: 4000, go: 'e.rich' }, { id: 'poor', go: 'e.poor' }], { stat: 'balance', who: 'company' });
  expect(taken(s)).toEqual(['rich']);
});

it('지금 꼴의 min 갈래는 그대로이고, if 갈래와 섞어도 위에서부터다. go가 없으면 다음 줄', () => {
  fork([{ id: 'hi', min: 10, go: 'e.hi' }, arm('t1', { in: 'T01' }), { id: 'mid', min: 2 }, { id: 'low', go: 'e.low' }], { stat: 'v.a', who: 'team' });
  const s = game();
  expect(taken(s)).toEqual(['t1']);
  s.members = s.members.filter((m) => m.id !== 'T01');
  expect(taken(s)).toEqual(['통과']);
  // 지표를 안 고른 분기의 min 갈래는 거짓
  fork([{ id: 'hi', min: 0, go: 'e.hi' }, arm('t1', { in: 'T01' })]);
  expect(taken(s)).toEqual(['통과']);
});

it('저장했다 불러와도 이어지고, 답에 건 조건도 지킨다', () => {
  fork([arm('yes', { ev: 'e.a', ans: 'p' }), arm('no')]);
  DB.events['e.a']!.cmds.unshift({ c: 'ask', opts: [{ id: 'p', label: 'p', if: { in: 'T01' } }, { id: 'q', label: 'q' }, { id: 'r', label: 'r', if: { in: 'T01', not: true } }] });
  const s = game();
  eventStart(s, R, 'e.a');
  expect(eventView(s, R, 'e.a')!.choice!.options.map((o) => o.id)).toEqual(['p', 'q']);
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    expect(eventChoose(x, R, 'e.a', 'p')).toBe(true);
    expect(eventView(x, R, 'e.a')!.lines.map((l) => l.text)).toEqual(['p', 'yes']);
  }
  expect(back).toEqual(s);
});
