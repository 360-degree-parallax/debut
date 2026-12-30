// 이벤트 툴에서 만든 이벤트: 갈림길 · 지표 · 고르기 · 이어 읽기 · LINK와 PULSE와 메일
import { afterAll, beforeEach, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { R } from '../src/game';
import { absNow, ensureChat, linkOpen } from '../src/core/chat';
import { closeEvent, deliverEvents, dueScenes, eventChoose, eventDone, eventReplies, eventStart, eventView, ready, replyEvent, type Place } from '../src/core/event-run';
import { feedOpen } from '../src/core/feed';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, write, type Cmd, type EventDef, type Say, type StatSet } from '../src/core/stat';
import { has } from '../src/core/story-mark';
import { placed } from '../src/core/weekly-prologue';
import { monday } from './week1';

const table = days.scenes as Record<string, Place>, was = structuredClone(DB), wasTable = structuredClone(table);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, from); };
beforeEach(() => {
  put(DB.stats, { 'v.a': { name: '녹음 결과', who: 'team', type: 'num', init: 0, min: 0, max: 100 }, 'v.n': { name: '센 수', who: 'team', type: 'num', init: 0, min: 0, max: 9999 } });
  put(DB.events, {}); put(DB.marks, {}); put(table, {});
});
afterAll(() => { put(DB.stats, was.stats); put(DB.events, was.events); put(DB.marks, was.marks); put(table, wasTable); });

const first = monday(), game = (): GameState => structuredClone(first);
const A = 'T01';
const say = (text: string, who = A): Say => ({ c: 'say', who, text });
const add = (stat: string, who: string, a: number): StatSet => ({ stat, who, op: '+', a });
const ev = (cmds: Cmd[], x: Partial<EventDef> = {}): EventDef => ({ title: '제목', kind: '장면', cmds, ...x });
const texts = (s: GameState, id: string) => eventView(s, R, id)!.lines.map((l) => l.text);

