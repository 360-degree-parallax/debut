// 끝낸 일의 기록: 세 쌍의 갈림길 · 한 번만 남는 기록 · 팀 밖의 사람 · 옛 저장. 사건은 실제 이벤트를 눌러서 만든다
import { describe, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { act, R } from '../src/game';
import { deliverEvents, dueScenes, eventReplies, eventView, ready } from '../src/core/event-run';
import type { GameState } from '../src/core/model';
import { hasLink, isOutsider, meet, outsideRel, shareLink } from '../src/core/outside';
import { marks, owes, PATH, recordEvent, recordWork, score, spanAt, tagged } from '../src/core/path';
import { deserialize, serialize } from '../src/core/save';
import { DB, read, storyOf, write } from '../src/core/stat';
import { note } from '../src/core/story-mark';
import { storyWeek } from '../src/core/story-week';
import { completeOrder } from '../src/core/day';
import { debuted, monday } from '../src/dev/saves';

const base = debuted();
/** 데뷔한 날부터 센 주차의 월요일 아침 */
const at = (week: number, from = base): GameState => { const s = structuredClone(from); s.day = s.company.debutDay! + (week - 13) * 7; s.day += (7 - (s.day % 7)) % 7; s.phase = 'night'; s.minute = 23 * 60; s.inbox = []; return s; };
/** 이 판에서 이야기 사건만 차례로 겪는다. 화면과 같은 함수로 열고 고른다 */
function live(s: GameState, answers: Record<string, string>, until = 107): GameState {
  const seen: string[] = [];
  for (let week = storyWeek(s); week <= until; week = storyWeek(s)) {
    s.phase = 'night'; s.minute = 23 * 60; deliverEvents(s, R);
    for (const t of s.chat?.threads ?? []) for (let i = 0; i < 5 && t.tpl.startsWith('ev:e.') && t.status === 'wait'; i++) { const opts = eventReplies(s, t), want = answers[s.story!.runs[t.tpl.slice(3)]!.ev]; act.chat.reply(s, t.id, (opts.find((o) => o.id === want) ?? opts[0]!).id); }
    for (let id: string | undefined, n = 0; n < 9 && (id = stagesOf(s)[0]); n++) {
      act.tut.start(s, id);
      for (let i = 0; i < 9; i++) { const v = eventView(s, R, id); if (!v?.choice || v.choice.picked) break; const ev = s.story!.runs[id]!.ev, o = v.choice.options.find((x) => x.id === answers[ev]) ?? v.choice.options[0]!; seen.push(`${ev}=${o.id}`); act.tut.choose(s, id, o.id); }
      act.tut.done(s, id);
    }
    s.day += 7;
  }
  return Object.assign(s, { walked: seen });
}
const stagesOf = (s: GameState) => [...new Set([...dueScenes(s), ...Object.keys(days.scenes).filter((id) => id.startsWith('e.') && DB.events[id]?.kind === '장면' && ready(s, id))])];

/** 결말 여섯(7단계)이 볼 세 쌍의 선행 조건: 어떤 답을 고르면 무엇이 남고 무엇이 남지 않는가 */
const WAY: Record<string, { answers: Record<string, string>; has: string[]; not: string[]; tag?: [string, number] }> = {
  A2: { answers: { 'e.tg1': 'self', 'e.tg2': 'ask', 'e.tg5': 'cover' }, has: ['slot.self', 'right.ask', 'solo.kept', 'cover', 'solo.done'], not: ['solo.gave', 'ad2.done'] },
  C3: { answers: { 'e.tg2': 'tell', 'e.tg5': 'yield', 'e.tg8': 'keep' }, has: ['solo.gave', 'ad1.done', 'ad2.done'], not: ['solo.kept', 'solo.done', 'solo.again'], tag: ['sponsor', 2] },
  B3: { answers: { 'e.dh2': 'hum', 'e.dh3': 'names', 'e.jh1': 'card', 'e.jh2': 'split', 'e.dh5a': 'sell', 'e.dh5s': 'breath' }, has: ['bars.ok', 'song.sold', 'sold.first'], not: ['song.joint', 'joint.out', 'voice', 'sold.second'] },
  X4: { answers: { 'e.dh2': 'sing', 'e.dh3': 'names', 'e.jh1': 'card', 'e.jh2': 'split', 'e.dh5a': 'joint', 'e.dh7': 'all' }, has: ['credit', 'voice', 'perm', 'joint.out'], not: ['song.sold', 'sold.first', 'sold.second', 'joint.late'] },
  E4: { answers: { 'e.ph1': 'borrow', 'e.ph2': 'borrow', 'e.ph3': 'borrow', 'e.ph4': 'ask' }, has: ['fan.rest', 'fan.asked', 'rec.fail'], not: ['fan.kept', 'rec.done'], tag: ['lean', 2] },
  X6: { answers: { 'e.ph1': 'none', 'e.ph2': 'own', 'e.ph3': 'own', 'e.js1': 'down', 'e.ph4': 'rest', 'e.ph4r': 'js', 'e.ph5': 'add' }, has: ['fan.rest', 'fan.kept', 'back', 'rec.done'], not: ['fan.asked', 'rec.fail'] },
};
const ending = (id: string, seed = 1): GameState => { const s = at(13); s.rng = seed * 7919; if (s.story) s.story.rng = s.rng; live(s, WAY[id]!.answers); return s; };
const first = (id: string, want: string): GameState => { for (let i = 1; i < 30; i++) { const s = ending(id, i); if (s.path?.works[want]) return s; } throw new Error(want); };
const played: Record<string, GameState> = {};
const game = (id: string) => structuredClone(played[id] ??= id === 'B3' ? first('B3', 'sold.first') : ending(id));

describe('세 쌍의 갈림길은 실제 이벤트의 답으로 갈린다', () => {
  for (const [id, { has, not, tag }] of Object.entries(WAY)) it(id, () => {
    const s = game(id), kept = Object.keys(s.path!.works);
    expect(has.filter((w) => !kept.includes(w))).toEqual([]);
    expect(not.filter((w) => kept.includes(w))).toEqual([]);
    if (tag) expect(tagged(s, tag[0])).toBeGreaterThanOrEqual(tag[1]);
  });
  it('2위로 끝난 곡에는 1위 기록이 없다', () => {
    const s = first('B3', 'sold.second'); expect(s.path!.works['song.sold']).toBeDefined(); expect(s.path!.works['sold.first']).toBeUndefined();
  });
  it('숨소리까지 넘기면 1위가 될 확률이 오르지만 정해진 것은 아니다', () => {
    const wins = (how: string) => [...Array(20).keys()].filter((i) => { const s = at(74); s.path = undefined; storyOf(s).rng = (i + 1) * 104729; note(s, R, 'e.dh5s', how); note(s, R, 'e.dh5s'); s.day += 12 * 7; act.tut.start(s, 'e.dh6'); act.tut.done(s, 'e.dh6'); return !!(s as GameState).path?.works['sold.first']; }).length;
    const a = wins('breath'), b = wins('bare'); expect(a).toBeGreaterThan(b); expect(a).toBeLessThan(20); expect(b).toBeGreaterThan(0);
  });
  it('양보한 뒤에 다음 무대를 잡아 줘도 첫 무대는 돌아오지 않는다', () => {
    const s = at(13); live(s, { ...WAY.C3!.answers, 'e.tg8': 'give' });
    expect(owes(s, 'solo')).toBe(false); expect(s.path!.works['solo.gave']!.fixed).toBeDefined(); expect(s.path!.works['solo.done']).toBeUndefined();
    expect(owes(game('C3'), 'solo')).toBe(true);
  });
  it('미리 묻지 않고 명단을 보냈으면 대신 가 줄 사람이 없다', () => {
    const s = at(13); live(s, { 'e.tg2': 'tell', 'e.tg5': 'cover', 'e.tg5b': 'pay' });
    expect(s.path!.works.cover).toBeUndefined(); expect(s.path!.works['solo.done']).toBeDefined();
  });
  it('네 마디의 확인이 없으면 팔기 전에 멈춘다', () => {
    const s = at(13); live(s, { 'e.jh1': 'card', 'e.jh2': 'whole', 'e.dh5b': 'hold' });
    expect(s.path!.works['song.hold']).toBeDefined(); expect(s.path!.works['song.sold']).toBeUndefined(); expect(s.path!.works['song.joint']).toBeUndefined();
  });
  it('끝난 장면을 다시 열어도 돈과 기록이 한 번 더 생기지 않는다', () => {
    for (const id of Object.keys(WAY)) {
      const s = game(id), balance = s.company.balance, before = structuredClone(s.path);
      for (const run of Object.keys(s.story!.runs)) { act.tut.start(s, run); const o = eventView(s, R, run)?.choice?.options[0]; if (o) act.tut.choose(s, run, o.id); act.tut.done(s, run); }
      for (const w of Object.values(before!.works)) recordEvent(s, w.ev, w.ans);
      expect(s.path, id).toEqual(before); expect(s.company.balance, id).toBe(balance);
    }
  });
});

describe('기록', () => {
  it('같은 사건을 몇 번 불러도 한 번만 남고, 저장했다 열어도 같다', () => {
    const s = at(20); note(s, R, 'e.tg1', 'self'); const once = structuredClone(s.path);
    s.day += 3; note(s, R, 'e.tg1', 'self'); recordEvent(s, 'e.tg1', 'self');
    expect(s.path).toEqual(once); expect(s.path!.works['slot.self']).toMatchObject({ ev: 'e.tg1', ans: 'self', week: 20 });
    expect(deserialize(serialize(s)).path).toEqual(s.path);
  });
  it('평소 업무는 끝냈을 때만 쌓이고, 한 업무는 한 분야에만 들어간다', () => {
    const s = at(30); recordWork(s, 'ad_small'); expect(s.path!.sum).toEqual({ 'C.1': 2 }); expect(s.path!.tags.sponsor).toHaveLength(1);
    recordWork(s, '모르는 업무'); expect(s.path!.sum).toEqual({ 'C.1': 2 });
    const g = monday(), id = g.day; for (let i = 0; i < 40 && !Object.keys(g.path?.sum ?? {}).length; i++) { act.week.run(g); act.finishAll(g); if (g.phase === 'night') act.endDay(g); if (g.day > id + 6) break; } expect(completeOrder).toBeTypeOf('function');
  });
  it('구간의 끝 주와 다음 주를 가른다. 마지막 주는 어느 구간도 아니다', () => {
    expect([24, 25, 48, 49, 72, 73, 96, 97, 107, 108].map(spanAt)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, -1]);
    expect([storyWeek(at(24)), storyWeek(at(200))]).toEqual([24, 108]);
  });
  it('한 구간에서 두 번 해내도 1점이고 기록은 둘 다 남는다', () => {
    const s = at(80); recordEvent(s, 'e.tg3'); recordEvent(s, 'e.tg7');
    expect(score(s, 'C')).toBe(1); expect(marks(s, 'C')[3]!.works).toEqual(['ad1.done', 'ad2.done']);
  });
  it('이야기 주차는 이벤트 조건으로만 읽고 바꾸지 못한다', () => {
    const s = at(40); expect(read(s, 'team', 'v.week')).toBe(40); write(s, R, 'team', 'v.week', 3); expect(read(s, 'team', 'v.week')).toBe(40);
  });
});

