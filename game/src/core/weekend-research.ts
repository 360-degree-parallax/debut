import { calOf, weekday, type Calendar } from './calendar';
import type { GameState } from './model';
import { availableSources, recorded } from './wordReview';

/** fallback을 주면 주말에만(검수 화면의 진행 표시). 안 주면 언제나(수첩, DEC-203) */
export function weekendResearch(s: GameState, fallback?: { calendar: Calendar }) {
  if (fallback && weekday(s.day, calOf(s, fallback)) < 5) return null;
  const sources = availableSources(s);
  return { found: sources.filter(c => recorded(s, c.id)).length, total: sources.length };
}
