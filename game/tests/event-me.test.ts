// 「멤버마다 하나씩」(for)과 지표 바꾸기의 「모든 멤버」
import { afterAll, beforeEach, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { R } from '../src/game';
import { ensureChat, replyChat, settleOverdue, threadOptions } from '../src/core/chat';
import { syncContacts } from '../src/core/contact-queue';
import { expand, expandOne } from '../src/core/event-expand';
import { deliverEvents, eventChoose, eventDone, eventStart, eventView, ready, type Place } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { applySets, DB, read, type Cmd, type EventDef, type StatSet } from '../src/core/stat';
import { check, has, note } from '../src/core/story-mark';
import { placed } from '../src/core/weekly-prologue';
import { monday } from './week1';

const table = days.scenes as Record<string, Place>, was = structuredClone(DB), wasTable = structuredClone(table);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => {
  put(DB.stats, {
    'v.m': { name: '멤버 표시', who: 'member', type: 'num', init: 0, min: 0, max: 100 },
    'v.t': { name: '팀 표시', who: 'team', type: 'num', init: 3, min: 0, max: 100 },
  });
  put(DB.events, {}); put(DB.marks, {}); put(table, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.events, was.events); put(DB.marks, was.marks); put(table, wasTable); });

const ALL = ['T01', 'T02', 'T03', 'T20'];
const first = monday();
const game = (): GameState => {
  const s = structuredClone(first);
  Object.assign(s, { day: 8, minute: 13 * 60, phase: 'morning' });
  if (s.hand) s.hand.cards = [];
  return s;
};
const leave = (s: GameState, id: string) => { s.members = s.members.filter((m) => m.id !== id); };
const noon: Place = { day: 8, spot: 'noon', time: '12:00' };
const all = (op: StatSet['op'], a: StatSet['a'], stat = 'v.m'): StatSet => ({ stat, who: 'all', op, a });
const threads = (s: GameState, id: string) => ensureChat(s).threads.filter((t) => t.tpl === 'ev:' + id);
const lines = (s: GameState, id: string) => eventView(s, R, id)!.lines.filter((l) => l.kind !== ('result' as never)).map((l) => l.text);

/** 멤버마다 1:1 방으로 오는 톡. 답에 따라 그 멤버의 지표가 오른다 */
const talk = (): EventDef => ({
  title: '{@me} 톡', kind: 'LINK', room: 'me', for: [...ALL], cmds: [
    { c: 'say', who: 'me', text: '{@me:이에요/예요}.', by: { T02: '진태건입니다.' } },
    { c: 'ask', opts: [{ id: 'p', label: '{@me}, 좋아', by: { T03: '도하 씨, 좋아요' }, fx: [{ stat: 'v.m', who: 'me', op: '+', a: 5 }] }, { id: 'q', label: '나중에' }] },
  ],
});

