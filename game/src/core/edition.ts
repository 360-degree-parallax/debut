// 첫 출시 판(DEC-189 · 190): 한 번 사는 유료판. 무료 구간은 둘째 월말 평가 결과를 본 날까지(DEC-359), 산 뒤에는 추가 결제 없음.
// 화면 · 시계 · 브라우저 API 없음. 소유는 계정 단위(지갑 unlocks)라 새 판을 시작해도 남는다.
import type { GameState } from './model';
import { canSpeedUp, hasUnlock, type Wallet, type WalletRules } from './wallet';

export interface ReleaseRules {
  /** free = 구매 경계가 없고 배속은 영구 해금만. */
  mode: 'paid' | 'free';
  /** 내부 날짜. 이 날까지는 사지 않아도 시작할 수 있음. */
  freeThroughDay: number;
  price: number;
  launchPrice: number;
  launchActive: boolean;
  /** 구매 화면에 보이는 전체 주 수(DEC-202, 가안). */
  totalWeeks: number;
}

/** 지갑 unlocks에 남는 정식판 표시. */
export const FULL_EDITION = 'full';
export const owned = (w: Wallet) => hasUnlock(w, FULL_EDITION);
/** nextDay를 시작하려면 먼저 사야 하는가. 이미 무료 구간을 넘은 저장도 다음 날로 갈 때 막힘(저장은 그대로). */
export const needsPurchase = (nextDay: number, w: Wallet, r: ReleaseRules) =>
  r.mode === 'paid' && !owned(w) && nextDay > r.freeThroughDay;
/** 배속을 고를 수 있는가: 유료판은 누구나(DEC-189 ②), 무료판은 영구 해금만. */
export const canChooseSpeed = (w: Wallet, r: ReleaseRules, wallet: WalletRules) =>
  r.mode === 'paid' || canSpeedUp(w, wallet);
export const salePrice = (r: ReleaseRules) => (r.launchActive ? r.launchPrice : r.price);

/** 무료로 볼 수 있는 주 수. */
export const freeWeeks = (r: ReleaseRules) => Math.floor((r.freeThroughDay + 1) / 7);
/** 다음에 이어 할 주차(1부터). 밤이면 다음 날 기준. */
export const resumeWeek = (s: Pick<GameState, 'day' | 'phase'>) => Math.floor((s.day + (s.phase === 'night' ? 1 : 0)) / 7) + 1;

/** end = 달의 마지막 날(27 · 55 …). 그 달의 월말 평가와 정산을 모두 닫았는가. 무료 마지막 날이면 이때 구매 화면을 한 번 보여 줌(#329). */
export function monthClosed(s:GameState,end:number):boolean{
  if(s.opening?.flow!=='fixed4'||!s.firstWeek08?.free)return false;
  const report=s.reports?.find(r=>r.month===(end+1)/28);
  if(report&&!report.closed)return false;
  if(s.opening.evals?.some(e=>e.day===end&&!e.seen))return false;
  // Older saves keep only the last few reports.
  return report?.closed===true||s.day>end;
}

/** 실제 판매처 연결 계약(#329). 앱 · 웹이 게임을 열기 전에 window.debutStoryStore로 줌. */
export interface StoryStore {
  // The native store verifies the account entitlement and provides its localized offer.
  status:()=>Promise<{owned:boolean;price?:string}>;
  purchase:()=>Promise<void>;
  restore:()=>Promise<void>;
}
export async function resolveStory(store:StoryStore,action:'status'|'purchase'|'restore'){
  if(action!=='status')await store[action]();
  return store.status();
}
