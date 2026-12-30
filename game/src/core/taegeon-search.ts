import script from '../../data/taegeon-search.json';
import type { GameState, Incident } from './model';

export const searchIntro = script.intro;
export function searchAnswer(id: string | null) {
  return id === 'phone' || id === 'together' || id === 'leave' ? script[id] : undefined;
}

export function startSearch(s: GameState, inc: Incident) {
  if (inc.id !== 'act_fan_obsess' || inc.members[0] !== 'T02' || s.taeFollow) return;
  if (!['T01','T02','T03','T20'].every(id => s.members.some(m => m.id === id))) return;
  inc.taeSearch = true;
}

export function scheduleSearch(s: GameState, choice: string) {
  if (choice !== 'phone' && choice !== 'together' && choice !== 'leave') return;
  s.taeFollow ??= { choice, due: s.day + (choice === 'together' ? 3 : 2), seen: false };
}

export function searchDue(s: GameState) {
  const f = s.taeFollow;
  if (!f || f.seen || s.day < f.due) return;
  if (f.choice === 'phone' && s.day === f.due && s.phase !== 'night') return;
  return script[f.choice].later;
}
