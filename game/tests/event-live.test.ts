// 이벤트 툴에서 넣은 이벤트가 게임에서 제때 나온다: 1주 · 2주 · 8주 · 9~12주 · 데뷔 뒤 · 공백기의 장면, 조건이 맞는 첫날, LINK 방 · 단톡, PULSE, 메일, 글 없는 이벤트, 이어 하기, 옛 저장
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { act, R } from '../src/game';
import { arrived, availableReplies, ensureChat, replyChat, settleOverdue } from '../src/core/chat';
import { syncContacts } from '../src/core/contact-queue';
import { deliverEvents, type Place, type Spot } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, storyOf, write, type Cmd, type EventDef, type Say, type StatSet } from '../src/core/stat';
import { has } from '../src/core/story-mark';
import { ensureFeed } from '../src/core/feed';
import { beatStep, beatView, beatsLeft, tutPick, tutView, tutScene, type TutView } from '../src/core/tutscene';
import { needsChoice } from '../src/core/week-auto';
import { placed, slotNow, WEEK4_FLAG } from '../src/core/weekly-prologue';
import { debuted } from './fan-watch-fixture';
import { answerStops, confirm, monday, openMonday } from './week1';

const table = days.scenes as Record<string, Place>, was = structuredClone(DB), wasTable = structuredClone(table);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, structuredClone(from)); };
const reset = () => { for (const k of ['stats', 'events', 'marks', 'lines'] as const) put(DB[k], was[k]); put(table, wasTable); };
beforeEach(() => { reset(); DB.stats['v.a'] = { name: '소문', who: 'team', type: 'num', init: 0, min: 0, max: 100 }; });
afterAll(reset);

const say = (text: string, who = 'T01'): Say => ({ c: 'say', who, text });
const plus = (a: number, stat = 'v.a', who = 'team'): StatSet => ({ stat, who, op: '+', a });
const ask = (...opts: [string, string, StatSet[]?, string?][]): Cmd => ({ c: 'ask', opts: opts.map(([id, label, fx, go]) => ({ id, label, ...(fx ? { fx } : {}), ...(go ? { go } : {}) })) });
/** 이벤트를 하나 놓는다 */
const lay = (id: string, place: Place | null, cmds: Cmd[] = [say(id)], x: Partial<EventDef> = {}) => {
  DB.events[id] = { title: id, kind: '장면', cmds, ...x };
  if (place) table[id] = place;
};
const base = monday(), old = debuted();
/** 본편을 모두 읽은 저장의 그날 그때. 새 이벤트만 남는다 */
const at = (day: number, phase: 'morning' | 'night' = 'morning', from: GameState = base): GameState => {
  const s = structuredClone(from);
  s.day = day; s.phase = phase; s.minute = phase === 'night' ? 1200 : 480; s.incidents = []; s.queue = [];
  for (const id of Object.keys(wasTable)) { (s.opening!.t4!.flags ??= {})['s:' + id] = '1'; if (id.startsWith('e.')) storyOf(s).seen[id] = 0; } // 툴에서 만들어 이미 들어간 이벤트도 본 것으로
  return s;
};
const now = (s: GameState): TutView | null => tutPick(s, R, slotNow(s));
/** 화면이 하는 대로 하나를 끝까지 읽는다 */
const read1 = (s: GameState, v: TutView, pick = 0): void => {
  if (v.fresh) act.tut.start(s, v.id);
  for (let x = now(s); x?.id === v.id && x.choice && !x.choice.picked; x = now(s)) expect(act.tut.choose(s, x.id, (x.choice!.options[pick] ?? x.choice!.options[0]!).id), v.id).toBe(true);
  expect(act.tut.done(s, v.id), v.id).toBe(true);
};
const readAll = (s: GameState): string[] => {
  const got: string[] = [];
  for (deliverEvents(s, R); now(s); deliverEvents(s, R)) { const v = now(s)!; read1(s, v); got.push(v.id); expect(got.length).toBeLessThan(60); }
  return got;
};
const mine = (ids: string[]) => ids.filter((id) => id.startsWith('e.'));
const letters = (s: GameState, id: string) => s.chat!.threads.filter((t) => t.tpl === 'ev:' + id);

