// TEAM 밖에서 「두 사람 상세」를 여는 문(DEC-369). 누를 때만 열리고, TEAM 「관계」가 열리기 전에는 길을 숨긴다.
import { featureOpen } from '../core/opening';
import { R } from '../game';
import type { GameState } from '../core/model';

const EVENT = 'debut-open-pair';
export const pairDoorOpen = (s: GameState, a: string, b: string): boolean =>
  featureOpen(s, 'social', R) && [a, b].every((id) => s.members.some((m) => m.id === id));
export const openPair = (key: string) => { window.dispatchEvent(new CustomEvent(EVENT, { detail: key })); };
export function onPairDoor(open: (key: string) => void) {
  const on = (e: Event) => open((e as CustomEvent<string>).detail);
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}
