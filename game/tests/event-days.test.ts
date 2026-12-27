// 이야기 자리표(data/event-days.json): 지금 자료가 온전한지, 표만 고쳐도 게임의 순서가 따라오는지 본다.
import { afterEach, expect, it } from 'vitest';
import days from '../data/event-days.json';
import copy from '../data/event-copy.json';
import db from '../data/event-db.json';
import { monday, R } from './week1';
import { beatsLeft, beatStep, beatView, tutPick, tutScene, tutView } from '../src/core/tutscene';
import { placed, WEEK1_FLAG, type Place } from '../src/core/weekly-prologue';
import type { GameState } from '../src/core/model';

const table = days.scenes as Record<string, Place>, was = structuredClone(table);
const reset = (next: Record<string, Place>) => { for (const k of Object.keys(table)) delete table[k]; Object.assign(table, structuredClone(next)); };
afterEach(() => reset(was));
const at = (s: GameState, day: number, phase: 'morning' | 'night') => { s.day = day; s.phase = phase; s.incidents = []; s.queue = []; return s; };
const old = () => { const s = monday(); delete s.opening!.t4!.flags![WEEK1_FLAG]; return s; };

it('지금 자리표: 줄마다 아는 칸 · 있는 장면 · 맞는 날과 시각', () => {
  for (const [id, p] of Object.entries(table)) {
    if (id.startsWith('e.')) expect(Object.keys(db.events), id).toContain(id);
    else { expect(tutScene(id)?.lines, id).toBeDefined(); expect(p.day, id).toBeTypeOf('number'); }
    expect(['morning', 'start', 'noon', 'end', 'night', 'side'], id).toContain(p.spot);
    if (p.day !== undefined) expect(Number.isInteger(p.day) && p.day >= 0 && (p.until ?? p.day) >= p.day, id).toBe(true);
    if (p.title) expect(p.time, id).toMatch(/^\d\d:\d\d$/);
  }
  for (const id of [...Object.keys(copy.lead), ...Object.keys(copy.edits)]) expect(Object.keys(table), id).toContain(id);
});

it('장면을 다른 날 · 칸으로 옮기면 그대로 따라가고 제목의 주차와 시각도 맞는다', () => {
  table['w02.lyrics'] = { day: 30, spot: 'end', time: '18:30', title: '옮긴 제목' };
  const s = monday();
  expect(beatView(at(s, 9, 'night'), R, 'noon')).toBeNull();
  expect(beatView(at(s, 30, 'night'), R, 'end')).toMatchObject({ id: 'w02.lyrics', chapter: 'WEEK 05 · 옮긴 제목', time: '18:30', slot: 'night' });
  expect(beatsLeft(s)).toBe(true);
  expect(beatStep(s)).toBe(0);
});

it('같은 칸은 파일 순서, order가 있으면 그 자리에 낀다', () => {
  const s = at(monday(), 0, 'night'), noon = ['d1.first-practice', 'd1.name', 'd1.named'], nth = (id: string) => (Object.keys(table).indexOf(id) + 1) * 10;
  expect(placed(s, 'noon')).toEqual(noon);
  table['b.ticket'] = { ...was['b.ticket']!, day: 0 };
  expect(placed(s, 'noon')).toEqual([...noon, 'b.ticket']);
  table['b.ticket']!.order = nth('d1.name') + 5;
  expect(placed(s, 'noon')).toEqual(['d1.first-practice', 'd1.name', 'b.ticket', 'd1.named']);
  table['b.ticket']!.order = 0;
  expect(placed(s, 'noon')).toEqual(['b.ticket', ...noon]);
});

it('until까지 날마다 나올 수 있고, send는 화면에 뜨지 않는다', () => {
  const s = monday();
  table['w04.side-radio'] = { day: 28, until: 30, spot: 'side' };
  for (const d of [27, 28, 30, 31]) expect(placed(at(s, d, 'night'), 'side').includes('w04.side-radio'), String(d)).toBe(d > 27 && d < 31);
  table['w04.side-radio'].send = true;
  expect(placed(at(s, 28, 'night'), 'side')).not.toContain('w04.side-radio');
});

it('툴의 맵 자리만 있는 줄(날 없음)이나 새 이벤트가 있어도 본편 순서는 그대로', () => {
  const all = (s: GameState) => Array.from({ length: 64 }, (_, d) => (['morning', 'start', 'noon', 'end', 'night', 'side'] as const).map((k) => placed(at(s, d, 'night'), k)));
  const a = monday(), b = old(), before = [all(a), all(b)];
  Object.assign(table, { 'e.k3x9b': { map: 'm.p2', lane: '첫째 주', order: 1, spot: 'night' }, 'w9.none': { spot: 'noon' } });
  for (const p of Object.values(table)) Object.assign(p, { map: '본편', lane: '1주', sub: '월' });
  expect([all(a), all(b)]).toEqual(before);
});

it('옛 순서로 시작한 저장: 첫 주에는 없고 2주차 월요일 아침에 원고 제목으로 읽는다', () => {
  const s = old();
  s.opening!.t4!.flags!['s:d1.first-practice'] = '1';
  for (let d = 0; d < 7; d++) for (const phase of ['morning', 'night'] as const) expect(tutPick(at(s, d, phase), R, phase), `${d} ${phase}`).toBeNull();
  expect(placed(at(s, 7, 'morning'), 'morning')).toEqual(['d1.leave', 'd1.dm', 'd1.group', 'd2.morning', 'd2.office']);
  expect(tutPick(s, R, 'morning')).toMatchObject({ id: 'd1.leave', chapter: 'WEEK 02 · 인수인계' });
  expect(tutView(s, R, tutScene('d2.office')!)).toMatchObject({ chapter: 'WEEK 02 · 사무실' });
});