describe('장면이 나오는 날', () => {
  it.each([[0, 'morning'], [0, 'night'], [2, 'morning'], [4, 'night'], [7, 'morning'], [10, 'noon'], [13, 'side'], [25, 'end'], [32, 'morning'], [49, 'start'], [54, 'night'], [56, 'morning'], [62, 'end'], [63, 'night'], [70, 'morning'], [83, 'noon'], [100, 'night']] as [number, Spot][])('%i일 %s: 그날 그 칸에 한 번만 나오고 이어 하기도 그대로다', (day, spot) => {
    lay('e.x', { day, spot }, [say('안녕.'), ask(['p', '응']), say('그래.')]);
    const phase = spot === 'morning' ? 'morning' as const : 'night' as const;
    const s = at(day, phase);
    expect(now(s)).toMatchObject({ id: 'e.x', fresh: true, lines: [], choice: null });
    if (day) expect(needsChoice(s, R)).not.toBe(''); // 자동 진행이 여기서 멈춘다
    if (phase === 'night') expect(tutPick(at(day), R, 'morning')).toBeNull();
    for (const d of [day - 1, day + 1]) if (d >= 0) expect(now(at(d, phase)), `${d}일`).toBeNull();
    act.tut.start(s, 'e.x');
    const back = deserialize(serialize(s));
    expect(now(back)).toEqual(now(s));
    expect(readAll(back)).toEqual(['e.x']);
    expect(now(deserialize(serialize(back)))).toBeNull();
  });

  it('데뷔 뒤와 공백기에도 나온다', () => {
    lay('e.x', { day: 224, spot: 'morning' }); lay('e.y', { day: 224, spot: 'night' });
    const s = at(224, 'morning', old);
    expect(now(s)!.id).toBe('e.x');
    s.mode = 'offseason';
    expect(readAll(s)).toEqual(['e.x']);
    s.phase = 'night';
    expect(needsChoice(s, R)).toBe('scene');
    expect(readAll(s)).toEqual(['e.y']);
  });

  it('공백기에 본편 장면은 여전히 안 나온다', () => {
    const s = structuredClone(base); s.day = 7; s.phase = 'morning'; s.incidents = [];
    expect(now(s)).not.toBeNull();
    s.mode = 'offseason';
    expect(now(s)).toBeNull();
  });

  it('order대로 본편 사이에 끼고, 날이 없는 것은 조건이 맞는 첫날 맨 뒤에 한 번 나온다', () => {
    const s = structuredClone(base); s.day = 9; s.phase = 'night'; s.incidents = []; s.queue = [];
    const main = (['start', 'noon', 'end', 'night', 'side'] as const).map((k) => [k, placed(s, k)] as const).find(([, ids]) => ids.length > 1) ?? (['end', placed(s, 'end')] as const);
    const [spot, ids] = main, nth = (id: string) => (Object.keys(wasTable).indexOf(id) + 1) * 10;
    lay('e.any', { spot }, [say('아무 날.')], { cond: { stat: 'v.a', who: 'team', min: 3 } });
    lay('e.mid', { day: 9, spot, order: ids.length ? (wasTable[ids[0]!]!.order ?? nth(ids[0]!)) + 1 : 1 });
    expect(placed(s, spot)).toEqual([...ids.slice(0, 1), 'e.mid', ...ids.slice(1)]);
    write(s, R, 'team', 'v.a', 3);
    expect(placed(s, spot)).toEqual([...ids.slice(0, 1), 'e.mid', ...ids.slice(1), 'e.any']);
    expect(mine(readAll(s))).toEqual(['e.mid', 'e.any']);
    s.day++;
    expect(mine(placed(s, spot))).toEqual([]);
  });

  it('until까지는 조건이 맞는 날을 기다린다', () => {
    lay('e.x', { day: 9, until: 11, spot: 'night' }, [say('드디어.')], { cond: { stat: 'v.a', who: 'team', min: 3 } });
    const s = at(9, 'night');
    expect(now(s)).toBeNull();
    s.day = 11; write(s, R, 'team', 'v.a', 3);
    expect(readAll(s)).toEqual(['e.x']);
    expect([now(at(12, 'night'))]).toEqual([null]);
  });

  it('시각을 안 적으면 그 칸에 맞는 시각이 보인다. 밤에 읽는 점심도, 시계가 멈춘 주말 밤도', () => {
    const time = (day: number, spot: Spot, minute: number) => { lay('e.x', { day, spot }); return now(Object.assign(at(day, spot === 'morning' ? 'morning' : 'night'), { minute }))!.time; };
    expect([time(9, 'morning', 480), time(9, 'noon', 1260), time(9, 'end', 1260), time(9, 'night', 1260), time(12, 'night', 480)]).toEqual([undefined, '12:00', '18:00', undefined, '19:00']);
  });

  it('나오는 멤버가 떠났으면 안 나온다', () => {
    lay('e.x', { day: 9, spot: 'night' }, [say('저예요.', 'T02')], { who: ['T02'] });
    const s = at(9, 'night');
    expect(now(s)!.id).toBe('e.x');
    s.members = s.members.filter((m) => m.id !== 'T02');
    expect(now(s)).toBeNull();
  });
});

