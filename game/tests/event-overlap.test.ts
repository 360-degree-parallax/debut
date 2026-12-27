// 새 이벤트가 겹칠 때: LINK는 같은 방의 답이 끝난 뒤, 장면은 다음 날로. 미룬 것은 잃지 않는다
import { afterAll, beforeEach, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { R } from '../src/game';
import { arrived, CHAT, ensureChat, replyChat, settleOverdue, threadOptions } from '../src/core/chat';
import type { ChatThread } from '../src/core/chat-model';
import { queued, syncContacts } from '../src/core/contact-queue';
import { deliverEvents, eventChoose, eventDone, eventStart, type Place } from '../src/core/event-run';
import { linkLifeSection } from '../src/core/link-life';
import { freeLink } from '../src/core/link-memory';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { DB, type Cmd, type EventDef } from '../src/core/stat';
import { has } from '../src/core/story-mark';
import { tutChoose, tutDone, tutPick } from '../src/core/tutscene';
import { urgentHeld } from '../src/core/urgent-link';
import { heldAt, placed } from '../src/core/weekly-prologue';
import { monday } from './week1';

const table = days.scenes as Record<string, Place>, was = structuredClone(DB), wasTable = structuredClone(table);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => {
  put(DB.stats, { 'v.a': { name: '표시', who: 'team', type: 'num', init: 0, min: 0, max: 100 } });
  put(DB.events, {}); put(DB.marks, {}); put(table, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.events, was.events); put(DB.marks, was.marks); put(table, wasTable); });

const first = monday();
/** 2주차 화요일 낮. 편성 화면처럼 시계가 멎은 때 */
const game = (day = 8): GameState => {
  const s = structuredClone(first);
  Object.assign(s, { day, minute: 13 * 60, phase: 'morning' });
  if (s.hand) s.hand.cards = []; // 일감의 글 요청이 연락 차례를 먼저 갖지 않게
  return s;
};
const ask = (...ids: string[]): Cmd => ({ c: 'ask', opts: ids.map((id) => ({ id, label: id })) });
const link = (room: string, cmds: Cmd[] = [{ c: 'say', who: room, text: '있어요?' }, ask('p', 'q')], x: Partial<EventDef> = {}): EventDef =>
  ({ title: 't', kind: 'LINK', room, who: [room], cmds, ...x });
const scene = (who: string[], x: Partial<EventDef> = {}): EventDef => ({ title: 't', kind: '장면', who, cmds: [{ c: 'say', who: who[0] ?? '', text: '안녕.' }], ...x });
const noon = (day?: number, until?: number): Place => ({ spot: 'noon', time: '12:00', ...(day === undefined ? {} : { day }), ...(until === undefined ? {} : { until }) });
const on = { stat: 'v.a', who: 'team', min: 1 };
const set = (s: GameState, v: number) => { (s.story ??= { rng: 1, vars: {}, seen: {}, runs: {}, due: [] }).vars['team.v.a'] = v; };

const threads = (s: GameState, id: string) => ensureChat(s).threads.filter((t) => t.tpl === 'ev:' + id);
const answers = (s: GameState, t: ChatThread) => threadOptions(s, t).map((o) => o.id);
/** Chat.tsx가 방에서 답 칩을 붙이는 대화 */
function shown(s: GameState, room: string) {
  const pending = ensureChat(s).threads.filter((t) => t.room === room && arrived(s, t) && linkLifeSection(t) !== 'archived' && t.status === 'wait' && t.kind !== 'call')
    .sort((a, b) => Number(urgentHeld(a)) - Number(urgentHeld(b)));
  return pending.find((t) => !t.life) ?? pending[0];
}
/** 있던 LINK 대화(chat.json의 개인 톡) */
const tpl = CHAT.templates.find((t) => t.turns?.length === 1)!;
const old = (s: GameState, room: string, at = s.day * 1440 + 600): ChatThread => {
  const t: ChatThread = { id: 'old:' + room, tpl: tpl.id, room, kind: 'member', members: [room], at, lines: [{ at, from: room, text: '저기요' }], turn: 0, status: 'wait', read: false, chosen: [], vars: {} };
  ensureChat(s).threads.push(t);
  return t;
};
const answerAll = (s: GameState, t: ChatThread) => {
  for (let n = 0; t.status === 'wait' && n < 9; n++) expect(replyChat(s, t.id, answers(s, t)[0]!, R)).toBe(true);
  expect(t.status).toBe('done');
};