it('지표에 따라 다른 이벤트로 넘어가고, 한 화면에서 이어진다. 저장했다 열어도 같은 눈 · 같은 자리다', () => {
  DB.events['e.a'] = ev([say('시작해요, {이름} 님.'),
    { c: 'set', stat: 'v.a', who: 'team', op: '=', a: { rand: [0, 100] } },
    { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', min: 50, go: 'e.hi' }, { id: 'y', go: 'e.lo' }] }, say('여기는 오지 않아요.')]);
  const ask: Cmd = { c: 'ask', opts: [{ id: 'p', label: '하나' }, { id: 'q', label: '둘' }] };
  DB.events['e.hi'] = ev([say('잘 나왔어요.'), ask, say('{그룹} 파이팅.')], { art: 'tut/practice' });
  DB.events['e.lo'] = ev([say('다시 할래요.'), ask, say('{그룹} 파이팅.')], { art: 'tut/practice' });
  const s = game(), rng = s.rng, twin = deserialize(serialize(s));
  for (const x of [s, twin]) eventStart(x, R, 'e.a');
  expect(s.rng).toBe(rng);
  expect(twin.story).toEqual(s.story);
  const roll = read(s, 'team', 'v.a')!;
  expect(texts(s, 'e.a')).toEqual([`시작해요, ${s.manager.name} 님.`, roll >= 50 ? '잘 나왔어요.' : '다시 할래요.']);
  expect(eventView(s, R, 'e.a')).toMatchObject({ id: 'e.a', art: 'tut/practice', choice: { picked: null, options: [{ id: 'p', label: '하나' }, { id: 'q', label: '둘' }] } });
  expect(has(s, { ev: 'e.a' })).toBe(true);
  const back = deserialize(serialize(s));
  expect(eventView(back, R, 'e.a')).toEqual(eventView(s, R, 'e.a'));
  expect(dueScenes(back)).toEqual(['e.a']); // 읽다 만 것은 날과 상관없이 먼저 나온다
  expect(ready(back, 'e.a')).toBe(true);
  for (const x of [s, back]) {
    expect(eventDone(x, R, 'e.a')).toBe(false); // 고르기 전에는 끝나지 않는다
    expect(eventChoose(x, R, 'e.a', '없는 답')).toBe(false);
    expect(eventChoose(x, R, 'e.a', 'q')).toBe(true);
    expect(texts(x, 'e.a').slice(2)).toEqual(['둘', `${s.group.name} 파이팅.`]);
    expect(eventDone(x, R, 'e.a')).toBe(true);
  }
  expect(back).toEqual(s);
  const at = roll >= 50 ? 'e.hi' : 'e.lo';
  expect(has(s, { ev: at, ans: 'q' })).toBe(true);
  expect(has(s, { ev: at, ans: 'p' })).toBe(false);
  expect(s.story!.runs).toEqual({});
  expect([ready(s, 'e.a'), ready(s, at)]).toEqual([false, false]);
});

it('화면을 그리는 것만으로는 저장이 바뀌지 않는다', () => {
  DB.events['e.a'] = ev([say('안녕하세요.'), { c: 'set', ...add('v.a', 'team', 3) }, { c: 'ask', opts: [{ id: 'p', label: '하나', fx: [add('chemi', A, 5)] }] }], { cond: { stat: 'v.a', who: 'team', max: 10 } });
  table['e.a'] = { day: 7, spot: 'night', title: '밤 이야기', map: '본편' };
  const s = game(), look = () => { eventView(s, R, 'e.a'); ready(s, 'e.a'); dueScenes(s); };
  let text = JSON.stringify(s);
  expect(eventView(s, R, 'e.a')).toMatchObject({ fresh: true, lines: [], choice: null, slot: 'night', chapter: 'WEEK 02 · 밤 이야기' });
  look();
  expect(JSON.stringify(s)).toBe(text);
  expect(eventView(s, R, 'e.없음')).toBeNull();
  eventStart(s, R, 'e.a');
  text = JSON.stringify(s);
  look(); look();
  expect(JSON.stringify(s)).toBe(text);
  expect(eventView(s, R, 'e.a')).not.toHaveProperty('fresh');
  expect(JSON.stringify(eventView(s, R, 'e.a'))).not.toContain('chemi'); // 고르기 전에 지표를 보이지 않는다
  eventStart(s, R, 'e.a'); // 두 번 시작해도 그대로
  expect(JSON.stringify(s)).toBe(text);
});

it('여러 번 고르고, 고를 때만 막대가 나온다. 답마다 이어지는 말과 지표가 따로다', () => {
  DB.events['e.a'] = ev([say('뭐 먹을래요?'),
    { c: 'ask', opts: [{ id: 'a', label: '국밥', fx: [add('chemi', A, 4), add('v.a', 'team', 7)], list: [say('좋아요.'), { c: 'say', who: '', text: '웃는다.', only: { stat: 'v.a', who: 'team', min: 7 } }, { c: 'say', who: '', text: '안 보여요.', only: { stat: 'v.a', who: 'team', min: 8 } }] }, { id: 'b', label: '안 먹어요', fx: [add('guard', A, 4)] }] },
    { c: 'set', ...add('v.a', 'team', 1) },
    { c: 'ask', opts: [{ id: 'c', label: '가요' }, { id: 'd', label: '비밀 메뉴요', if: { stat: 'v.a', who: 'team', min: 99 } }] }, say('나가요.', '')]);
  const s = game();
  s.rel.mgr[A]!.chemi = 40;
  eventStart(s, R, 'e.a');
  eventChoose(s, R, 'e.a', 'a');
  expect(read(s, 'team', 'v.a')).toBe(8);
  expect(eventView(s, R, 'e.a')!.lines).toMatchObject([
    { who: A, text: '뭐 먹을래요?' }, { who: 'manager', name: '', text: '국밥' },
    { kind: 'result', gauges: [{ who: A, key: 'chemi', by: 4, now: 44, name: '승재' }, { who: 'team', key: 'v.a', by: 7, now: 7, max: 100, name: s.group.name }] },
    { text: '좋아요.' }, { who: '', text: '웃는다.' },
  ]);
  expect(s.talk!.recent[A]!.label).toBe('국밥');
  expect(eventView(s, R, 'e.a')!.choice!.options.map((o) => o.id)).toEqual(['c']); // 조건이 안 맞는 답은 보이지 않는다
  expect(eventChoose(s, R, 'e.a', 'a')).toBe(false); // 지난 고르기의 답
  expect(eventChoose(s, R, 'e.a', 'd')).toBe(false);
  eventChoose(s, R, 'e.a', 'c');
  expect(eventView(s, R, 'e.a')!.choice).toBeNull();
  expect(eventDone(s, R, 'e.a')).toBe(true);
  expect([has(s, { ev: 'e.a', ans: 'a' }), has(s, { ev: 'e.a', ans: 'c' }), has(s, { ev: 'e.a', ans: 'b' })]).toEqual([true, true, false]);
});

it('답에서 다른 이벤트로 넘어간다. 화면이 다르면 이번 것을 끝낸 뒤 따로 온다', () => {
  DB.events['e.a'] = ev([{ c: 'ask', opts: [{ id: 'x', label: '더 볼래요', go: 'e.b' }, { id: 'y', label: '톡으로 해요', go: 'e.l' }, { id: 'z', label: '없는 곳', go: 'e.gone' }] }, say('여기는 오지 않아요.')]);
  DB.events['e.b'] = ev([say('이어서 봐요.')], { cond: { ev: '없는 것' } });
  DB.events['e.l'] = ev([say('톡 왔어요.')], { kind: 'LINK', room: A, who: [A] });
  const run = (o: string) => { const s = game(); eventStart(s, R, 'e.a'); eventChoose(s, R, 'e.a', o); return s; };
  expect(texts(run('x'), 'e.a')).toEqual(['더 볼래요', '이어서 봐요.']); // 넘어간 이벤트의 조건은 보지 않는다
  const s = run('y');
  expect(texts(s, 'e.a')).toEqual(['톡으로 해요']);
  eventDone(s, R, 'e.a');
  expect([s.story!.due, dueScenes(s), ready(s, 'e.l')]).toEqual([['e.l'], [], true]);
  deliverEvents(s, R);
  expect(s.story!.due).toEqual([]);
  expect(s.chat!.threads.at(-1)).toMatchObject({ tpl: 'ev:e.l', room: A, status: 'done', lines: [{ from: A, text: '톡 왔어요.' }] });
  expect(has(s, { ev: 'e.l' })).toBe(true);
  const gone = run('z');
  expect(texts(gone, 'e.a')).toEqual(['없는 곳']);
  expect(eventDone(gone, R, 'e.a')).toBe(true);
  expect(gone.story!.due).toEqual([]);
});

it('서로 가리키는 갈림길도 멈추지 않는다', () => {
  const go = (id: string): Cmd[] => [{ c: 'set', ...add('v.n', 'team', 1) }, { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', go: id }] }];
  DB.events['e.a'] = ev([say('하나.'), ...go('e.b')]);
  DB.events['e.b'] = ev(go('e.a'));
  const s = game();
  eventStart(s, R, 'e.a');
  expect(read(s, 'team', 'v.n')).toBeLessThanOrEqual(500);
  expect(eventView(s, R, 'e.a')!.choice).toBeNull();
  expect(eventDone(s, R, 'e.a')).toBe(true);
  // 화면이 다른 둘이 서로를 불러도 하루에 한 번씩만 간다
  DB.events['e.a'] = ev([say('하나.'), ...go('e.b')], { kind: 'LINK', room: A });
  DB.events['e.b'] = ev([say('둘.'), ...go('e.a')], { kind: '메일' });
  table['e.a'] = { spot: 'morning' };
  const t = game(), n = () => t.chat!.threads.filter((x) => x.tpl === 'ev:e.a').length;
  for (let i = 0; i < 30; i++) deliverEvents(t, R);
  expect(n()).toBe(1);
  t.day++;
  for (let i = 0; i < 30; i++) deliverEvents(t, R);
  expect(n()).toBe(2);
});

it('글 없는 이벤트는 화면 없이 지나가고, 넘긴 장면은 다음에 나온다', () => {
  DB.events['e.q'] = ev([{ c: 'set', ...add('v.a', 'team', 60) }, { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', min: 50, go: 'e.b' }] }]);
  DB.events['e.b'] = ev([say('이어진 장면이에요.')]);
  table['e.q'] = { day: first.day, spot: 'morning' };
  const s = game();
  deliverEvents(s, R);
  expect(read(s, 'team', 'v.a')).toBe(60);
  expect([dueScenes(s), texts(s, 'e.q')]).toEqual([['e.q'], ['이어진 장면이에요.']]); // 장면끼리는 한 화면이므로 처음 이벤트의 자리에서 이어진다
  eventDone(s, R, 'e.q');
  deliverEvents(s, R);
  expect([read(s, 'team', 'v.a'), dueScenes(s)]).toEqual([60, []]);
  // 끝까지 글이 없으면 아무것도 남지 않고 본 것으로만 적힌다
  DB.events['e.q'] = ev([{ c: 'set', ...add('v.a', 'team', 5) }]);
  const t = game();
  deliverEvents(t, R);
  expect([read(t, 'team', 'v.a'), dueScenes(t), has(t, { ev: 'e.q' })]).toEqual([5, [], true]);
  // 이미 놓인 장면(글 있음)은 여기서 시작하지 않는다
  DB.events['e.q'] = ev([say('글이 있어요.')]);
  const u = game(); deliverEvents(u, R);
  expect(dueScenes(u)).toEqual([]);
});

it('나올 때: 조건 · 나오는 멤버 · 이미 본 것', () => {
  DB.events['e.a'] = ev([say('안녕.')], { who: [A, 'T02', 'ceo'], cond: { all: [{ stat: 'v.a', who: 'team', min: 5 }, { ev: 'e.b', not: true }] } });
  DB.events['e.b'] = ev([say('먼저.')]);
  const s = game();
  expect(ready(s, 'e.a')).toBe(false);
  write(s, R, 'team', 'v.a', 5);
  expect(ready(s, 'e.a')).toBe(true);
  const left = structuredClone(s);
  left.members = left.members.filter((m) => m.id !== 'T02');
  expect(ready(left, 'e.a')).toBe(false); // 떠난 멤버가 나오는 이벤트는 오지 않는다
  eventStart(s, R, 'e.b'); eventDone(s, R, 'e.b');
  expect(ready(s, 'e.a')).toBe(false);
  expect(ready(s, 'e.gone')).toBe(false);
});

it('읽는 사이 멤버가 떠나거나 툴에서 이벤트를 지워도 멈추지 않는다', () => {
  DB.events['e.a'] = ev([say('안녕.'), { c: 'ask', opts: [{ id: 'p', label: '응', fx: [add('chemi', A, 5)] }] }, say('나중 말.')]);
  const s = game();
  eventStart(s, R, 'e.a');
  const gone = structuredClone(s);
  s.members = s.members.filter((m) => m.id !== A);
  expect(eventChoose(s, R, 'e.a', 'p')).toBe(true);
  expect(eventView(s, R, 'e.a')!.lines.some((l) => (l.kind as string) === 'result')).toBe(false);
  expect(eventDone(s, R, 'e.a')).toBe(true);
  delete DB.events['e.a'];
  expect(dueScenes(gone)).toEqual([]);
  expect(eventView(gone, R, 'e.a')).toMatchObject({ choice: null, lines: [{ text: '안녕.' }] });
  expect(eventDone(gone, R, 'e.a')).toBe(true);
  expect(gone.story!.runs).toEqual({});
});

it('LINK: 때가 되면 오고, 답하면 이어지고, 다 하면 닫힌다. 같은 방에 답할 톡이 있으면 기다린다', () => {
  DB.events['e.l'] = ev([say('뭐 해요?'), say('문을 닫는다.', ''), { c: 'ask', opts: [{ id: 'p', label: '일해요', fx: [add('chemi', A, 5)] }, { id: 'q', label: '쉬어요', go: 'e.l2' }] }, say('네.')], { kind: 'LINK', room: A, who: [A] });
  DB.events['e.l2'] = ev([say('부러워요.'), { c: 'ask', opts: [{ id: 'r', label: '와요' }] }, say('갈게요.')], { kind: 'LINK', who: [A] });
  table['e.l'] = { day: first.day, spot: 'noon', time: '12:30' };
  const s = game(), mine = (x: GameState) => ensureChat(x).threads.filter((t) => t.tpl === 'ev:e.l');
  expect(linkOpen(s, R)).toBe(true);
  s.minute = 12 * 60 + 29; deliverEvents(s, R);
  expect(mine(s)).toEqual([]);
  const busy = structuredClone(s);
  s.minute++; deliverEvents(s, R); deliverEvents(s, R);
  expect(mine(s)).toHaveLength(1);
  const t = mine(s)[0]!;
  expect(t).toMatchObject({ kind: 'member', status: 'wait', turn: 0, read: false, lines: [{ from: A, text: '뭐 해요?' }, { from: 'system', kind: 'note', text: '문을 닫는다.' }] });
  expect(t.at).toBeGreaterThanOrEqual(absNow(s));
  const back = deserialize(serialize(s));
  for (const x of [s, back]) {
    const th = mine(x)[0]!;
    expect(eventReplies(x, th)).toEqual([{ id: 'p', label: '일해요', line: false }, { id: 'q', label: '쉬어요', line: false }]);
    expect(replyEvent(x, th, 'r', R)).toBe(false);
    expect(replyEvent(x, th, 'q', R)).toBe(true);
    expect(th).toMatchObject({ status: 'wait', turn: 1, read: true, chosen: ['q'] });
    expect(eventReplies(x, th).map((o) => o.id)).toEqual(['r']);
    expect(replyEvent(x, th, 'r', R)).toBe(true);
    expect(th).toMatchObject({ status: 'done', turn: -1 });
    expect(th.lines.slice(2).map((l) => [l.from, l.text])).toEqual([['manager', '쉬어요'], [A, '부러워요.'], ['manager', '와요'], [A, '갈게요.']]);
    expect(th.lines.every((l, i) => !i || l.at >= th.lines[i - 1]!.at)).toBe(true);
    expect(eventReplies(x, th)).toEqual([]);
    expect(x.story!.runs).toEqual({});
  }
  expect(back).toEqual(s);
  // 답을 기다리는 다른 톡이 있는 방에는 끼어들지 않는다
  busy.minute++;
  busy.chat!.threads.push({ ...structuredClone(t), id: 'x', tpl: 'other', status: 'wait' });
  deliverEvents(busy, R);
  expect(mine(busy)).toEqual([]);
  busy.chat!.threads.at(-1)!.status = 'done';
  busy.day++; busy.minute = 480; // 다음 날 바로 온다
  deliverEvents(busy, R);
  expect(mine(busy)).toHaveLength(1);
  // 답하지 않고 넘긴 톡은 닫히고 다시 오지 않는다
  closeEvent(busy, R, mine(busy)[0]!);
  deliverEvents(busy, R);
  expect([mine(busy).map((x) => x.status), busy.story!.runs, has(busy, { ev: 'e.l' })]).toEqual([['done'], {}, true]);
  // 이틀 넘게 지난 것은 오지 않는다
  const late = game(); late.day += 2;
  deliverEvents(late, R);
  expect(mine(late)).toEqual([]);
});

it('단톡은 모두가 있는 방에, PULSE는 멤버 글로, 메일은 할 일에 온다', () => {
  DB.events['e.g'] = ev([say('밥 먹었어?'), say('아니.', 'T02')], { kind: 'LINK', room: 'group' });
  DB.events['e.p'] = ev([say('오늘 연습 끝.'), say('고생했어요!', '하늘')], { kind: 'PULSE' });
  DB.events['e.m'] = ev([say('촬영 일정이에요', '스튜디오'), say('금요일 두 시입니다.', '스튜디오')], { kind: '메일' });
  for (const id of Object.keys(DB.events)) table[id] = { spot: 'morning' };
  const s = game();
  expect(feedOpen(s, R)).toBe(true);
  deliverEvents(s, R); deliverEvents(s, R);
  expect(s.chat!.threads.filter((t) => t.tpl === 'ev:e.g')).toMatchObject([{ room: 'group', kind: 'group', members: s.members.map((m) => m.id), status: 'done', lines: [{ from: A }, { from: 'T02' }] }]);
  const posts = s.feed!.posts.filter((p) => p.text === '오늘 연습 끝.');
  expect(posts).toMatchObject([{ kind: 'member', author: A, lines: ['하늘　고생했어요!'] }]);
  expect(posts[0]!.likes).toBeGreaterThan(0);
  expect(s.inbox.filter((m) => m.id === 'story:e.m')).toMatchObject([{ channel: 'mail', text: '촬영 일정이에요\n스튜디오　금요일 두 시입니다.' }]);
  expect(['e.g', 'e.p', 'e.m'].map((id) => has(s, { ev: id }))).toEqual([true, true, true]);
  // 2주차 전에 만든 옛 판에는 오지 않는다
  const old = game(); delete old.firstWeek08;
  const text = JSON.stringify(old);
  deliverEvents(old, R);
  expect(JSON.stringify(old)).toBe(text);
});

it('기록 칸이 없던 저장에서도 돌아간다', () => {
  DB.events['e.a'] = ev([say('안녕.')], { cond: { stat: 'v.a', who: 'team', max: 0 } });
  const s = game(); delete s.story;
  const back = deserialize(serialize(s));
  expect([ready(back, 'e.a'), dueScenes(back), eventDone(back, R, 'e.a'), eventChoose(back, R, 'e.a', 'p')]).toEqual([true, [], false, false]);
  expect(back.story).toBeUndefined();
  eventStart(back, R, 'e.a');
  expect(eventDone(back, R, 'e.a')).toBe(true);
  expect(has(back, { ev: 'e.a' })).toBe(true);
});

const pick = (ids = ['p', 'q']): Cmd => ({ c: 'ask', opts: ids.map((id) => ({ id, label: id })) });
/** 답을 기다리는 LINK 이벤트 하나 */
function waiting(cmds: Cmd[]) {
  DB.events['e.a'] = ev(cmds, { kind: 'LINK', who: [A] });
  table['e.a'] = { spot: 'morning' };
  const s = game();
  s.minute = 700;
  deliverEvents(s, R);
  const t = s.chat!.threads.find((x) => x.tpl === 'ev:e.a')!;
  return { s, t, answers: () => eventReplies(s, t).map((o) => o.id), edit: (next: Cmd[]) => { DB.events['e.a']!.cmds = next; } };
}

it('답을 기다리는 동안 툴에서 앞의 줄을 넣거나 빼도 같은 고르기가 남고, 이어서 읽는다', () => {
  for (const change of [[say('앞'), say('새 줄'), pick(), say('뒤')], [pick(), say('뒤')], [say('앞'), pick(['x']), say('새 줄'), pick(), say('뒤')]]) {
    const { s, t, answers, edit } = waiting([say('앞'), pick(), say('뒤')]);
    edit(change);
    const text = serialize(s);
    expect(answers()).toEqual(['p', 'q']);
    expect(serialize(s)).toBe(text);
    deliverEvents(s, R);
    expect([t.status, answers()]).toEqual(['wait', ['p', 'q']]);
    expect(replyEvent(s, t, 'q', R)).toBe(true);
    expect([t.status, t.lines.at(-1)!.text]).toEqual(['done', '뒤']);
    delete DB.events['e.a'];
  }
});

it('고르기를 지웠으면 남은 줄을 붙이고 끝내고, 이벤트를 지웠으면 본 것으로 적지 않고 닫는다', () => {
  const cut = waiting([say('앞'), pick(), say('뒤')]);
  cut.edit([say('앞'), say('뒤')]);
  deliverEvents(cut.s, R);
  expect([cut.t.status, cut.t.lines.map((l) => l.text), has(cut.s, { ev: 'e.a' }), cut.s.story!.runs]).toEqual(['done', ['앞', '뒤'], true, {}]);
  for (const close of [deliverEvents, (s: GameState) => closeEvent(s, R, s.chat!.threads.at(-1)!)]) {
    const gone = waiting([say('앞'), pick()]);
    delete DB.events['e.a'];
    close(gone.s, R);
    expect([gone.t.status, has(gone.s, { ev: 'e.a' }), gone.s.story!.runs]).toEqual(['done', false, {}]);
  }
});

it('읽던 장면의 고르기 앞에 줄을 끼워도 답이 다시 보인다', () => {
  DB.events['e.a'] = ev([say('앞'), pick()]);
  const s = game();
  eventStart(s, R, 'e.a');
  DB.events['e.a']!.cmds.splice(1, 0, say('새 줄'));
  expect([eventDone(s, R, 'e.a'), eventView(s, R, 'e.a')!.choice?.options.map((o) => o.id)]).toEqual([false, ['p', 'q']]);
  expect(eventChoose(s, R, 'e.a', 'p')).toBe(true);
  expect(eventDone(s, R, 'e.a')).toBe(true);
});

it('넘겨받았거나 미뤄 둔 장면도 멤버가 떠나면 안 나온다. 읽던 것은 끝까지 읽는다', () => {
  DB.events['e.a'] = ev([say('안녕'), pick()], { who: [A] });
  const s = game();
  s.story = { rng: 1, vars: {}, seen: {}, runs: {}, due: ['e.a'], held: ['e.a'] };
  const reading = structuredClone(s);
  eventStart(reading, R, 'e.a');
  for (const x of [s, reading]) x.members = x.members.filter((m) => m.id !== A);
  expect([ready(s, 'e.a'), dueScenes(s)]).toEqual([false, []]);
  s.story.due = [];
  expect(ready(s, 'e.a')).toBe(false);
  expect([ready(reading, 'e.a'), dueScenes(reading)]).toEqual([true, ['e.a']]);
});

it('매니저와의 관계 이벤트는 그 멤버와 그 단계가 되어야 한 번 나오고, 팀 밖의 사람은 처음 만나는 것부터만 나온다', () => {
  const s = game(); s.day = 60; s.phase = 'night'; s.incidents = []; s.queue = [];
  const level = (n: number) => { for (const [k, v] of [['chemi', n], ['rapport', n], ['guard', 100 - n]] as const) write(s, R, A, k, v); };
  DB.events['e.near'] = ev([say('이거 들어 보실래요?')], { who: [A], bond: { who: A, stage: 2 } });
  DB.events['e.away'] = ev([say('저도요.', 'T04')], { who: ['T04'], bond: { who: 'T04', stage: 0 } });
  table['e.near'] = { spot: 'night' } as Place; table['e.away'] = { spot: 'night' } as Place;
  level(10); level(50); expect(ready(s, 'e.near')).toBe(false); // 45점부터 1단계
  level(55); expect(ready(s, 'e.near')).toBe(true); expect(ready(s, 'e.away')).toBe(true);
  const old = structuredClone(s); delete old.opening!.flow; expect(ready(old, 'e.away')).toBe(false); // 사람을 뽑는 옛 흐름에는 팀 밖의 사람이 없다
  DB.events['e.away']!.bond!.stage = 2; expect(ready(s, 'e.away')).toBe(false);
  expect(placed(s, 'night')).toEqual(['e.near']);
  // 첫 주에는 끼어들지 않고, 관계 장면이 하나 나오면 닷새를 쉰다
  s.day = 7; expect(ready(s, 'e.near')).toBe(false); s.day = 60;
  s.bondScenes = { ...(s.bondScenes ?? { seen: {}, pending: null, chain: {} }), lastCg: 57 }; expect(ready(s, 'e.near')).toBe(false); s.bondScenes.lastCg = -99;
  DB.events['e.next'] = ev([say('또 왔어요?')], { who: [A], bond: { who: A, stage: 2 } }); table['e.next'] = { spot: 'night' } as Place;
  eventStart(s, R, 'e.near'); eventDone(s, R, 'e.near'); expect(ready(s, 'e.near')).toBe(false);
  expect(ready(s, 'e.next')).toBe(false); s.day += 5; expect(ready(s, 'e.next')).toBe(true);
});
