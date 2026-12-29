// DEC-249 사진 벽: 배치 계산(순수)과 벽에 올리는 것. 못 본 장면은 만들지 않는다.
import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/setup';
import { RULES, TEST_FIXTURE } from '../src/core/config';
import { markSeen } from '../src/core/replay';
import { TS } from '../src/core/tutscene';
import { layoutWall, wallArt, naturalWidth, spreadImages, homeWeek, WALL_H, WIDE_COL } from '../src/ui/road-wall-view';
import { wallTiles, weekLeftovers, leftoversFor } from '../src/ui/road-wall-items';

const state = (seen: [string, number][]) => {
  const s = newGame(1, ['T01', 'T02', 'T03', 'T20'], RULES, TEST_FIXTURE);
  for (const [id, day] of seen) { s.day = day; markSeen(s, id); }
  return s;
};
const wide = { image: 'art/story/w12.webp' }, square = { image: 'art/link-live/T01.webp' }, small = { image: 'art/story/pair-01-02.webp' };

describe('사진 벽 배치', () => {
  it('셋 이하면 칸마다 큰 단 하나', () => {
    for (const n of [1, 2, 3]) {
      const cols = layoutWall(Array.from({ length: n }, () => square));
      expect(cols).toHaveLength(n);
      expect(cols.every((c) => c.cells.length === 1 && c.cells[0]!.h === WALL_H)).toBe(true);
    }
    expect(layoutWall([])).toEqual([]);
  });
  it('두 장씩 쌓고 높이를 바꿔 가며, 순서와 폭 · 확대 한도를 지킴', () => {
    const items = [square, square, square, wide, small, square, square, square, square];
    const cols = layoutWall(items);
    expect(cols.flatMap((c) => c.cells.map((x) => x.i))).toEqual(items.map((_, i) => i));
    for (const c of cols) {
      expect(c.cells.reduce((a, x) => a + x.h, 0) + (c.cells.length - 1) * 0).toBeLessThanOrEqual(WALL_H);
      expect(c.w).toBeGreaterThanOrEqual(188);
      expect(c.w).toBeLessThanOrEqual(WIDE_COL);
      for (const x of c.cells) expect(c.w).toBeLessThanOrEqual(naturalWidth(items[x.i]!.image) * 1.3);
    }
    expect(cols[0]!.cells[0]!.h).not.toBe(cols[1]!.cells[0]!.h);
    // 가로 원화는 넓은 단의 낮은 칸
    expect(cols[1]!.w).toBe(WIDE_COL);
    expect(cols[1]!.cells[1]!.h).toBeLessThan(cols[1]!.cells[0]!.h);
  });
  it('옆 칸과 같은 그림은 다른 후보로', () => {
    const out = spreadImages([{ image: 'a' }, { image: 'b' }, { image: 'a', others: ['a', 'c'] }]);
    expect(out.map((x) => x.image)).toEqual(['a', 'b', 'c']);
  });
  it('같은 넷의 2:1 · 네모 그림은 같은 그림으로 보고, 후보가 없으면 그림 대신 옆 칸과 다른 밑그림', () => {
    const four = 'art/stand/four-practice.webp', sq = 'art/stand/sq-practice.webp';
    const out = spreadImages([{ image: four }, { image: sq, others: [sq, four] }, { cover: 'p' }], ['p', 'q']);
    expect(out[0]!.image).toBe(four);
    expect(out[1]).toMatchObject({ image: undefined, cover: 'q' });
    expect(wallArt(four, 1)).toBe(four);
    expect(wallArt(four, 3)).toBe(sq);
    expect(wallArt(four, 9)).toBe(four);
  });
  it('사진이 없는 주의 것은 가장 가까운 앞 주로', () => {
    const spans = [{ from: 2, to: 2 }, { from: 5, to: 6 }];
    expect([1, 2, 4, 6, 9].map((w) => homeWeek(w, spans))).toEqual([2, 2, 2, 6, 6]);
    expect(homeWeek(3, [])).toBeNull();
  });
});

describe('사진 벽에 올리는 것', () => {
  it('본 장면만 올림', () => {
    const s = state([['d1.door', 0], ['d1.call', 1], ['d5.fan', 30]]);
    const ids = wallTiles(s).flatMap((t) => (t.kind === 'scene' ? t.group.scenes.map((c) => c.id) : []));
    expect(ids.sort()).toEqual(['d1.call', 'd1.door', 'd5.fan']);
    const json = JSON.stringify(wallTiles(s));
    for (const sc of TS.scenes) if (!ids.includes(sc.id)) expect(json).not.toContain('"' + sc.id + '"');
  });
  it('주말에 남은 것은 다음 주부터 제목 · 한 줄 칸(DEC-273)', () => {
    const s = state([]);
    s.weekendStories = { 'out-0': { day: 12, choice: 1 } };
    s.day = 14;
    const keep = wallTiles(s).find((t) => t.kind === 'keep');
    expect(keep).toMatchObject({ key: 'keep:out-0', day: 12 });
    expect(keep?.title).toBeTruthy();
    expect(keep?.kind === 'keep' && keep.line).toBeTruthy();
  });
  it('보고 · 결산은 그 주의 칸, 기록은 그 주 사진에 한 번씩 붙음', () => {
    const s = state([['d1.door', 0], ['d5.fan', 40]]);
    s.day = 60;
    s.reports = [{ day: 27, month: 1, closed: true, book: { start: 0, end: 0, in: {}, out: {} } } as never];
    s.annual = { day: 55, name: '팀', net: null, best: null, firsts: [], prizes: [], read: true };
    s.results.push({ id: 'r1', day: 9, minute: 600, title: '연습', changes: [], relationNotes: [], roll: null } as never);
    const tiles = wallTiles(s);
    expect(tiles.map((t) => t.kind)).toEqual(['scene', 'report', 'scene', 'annual']);
    const all = weekLeftovers(s);
    const rec = tiles.map((t) => leftoversFor(all, t, tiles).record.length);
    expect(rec).toEqual([1, 0, 0, 0]);
  });
});