it('펼치면 me · by · 이름이 들어가고 배치 줄도 하나씩. for 없는 자료는 그대로', () => {
  const events: Record<string, EventDef> = {
    'e.x': talk(),
    'e.y': { title: 't', kind: '장면', for: ['T01', 'T02'], who: ['T20'], cond: { all: [{ in: 'me' }, { stat: 'v.t', who: 'team', min: 1 }, { ev: 'e.x', ans: 'p' }] }, cmds: [
      { c: 'set', stat: 'v.m', who: 'me', op: '=', a: { stat: 'chemi', who: 'me' } },
      { c: 'if', arms: [{ id: 'a', if: { stat: 'v.m', who: 'me', min: 1 }, go: 'e.x' }, { id: 'b', go: 'e.z' }] },
    ] },
    'e.z': { title: 't', kind: '장면', cond: { ev: 'e.x' }, cmds: [{ c: 'say', who: '', text: '끝' }] },
  };
  const before = structuredClone(events), x = expandOne(events, 'e.x@T02')!;
  expect(x).toEqual({ title: '{@T02} 톡', kind: 'LINK', room: 'T02', who: ['T02'], cmds: [
    { c: 'say', who: 'T02', text: '진태건입니다.' },
    { c: 'ask', opts: [{ id: 'p', label: '{@T02}, 좋아', fx: [{ stat: 'v.m', who: 'T02', op: '+', a: 5 }] }, { id: 'q', label: '나중에' }] },
  ] });
  expect(expandOne(events, 'e.y@T01')).toMatchObject({ who: ['T20', 'T01'], cond: { all: [{ in: 'T01' }, { stat: 'v.t' }, { ev: 'e.x@T01', ans: 'p' }] }, cmds: [
    { who: 'T01', a: { who: 'T01' } }, { arms: [{ if: { who: 'T01' }, go: 'e.x@T01' }, { go: 'e.z' }] },
  ] });
  expect([expandOne(events, 'e.x'), expandOne(events, 'e.y@T03'), expandOne(events, 'e.z@T01')]).toEqual([undefined, undefined, undefined]);
  expect(expandOne(events, 'e.z')).toBe(events['e.z']);
  const rows = { 'w.a': { day: 1 }, 'e.y': { day: 2, order: 7 }, 'e.z': { day: 3 } } as Record<string, { day: number; order?: number }>;
  const all = expand(events, rows);
  expect(Object.keys(all.events)).toEqual([...ALL.map((m) => 'e.x@' + m), 'e.y@T01', 'e.y@T02', 'e.z']);
  expect(all.days).toEqual({ 'w.a': { day: 1, order: 10 }, 'e.y@T01': { day: 2, order: 7 }, 'e.y@T02': { day: 2, order: 7 }, 'e.z': { day: 3, order: 30 } });
  expect(events).toEqual(before);
  expect(expand({ 'e.z': events['e.z']! }, rows).days).toBe(rows);
});

it('네 멤버의 LINK가 저마다 1:1 방에 함께 오고, 대사 · 답 · 지표 · 기록이 따로다. 저장했다 열어도 같다', () => {
  DB.events['e.x'] = talk();
  table['e.x'] = noon;
  const s = game();
  deliverEvents(s, R); deliverEvents(s, R); syncContacts(s);
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    for (const m of ALL) {
      const t = threads(x, 'e.x@' + m)[0]!, name = x.members.find((y) => y.id === m)!.name;
      expect([t.room, threads(x, 'e.x@' + m).length]).toEqual([m, 1]);
      expect(t.lines[0]!.text).toBe(m === 'T02' ? '진태건입니다.' : `${name}예요.`);
      expect(threadOptions(x, t).map((o) => o.label)).toEqual([m === 'T03' ? '도하 씨, 좋아요' : `${name}, 좋아`, '나중에']);
    }
    expect(replyChat(x, threads(x, 'e.x@T01')[0]!.id, 'p', R)).toBe(true);
    expect(replyChat(x, threads(x, 'e.x@T02')[0]!.id, 'q', R)).toBe(true);
    expect(ALL.map((m) => read(x, m, 'v.m'))).toEqual([5, 0, 0, 0]);
    expect(ALL.map((m) => has(x, { ev: 'e.x@' + m }))).toEqual([true, true, false, false]);
    // 멤버 없이 물으면 한 명이라도
    expect([{ ev: 'e.x' }, { ev: 'e.x', ans: 'p' }, { ev: 'e.x', not: true as const }, { ev: 'e.x@T02', ans: 'p' }].map((c) => check(x, c))).toEqual([true, true, false, false]);
  }
});

