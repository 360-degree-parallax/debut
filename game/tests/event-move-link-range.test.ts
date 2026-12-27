// LINK 쪽(move/link.mjs)의 옮길 수 있는 범위: 첫날 · 끝날에는 나오고 밖은 저장 검사가 막는다.
import { afterEach, describe, expect, it } from 'vitest';
import { DB } from '../src/core/stat';
// @ts-ignore 툴 모듈에는 타입이 없다
import { check } from '../tools/event-tool/check-db.mjs';
// @ts-ignore
import { RANGE } from '../tools/event-tool/move/range.mjs';
// @ts-ignore
import { MOVE } from '../tools/event-tool/move/index.mjs';
import { edges } from './move/link';

type Range = { from: number; to: number; days?: number[] };
const all: string[] = edges.flatMap((e) => e.ids);
const move = (ids: string[], day: number | null) => { for (const id of ids) if (day === null) delete DB.marks[id + '#main']; else DB.marks[id + '#main'] = { at: { day } }; };
afterEach(() => move(all, null));
const blocked = (id: string, day: number) => check({ marks: { [id + '#main']: { at: { day } } } }, {}, undefined, MOVE, RANGE).length > 0;

describe.each(edges.map((e) => [e.ids.join(' '), e] as const))('%s', (_, { ids, draw }) => {
  const ranges = ids.map((id) => (RANGE as Record<string, Range>)[id]!);
  const from = Math.max(...ranges.map((r) => r.from)), to = Math.min(...ranges.map((r) => r.to));
  const ok = (d: number) => ranges.every((r) => !r.days || r.days.includes(d % 7));
  let first = from, last = to;
  while (!ok(first)) first++;
  while (!ok(last)) last--;
  it.each([first, last])('%i일에 나온다', (day) => {
    move(ids, day);
    const got = draw(day)();
    expect(ids.filter((id) => !got.includes(id))).toEqual([]);
  }, 60000);
  it('밖은 저장 검사가 막는다', () => {
    for (const id of ids) {
      if (from > 0) expect(blocked(id, from - 1)).toBe(true);
      expect(blocked(id, to + 1)).toBe(true);
    }
  });
});
