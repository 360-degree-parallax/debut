// 지금 보여 줄 「연습실 라이브」(DEC-374). 저장에는 아무것도 남기지 않는다. 새로 고치면 그날 밤으로 가되, 첫 주에 못 본 이야기가 남았으면 그 자리부터 다시 튼다(DEC-394).
import type { GameState } from '../core/model';
import { beatsLeft } from '../core/tutscene';
import { liveParts, type LivePart } from './practice-live';

let now: { s: GameState; day: number; parts: LivePart[] } | undefined;
const query = () => new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
/** 화면 검사용 정지 주소(?freeze)에서는 틀지 않음. ?live를 함께 주면 틈 */
const off = () => typeof location === 'undefined' || import.meta.env.MODE !== 'release' && query().has('freeze') && !query().has('live');

/** 하루를 진행하는 함수를 감싸, 그사이 새로 끝난 연습이 있으면 라이브를 준비한다 */
export function withLive(s: GameState, go: () => void): void {
  const seen = new Set((s.studio?.receipts ?? []).map((r) => r.id));
  go();
  if (off() || !s.studio?.plan?.daily) return;
  const parts = liveParts(s, seen);
  if (parts.length) now = { s, day: s.day, parts };
}
export function livePlay(s: GameState): LivePart[] | null {
  if (now && now.s === s && now.day === s.day) return now.parts;
  if (s.phase !== 'night' || off() || !beatsLeft(s)) return null;
  const parts = liveParts(s);
  if (!parts.length) return null;
  now = { s, day: s.day, parts };
  return parts;
}
export const endLive = (): void => { now = undefined; };
