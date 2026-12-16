import { describe, expect, it } from 'vitest';
import { checkTeaserPlan, defaultTeaserItems, dueTeasers, markPublished, setTeaserDay, shiftTeasers, startTeaserPlan, teaserBuzz, type TeaserPlan } from '../src/core/teaser-plan';
import { deserialize, serialize } from '../src/core/save';
import { R, teamGame } from './helpers-a1216';

const days = (p: TeaserPlan) => p.items.map((i) => i.day);

describe('컴백 티저 일정(09)', () => {
  it('기본 일정은 규칙을 지킴', () => {
    const s = teamGame(7, 60);
    const p = startTeaserPlan(s, 60, R)!;
    expect(p.items.map((i) => i.step)).toEqual(R.teasers.order);
    expect(days(p)).toEqual([39, 46, 53, 57]);
    expect(checkTeaserPlan(p, R)).toEqual([]);
    expect(startTeaserPlan(s, 60, R)).toBe(p);
  });
  it('오늘보다 이른 날은 당기고 하루씩 겹치지 않게, 자리가 없으면 null', () => {
    const s = teamGame(7, 60);
    s.day = 50;
    expect(days({ comeback: 60, items: defaultTeaserItems(60, 50, R)! })).toEqual([50, 51, 53, 57]);
    expect(defaultTeaserItems(60, 58, R)).toBeNull(); // 58,59,60,61 → 컴백 이후
    expect(defaultTeaserItems(60, 57, R)).not.toBeNull();
  });
  it('검사: 순서 · 같은 날 · 컴백 이후', () => {
    const s = teamGame(7, 60);
    const p = structuredClone(startTeaserPlan(s, 60, R)!);
    p.items[2]!.day = p.items[1]!.day;
    expect(checkTeaserPlan(p, R)).toEqual(['sameDay']);
    p.items[2]!.day = p.items[1]!.day - 1;
    expect(checkTeaserPlan(p, R)).toContain('order');
    p.items[2]!.day = 53; p.items[3]!.day = 61;
    expect(checkTeaserPlan(p, R)).toEqual(['afterComeback']);
    p.items[3]!.day = 60; // 컴백 날 당일은 가능
    expect(checkTeaserPlan(p, R)).toEqual([]);
    expect(checkTeaserPlan({ comeback: 60, items: p.items.slice(1) }, R)).toEqual(['steps']);
  });
  it('날 바꾸기: 나간 단계 · 과거 · 규칙 위반은 거절', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    expect(setTeaserDay(s, 60, 'teaser', 50, R)).toBeNull();
    expect(setTeaserDay(s, 60, 'teaser', 46, R)).toBe('sameDay'); // 트랙리스트와 같은 날
    expect(setTeaserDay(s, 60, 'mv', 61, R)).toBe('afterComeback');
    expect(setTeaserDay(s, 60, 'tracklist', 51, R)).toBe('order');
    expect(setTeaserDay(s, 60, 'mv', -1, R)).toBe('past');
    markPublished(s, 60, 'concept_photo', 39);
    expect(setTeaserDay(s, 60, 'concept_photo', 40, R)).toBe('published');
    expect(setTeaserDay(s, 99, 'mv', 5, R)).toBe('none');
  });
  it('dueTeasers · markPublished(한 번만)', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    expect(dueTeasers(s, 38)).toEqual([]);
    expect(dueTeasers(s, 46).map((d) => d.step)).toEqual(['concept_photo', 'tracklist']);
    expect(markPublished(s, 60, 'concept_photo', 39)).toBe(true);
    expect(markPublished(s, 60, 'concept_photo', 40)).toBe(false);
    expect(s.teasers!['60']!.items[0]!.publishedDay).toBe(39);
    expect(dueTeasers(s, 46).map((d) => d.step)).toEqual(['tracklist']);
  });
  it('컴백이 밀리면 안 나간 단계만 같은 간격으로 이동', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    markPublished(s, 60, 'concept_photo', 39);
    s.day = 47;
    markPublished(s, 60, 'tracklist', 46);
    expect(shiftTeasers(s, 60, 67, R)).toBeNull();
    const p = s.teasers!['67']!;
    expect(s.teasers!['60']).toBeUndefined();
    expect(p.comeback).toBe(67);
    expect(days(p)).toEqual([39, 46, 60, 64]);
    expect(p.items.map((i) => i.published)).toEqual([true, true, false, false]);
  });
  it('컴백이 당겨지면 오늘 이전 · 나간 날 이전으로는 못 가고 간격을 줄여 맞춤', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    s.day = 45;
    markPublished(s, 60, 'concept_photo', 39);
    expect(shiftTeasers(s, 60, 53, R)).toBeNull();
    const p = s.teasers!['53']!;
    expect(days(p)).toEqual([39, 45, 46, 50]);
    expect(checkTeaserPlan(p, R)).toEqual([]);
  });
  it('자리가 없으면 아무것도 바꾸지 않음', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    s.day = 55;
    const before = serialize(s);
    expect(shiftTeasers(s, 60, 56, R)).toBe('noRoom');
    expect(serialize(s)).toBe(before);
    expect(shiftTeasers(s, 77, 80, R)).toBeNull(); // 일정 없음
  });
  it('화제 보너스: 간격이 클수록 커지고 상한이 있음', () => {
    const s = teamGame(7, 60);
    const mk = (d: number[]): TeaserPlan => ({ comeback: 60, items: R.teasers.order.map((step, i) => ({ step, day: d[i]!, published: false })) });
    expect(teaserBuzz(mk([50, 51, 52, 53]), R)).toBe(0);
    expect(teaserBuzz(mk([30, 40, 50, 59]), R)).toBeCloseTo(R.teasers.gapBuzzMax);
    expect(teaserBuzz(mk([50, 52, 54, 56]), R)).toBeGreaterThan(0);
    expect(teaserBuzz(mk([50, 52, 54, 56]), R)).toBeLessThan(R.teasers.gapBuzzMax);
    void s;
  });
  it('저장 왕복', () => {
    const s = teamGame(7, 60);
    startTeaserPlan(s, 60, R);
    markPublished(s, 60, 'concept_photo', 39);
    expect(deserialize(serialize(s)).teasers).toEqual(s.teasers);
  });
});
