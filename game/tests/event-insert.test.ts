// 대사 · 답에 값과 이름 넣기: {@지표:누구} · {@T01} · {@me}, 조사는 뒤에 「:은/는」
import { afterAll, beforeEach, expect, it } from 'vitest';
import { R } from '../src/game';
import { expandOne } from '../src/core/event-expand';
import { eventChoose, eventStart, eventView } from '../src/core/event-run';
import { points } from '../src/core/points';
import { applySets, DB, read, type EventDef } from '../src/core/stat';
import { monday } from './week1';

const was = structuredClone(DB);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => {
  put(DB.stats, {
    'v.rec': { name: '녹음 결과', who: 'team', type: 'num', init: 3, min: 0, max: 100 },
    'v.m': { name: '멤버 표시', who: 'member', type: 'num', init: 12, min: 0, max: 100 },
  });
  put(DB.events, {}); put(DB.marks, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.events, was.events); put(DB.marks, was.marks); });

const first = monday();
const game = () => structuredClone(first);
const one = (s: ReturnType<typeof game>, text: string) => {
  DB.events['e.one'] = { title: 't', kind: '장면', cmds: [{ c: 'say', who: '', text }] };
  delete s.story?.runs['e.one'];
  eventStart(s, R, 'e.one');
  return eventView(s, R, 'e.one')!.lines[0]!.text;
};

it('값과 이름이 들어가고 조사가 붙는다. {이름} · {그룹}은 그대로', () => {
  const s = game(), name = (id: string) => s.members.find((m) => m.id === id)!.name;
  expect(one(s, '{@T01:은/는} {@v.rec:team:이에요/예요}. {@v.m:T20:을/를} {@T20}')).toBe(`${name('T01')}는 3이에요. 12를 ${name('T20')}`);
  expect(one(s, '{이름} · {그룹}')).toBe(`${s.manager.name} · ${s.group.name}`);
  const vocal = s.members[0]!.skills.vocal;
  applySets(s, R, [{ stat: 'balance', who: 'company', op: '=', a: 1230000 }], '');
  expect(one(s, '{@balance:company} / {@vocal:T01}')).toBe(`123만원 / ${points(vocal, R).toLocaleString('ko-KR')}`);
});

it('떠난 멤버는 이름은 남고 값은 -', () => {
  const s = game(), name = s.members.find((m) => m.id === 'T03')!.name;
  s.members = s.members.filter((m) => m.id !== 'T03');
  expect(one(s, '{@T03} {@v.m:T03}')).toBe(`${name} -`);
});

it('이미 나온 줄과 고른 답은 그때 값, 고르기 전의 답은 지금 값', () => {
  DB.events['e.a'] = { title: '{@v.rec:team}', kind: '장면', cmds: [
    { c: 'say', who: '', text: '지금 {@v.rec:team}' },
    { c: 'ask', opts: [{ id: 'p', label: '{@v.rec:team}에서 더', fx: [{ stat: 'v.rec', who: 'team', op: '+', a: 5 }] }] },
    { c: 'say', who: '', text: '이제 {@v.rec:team}' },
  ] };
  const s = game(), shown = () => { const v = eventView(s, R, 'e.a')!; return [v.lines.filter((l) => l.kind !== 'result').map((l) => l.text), v.choice?.options.map((o) => o.label)]; };
  eventStart(s, R, 'e.a');
  expect(shown()).toEqual([['지금 3'], ['3에서 더']]);
  applySets(s, R, [{ stat: 'v.rec', who: 'team', op: '=', a: 4 }], '');
  expect(shown()).toEqual([['지금 3'], ['4에서 더']]);
  eventChoose(s, R, 'e.a', 'p');
  applySets(s, R, [{ stat: 'v.rec', who: 'team', op: '=', a: 50 }], '');
  expect(shown()[0]).toEqual(['지금 3', '4에서 더', '이제 9']);
  expect(read(s, 'team', 'v.rec')).toBe(50);
});

it('멤버마다 하나씩 이벤트의 {@me} · {@지표:me}. by 글에서도 된다', () => {
  const e: EventDef = { title: '{@me}', kind: '장면', for: ['T01', 'T02'], cmds: [{ c: 'say', who: 'me', text: '{@me:은/는} {@v.m:me}', by: { T02: '{@v.m:me:이/가} 저예요, {@me}' } }] };
  DB.events['e.me'] = e;
  const s = game(), name = (id: string) => s.members.find((m) => m.id === id)!.name;
  applySets(s, R, [{ stat: 'v.m', who: 'T02', op: '=', a: 7 }], '');
  expect(expandOne(DB.events, 'e.me@T02')!.cmds[0]).toMatchObject({ text: '{@v.m:T02:이/가} 저예요, {@T02}' });
  for (const [id, text] of [['e.me@T01', `${name('T01')}는 12`], ['e.me@T02', `7이 저예요, ${name('T02')}`]] as const) {
    eventStart(s, R, id);
    expect(eventView(s, R, id)!.lines.map((l) => l.text)).toEqual([text]);
  }
});