describe('고르고 넘어가기', () => {
  it('고르기 전에는 지표를 알리지 않고, 고른 뒤에는 이름 · 숫자로 보인다', () => {
    lay('e.x', { day: 9, spot: 'night' }, [say('어때요?'), ask(['p', '좋아.', [plus(7), plus(4, 'rapport', 'T01')]], ['q', '별로.']), say('네.')]);
    const s = at(9, 'night'), trust = read(s, 'T01', 'rapport')!;
    act.tut.start(s, 'e.x');
    expect(JSON.stringify(now(s))).not.toMatch(/v\.a|rapport|소문|신뢰/);
    expect(act.tut.choose(s, 'e.x', 'p')).toBe(true);
    const row = now(s)!.lines.find((l) => l.kind === 'result')!;
    expect(row.gauges).toMatchObject([{ key: 'v.a', label: '소문', by: 7, now: 7, name: s.group.name }, { who: 'T01', key: 'rapport', by: 4, now: trust + 4, name: '승재' }]);
    expect(row.rel).toMatchObject([{ id: 'T01', name: '승재', r: 4 }]);
    expect(now(s)!.lines.map((l) => l.text)).toEqual(['어때요?', '좋아.', '', '네.']);
  });

  it('갈림길은 한 화면에서 잇고, 본편과 다른 종류로 넘기면 따로 나온다', () => {
    lay('e.a', { day: 9, spot: 'night' }, [say('시작.'), ask(['p', '올려.', [plus(60)]], ['q', '그냥.']), { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', min: 50, go: 'e.hi' }, { id: 'y', go: 'e.link' }] }]);
    lay('e.hi', null, [say('높아요.'), ask(['p', '그래.'])]);
    lay('e.link', null, [say('톡으로 할게요.')], { kind: 'LINK', room: 'T01' });
    const s = at(9, 'night'), two = structuredClone(s);
    read1(s, now(s)!);
    expect([has(s, { ev: 'e.a', ans: 'p' }), has(s, { ev: 'e.hi', ans: 'p' }), now(s)]).toEqual([true, true, null]);
    ensureChat(two);
    read1(two, now(two)!, 1);
    expect([has(two, { ev: 'e.hi' }), now(two), two.story!.due]).toEqual([false, null, ['e.link']]);
    deliverEvents(two, R);
    expect(letters(two, 'e.link').map((t) => [t.room, t.lines.map((l) => l.text)])).toEqual([['T01', ['톡으로 할게요.']]]);
    expect(two.story!.due).toEqual([]);
  });

  it('LINK가 넘긴 장면은 날 · 칸과 상관없이 바로 다음 차례에 나온다', () => {
    lay('e.l', { day: 9, spot: 'morning' }, [say('지금 와요?'), ask(['p', '갈게.', [], 'e.s'])], { kind: 'LINK', room: 'T01' });
    lay('e.s', null, [say('왔네요.')]);
    lay('e.today', { day: 9, spot: 'night' });
    const s = at(9, 'night'); ensureChat(s); deliverEvents(s, R);
    expect(replyChat(s, letters(s, 'e.l')[0]!.id, 'p', R)).toBe(true);
    expect(readAll(s)).toEqual(['e.s', 'e.today']);
  });

  it('글이 없는 이벤트는 제 차례에 화면 없이 지나간다', () => {
    lay('e.1', { day: 9, spot: 'noon' }, [say('먼저 읽어요.'), { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', min: 1, go: 'e.bad' }] }]);
    lay('e.bad', null, [say('아직 오면 안 돼요.')]);
    lay('e.2', { day: 9, spot: 'end' }, [{ c: 'set', ...plus(5) }, { c: 'if', stat: 'v.a', who: 'team', arms: [{ id: 'x', min: 5, go: 'e.3' }] }]);
    lay('e.3', null, [say('5가 됐어요.')]);
    const s = at(9, 'night');
    deliverEvents(s, R);
    expect([now(s)!.id, read(s, 'team', 'v.a')]).toEqual(['e.1', 0]); // 앞의 글을 읽기 전에는 지표가 안 움직인다
    read1(s, now(s)!);
    expect(has(s, { ev: 'e.bad' })).toBe(false);
    deliverEvents(s, R);
    expect(read(s, 'team', 'v.a')).toBe(5);
    expect(now(s)!.lines.map((l) => l.text)).toEqual(['5가 됐어요.']);
    lay('e.0', { day: 9, spot: 'night' }, [{ c: 'set', ...plus(20) }]);
    const t = at(9, 'night');
    readAll(t);
    lay('e.9', { day: 9, spot: 'side' }, [{ c: 'set', ...plus(1) }]);
    deliverEvents(t, R); deliverEvents(t, R);
    expect([read(t, 'team', 'v.a'), now(t)]).toEqual([26, null]);
  });
});

describe('연습실 라이브 사이', () => {
  it('연습 전 · 점심 · 연습 끝에 끼고, 다시 열어도 못 본 자리부터 이어 본다', () => {
    lay('e.s', { day: 9, spot: 'start' }); lay('e.n', { day: 9, spot: 'noon' }, [say('밥.'), ask(['p', '응'])]); lay('e.e', { day: 9, spot: 'end' });
    const s = at(9, 'night');
    const go = (spot: Spot, id: string) => { const v = beatView(s, R, spot)!; expect(v.id).toBe(id); act.tut.start(s, id); if (beatView(s, R, spot)!.choice) act.tut.choose(s, id, 'p'); expect(act.tut.done(s, id)).toBe(true); expect(beatView(s, R, spot)).toBeNull(); };
    expect(beatStep(s)).toBe(0);
    go('start', 'e.s');
    expect(beatStep(s)).toBeGreaterThan(0);
    act.tut.start(s, 'e.n');
    expect(beatView(deserialize(serialize(s)), R, 'noon')).toMatchObject({ id: 'e.n', choice: { options: [{ id: 'p' }] } });
    act.tut.choose(s, 'e.n', 'p'); act.tut.done(s, 'e.n');
    expect([beatStep(s), beatsLeft(s)]).toEqual([3, true]);
    go('end', 'e.e');
    expect(beatsLeft(s)).toBe(false);
  });
});

describe('본편에 더한 조건과 지표', () => {
  it('조건이 안 맞으면 건너뛰고, 더한 지표가 대본의 지표와 한 번에 보인다', () => {
    const s = structuredClone(base); s.day = 24; s.phase = 'night'; s.incidents = []; s.queue = [];
    Object.assign(s.opening!.t4!.flags!, { [WEEK4_FLAG]: '1' });
    for (let v = now(s); v && v.id !== 'd2.doha'; v = now(s)) read1(s, v);
    expect(now(s)?.id).toBe('d2.doha');
    const plain = structuredClone(s), opt = now(s)!.choice!.options[0]!.id;
    DB.marks['TUT/d2.doha#main'] = { if: { stat: 'v.a', who: 'team', max: 0 }, fx: { [opt]: [plus(4), plus(2, 'rapport', 'T03')], '': [plus(1)] } };
    const shut = structuredClone(s); write(shut, R, 'team', 'v.a', 9);
    expect(now(shut)?.id).not.toBe('d2.doha');
    expect(JSON.stringify(now(s))).not.toContain('v.a');
    for (const x of [s, plain]) { if (x === plain) delete DB.marks['TUT/d2.doha#main']; expect(act.tut.choose(x, 'd2.doha', opt)).toBe(true); }
    const v = tutView(s, R, tutScene('d2.doha')!), own = tutView(plain, R, tutScene('d2.doha')!);
    expect(v.gauges).toContainEqual({ who: 'team', key: 'v.a', label: '소문', by: 4, now: 4, max: 100 });
    const trust = (x: TutView) => [x.gauges!.find((g) => g.who === 'T03' && g.key === 'rapport')?.by ?? 0, x.rel?.find((r) => r.who === 'T03')?.r ?? 0];
    expect(trust(v)).toEqual(trust(own).map((n) => n + 2)); // 게이지와 대본 기록의 결과 줄이 같은 값
    expect(read(s, 'T03', 'rapport')! - read(plain, 'T03', 'rapport')!).toBe(2);
    DB.marks['TUT/d2.doha#main'] = { fx: { '': [plus(1)] } };
    expect([act.tut.done(s, 'd2.doha'), act.tut.done(s, 'd2.doha'), read(s, 'team', 'v.a')]).toEqual([true, false, 5]);
  });

  it('프롤로그에 더한 지표도 한 번 들어간다', () => {
    DB.marks['TUT/d1.pro-a#main'] = { fx: { '': [plus(3)] } };
    DB.marks['TUT/d1.pro-b#main'] = { fx: { nerve: [plus(2)] } };
    expect(read(monday(), 'team', 'v.a')).toBe(5);
  });
});

describe('LINK · PULSE · 메일', () => {
  it.each(['T03', 'group'])('%s 방: 한 방에서 여러 번 고르고, 다른 이벤트로 이어 간다', (room) => {
    lay('e.l', { day: 9, spot: 'noon' }, [say('뭐 해요?', 'T03'), ask(['p', '일해.', [plus(3)]], ['q', '쉬어.']), say('저도요.', 'T03'), ask(['p', '그래.', [], 'e.m'])], { kind: 'LINK', room });
    lay('e.m', null, [say('이따 봐요.', 'T03')], { kind: 'LINK', room });
    let s = at(9); ensureChat(s);
    s.minute = 719; deliverEvents(s, R);
    expect(letters(s, 'e.l')).toEqual([]);
    s.minute = 720; deliverEvents(s, R); deliverEvents(s, R);
    expect(letters(s, 'e.l')).toHaveLength(1);
    s.minute = 760;
    s = deserialize(serialize(s));
    const t = letters(s, 'e.l')[0]!;
    expect([t.room, t.status, t.lines.map((l) => l.text), availableReplies(s, t).map((o) => o.label)]).toEqual([room, 'wait', ['뭐 해요?'], ['일해.', '쉬어.']]);
    expect(replyChat(s, t.id, 'p', R)).toBe(true);
    expect([availableReplies(s, t).map((o) => o.label), read(s, 'team', 'v.a')]).toEqual([['그래.'], 3]);
    expect(replyChat(s, t.id, 'p', R)).toBe(true);
    expect([t.status, t.lines.map((l) => l.text), s.story!.runs]).toEqual(['done', ['뭐 해요?', '일해.', '저도요.', '그래.', '이따 봐요.'], {}]);
    expect(t.lines.every((l, i) => !i || l.at >= t.lines[i - 1]!.at)).toBe(true);
    s.day++; deliverEvents(s, R);
    expect(letters(s, 'e.l')).toHaveLength(1);
  });

  it('조건이 있는 답은 맞을 때만 보인다', () => {
    lay('e.l', { day: 9, spot: 'morning' }, [ask(['p', '하나'], ['q', '둘'])], { kind: 'LINK', room: 'T01' });
    (DB.events['e.l']!.cmds[0] as Extract<Cmd, { c: 'ask' }>).opts[1]!.if = { stat: 'v.a', who: 'team', min: 5 };
    const s = at(9); ensureChat(s); deliverEvents(s, R);
    const t = letters(s, 'e.l')[0]!, ids = () => availableReplies(s, t).map((o) => o.id);
    expect(ids()).toEqual(['p']);
    write(s, R, 'team', 'v.a', 5);
    expect(ids()).toEqual(['p', 'q']);
  });

  it('답하지 않고 하루가 지나면 닫히고 다시 오지 않는다', () => {
    lay('e.l', { day: 9, spot: 'morning' }, [say('뭐 해요?'), ask(['p', '일해.'])], { kind: 'LINK', room: 'T01' });
    const s = at(9); ensureChat(s); deliverEvents(s, R);
    s.day = 10; s.minute = 500;
    settleOverdue(s, R, true);
    expect([letters(s, 'e.l')[0]!.status, s.story!.runs, has(s, { ev: 'e.l' })]).toEqual(['done', {}, true]);
    deliverEvents(s, R);
    expect(letters(s, 'e.l')).toHaveLength(1);
  });

  it.each([[9, base], [100, old]] as [number, GameState][])('%i일: 방에 답할 톡이 있으면 며칠이 지나도 답한 뒤에 온다', (day, from) => {
    for (const id of ['e.l', 'e.m']) lay(id, { day, spot: 'morning' }, [say(id), ask(['p', '응.'])], { kind: 'LINK', room: 'T01' });
    const s = at(day, 'morning', from), sync = () => { deliverEvents(s, R); syncContacts(s); }; ensureChat(s); s.chat!.threads = []; if (s.hand) s.hand.cards = []; // POST가 먼저 열리지 않게
    const open = () => ['e.l', 'e.m'].filter((id) => letters(s, id).some((t) => t.status === 'wait' && arrived(s, t)));
    sync();
    expect([open(), s.story!.due]).toEqual([['e.l'], ['e.m']]);
    s.day += 3; sync();
    expect([open(), s.story!.due]).toEqual([['e.l'], ['e.m']]);
    expect(replyChat(s, letters(s, 'e.l')[0]!.id, 'p', R)).toBe(true);
    s.minute += 10; sync();
    expect([open(), s.story!.due]).toEqual([['e.m'], []]);
  });

  // 다른 방의 새 톡은 함께 온다(2026-12-27 사용자 확정). 아직 못 본 톡을 닫지 않는 것은 시각이 뒤인 것으로 본다
  it('아직 안 온 톡은 아직 못 봤으므로 날이 지나도 닫지 않는다', () => {
    for (const [id, room] of [['e.l', 'T01'], ['e.m', 'T02']] as const) lay(id, { day: 9, spot: 'morning' }, [say(id), ask(['p', '응.'])], { kind: 'LINK', room });
    const s = at(9); ensureChat(s); s.chat!.threads = []; deliverEvents(s, R); syncContacts(s);
    expect(['e.l', 'e.m'].map((id) => arrived(s, letters(s, id)[0]!))).toEqual([true, true]);
    letters(s, 'e.m')[0]!.at = 10 * 1440 + 600;
    s.day = 10; settleOverdue(s, R, true);
    expect(['e.l', 'e.m'].map((id) => letters(s, id)[0]!.status)).toEqual(['done', 'wait']);
    s.minute = 600;
    syncContacts(s);
    expect(arrived(s, letters(s, 'e.m')[0]!)).toBe(true);
  });

  it('오래돼 정리된 대화는 끝난 것으로 친다', () => {
    lay('e.l', { day: 9, spot: 'morning' }, [say('뭐 해요?'), ask(['p', '일해.'])], { kind: 'LINK', room: 'T01' });
    const s = at(9); ensureChat(s); deliverEvents(s, R);
    s.chat!.threads = []; s.day = 30; deliverEvents(s, R);
    expect([s.story!.runs, letters(s, 'e.l')]).toEqual([{}, []]);
  });

  it('PULSE 글과 메일이 한 번씩 온다', () => {
    lay('e.p', { day: 9, spot: 'end' }, [say('오늘 연습 끝.'), say('수고했어.', 'T02')], { kind: 'PULSE' });
    lay('e.mail', { day: 9, spot: 'noon' }, [{ c: 'say', who: '', text: '[초대] 라이브' }, { c: 'say', who: '', text: '토요일에 뵐게요.' }], { kind: '메일' });
    const s = at(9, 'morning', old); ensureFeed(s, R);
    const posts = () => s.feed!.posts.filter((p) => p.text === '오늘 연습 끝.'), mails = () => s.inbox.filter((m) => m.text === '[초대] 라이브\n토요일에 뵐게요.');
    deliverEvents(s, R);
    expect([posts().length, mails().length]).toEqual([0, 0]);
    s.phase = 'night';
    deliverEvents(s, R); deliverEvents(s, R);
    expect([posts().length, mails().length]).toEqual([1, 1]);
    expect([has(s, { ev: 'e.p' }), has(s, { ev: 'e.mail' })]).toEqual([true, true]);
  });
});

/** 화면이 하는 일을 그대로: 도착 → 장면 → 급한 일 → 다음 날 */
function play(s: GameState, until: number): string[] {
  const got: string[] = [];
  for (let i = 0; s.day < until; i++) {
    expect(i, `${s.day}일 ${s.phase} ${needsChoice(s, R)}`).toBeLessThan(400);
    deliverEvents(s, R); syncContacts(s);
    const v = now(s), t = s.chat?.threads.find((x) => x.status === 'wait' && x.kind !== 'call' && arrived(s, x) && availableReplies(s, x).length);
    if (t && replyChat(s, t.id, availableReplies(s, t)[0]!.id, R)) continue;
    if (v) { read1(s, v); got.push(`${s.day} ${v.id}`); continue; }
    if (s.day % 7 > 4) { act.weekendRoom.open(s); if (act.weekendRoom.leave(s) === 'stuck') { act.weekendRoom.go(s); act.weekendRoom.answer(s, 0); act.weekendRoom.night(s); } continue; }
    const why = needsChoice(s, R);
    if (why || s.phase === 'running') answerStops(s);
    if (s.phase === 'night') act.week.next(s, s.day); else act.week.run(s);
  }
  return got.filter((x) => x.includes(' e.'));
}

it('첫 주를 실제로 넘기면 평일 · 주말의 칸마다 나온다', () => {
  for (const d of [0, 1, 4]) for (const spot of ['start', 'night'] as const) lay(`e.${d}${spot}`, { day: d, spot });
  for (const d of [1, 3, 5, 6]) lay(`e.${d}am`, { day: d, spot: 'morning' });
  for (const d of [5, 6]) lay(`e.${d}pm`, { day: d, spot: 'night' });
  lay('e.link', { day: 6, spot: 'night' }, [say('주말 잘 보내요.')], { kind: 'LINK', room: 'T01' });
  const s = structuredClone(base);
  openMonday(s); confirm(s);
  expect(play(s, 7)).toEqual(['0 e.0start', '0 e.0night', '1 e.1am', '1 e.1start', '1 e.1night', '3 e.3am', '4 e.4start', '4 e.4night', '5 e.5am', '5 e.5pm', '6 e.6am', '6 e.6pm']);
  expect(has(s, { ev: 'e.link' })).toBe(true);
});

it('새 이벤트가 생기기 전의 저장도 그대로 이어서 읽는다', () => {
  const s = at(9, 'night');
  delete s.story;
  const text = serialize(s);
  now(s); placed(s, 'night'); beatsLeft(s); needsChoice(s, R);
  expect(serialize(s)).toBe(text); // 보기만 해서는 저장이 안 바뀐다
  lay('e.x', { day: 9, spot: 'night' });
  expect(readAll(deserialize(text))).toEqual(['e.x']);
});