it('같은 멤버의 LINK 둘: 첫 답이 모두 살아 있고, 다 답한 뒤 둘째가 와서 그 답도 모두 고를 수 있다', () => {
  DB.events['e.a'] = link('T01', [ask('p', 'q'), ask('r', 's')]);
  DB.events['e.b'] = link('T01', [{ c: 'say', who: 'T01', text: '하나 더요.' }, ask('x', 'y', 'z')]);
  table['e.a'] = noon(8); table['e.b'] = noon(8);
  const s = game();
  deliverEvents(s, R); syncContacts(s); deliverEvents(s, R);
  const a = threads(s, 'e.a')[0]!;
  expect([threads(s, 'e.a').length, threads(s, 'e.b').length, s.story!.due]).toEqual([1, 0, ['e.b']]);
  expect(answers(s, a)).toEqual(['p', 'q']);
  expect(replyChat(s, a.id, 'q', R)).toBe(true);
  deliverEvents(s, R);
  expect([answers(s, a), threads(s, 'e.b').length]).toEqual([['r', 's'], 0]);
  expect(replyChat(s, a.id, 's', R)).toBe(true);
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    deliverEvents(x, R); syncContacts(x);
    const b = threads(x, 'e.b')[0]!;
    expect([arrived(x, b), shown(x, 'T01')?.id, answers(x, b)]).toEqual([true, b.id, ['x', 'y', 'z']]);
    expect(replyChat(x, b.id, 'z', R)).toBe(true);
    expect([has(x, { ev: 'e.a', ans: 'q' }), has(x, { ev: 'e.a', ans: 's' }), has(x, { ev: 'e.b', ans: 'z' })]).toEqual([true, true, true]);
  }
});

it('있던 LINK가 답을 기다리면 새 것은 그 뒤에 온다. 아직 안 온 것도 같다', () => {
  DB.events['e.a'] = link('T01');
  table['e.a'] = noon(8);
  for (const at of [8 * 1440 + 600, 8 * 1440 + 20 * 60]) {
    const s = game(), t = old(s, 'T01', at);
    deliverEvents(s, R);
    expect([threads(s, 'e.a').length, s.story!.due]).toEqual([0, ['e.a']]);
    s.minute = 20 * 60 + 1;
    expect(shown(s, 'T01')?.id).toBe(t.id);
    expect(answers(s, t).length).toBeGreaterThan(0);
    answerAll(s, t);
    deliverEvents(s, R);
    const a = threads(s, 'e.a')[0]!;
    expect([shown(s, 'T01')?.id, answers(s, a)]).toEqual([a.id, ['p', 'q']]);
  }
});

it('새 대화가 기다릴 때 있던 대화가 와도 새 답이 그대로이고, 답한 뒤 있던 것을 답한다', () => {
  DB.events['e.a'] = link('T01');
  table['e.a'] = noon(8);
  const s = game();
  deliverEvents(s, R);
  const a = threads(s, 'e.a')[0]!, t = old(s, 'T01', s.day * 1440 + s.minute);
  syncContacts(s);
  expect(queued(s, 'link:' + a.id)).toBe(false);
  expect([shown(s, 'T01')?.id, answers(s, a)]).toEqual([a.id, ['p', 'q']]);
  answerAll(s, a);
  syncContacts(s);
  expect(shown(s, 'T01')?.id).toBe(t.id);
  answerAll(s, t);
});

it('대기열에 숨은 있던 대화는 새 것을 막지 않고, 새 답이 끝날 때까지 마저 숨어 있다', () => {
  DB.events['e.a'] = link('T01');
  table['e.a'] = noon(8);
  const s = game(), other = old(s, 'T02', 8 * 1440 + 600), hidden = old(s, 'T01', 8 * 1440 + 610);
  syncContacts(s);
  expect([queued(s, 'link:' + other.id), queued(s, 'link:' + hidden.id)]).toEqual([false, true]);
  deliverEvents(s, R);
  const a = threads(s, 'e.a')[0]!;
  answerAll(s, other);
  syncContacts(s);
  expect([queued(s, 'link:' + hidden.id), shown(s, 'T01')?.id, answers(s, a)]).toEqual([true, a.id, ['p', 'q']]);
  answerAll(s, a);
  syncContacts(s);
  expect(shown(s, 'T01')?.id).toBe(hidden.id);
  answerAll(s, hidden);
});

