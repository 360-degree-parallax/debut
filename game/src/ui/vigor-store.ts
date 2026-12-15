import { boostedCap as walletPassActive } from '../core/wallet';
import { useWallet, getWallet, todayStr } from './wallet-store';
// 실시간 재화 저장(DEC-147): localStorage `debut-vigor`. 지갑(`debut-wallet`) · 게임 저장(`debut-save`)과 따로.
// 엔진(core/vigor.ts)은 시계를 안 읽으므로 지금 시각 · 오늘 날짜는 여기서 만들어 넘긴다.
import { useEffect, useState } from 'preact/hooks';
import { RULES } from '../core/config';
import { adRefill, adsLeft, parseVigor, settle, spendWeek, vigorState, weekCharge, type Vigor, type VigorState } from '../core/vigor';
import vigorUi from '../../data/vigor-ui.json';

const KEY = 'debut-vigor';
export const VR = RULES.vigor;
export const VT = vigorUi;
let cur: Vigor | null = null;
const subs = new Set<() => void>();
/** 막혔을 때 모달을 띄우라는 신호(화면이 구독). */
let blocked = false;

const store = () => { try { return localStorage; } catch { return null; } };
const emit = () => subs.forEach((fn) => fn());

/** 화면 검사기(webdriver)는 막지 않음 — 검사 흐름이 몇 날을 넘겨도 멈추지 않게. 소리 · 타자 효과와 같은 규칙. */
export const unlimited = (): boolean => typeof navigator !== 'undefined' && !!navigator.webdriver && !devFlag('vigorblock');
/** 개발 모드(주소에 ?vigorblock): 늘 막힘 — 막힘 창 화면 검사용(DEC-152 예고 줄). 배포판(release)에서는 무시. */
function devFlag(k: string): boolean { return import.meta.env.MODE !== 'release' && typeof location !== 'undefined' && new URLSearchParams(location.search).has(k); }

// DEC-147 ④: 골드 패스 동안 최대치 ↑ — 지갑의 패스 상태를 그대로 씀
export const passActive = (): boolean => walletPassActive(getWallet(), todayStr());

/** 기기의 오늘 날짜(로컬). 개발 모드(?today=YYYY-MM-DD)는 화면 검사용. */
export function localDate(): string {
  if (import.meta.env.MODE !== 'release') {
    const t = new URLSearchParams(location.search).get('today');
    if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  }
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function getVigor(): Vigor {
  if (!cur) cur = parseVigor(store()?.getItem(KEY) ?? null, Date.now(), VR);
  return cur;
}

function commit<T>(f: (v: Vigor) => T): T {
  const v = getVigor();
  const out = f(v);
  try { store()?.setItem(KEY, JSON.stringify(v)); } catch { /* 저장 못 하는 환경이면 이번 창에서만 */ }
  emit();
  return out;
}

export const stateNow = (): VigorState => vigorState(getVigor(), Date.now(), VR, passActive());
export const adsLeftToday = (): number => adsLeft(getVigor(), localDate(), VR);

/** 지금 시각 기준으로 저장값을 갱신해 두기(첫 접속에 새 계정을 만들어 저장). */
export const touch = (): void => { commit((v) => { settle(v, Date.now(), VR, passActive()); }); };

/**
 * 날을 시작하려 할 때(DEC-169: 활력은 새 주를 시작할 때 1). day = 시작할 날(0 = DAY 1), weekKey = 그 주의 첫날,
 * paidWeek = 이 판이 이미 값을 낸 주. 통과하면 'free' | 'paid'(안 씀) | 'charged'(씀), 모자라면 null + 모달 신호.
 * 첫 주와 화면 검사기는 늘 통과.
 */
export function tryStartWeek(day: number, weekKey: number, paidWeek: number | undefined, preview = false): 'free' | 'paid' | 'charged' | null {
  if (devFlag('vigorblock')) { blocked = true; emit(); return null; }
  const kind = weekCharge(day, weekKey, paidWeek, VR);
  if (kind !== 'charge') return kind;
  if (unlimited()) return 'charged';
  const spend = (v: Vigor) => spendWeek(v, Date.now(), VR, passActive(), false);
  const res = preview ? spend({ ...getVigor() }) : commit(spend);
  if (res.ok) return 'charged';
  blocked = true; emit();
  return null;
}

/** 광고를 다 본 뒤 호출. */
export const refillByAd = () => commit((v) => adRefill(v, Date.now(), localDate(), VR, passActive()));

export const isBlocked = (): boolean => blocked;
export const closeBlocked = (): void => { blocked = false; emit(); };

/** 값이 바뀔 때 + 30초마다(차오르는 시간 표시) 다시 그림. */
export function useVigor(): VigorState {
  useWallet();
  const [, set] = useState(0);
  useEffect(() => {
    const fn = () => set((n) => n + 1);
    subs.add(fn);
    const t = setInterval(fn, 30000);
    return () => { subs.delete(fn); clearInterval(t); };
  }, []);
  return stateNow();
}
