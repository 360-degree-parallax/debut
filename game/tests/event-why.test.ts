// 왜 나왔고 왜 안 나왔는가(core/event-why.ts)와 테스트 플레이의 발생 기록(dev/event-log.ts).
import { afterAll, beforeEach, expect, it } from 'vitest';
import days from '../data/event-days.json';
import { act, R } from '../src/game';
import { ensureChat } from '../src/core/chat';
import { deliverEvents, eventStart, type Place } from '../src/core/event-run';
import { why, whys } from '../src/core/event-why';
import type { GameState } from '../src/core/model';
import { serialize } from '../src/core/save';
import { DB, write, type Cmd, type EventDef } from '../src/core/stat';
import { tutPick } from '../src/core/tutscene';
import { slotNow } from '../src/core/weekly-prologue';
import { lateText, record, type Log } from '../src/dev/event-log';
import { monday } from './week1';

const table = days.scenes as Record<string, Place>, was = structuredClone(DB), wasTable = structuredClone(table);
const put = (to: object, from: object) => { for (const k of Object.keys(to)) delete (to as Record<string, unknown>)[k]; Object.assign(to, structuredClone(from)); };
const reset = () => { for (const k of ['stats', 'events', 'marks', 'lines'] as const) put(DB[k], was[k]); put(table, wasTable); };
beforeEach(() => { reset(); put(DB.events, {}); DB.stats['v.a'] = { name: '소문', who: 'team', type: 'num', init: 0, min: 0, max: 100 }; });
afterAll(reset);

const say: Cmd = { c: 'say', who: 'T01', text: '안녕하세요.' }, ask: Cmd = { c: 'ask', opts: [{ id: 'p', label: '응' }] };
const lay = (id: string, place: Place | null, x: Partial<EventDef> = {}) => {
  DB.events[id] = { title: '제목 ' + id, kind: '장면', who: ['T01'], cmds: [say], ...x };
  if (place) table[id] = place;
};
const base = monday();
/** 본편을 모두 읽은 저장의 그날 그때 */
const at = (day: number, phase: 'morning' | 'night' = 'morning', minute?: number): GameState => {
  const s = structuredClone(base);
  s.day = day; s.phase = phase; s.minute = minute ?? (phase === 'night' ? 1200 : 480); s.incidents = []; s.queue = [];
  for (const id of Object.keys(wasTable)) (s.opening!.t4!.flags ??= {})['s:' + id] = '1';
  return s;
};
const of = (s: GameState, id: string) => why(s, R, id);
const text = (s: GameState, id: string) => of(s, id).reasons.join(' / ');

it('예정: 아직 그날이 아니거나 시각 전이면 까닭과 날을 말하고, 때가 되면 까닭이 없다', () => {
  lay('e.a', { day: 9, spot: 'end', time: '14:30', send: true }, { kind: 'PULSE' });
  expect(of(at(8), 'e.a')).toMatchObject({ state: '예정', day: 9, reasons: ['아직 그날이 아니에요(2주차 수요일)'] });
  expect(text(at(9), 'e.a')).toContain('14:30이 되어야 가요');
  lay('e.b', { day: 9, spot: 'night' });
  expect(text(at(9), 'e.b')).toBe('밤에 나와요');
  expect(of(at(9, 'night'), 'e.b')).toMatchObject({ state: '예정', reasons: [] });
});

it('조건 미충족: 멤버 · 지표의 이름과 지금 값을 말한다', () => {
  const s = at(8);
  write(s, R, 'T01', 'rapport', 41);
  lay('e.seen', null);
  lay('e.a', { day: 8, spot: 'morning' }, { cond: { all: [{ who: 'T01', stat: 'rapport', min: 60 }, { ev: 'e.seen' }, { who: 'team', stat: 'v.a', min: 3 }] } });
  const got = of(s, 'e.a');
  expect(got.state).toBe('조건 미충족');
  expect(got.reasons).toEqual(['표승재의 신뢰도 값이 60 이상이어야 해요 (지금 41)', '「제목 e.seen」를 먼저 봐야 해요', '팀의 소문 값이 3 이상이어야 해요 (지금 0)']);
  expect(of(s, 'e.seen')).toMatchObject({ state: '조건 미충족', reasons: ['앞 이벤트에서 이어져야 나와요'] });
});