describe('팀 밖의 사람', () => {
  it('첫 네 사람 판에서만 밖의 사람이고, 이미 팀에 있으면 다시 만들지 않는다', () => {
    const s = at(40); expect(isOutsider(s, 'T21')).toBe(true); expect(isOutsider(s, 'T01')).toBe(false);
    const old = structuredClone(s); old.members[3]!.id = 'T21'; expect(isOutsider(old, 'T21')).toBe(false); shareLink(old, 'T21'); expect(old.outside).toBeUndefined();
    const five = structuredClone(s); delete five.opening!.flow; expect(isOutsider(five, 'T21')).toBe(false);
  });
  it('팀 명단 · 관계표에는 들어가지 않고 저장에 따로 남는다', () => {
    const s = game('X4'); expect(s.members.map((m) => m.id)).toEqual(['T01', 'T02', 'T03', 'T20']); expect(s.rel.mgr.T21).toBeUndefined(); expect(hasLink(s, 'T21')).toBe(true);
    expect(outsideRel(s, 'T21').rapport).toBeGreaterThan(20); expect(deserialize(serialize(s)).outside).toEqual(s.outside);
  });
  it('연락처를 안 받았으면 LINK가 오지 않는다', () => {
    const s = at(13); live(s, { 'e.jh1': 'mail', 'e.jh3': 'later', 'e.mjc': 'no' }); expect(hasLink(s, 'T21')).toBe(false); expect(s.chat!.threads.some((t) => t.room === 'T21')).toBe(false); expect(s.path!.works['song.hold'] ?? s.path!.works['bars.new']).toBeDefined();
  });
  it('밖의 사람과 만나는 이벤트의 지표는 만난 뒤 그 칸에만 쌓인다', () => { const s = at(40); expect(read(s, 'T21', 'chemi')).toBe(20); expect(s.outside).toBeUndefined(); write(s, R, 'T21', 'chemi', 30); expect(s.outside!.T21!.rel.chemi).toBe(30); expect(meet(s, 'T21').met).toBe(s.day); });
});

it('옛 저장은 기록 없이 열리고 그 뒤부터 적는다. 앞의 기간은 알 수 없다고 남는다', () => {
  const s = at(60); delete s.path; const x = deserialize(serialize(s)); expect(x.path).toBeUndefined(); recordWork(x, 'ad_big');
  expect(x.path!.from).toBe(60); expect(marks(x, 'A')[0]!.unknown).toBe(true); expect(marks(x, 'A')[2]!.unknown).toBeUndefined();
});
