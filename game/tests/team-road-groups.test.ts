// DEC-208: 지나온 길은 회차마다 카드 한 장. 본 장면만 세고, 회차를 알 수 없는 장면은 묶지 않는다.
import { describe, expect, it } from 'vitest';
import { newGame } from '../src/core/setup';
import { RULES, TEST_FIXTURE } from '../src/core/config';
import { markSeen } from '../src/core/replay';
import { roadCards } from '../src/ui/team-view';
import { roadEpisode, roadGroups } from '../src/ui/team-road-groups';

const state = (seen: [string, number][]) => {
  const s = newGame(1, ['T01', 'T02', 'T03', 'T20'], RULES, TEST_FIXTURE);
  for (const [id, day] of seen) { s.day = day; markSeen(s, id); }
  return s;
};

describe('지나온 길 회차 묶음', () => {
  it('회차는 장면 id로 읽고, 알 수 없는 id는 묶지 않음', () => {
    expect(roadEpisode('d1.door')).toBe(1);
    expect(roadEpisode('d1.greet')).toBe(3);
    expect(roadEpisode('w08.link')).toBe(8);
    expect(roadEpisode('b.drama')).toBe(4);
    expect(roadEpisode('b.other')).toBeNull();
  });
  it('같은 회차는 흩어져 봤어도 카드 한 장, 장면은 본 순서', () => {
    const s = state([['d1.door', 0], ['d2.office', 7], ['d1.call', 8], ['d2.practice', 9]]);
    const g = roadGroups(s);
    expect(g.map((x) => x.key)).toEqual(['ep1', 'ep2']);
    expect(g[0]!.scenes.map((c) => c.id)).toEqual(['d1.door', 'd1.call']);
    expect([g[0]!.from, g[0]!.to]).toEqual([1, 2]);
    expect(g[0]!.title).toBe('삼십만 원짜리 이면지');
    expect(g.reduce((n, x) => n + x.scenes.length, 0)).toBe(roadCards(s).length);
  });
  it('장면이 하나면 그 장면 그대로, 못 본 장면은 세지 않음', () => {
    const s = state([['d5.fan', 0]]);
    const [g] = roadGroups(s);
    expect(g!.scenes).toHaveLength(1);
    expect(g!.title).toBe(roadCards(s)[0]!.title);
    expect(g!.image).toBe(roadCards(s)[0]!.image);
  });
});
