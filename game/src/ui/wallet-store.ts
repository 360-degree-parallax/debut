// 계정 지갑 저장(DEC-139): localStorage `debut-wallet`. 게임 저장(`debut-save`)과 따로라 새 판을 시작해도 남는다.
// 엔진(core/wallet.ts)은 시계를 안 읽으므로 오늘 날짜(YYYY-MM-DD)는 여기서 만들어 넘긴다.
import { useEffect, useState } from 'preact/hooks';
import { RULES } from '../core/config';
import { attendState, newWallet, parseWallet, type Wallet } from '../core/wallet';
import type { Badge } from './badges';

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

/** 지갑이 바뀔 때 다시 그림. */
export function useWallet(): Wallet {
  const [, set] = useState(0);
  useEffect(() => { const fn = () => set((n) => n + 1); subs.add(fn); return () => { subs.delete(fn); }; }, []);
  return getWallet();
}

/** 사무실 탭 점: 오늘 출석을 안 했으면(정보 점, 숫자 없음). */
export const attendBadge = (w: Wallet): Badge => (attendState(w, todayStr(), WR).todayDone ? null : { kind: 'dot' });
