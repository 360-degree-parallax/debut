// 연출 알림 통로: 시계 · 감시(moment-watch)가 emitFx로 알리면 FxStage가 그린다. 아무도 안 듣거나 못 쓰는 환경이면 조용히 버림.
import { fxEnabled, type FxEvent } from './fx-core';

type Fn = (ev: FxEvent) => void;
const subs = new Set<Fn>();
export function subscribeFx(f: Fn): () => void { subs.add(f); return () => { subs.delete(f); }; }
export function emitFx(ev: FxEvent): void {
  // 탭이 가려졌으면 보는 사람이 없으니 그리지 않음
  try { if (!fxEnabled() || document.hidden) return; for (const f of [...subs]) f(ev); } catch { /* 연출은 없어도 게임은 그대로 */ }
}
/** 회상 들어가기(비네트 + 색 바램). 회상 장면 코드가 아직 없어 어디서도 부르지 않음 — 회상 장면이 생기면 들어갈 때 한 번 부른다. */
export const memoryFx = (): void => emitFx({ kind: 'transition', t: 'memory' });