it('대기: 답하지 않은 말 · 같은 멤버의 다른 장면 · 닫힌 기능', () => {
  lay('e.a', { day: 8, spot: 'night', send: true }, { kind: 'LINK', cmds: [say, ask] });
  lay('e.b', { day: 8, spot: 'night', send: true }, { kind: 'LINK' });
  const s = at(8, 'night');
  expect(of(s, 'e.a')).toMatchObject({ state: '예정', reasons: [] });
  expect(of(s, 'e.b')).toMatchObject({ state: '대기' });
  expect(text(s, 'e.b')).toContain('「제목 e.a」가 먼저 가요');
  deliverEvents(s, R);
  expect(of(s, 'e.a').state).toBe('진행 중');
  expect(text(s, 'e.b')).toContain('방에 답하지 않은 말이 있어요');
  lay('e.c', { day: 8, spot: 'morning' });
  lay('e.d', { day: 8, until: 10, spot: 'morning' });
  const t = at(8);
  expect(of(t, 'e.d')).toMatchObject({ state: '대기', reasons: ['같은 시간대(아침)에 표승재의 다른 장면 「제목 e.c」가 먼저예요'] });
  t.incidents = [{ uid: 'x', id: 'sick', status: 'open', blocking: true } as never];
  expect(of(t, 'e.c')).toMatchObject({ state: '대기', reasons: ['급한 일을 먼저 처리해야 해요'] });
});

it('진행 중 → 완료, 만료, 취소', () => {
  lay('e.a', { day: 8, spot: 'morning' }, { cmds: [say, ask] });
  const s = at(8);
  act.tut.start(s, 'e.a');
  expect(of(s, 'e.a').state).toBe('진행 중');
  act.tut.choose(s, 'e.a', 'p'); act.tut.done(s, 'e.a');
  expect(of(s, 'e.a')).toMatchObject({ state: '완료', day: 8 });
  lay('e.b', { day: 8, spot: 'morning' });
  expect(of(at(8, 'night'), 'e.b')).toMatchObject({ state: '만료', day: 8 });
  lay('e.c', { day: 8, spot: 'night', send: true }, { kind: '메일' });
  expect(of(at(9), 'e.c').state).toBe('예정'); // 다음 날까지 간다
  expect(of(at(10), 'e.c').state).toBe('만료');
  const t = at(8);
  t.members = t.members.filter((m) => m.id !== 'T01');
  expect(of(t, 'e.b')).toMatchObject({ state: '취소' });
  expect(of(at(8), 'e.none').state).toBe('취소');
});