it('단톡의 물음 · 그 방의 돌발도 답이 끝난 뒤에', () => {
  DB.events['e.g'] = link('group');
  DB.events['e.a'] = link('T01');
  table['e.g'] = noon(8); table['e.a'] = noon(8);
  const s = game(), g = old(s, 'group');
  g.kind = 'group';
  s.incidents.push({ uid: 'i1', id: 'x', status: 'open', members: ['T01'], deadline: 99999 } as never);
  s.inbox.push({ id: 'm1', day: 8, minute: 600, channel: 'dm', from: 'T01', to: 'manager', text: '!', read: false, incident: 'i1' });
  deliverEvents(s, R);
  expect(s.story!.due).toEqual(['e.g', 'e.a']);
  g.status = 'done';
  s.incidents.at(-1)!.status = 'done';
  deliverEvents(s, R);
  expect([threads(s, 'e.g').length, threads(s, 'e.a').length]).toEqual([1, 1]);
});

it('다른 멤버의 LINK는 함께 온다', () => {
  DB.events['e.a'] = link('T01'); DB.events['e.b'] = link('T02');
  table['e.a'] = noon(8); table['e.b'] = noon(8);
  const s = game();
  expect(freeLink(s)).toBe(true);
  deliverEvents(s, R); syncContacts(s);
  for (const id of ['e.a', 'e.b']) {
    const t = threads(s, id)[0]!;
    expect([arrived(s, t), answers(s, t)]).toEqual([true, ['p', 'q']]);
  }
});

it('답을 안 하고 날을 넘기면 앞의 것만 닫히고, 기다리던 것은 기간이 지나도 온다', () => {
  for (const [place, cond] of [[noon(8), undefined], [noon(8, 9), undefined], [noon(), on]] as const) {
    DB.events['e.a'] = link('T01');
    DB.events['e.b'] = link('T01', undefined, { cond });
    table['e.a'] = noon(8); table['e.b'] = place;
    const s = game();
    set(s, 1);
    deliverEvents(s, R);
    expect(s.story!.due).toEqual(['e.b']);
    set(s, 0);
    s.day = 12; s.minute = 480;
    settleOverdue(s, R, true);
    expect(threads(s, 'e.a')[0]!.status).toBe('done');
    deliverEvents(s, R);
    const b = threads(s, 'e.b')[0]!;
    expect([arrived(s, b), answers(s, b), s.story!.due]).toEqual([true, ['p', 'q'], []]);
  }
});

it('기간: 중간에 맞으면 그날, 마지막 날에도 오고, 지나면 안 온다', () => {
  DB.events['e.a'] = link('T01', undefined, { cond: on });
  DB.events['e.s'] = scene(['T02'], { cond: on });
  table['e.a'] = noon(8, 10); table['e.s'] = noon(8, 10);
  for (const [day, comes] of [[8, true], [9, true], [10, true], [11, false]] as const) {
    const s = game();
    deliverEvents(s, R);
    expect(threads(s, 'e.a')).toEqual([]);
    s.day = day; set(s, 1);
    deliverEvents(s, R);
    expect([threads(s, 'e.a').length, placed(s, 'noon').includes('e.s')]).toEqual([+comes, comes]);
  }
});

const read = (s: GameState, id: string) => { eventStart(s, R, id); expect(eventDone(s, R, id)).toBe(true); };

