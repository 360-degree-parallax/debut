// STORE 탭의 상점 · 출석 요청 신호. 첫 접속 때 출석 창이 저절로 뜨던 규칙은 없앴다(2026-12-16 사용자 확정: 하단 STORE 점 + HOME 「오늘 받을 보상」 안내만).
import { useEffect } from 'preact/hooks';

export type MeOpen = 'attend' | 'shop' | 'tickets';
let pending: MeOpen | null = null;
const subs = new Set<() => void>();

/** 요청한 화면을 보여 달라고 요청. */
export function requestMePage(p: MeOpen): void { pending = p; subs.forEach((fn) => fn()); }
/** 쌓인 요청을 한 번 꺼냄(없으면 null). */
export function takeMeRequest(): MeOpen | null { const p = pending; pending = null; return p; }
/** 요청이 올 때마다 fn을 부름(요청은 fn이 take로 꺼냄). 마운트 때 이미 쌓인 요청도 한 번 알림. */
export function useMeRequest(fn: () => void): void {
  useEffect(() => { subs.add(fn); if (pending) fn(); return () => { subs.delete(fn); }; }, []);
}