it('「막는 것 없는 예정」은 실제로 나오고 나머지는 안 나온다. 물어봐도 저장은 그대로다', () => {
  lay('e.scene', { day: 9, spot: 'morning' });
  lay('e.night', { day: 9, spot: 'night' });
  lay('e.late', { day: 8, until: 11, spot: 'noon' });
  lay('e.any', null); table['e.any'] = { spot: 'morning' };
  lay('e.cond', { day: 10, spot: 'morning' }, { cond: { who: 'team', stat: 'v.a', min: 5 } });
  lay('e.ask', { day: 9, spot: 'end', time: '14:30', send: true }, { kind: 'LINK', cmds: [say, ask] });
  lay('e.ask2', { day: 9, until: 10, spot: 'end', send: true }, { kind: 'LINK' });
  lay('e.other', { day: 9, spot: 'night', send: true }, { kind: 'LINK', who: ['T02'], room: 'T02' });
  lay('e.post', { day: 8, spot: 'noon', send: true }, { kind: 'PULSE' });
  lay('e.mail', { day: 10, spot: 'morning', send: true }, { kind: '메일' });
  lay('e.gone', { day: 9, spot: 'morning', send: true }, { kind: 'LINK', who: ['T99'] });
  lay('e.chain', null);
  const ids = Object.keys(DB.events);
  let shown = 0;
  for (let day = 7; day <= 13; day++) for (const [phase, minute] of [['morning', 480], ['morning', 900], ['night', 1200]] as const) {
    for (const busy of [false, true]) {
      const s = at(day, phase, minute);
      ensureChat(s);
      if (busy) eventStart(s, R, 'e.ask'), deliverEvents(s, R);
      const before = serialize(s), got = whys(s, R, ids);
      expect(serialize(s)).toBe(before);
      const sent = structuredClone(s);
      deliverEvents(sent, R);
      const pick = tutPick(s, R, slotNow(s))?.id;
      for (const id of ids) {
        const w = got.get(id)!, now = w.state === '예정' && !w.reasons.length, label = `${day}일 ${phase} ${minute} ${busy} ${id} ${w.state} ${w.reasons}`;
        const came = DB.events[id]!.kind === '장면' ? pick === id
          : !s.story?.runs[id] && s.story?.seen[id] === undefined && (!!sent.story?.runs[id] || sent.story?.seen[id] !== undefined);
        // 읽던 장면(진행 중)은 pick이어도 된다
        if (w.state !== '진행 중') expect(came, label).toBe(now);
        shown += +came;
      }
    }
  }
  expect(shown).toBeGreaterThan(20);
});

it('방이 닫힌 채 날이 지나면 LINK는 가지 않는다. 막혔을 때와 지난 뒤에 까닭이 보인다', () => {
  lay('e.l', { day: 8, until: 9, spot: 'morning', send: true }, { kind: 'LINK' });
  const s = at(8), log: Log = { rows: new Map() };
  ensureChat(s).closed.T01 = 8;
  expect(of(s, 'e.l')).toMatchObject({ state: '대기', reasons: ['닫힌 LINK 방이에요', '2주차 수요일까지 안 풀리면 가지 않고 사라져요'] });
  record(log, s);
  s.day = 10; deliverEvents(s, R); record(log, s);
  expect(of(s, 'e.l').reasons).toContain('닫힌 LINK 방이에요. 막힌 것은 보내지 않고 날이 지나가요');
  expect(log.rows.get('e.l')!.blocked![0]).toBe('닫힌 LINK 방이에요');
  delete s.chat!.closed.T01; deliverEvents(s, R);
  expect([s.story?.seen['e.l'], s.story?.due ?? []]).toEqual([undefined, []]);
  expect(of(s, 'e.l')).toMatchObject({ state: '만료', reasons: ['2주차 수요일까지였는데 지났어요', 'LINK가 안 열렸거나 방이 닫힌 동안에는 보내지 않고 날이 지나가요'] });
});

it('발생 기록: 조건이 처음 맞은 때 · 나온 때 · 다 본 때 · 예정과의 차이', () => {
  lay('e.a', { day: 8, spot: 'end', time: '14:30', send: true }, { kind: 'LINK', cmds: [say, ask], cond: { who: 'team', stat: 'v.a', min: 1 } });
  const log: Log = { rows: new Map() }, s = at(8);
  record(log, s);
  expect(log.rows.get('e.a')!.met).toBeUndefined();
  write(s, R, 'team', 'v.a', 2); s.minute = 600;
  record(log, s);
  expect(log.rows.get('e.a')!.met).toEqual({ day: 8, minute: 600 });
  s.minute = 900; deliverEvents(s, R); record(log, s);
  const row = log.rows.get('e.a')!;
  expect([row.why.state, row.shown, lateText('e.a', row.shown)]).toEqual(['진행 중', { day: 8, minute: 900 }, '30분 늦게']);
  expect(s.story).not.toHaveProperty('log');
});
