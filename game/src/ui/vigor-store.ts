import { boostedCap as walletPassActive } from '../core/wallet';
import { useWallet, getWallet, todayStr } from './wallet-store';
// 실시간 재화 저장(DEC-147): localStorage `debut-vigor`. 지갑(`debut-wallet`) · 게임 저장(`debut-save`)과 따로.
// 엔진(core/vigor.ts)은 시계를 안 읽으므로 지금 시각 · 오늘 날짜는 여기서 만들어 넘긴다.
import { useEffect, useState } from 'preact/hooks';
import { RULES } from '../core/config';
import { addVigor, parseVigor, settle, spendWeek, vigorState, type Vigor, type VigorState } from '../core/vigor';
import vigorUi from '../../data/vigor-ui.json';
import { paidMode, purchaseNeeded, release } from './edition-store';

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

function passAt(at:number){
  const t=new Date(at);
  const date=[t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');
  return walletPassActive(getWallet(),date);
}
export const stateNow = (): VigorState => vigorState(getVigor(), Date.now(), VR, passAt);
export const touch = (): void => { commit(v=>settle(v,Date.now(),VR,passAt)); };

/** 출석 같은 보상으로 활력을 더함(상한을 넘겨도 됨). 더하기 전 · 후 잔액을 돌려줌. 부르는 쪽은 지갑 도장이 확정된 뒤 한 번만 부름. */
export function grantVigor(n: number): { before: number; after: number } {
  return commit((v) => {
    const now = Date.now();
    const before = settle(v, now, VR, passAt).value;
    return { before, after: addVigor(v, now, n, VR, passAt) };
  });
}

export function tryStartDay(nextDay:number,preview=false):boolean{
  // 유료판(DEC-189)은 활력을 쓰지도 막지도 않음. 무료 구간 뒤 다음 날만 구매 화면으로.
  if(paidMode()){
    if(!purchaseNeeded(nextDay))return true;
    openBlocked();return false;
  }
  if(devFlag('vigorblock')){blocked=true;emit();return false}
  if(unlimited())return true;
  const spend=(v:Vigor)=>spendWeek(v,Date.now(),VR,passAt,nextDay);
  if(preview?spend({...getVigor()}):commit(spend))return true;
  blocked=true;emit();return false;
}

export const isBlocked = (): boolean => blocked;
/** 막힘 창(활력) · 구매 화면(유료판)을 연다. */
export const openBlocked = (): void => { blocked = true; emit(); };
/** 첫 월말 평가와 정산을 닫은 직후: 다음 날이 막힐 계정에 구매 화면을 먼저 보여 줌(나중에 = 그날은 그대로 진행). */
export const offerPurchase = (): void => { if (paidMode() && purchaseNeeded(release().freeThroughDay + 1)) openBlocked(); };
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
