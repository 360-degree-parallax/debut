// 사무실 하위 화면(출석 · 상점)을 어디서든 여는 작은 신호(DEC-148 ③). 윗줄 칩 · 첫 출석 팝업이 요청하고 App(탭 이동) · MePane(화면 열기)이 받는다.
import { useEffect } from 'preact/hooks';

export type MeOpen = 'attend' | 'shop';
let pending: MeOpen | null = null;
const subs = new Set<() => void>();

/** 사무실 탭을 열고 그 화면을 보여 달라고 요청. */
export function requestMePage(p: MeOpen): void { pending = p; subs.forEach((fn) => fn()); }
/** 쌓인 요청을 한 번 꺼냄(없으면 null). */
export function takeMeRequest(): MeOpen | null { const p = pending; pending = null; return p; }
/** 요청이 올 때마다 fn을 부름(요청은 fn이 take로 꺼냄). 마운트 때 이미 쌓인 요청도 한 번 알림. */
export function useMeRequest(fn: () => void): void {
  useEffect(() => { subs.add(fn); if (pending) fn(); return () => { subs.delete(fn); }; }, []);
}

/** 오늘 출석 팝업을 이미 띄웠나(기기 하루 한 번, localStorage `debut-attend-shown`). */
const SHOWN_KEY = 'debut-attend-shown';
export const attendPopShown = (today: string, store: Pick<Storage, 'getItem'> | null): boolean => { try { return store?.getItem(SHOWN_KEY) === today; } catch { return false; } };
export function markAttendPop(today: string, store: Pick<Storage, 'setItem'> | null): void { try { store?.setItem(SHOWN_KEY, today); } catch { /* 저장 못 하면 이번 창에서만 */ } }
/** 자동 시험(webdriver)에서는 `?attendpop`이 있을 때만 띄움. */
export const attendPopAllowed = (webdriver: boolean, search: string): boolean => !webdriver || new URLSearchParams(search).has('attendpop');
