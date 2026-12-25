// 첫 출시 판(DEC-189)의 화면 쪽: 지금 어느 판인지, 이 계정이 샀는지, 구매 화면을 띄울 때. 규칙은 core/edition.ts.
import { RULES } from '../core/config';
import { FULL_EDITION, needsPurchase, owned, type ReleaseRules } from '../core/edition';
import { unlock } from '../core/wallet';
import { WR, commit, getWallet, todayStr } from './wallet-store';

/** 화면 검사용 주소 값. 배포판(release)과 공개 주소(Pages)에서는 늘 무시 — 내 컴퓨터 · 개발 서버에서만. */
function devParam(k: string): string | null {
  if (import.meta.env.MODE === 'release' || typeof location === 'undefined') return null;
  if (!import.meta.env.DEV && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return null;
  return new URLSearchParams(location.search).get(k);
}

/** 지금 판의 값. 개발 전용 ?edition=free | paid 로 바꿀 수 있음. */
export function release(): ReleaseRules {
  const m = devParam('edition');
  return m === 'free' || m === 'paid' ? { ...RULES.release, mode: m } : RULES.release;
}
export const paidMode = (): boolean => release().mode === 'paid';
export const ownsFull = (): boolean => owned(getWallet());

/** 화면 검사기(webdriver)는 막지 않음. 개발 전용 ?editiongate 를 붙이면 사람처럼 막힘. */
const skipGate = (): boolean => typeof navigator !== 'undefined' && !!navigator.webdriver && devParam('editiongate') === null;
export const purchaseNeeded = (nextDay: number): boolean => !skipGate() && needsPurchase(nextDay, getWallet(), release());

/** 시험판 전용: 결제 없이 정식판을 연다(실제 결제는 아직 연결되지 않음). */
export function grantTrial(): void {
  commit((w) => unlock(w, FULL_EDITION, '시험판 · 결제 없이 이어 하기', todayStr(), WR));
}
/** 판매처가 구매 · 복원을 확인해 준 뒤에만 부름. 기기에 남겨 인터넷이 끊겨도 이어 할 수 있게 함. */
export function grantBought(): void {
  commit((w) => unlock(w, FULL_EDITION, '본편 구매 확인', todayStr(), WR));
}

/** 구매 화면을 띄우라는 신호(화면이 구독). */
let blocked = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((fn) => fn());
export const isBlocked = (): boolean => blocked;
export const openBlocked = (): void => { blocked = true; emit(); };
/** 무료 마지막 날의 예고에서 바로 온 구매 화면인지(DEC-307: 다음 주 그림을 맨 앞에). 닫으면 잊음 */
let preview = false;
export const fromPreview = (): boolean => preview;
export const closeBlocked = (): void => { blocked = preview = false; emit(); };
export const onBlocked = (fn: () => void): (() => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
/** nextDay를 시작해도 되는가. 무료 구간 뒤 안 산 계정이면 구매 화면을 열고 false. */
export function tryStartDay(nextDay: number): boolean {
  if (!purchaseNeeded(nextDay)) return true;
  openBlocked();
  return false;
}
/** 무료 마지막 날의 월말 평가와 정산을 닫은 직후: 다음 날이 막힐 계정에 구매 화면을 먼저 보여 줌(나중에 = 그날은 그대로 진행). */
export const offerPurchase = (): void => { if (paidMode() && purchaseNeeded(release().freeThroughDay + 1)) { preview = true; openBlocked(); } };