it('장면: 다른 멤버는 함께, 같은 멤버는 메인이 먼저이고 뒤의 것은 다음 날로 간다', () => {
  DB.events['e.main'] = scene(['T01']); DB.events['e.main2'] = scene(['T01', 'T02']);
  DB.events['e.cond'] = scene(['T01'], { cond: on }); DB.events['e.other'] = scene(['T03'], { cond: on });
  DB.events['e.none'] = scene([], { cond: on });
  table['e.cond'] = noon(); table['e.other'] = noon(); table['e.none'] = noon();
  table['e.main'] = noon(8); table['e.main2'] = noon(8);
  const s = game();
  set(s, 1);
  const now = ['e.main', 'e.main2', 'e.other', 'e.none'];
  const before = JSON.stringify(s);
  expect(placed(s, 'noon')).toEqual(now);
  expect([heldAt(s, 'noon'), placed(s, 'noon')]).toEqual([['e.cond'], now]);
  expect(JSON.stringify(s)).toBe(before);
  deliverEvents(s, R); deliverEvents(s, R);
  expect(s.story!.held).toEqual(['e.cond']);
  set(s, 0); // 조건이 다시 틀려져도 잃지 않는다
  read(s, 'e.main'); read(s, 'e.main2');
  expect(placed(s, 'noon')).not.toContain('e.cond');
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    x.day = 9;
    expect(placed(x, 'noon')).toEqual(['e.cond']);
    read(x, 'e.cond');
    expect([x.story!.held, has(x, { ev: 'e.cond' })]).toEqual([[], true]);
  }
});

it('기간이 조건보다 먼저이고 끝이 가까운 것부터. 마지막 날에는 겹쳐도 나온다', () => {
  for (const id of ['e.c', 'e.late', 'e.soon']) DB.events[id] = scene(['T01']);
  table['e.c'] = noon(); table['e.late'] = noon(8, 11); table['e.soon'] = noon(8, 9);
  const s = game();
  expect(placed(s, 'noon')).toEqual(['e.soon']);
  read(s, 'e.soon');
  expect(placed(s, 'noon')).toEqual(['e.soon']); // 본 것은 그날의 칸을 차지한 채다
  s.day = 9;
  expect(placed(s, 'noon')).toEqual(['e.late']);
  DB.events['e.last'] = scene(['T01']); table['e.last'] = noon(8, 9);
  expect(placed(s, 'noon')).toEqual(['e.last']);
  DB.events['e.last2'] = scene(['T01']); table['e.last2'] = noon(8, 9);
  expect(placed(s, 'noon')).toEqual(['e.last', 'e.last2']);
});

it('본편 장면과도 겹친다. 본편은 그대로 나오고, 읽은 날은 새 장면이 기다린다', () => {
  DB.events['e.a'] = scene(['T20']);
  table['d2.junhee'] = { day: 7, spot: 'night', time: '20:00', title: 'x' };
  table['e.a'] = { spot: 'night' };
  const s = game(7);
  Object.assign(s, { phase: 'night', minute: 1200 });
  expect(placed(s, 'night')).toEqual(['d2.junhee']);
  const v = tutPick(s, R, 'night')!;
  expect(v.id).toBe('d2.junhee');
  deliverEvents(s, R);
  if (v.choice) expect(tutChoose(s, v.id, v.choice.options[0]!.id, R)).toBe(true);
  expect(tutDone(s, R, v.id)).toBe(true);
  expect([placed(s, 'night'), tutPick(s, R, 'night')]).toEqual([['d2.junhee'], null]);
  s.day = 8;
  expect(tutPick(s, R, 'night')?.id).toBe('e.a');
  // 지난날 읽은 본편은 겹치지 않는다
  table['d2.junhee'] = { day: 7, until: 9, spot: 'night', title: 'x' };
  expect(placed(s, 'night')).toContain('e.a');
});

it('여러 번 그려도 같고, 읽던 장면은 겹침이 생겨도 끝까지 읽는다', () => {
  DB.events['e.c'] = scene(['T01'], { cmds: [ask('p')] });
  table['e.c'] = noon();
  const s = game();
  eventStart(s, R, 'e.c');
  DB.events['e.m'] = scene(['T01']); table['e.m'] = noon(8);
  const before = JSON.stringify(s), view = () => [placed(s, 'noon'), tutPick(s, R, 'morning')];
  expect(view()).toEqual(view());
  expect(placed(s, 'noon')).toEqual(['e.m', 'e.c']);
  expect(JSON.stringify(s)).toBe(before);
  expect(eventChoose(s, R, 'e.c', 'p')).toBe(true);
});
