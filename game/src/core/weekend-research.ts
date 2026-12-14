import { calOf, weekday, type Calendar } from './calendar';
import type { GameState } from './model';
import { availableSources, recorded } from './wordReview';

export function weekendResearch(s: GameState, fallback: { calendar: Calendar }) {
  if (weekday(s.day, calOf(s, fallback)) < 5) return null;
  const sources = availableSources(s);
  return { found: sources.filter(c => recorded(s, c.id)).length, total: sources.length };
}
