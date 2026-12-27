// 타임라인의 막힘: app/blocks.mjs(지금 것 − 원래 있던 것)와 저장 검사(check-db.mjs)가 같은 함수를 쓴다
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ list: [] as any[], rev: 0, base: { days: {} as any, events: {}, marks: {} }, db: { days: {} as any } }));
vi.mock('../tools/event-tool/app/data.mjs', () => ({ BASE: h.base, NAME: { T01: '표승재', T02: '진태건' }, sceneOf: (id: string) => (id.startsWith('TUT/') ? id.slice(4) : '') }));
vi.mock('../tools/event-tool/app/state.mjs', () => ({ DB: h.db }));
vi.mock('../tools/event-tool/app/model.mjs', () => ({ get REV() { return h.rev; } }));
vi.mock('../tools/event-tool/app/entries.mjs', () => ({ entries: () => h.list }));
vi.mock('../tools/event-tool/app/seat.mjs', () => ({ lockText: () => '' }));
// @ts-ignore 툴 모듈
import { blockProblems, blocks } from '../tools/event-tool/app/blocks.mjs';
// @ts-ignore 툴 모듈
import { fromText, timing, written } from '../tools/event-tool/app/time.mjs';
// @ts-ignore 툴과 함께 쓰는 규칙
import { check } from '../tools/event-tool/check-db.mjs';

const row = (day: number, spot: string, time: string) => ({ day, spot, time, order: 10 });
const link = (more = {}) => ({ title: '연락', kind: 'LINK', room: 'T02', who: [], cmds: [], ...more });
const scene = (more = {}) => ({ title: '장면', kind: '장면', who: ['T01'], cmds: [], ...more });
/** 새 이벤트(own) 또는 있던 장면 하나를 entries 꼴로 */
const entry = (id: string, v: any, r: any, type = 'free') => {
  const view = { own: !id.startsWith('TUT/'), ...v, id };
  h.db.days[view.own ? id : id.slice(4)] = r;
  return { v: view, t: timing(view, r), place: { type } };
};
const put = (...list: any[]) => { h.list = list; h.rev++; };
beforeEach(() => { h.base.days = {}; h.db.days = {}; put(); });

describe('blocks', () => {
  it('같은 방 같은 시각 LINK는 막고, 다른 시각 · 다른 방은 됨', () => {
    put(entry('e.a', link(), row(8, 'morning', '08:30')), entry('e.b', link(), row(8, 'morning', '08:30')), entry('e.c', link(), row(8, 'morning', '08:50')), entry('e.d', link({ room: 'T01' }), row(8, 'morning', '08:30')));
    expect(blocks().fresh.map((b: any) => [b.kind, b.ids])).toEqual([['room', ['e.a', 'e.b']]]);
    expect(blockProblems()).toEqual([{ where: 'e.b', text: '2주 화: 진태건 방 08:30에 LINK가 둘이에요. 타임라인에서 옮겨 주세요.' }]);
  });
  it('같은 때 같은 멤버 장면, 앞 이벤트보다 먼저', () => {
    put(entry('e.a', scene(), row(9, 'start', '10:00')), entry('e.b', scene(), row(9, 'start', '10:30')),
      entry('e.c', link(), row(10, 'end', '18:00')), entry('e.d', link({ room: 'T01', cond: { from: { ev: 'e.c' } } }), row(10, 'noon', '12:00')));
    expect(blocks().fresh.map((b: any) => b.kind).sort()).toEqual(['member', 'order']);
  });
  it('갈림 · 종속형 · 기간은 부딪침이 아님', () => {
    const from = (ans: string) => ({ from: { ev: 'e.p', ans } });
    put(entry('e.a', scene({ cond: from('a') }), row(9, 'start', '10:00')), entry('e.b', scene({ cond: from('b') }), row(9, 'start', '10:00')),
      entry('e.c', scene(), row(9, 'start', '10:00'), 'chain'), entry('e.d', scene(), { ...row(9, 'start', '10:00'), until: 12 }));
    expect(blocks().fresh).toEqual([]);
  });
  it('원래 있던 겹침은 보이기만 하고, 옮겨 새로 생긴 것만 막음', () => {
    const at = row(8, 'start', '10:00'), seats = () => put(entry('TUT/a', scene(), h.base.days.a), entry('TUT/b', scene(), h.base.days.b));
    h.base.days = { a: at, b: { ...at } };
    seats();
    expect([blocks().now.length, blocks().now[0].old, blocks().fresh.length]).toEqual([1, true, 0]);
    put(entry('TUT/a', scene(), row(9, 'start', '10:00')), entry('TUT/b', scene(), row(9, 'start', '10:00')));
    expect(blocks().fresh).toHaveLength(1);
  });
});

describe('check-db의 막힘', () => {
  const db = (events: any) => ({ stats: {}, maps: {}, events, start: {}, marks: {}, lines: {} });
  const found = (events: any, days: any) => check(db(events), days).filter((x: any) => x.text.includes('타임라인에서')).map((x: any) => x.text);
  it('새 이벤트가 낀 것은 툴과 같은 글로 실패', () => {
    const r = row(8, 'morning', '08:30');
    expect(found({ 'e.a': link(), 'e.b': link() }, { 'e.a': r, 'e.b': r })).toEqual(['2주 화: 진태건 방 08:30에 LINK가 둘이에요. 타임라인에서 옮겨 주세요.']);
    expect(found({ 'e.d': link({ cond: { ev: 'TUT/a' } }) }, { a: row(10, 'end', '17:00'), 'e.d': row(10, 'noon', '12:00') })).toHaveLength(1);
  });
  it('있던 장면끼리의 겹침은 실패가 아님', () => {
    expect(found({}, { 'd1.name': row(0, 'noon', '13:00'), 'd1.named': row(0, 'noon', '13:00') })).toEqual([]);
  });
});

it('원고 글 수와 앞 이벤트 글', () => {
  expect(written([{ list: [{ c: 'ask', opts: [{ label: '네', list: [{ c: 'say', text: '응' }] }, { label: '', list: [] }] }] }])).toBe(2);
  expect(fromText('합동 영상', '「이번 주 목표로 고르기」을 고르면')).toBe('「합동 영상」에서 ‘이번 주 목표로 고르기’를 고르면');
  expect(fromText('연락', '「좋아요」을 고르면')).toBe('「연락」에서 ‘좋아요’를 고르면');
  expect(fromText('연락', '「미안」를 고르면')).toBe('「연락」에서 ‘미안’을 고르면');
});
