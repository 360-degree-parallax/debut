// 첫 출시 판(DEC-189 · 190): 한 번 사는 유료판. 무료 구간은 첫 월말 평가 결과를 본 날까지, 산 뒤에는 추가 결제 없음.
// 화면 · 시계 · 브라우저 API 없음. 소유는 계정 단위(지갑 unlocks)라 새 판을 시작해도 남는다.
import { canSpeedUp, hasUnlock, type Wallet, type WalletRules } from './wallet';

export interface ReleaseRules {
  /** free = 활력 · 패스 · 출석이 있는 이전 동작 그대로. */
  mode: 'paid' | 'free';
  /** 내부 날짜. 이 날까지는 사지 않아도 시작할 수 있음. */
  freeThroughDay: number;
  price: number;
  launchPrice: number;
  launchActive: boolean;
}

/** 지갑 unlocks에 남는 정식판 표시. */
export const FULL_EDITION = 'full';
export const owned = (w: Wallet) => hasUnlock(w, FULL_EDITION);
/** nextDay를 시작하려면 먼저 사야 하는가. 이미 무료 구간을 넘은 저장도 다음 날로 갈 때 막힘(저장은 그대로). */
export const needsPurchase = (nextDay: number, w: Wallet, r: ReleaseRules) =>
  r.mode === 'paid' && !owned(w) && nextDay > r.freeThroughDay;
/** 배속을 고를 수 있는가: 유료판은 누구나(DEC-189 ②), 무료판은 영구 해금만. */
export const canChooseSpeed = (w: Wallet, r: ReleaseRules, wallet: WalletRules) =>
  r.mode === 'paid' || canSpeedUp(w, '', wallet);
export const salePrice = (r: ReleaseRules) => (r.launchActive ? r.launchPrice : r.price);
