import text from '../../../data/big-stage.json';
import type { GameState } from '../../core/model';
import { render } from '../../text/josa';

export const BIG = text;
export const C = text.concert;
export const fill = (tpl: string, v: Record<string, string | number>) =>
  render(tpl, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)]))) ?? tpl;
export const hall = (tier: number) => C.halls[tier - 1] ?? '';
export function songName(s: GameState, id: string): string {
  const day = Number(id.split(':')[1]);
  return id.startsWith('debut:') ? C.songDebut : s.albumShelf?.find((a) => a.day === day && a.kind !== 'member')?.name ?? fill(C.songTitle, { n: day + 1 });
}
export type Band = 'high' | 'mid' | 'low';
/** 팔린 정도(80% 이상 / 50~80% / 50% 미만). */
export const band = (sell: number): Band => (sell >= 0.8 ? 'high' : sell >= 0.5 ? 'mid' : 'low');
