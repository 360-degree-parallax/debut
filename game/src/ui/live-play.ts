// 지금 보여 줄 「연습실 라이브」(DEC-374). 화면을 새로 고치면 사라지고 그날 밤으로 바로 간다 — 저장에는 아무것도 남기지 않는다.
import type { GameState } from '../core/model';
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
export const livePlay = (s: GameState): LivePart[] | null => now && now.s === s && now.day === s.day ? now.parts : null;
export const endLive = (): void => { now = undefined; };
