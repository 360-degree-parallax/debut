import { it, expect } from 'vitest';
import { newTestGame, R } from '../src/game';
import { ensureFeed } from '../src/core/feed';
import { serialize, deserialize } from '../src/core/save';
import { availableSources, matches, recordSource } from '../src/core/wordReview';
import { weekendResearch } from '../src/core/weekend-research';

const fallback = { calendar: { day0Weekday: 3, comebacks: [] } };
it('시작 요일을 반영해 토·일만 자료 탐색이 열리고 저장된 달력이 우선한다', () => {
  const s = newTestGame(8);
  s.calendar = null;
  for (let day = 0; day < 7; day++) {
    s.day = day;
    expect(!!weekendResearch(s, fallback)).toBe(day === 2 || day === 3);
  }
  s.calendar = { day0Weekday: 0, comebacks: [] };
  expect(weekendResearch(s, fallback)?.total).toBe(availableSources(s).length);
});

it('주말에 구절을 직접 골라 기록한 단서는 한 번만 세고 평일 PULSE에서도 대조한다', () => {
  const s = newTestGame(8);
  s.calendar = fallback.calendar;
  s.day = 2;
  const base = weekendResearch(s, fallback)!.found;
  expect(recordSource(s, 'video', 0)).toBe(false);
  expect(weekendResearch(s, fallback)?.found).toBe(base);
  expect(recordSource(s, 'video', 2)).toBe(true);
  recordSource(s, 'video', 2);
  const saved = deserialize(serialize(s));
  expect(weekendResearch(saved, fallback)?.found).toBe(base + 1);
  saved.day = 4;
  expect(weekendResearch(saved, fallback)).toBeNull();
  const uid = 'draft:weekend';
  ensureFeed(saved, R).tasks.push({ uid, item:40, member:saved.members[0]!.id, kind:'draft', status:'open', chosen:null, day:saved.day });
  expect(matches(saved, uid, {index:6, source:'video'})).toBe(true);
});
