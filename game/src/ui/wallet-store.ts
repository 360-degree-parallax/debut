// 계정 지갑 저장(DEC-139): localStorage `debut-wallet`. 게임 저장(`debut-save`)과 따로라 새 판을 시작해도 남는다.
// 엔진(core/wallet.ts)은 시계를 안 읽으므로 오늘 날짜(YYYY-MM-DD)는 여기서 만들어 넘긴다.
import { useEffect, useState } from 'preact/hooks';
import { RULES } from '../core/config';
import { attendancePreview, dailyDue, newWallet, parseWallet, type Wallet } from '../core/wallet';
import type { Badge } from './badges';
import { paidMode } from './edition-store';

const KEY = 'debut-wallet';
export const WR = RULES.wallet;
let cur: Wallet | null = null;
const subs = new Set<() => void>();

const store = () => { try { return localStorage; } catch { return null; } };

export function getWallet(): Wallet {
  if (!cur) { try { cur = parseWallet(store()?.getItem(KEY) ?? null); } catch { cur = newWallet(); } }
  return cur;
}

/** 지갑을 고치고 저장한 뒤 화면에 알림. */
export function commit<T>(f: (w: Wallet) => T): T {
  const w = getWallet();
  const out = f(w);
  try { store()?.setItem(KEY, JSON.stringify(w)); } catch { /* 저장 못 하는 환경이면 이번 창에서만 */ }
  subs.forEach((fn) => fn());
  return out;
}

/** 기기의 오늘 날짜. 개발 모드(?dev&today=2026-12-14)에서는 화면 검사용으로 바꿀 수 있음. */
export function todayStr(): string {
  if (import.meta.env.MODE !== 'release') {
    const t = new URLSearchParams(location.search).get('today');
    if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  }
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 자정을 넘기거나 앱으로 돌아오면 현재 날짜의 보상과 패스 상태를 다시 읽는다.
export function useWalletDate() {
  const [date,setDate] = useState(todayStr);
  useEffect(() => {
    const refresh = () => setDate(todayStr());
    const timer = setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  },[]);
  return date;
}

/** 지갑이 바뀔 때 다시 그림. */
export function useWallet(): Wallet {
  const [, set] = useState(0);
  useEffect(() => { const fn = () => set((n) => n + 1); subs.add(fn); return () => { subs.delete(fn); }; }, []);
  return getWallet();
}

/** 오늘 출석 도장으로 받을 활력(DEC-187). 이미 받았으면 0. */
export function pendingVigor(w: Wallet, date = todayStr()): number {
  if (paidMode()) return 0; // 유료판은 출석이 없음(DEC-189)
  return attendancePreview(w, date, WR).vigor;
}
/** STORE 탭 · 메뉴 점: 오늘 받을 것이 있으면(정보 점, 숫자 없음). 출석 도장 + 패스 일일 대화권(스토어에서 받음). */
export const attendBadge = (w: Wallet): Badge => (!paidMode() && (pendingVigor(w) > 0 || dailyDue(w, todayStr(), WR) > 0) ? { kind: 'dot' } : null);

/** 출석 광고 자리의 기다림 초. 자동 시험(webdriver) · 개발 모드(?dev)에서는 0 — 화면 검사가 빠르게. 실제 광고 SDK는 아직 없음. */
export function adWaitSeconds(): number {
  try {
    if (navigator.webdriver) return 0;
    if (import.meta.env.MODE !== 'release' && (new URLSearchParams(location.search).has('dev') || location.hash === '#dev')) return 0;
  } catch { /* 환경 없음 */ }
  return WR.adStubSeconds;
}
