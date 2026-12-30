// 이벤트 툴의 테스트 플레이: 고친 내용 덮기(dev/mine.ts)와 고른 이벤트가 바로 나오는 저장(dev/test-start.ts). 화면은 tests/test-play.mjs
import { afterAll, beforeAll, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { act, R } from '../src/game';
import { fix } from '../src/dev/mine';
import { prepare } from '../src/dev/test-start';
import { compare, compareEvent, sameAsk } from '../src/dev/branches';
import { SAVE_VERSION } from '../src/core/model';
import { monday } from '../src/dev/saves';
import { isEvent, ready, type Place } from '../src/core/event-run';
import { currentResponse } from '../src/core/fandom-response';
import { pendingLife } from '../src/core/life-night';
import type { GameState } from '../src/core/model';
import { morningKinds } from '../src/core/morning';
import { closedFlowError } from '../src/core/opening';
import { deserialize, importSave, serialize } from '../src/core/save';
import { slotNow } from '../src/core/weekly-prologue';
import { DB, read, type Cond } from '../src/core/stat';
import { has } from '../src/core/story-mark';
import { tutPick } from '../src/core/tutscene';
import { finalChapter } from '../src/ui/FinalChapter';
import { weeklyStill } from '../src/ui/WeeklyStill';

const table = days.scenes as Record<string, Place>, MADE = ['e.t1', 'e.t2', 'e.t3', 'e.t4'];
beforeAll(() => {
  const cmds = [{ c: 'say' as const, who: 'T01', text: '새 글이에요.' }], cond: Cond = { ev: 'e.never' };
  DB.events['e.t1'] = { title: '장면', kind: '장면', who: ['T01'], cond, cmds: [...cmds, { c: 'ask', opts: [{ id: 'a', label: '응', fx: [{ stat: 'v.t', who: 'team', op: '+', a: 3 }] }] }] };
  for (const [id, kind] of [['e.t2', 'LINK'], ['e.t3', 'PULSE'], ['e.t4', '메일']] as const) DB.events[id] = { title: kind, kind, who: ['T01'], cond, cmds };
  DB.stats['v.t'] = { name: '시험', who: 'team', type: 'num', init: 0, min: 0, max: 9 };
  table['e.t1'] = { day: 20, spot: 'morning' };
});
afterAll(() => { for (const id of [...MADE, 'e.f', 'e.test-play']) { delete DB.events[id]; delete table[id]; } delete DB.stats['v.t']; });

const start = (id: string, answers = [] as { ev: string; ans?: string }[]) => prepare({ id, answers })!;
const pick = (s: GameState) => tutPick(s, R, slotNow(s))?.id;

it('고친 내용은 그 자료의 그 글에만 덮고, 객체는 제자리에서 바꾼다', () => {
  const rows = { 'e.a': { title: '옛것' }, 'e.b': { title: '지울 것' } };
  expect(fix({ events: { 'e.a': { title: '새것' }, 'e.b': null, 'e.c': { title: '더한 것' } } }, 'event-db.json', 'events', rows)).toBe(rows);
  expect(rows).toEqual({ 'e.a': { title: '새것' }, 'e.c': { title: '더한 것' } });
  const place = { d1: { day: 0 } };
  fix({ days: { d1: { day: 3 } } }, 'event-days.json', 'scenes', place);
  expect(place.d1.day).toBe(3);
  const mine = { texts: { 'chat.json': [['밥 먹었어?', '점심은 $& 먹었어?']] as [string, string][] } }, list = ['밥 먹었어?', { a: '준희　밥 먹었어?\n네', b: '어제 밥 먹었어?' }];
  expect(fix(mine, 'chat.json', 'lines', list)).toBe(list);
  expect(list).toEqual(['점심은 $& 먹었어?', { a: '준희　점심은 $& 먹었어?\n네', b: '어제 밥 먹었어?' }]);
  expect(fix(mine, 'feed.json', '', ['밥 먹었어?'])).toEqual(['밥 먹었어?']);
});

it('본편은 놓인 날 · 칸에서 그 장면이 바로 나온다', () => {
  const lost: string[] = [];
  for (const [id, row] of Object.entries(table)) {
    if (isEvent(id)) continue;
    const { s, room, tap, read: only } = start('TUT/' + id);
    if (only || s!.day !== row.day || (pick(s!) !== id && !room && !tap)) lost.push(id);
  }
  expect(lost).toEqual([]);
});

it.each<[string, (s: GameState) => unknown]>([
  ['INC/sick', (s) => s.incidents[0]?.id === 'sick'],
  ['DOOR/shoot', (s) => s.incidents[0]?.id === 'door_shoot'],
  ['CHAT/calls/call_homesick', (s) => s.chat?.call?.status === 'ring'],
  ['BOND/B01', pendingLife], ['BOND/B17-T01', pendingLife], ['SEEN/T20-next', pendingLife],
  ['JOB/music/reply', currentResponse],
  ['EVAL/month1', (s) => morningKinds(s, true)[0] === 'evaluation'], ['EVAL/debut', (s) => s.company.debutDay === 83],
  ...['month', 'preview', 'train', 'seat', 'time', 'shoot'].map((k): [string, (s: GameState) => unknown] => ['FINAL/' + k, (s) => finalChapter(s)?.key === k && !morningKinds(s, true).length]),
  ...['w13', 'w34', 'w104'].map((k): [string, (s: GameState) => unknown] => ['STILL/' + k, (s) => weeklyStill(s)?.key === k]),
])('%s가 바로 열리고, 그대로 저장되고, 다음 날로 넘어간다', (id, shown) => {
  const { s, read: only } = start(id);
  expect(only).toBeUndefined();
  expect(shown(s!)).toBeTruthy();
  const file = importSave(serialize(s!));
  if (!file.ok) throw new Error(file.error);
  expect(closedFlowError(file.state, R)).toBeNull();
  const day = file.state.day;
  file.state.phase = 'night';
  act.endDay(file.state);
  expect(file.state.day).toBe(day + 1);
});

it.each(['LINK/l02', 'CASUAL/g06', 'DAILY/D1', 'LINKLIFE/tail', 'CONTACT/hallway', 'CARE/absent-T02', 'SEEN/link-offer', 'PP/S41'].map((id) => [id]))('%s는 그 톡이 온 LINK 방으로 간다', (id) => {
  const got = start(id);
  expect(got.s!.chat!.threads.at(-1)!.room).toBe(got.room);
});

it('새 이벤트는 조건이 안 맞아도 놓인 날에 나오고, 넘어온 답은 본 것 · 지표로 남는다', () => {
  expect(ready(monday(), 'e.t1')).toBe(false);
  const scene = start('e.t1').s!;
  expect([scene.day, scene.phase, pick(scene)]).toEqual([20, 'morning', 'e.t1']);
  const link = start('e.t2', [{ ev: 'e.t1', ans: 'a' }, { ev: 'INC/sick', ans: 'rest' }]);
  expect(link.room).toBe('T01');
  expect(link.s!.chat!.threads.at(-1)!.tpl).toBe('ev:e.t2');
  expect(read(link.s!, 'team', 'v.t')).toBe(3);
  expect(has(link.s!, { ev: 'e.t1', ans: 'a' })).toBe(true);
  expect(has(link.s!, { ev: 'INC/sick', ans: 'rest' })).toBe(true);
  const post = start('e.t3');
  expect(post.s!.feed!.posts.find((p) => p.id === post.post)?.text).toBe('새 글이에요.');
  expect(start('e.t4').s!.inbox.at(-1)!.text).toContain('새 글이에요.');
});

it('첫 주말은 아침 상태로 하루가 가서, 밤 이벤트는 오후까지 채운 자리에서 열린다', () => {
  for (const spot of ['morning', 'night'] as const) {
    table['e.t1'] = { day: 5, spot };
    const { s } = start('e.t1');
    expect([s!.day, s!.phase, slotNow(s!), pick(s!)]).toEqual([5, 'morning', spot, 'e.t1']);
  }
});

it('바로 못 여는 이벤트는 툴의 글을 읽기 화면으로 보인다', () => {
  expect(prepare({ id: 'BUZZ/1' })).toBeNull();
  const ev = { id: 'BUZZ/1', title: '팬 글', beats: [{ id: 'main', lines: [['표승재', '안녕', '비 온 날'] as [string, string, string]], ask: [{ id: 'a', label: '응', lines: [] }] }] };
  const { s, read: only } = prepare({ id: 'BUZZ/1' }, ev)!;
  expect(only).toBe(true);
  expect(pick(s!)).toBe('e.test-play');
  expect(DB.events['e.test-play']!.cmds).toMatchObject([{ c: 'say', who: 'T01', text: '〔비 온 날〕 안녕' }, { c: 'ask', opts: [{ id: 'a', label: '응' }] }]);
});

it('「멤버마다 하나씩」 이벤트는 고른 멤버의 것으로 열고, 앞에서 고른 답도 멤버의 것으로 남는다', () => {
  DB.events['e.f'] = { title: '톡', kind: 'LINK', room: 'me', for: ['T01', 'T03'], cmds: [
    { c: 'say', who: 'me', text: '{@me:이에요/예요}.' }, { c: 'ask', opts: [{ id: 'a', label: '응', fx: [{ stat: 'v.t', who: 'team', op: '+', a: 3 }] }] },
  ] };
  table['e.f'] = { day: 20, spot: 'morning' };
  const got = start('e.f@T03', [{ ev: 'e.f@T01', ans: 'a' }]), t = got.s!.chat!.threads.find((x) => x.tpl === 'ev:e.f@T03')!;
  expect([got.room, t.tpl, t.room]).toEqual(['T03', 'ev:e.f@T03', 'T03']);
  expect(t.lines[0]!.text).toBe(got.s!.members.find((m) => m.id === 'T03')!.name + '예요.');
  expect([read(got.s!, 'team', 'v.t'), has(got.s!, { ev: 'e.f@T01', ans: 'a' }), has(got.s!, { ev: 'e.f@T03' })]).toEqual([3, true, false]);
});

it('발생 테스트(mode: real)는 조건 · 앞의 답을 맞춰 주지 않고, 놓인 날 아침부터 실제 규칙대로 나온다', () => {
  const real = (id: string, day?: number) => prepare({ id, mode: 'real', answers: [{ ev: 'e.t1', ans: 'a' }, { ev: 'INC/sick', ans: 'rest' }], ...(day === undefined ? {} : { day }) })!;
  table['e.t1'] = { day: 20, spot: 'morning' };
  const shut = real('e.t1'); // 조건(e.never)이 안 맞는다
  expect([shut.s!.day, shut.s!.phase, pick(shut.s!)]).toEqual([20, 'morning', undefined]);
  expect([has(shut.s!, { ev: 'e.t1' }), has(shut.s!, { ev: 'INC/sick' }), DB.events['e.t1'] !== undefined]).toEqual([false, false, true]);
  delete DB.events['e.t1']!.cond;
  expect(pick(real('e.t1').s!)).toBe('e.t1');
  DB.events['e.t1']!.cond = { ev: 'e.never' };
  delete DB.events['e.t2']!.cond;
  table['e.t2'] = { day: 16, spot: 'night', send: true };
  const early = real('e.t2'); // 아침에는 아직 안 온다
  expect([early.s!.day, early.room, early.s!.story?.seen['e.t2']]).toEqual([16, undefined, undefined]);
  table['e.t2'] = { day: 16, spot: 'morning', send: true };
  const link = real('e.t2');
  expect([link.room, link.s!.chat!.threads.at(-1)!.tpl]).toEqual(['T01', 'ev:e.t2']);
  delete table['e.t2'];
  expect(real('e.t2', 30).s!.day).toBe(30); // 놓인 날이 없으면 넘겨받은 날
  DB.events['e.t2']!.cond = { ev: 'e.never' };
});

it('답마다 비교는 같은 상태를 답마다 새로 복제한다 — 갈래가 섞이지 않고, 차례를 바꿔도 결과가 같다', () => {
  for (const id of ['INC/sick', 'TUT/w08', 'LINK/l02', 'CHAT/calls/call_homesick', 'DAILY/D1']) {
    const { s, room } = start(id), before = serialize(s!), one = compare(s!, room), two = compare(s!, room);
    if (typeof one === 'string' || typeof two === 'string') throw new Error(`${id} ${String(one)}`);
    expect(serialize(s!), id).toBe(before);
    expect(one, id).toEqual(two);
    expect(one.rows.length, id).toBeGreaterThan(1);
    expect(one.rows.filter((r) => r.error), id).toEqual([]);
    // 답마다의 결과는 그 답 하나만 고른 저장이다
    for (const row of one.rows) expect(importSave(row.save!).ok, id).toBe(true);
    expect(new Set(one.rows.map((r) => r.save)).size, id).toBe(one.rows.length);
  }
});

it('다른 화면의 답을 이 이벤트의 것으로 적지 않고, 게임으로 못 여는 것은 원고의 수치만 읽는다', () => {
  const ev = { id: 'BUZZ/1', title: '팬 글', beats: [{ id: 'main', lines: [['표승재', '안녕'] as [string, string]], ask: [{ id: 'a', label: '응', lines: [], fx: ['표승재 호감도 +2'] }, { id: 'b', label: '아니', lines: [] }] }] };
  const { got, read: only } = compareEvent({ id: 'BUZZ/1', answers: [] } as never, ev);
  if (typeof got === 'string') throw new Error(got);
  expect(only).toBe(true);
  expect(got.rows.map((r) => [r.label, r.told, r.changes])).toEqual([['응', ['표승재 호감도 +2'], []], ['아니', [], []]]);
  expect(sameAsk(got, { ...ev, beats: [{ id: 'main', lines: [], ask: [{ id: 'z', label: '전혀 다른 말', lines: [] }] }] })).toBe(false);
});

it('보관한 상태는 그대로 열리고, 못 여는 판은 까닭을 말한다. 주차부터는 그 주 월요일이다', () => {
  const s = start('INC/sick').s!, save = serialize(s);
  expect(serialize(prepare({ id: 'INC/sick', answers: [], mode: 'kept', save })!.s!)).toBe(save);
  expect(() => prepare({ id: 'x', answers: [], mode: 'kept', save: JSON.stringify({ version: SAVE_VERSION + 1 }) })).toThrow('더 새 게임');
  expect(() => prepare({ id: 'x', answers: [], mode: 'kept', save: '{잘림' })).toThrow('깨져');
  for (const day of [0, 21, 98]) { const w = prepare({ id: 'x', answers: [], mode: 'week', day })!.s!; expect([w.day, w.phase]).toEqual([day, 'morning']); }
});

it('답마다 비교: 관계 장면도 읽기 화면이 아니라 게임의 규칙으로 견준다', () => {
  const { got, read: only } = compareEvent({ id: 'BOND/B01' });
  if (typeof got === 'string') throw Error(got);
  expect(only).toBe(false);
  expect(got.rows.length).toBeGreaterThan(1);
  for (const r of got.rows) {
    expect(r.error).toBeUndefined(); expect(r.lines.length).toBeGreaterThan(0);
    const s = deserialize(r.save!);
    expect(s.bondScenes!.seen.B01!.pick).toBe(r.id); expect(s.bondScenes!.pending ?? null).toBeNull(); expect(has(s, { ev: 'BOND/B01', ans: r.id })).toBe(true);
  }
});