it('go와 조건은 같은 멤버의 것. 떠난 멤버의 것은 안 나온다', () => {
  DB.events['e.a'] = { title: 't', kind: '장면', for: [...ALL], cmds: [{ c: 'say', who: 'me', text: '첫째' }, { c: 'ask', opts: [{ id: 'p', label: 'p', go: 'e.b' }, { id: 'q', label: 'q' }] }] };
  DB.events['e.b'] = { title: 't', kind: '장면', for: [...ALL], cmds: [{ c: 'say', who: 'me', text: '{@me} 차례' }] };
  DB.events['e.c'] = { title: 't', kind: '장면', for: [...ALL], cond: { ev: 'e.a' }, cmds: [{ c: 'say', who: '', text: '뒤' }] };
  table['e.a'] = noon; table['e.c'] = { spot: 'end' };
  const s = game();
  expect(placed(s, 'noon')).toEqual(ALL.map((m) => 'e.a@' + m)); // 멤버가 달라 같은 날 함께
  eventStart(s, R, 'e.a@T02');
  expect(eventChoose(s, R, 'e.a@T02', 'p')).toBe(true);
  expect(lines(s, 'e.a@T02')).toEqual(['첫째', 'p', '진태건 차례']);
  expect(eventDone(s, R, 'e.a@T02')).toBe(true);
  expect(Object.keys(s.story!.seen).filter((k) => k.startsWith('e.') && !/[#=]/.test(k)).sort()).toEqual(['e.a@T02', 'e.b@T02']);
  expect(placed(s, 'end')).toEqual(['e.c@T02']);
  leave(s, 'T03');
  expect(placed(s, 'noon')).toEqual(['e.a@T01', 'e.a@T02', 'e.a@T20']);
  expect([ready(s, 'e.a@T03'), ready(s, 'e.a@T01')]).toEqual([false, true]);
});

it('for에서 멤버를 뺀 뒤 옛 저장을 열어도 다른 멤버의 기록은 그대로이고 멈추지 않는다', () => {
  DB.events['e.x'] = talk();
  table['e.x'] = noon;
  const s = game();
  deliverEvents(s, R); syncContacts(s);
  replyChat(s, threads(s, 'e.x@T01')[0]!.id, 'p', R);
  const text = serialize(s);
  DB.events['e.x'] = { ...talk(), for: ['T03', 'T20'] };
  const back = deserialize(text);
  deliverEvents(back, R);
  expect([has(back, { ev: 'e.x@T01', ans: 'p' }), has(back, { ev: 'e.x' })]).toEqual([true, true]);
  expect(threadOptions(back, threads(back, 'e.x@T02')[0]!)).toEqual([]); // 뺀 멤버의 대화는 닫힌다
  expect(threadOptions(back, threads(back, 'e.x@T03')[0]!).length).toBe(2);
  expect(ALL.map((m) => threads(back, 'e.x@' + m).length)).toEqual([1, 1, 1, 1]);
  back.day++; back.minute = 480;
  settleOverdue(back, R, true);
  deliverEvents(back, R);
  expect([threads(back, 'e.x@T02')[0]!.status, back.story!.runs['e.x@T02'], ready(back, 'e.x@T02')]).toEqual(['done', undefined, false]);
});

it('모든 멤버: 넷이 바뀌고 떠난 멤버는 빠지며, 한 줄씩 넷 적은 것과 같다', () => {
  const s = game(), t = game();
  const rows = ['chemi', 'v.m'].map((stat) => all('+', 2, stat));
  const got = applySets(s, R, rows, '답');
  expect(applySets(t, R, rows.flatMap((x) => ALL.map((who) => ({ ...x, who }))), '답')).toEqual(got);
  expect(s).toEqual(t);
  expect(got.length).toBe(8);
  leave(s, 'T02');
  applySets(s, R, [all('=', 9)], '');
  expect(ALL.map((m) => read(s, m, 'v.m'))).toEqual([9, undefined, 9, 9]);
  expect(s.story!.vars['T02.v.m']).toBe(2);
  // 다른 지표를 넣으면 모두 같은 값. 팀 지표에는 쓸 수 없다
  applySets(s, R, [{ stat: 'v.t', who: 'team', op: '=', a: 7 }, all('=', { stat: 'v.t', who: 'team' })], '');
  const pop = read(s, 'company', 'popularity');
  applySets(s, R, [all('+', 1, 'v.t'), all('+', 1, 'popularity')], '');
  expect(read(s, 'company', 'popularity')).toBe(pop);
  expect([read(s, 'T01', 'v.m'), read(s, 'T20', 'v.m'), read(s, 'team', 'v.t')]).toEqual([7, 7, 7]);
  applySets(s, R, [all('=', { stat: 'v.m', who: 'T01' })], '');
  expect(read(s, 'T20', 'v.m')).toBe(7);
});

it('모든 멤버의 랜덤은 따로 뽑는다. set 명령 · 답 · 있던 이벤트에 더한 것에서 모두 된다', () => {
  const s = game();
  applySets(s, R, [all('=', { rand: [0, 100] })], '');
  expect(new Set(ALL.map((m) => read(s, m, 'v.m'))).size).toBeGreaterThan(1);
  DB.events['e.a'] = { title: 't', kind: '장면', cmds: [{ c: 'set', ...all('=', 1) } as Cmd, { c: 'ask', opts: [{ id: 'p', label: 'p', fx: [all('+', 2)] }] }] };
  eventStart(s, R, 'e.a');
  eventChoose(s, R, 'e.a', 'p');
  DB.marks['INC/x#main'] = { fx: { a: [all('+', 4)] } };
  expect(note(s, R, 'INC/x', 'a').length).toBe(4);
  expect(ALL.map((m) => read(s, m, 'v.m'))).toEqual([7, 7, 7, 7]);
});

it('지표끼리 비교: 여섯 가지, 화면에 보이는 정수로, 떠난 멤버는 언제나 거짓, 저장은 그대로', () => {
  const s = game();
  const vs = (cmp: '>' | '>=' | '=' | '!=' | '<=' | '<', who = 'T01', to = 'T02') => ({ stat: 'v.m', who, cmp, to: { stat: 'v.m', who: to } });
  const six = (a: number, b: number) => {
    applySets(s, R, [{ stat: 'v.m', who: 'T01', op: '=', a }, { stat: 'v.m', who: 'T02', op: '=', a: b }], '');
    const text = serialize(s), got = (['>', '>=', '=', '!=', '<=', '<'] as const).filter((c) => check(s, vs(c)));
    expect(serialize(s)).toBe(text);
    return got;
  };
  expect(six(5, 3)).toEqual(['>', '>=', '!=']);
  expect(six(3, 5)).toEqual(['!=', '<=', '<']);
  expect(six(3.4, 2.6)).toEqual(['>=', '=', '<=']);
  expect(check(s, { any: [{ all: [vs('>'), vs('=')] }, { stat: 'v.t', who: 'team', cmp: '=', to: { stat: 'v.m', who: 'T01' } }] })).toBe(true);
  leave(s, 'T02');
  expect([six(5, 3), check(s, vs('!=', 'T02', 'T01'))]).toEqual([[], false]);
});

it('지표끼리 비교: 실력은 화면의 만 점 눈금으로', () => {
  const s = game(), of = (id: string) => s.members.find((m) => m.id === id)!.skills;
  of('T01').vocal = 37.4; of('T02').vocal = 36.6;
  const vs = (cmp: '>' | '=') => check(s, { stat: 'vocal', who: 'T01', cmp, to: { stat: 'vocal', who: 'T02' } });
  expect([vs('>'), vs('=')]).toEqual([true, false]);
});

it('지표끼리 비교: me와 조건 분기 안', () => {
  const beat = { stat: 'v.m', who: 'me', cmp: '>' as const, to: { stat: 'v.m', who: 'T01' } };
  DB.events['e.a'] = { title: 't', kind: '장면', for: ['T02', 'T03'], cmds: [
    { c: 'if', arms: [{ id: 'hi', if: beat, go: 'e.hi' }, { id: 'lo' }] }, { c: 'say', who: 'me', text: '낮아요', only: { ...beat, cmp: '<=' } },
  ] };
  DB.events['e.hi'] = { title: 't', kind: '장면', for: ['T02', 'T03'], cmds: [{ c: 'say', who: 'me', text: '높아요' }] };
  const s = game();
  applySets(s, R, [{ stat: 'v.m', who: 'T02', op: '=', a: 9 }], '');
  for (const id of ['e.a@T02', 'e.a@T03']) eventStart(s, R, id);
  expect([lines(s, 'e.a@T02'), lines(s, 'e.a@T03')]).toEqual([['높아요'], ['낮아요']]);
});
