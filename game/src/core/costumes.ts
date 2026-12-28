// 26 의상 컬렉션(엔진만). 실제 의상 id(상품 데이터)와 무대 당일 착용 정보가 함께 있을 때만 보유 · 착용으로 기록한다.
// 앨범 보드 visual의 outfit 글(설명)로는 보유 · 착용을 만들지 않는다. 지금은 승인된 상품이 없어 보유는 빈 목록이다.
// 상품 데이터는 호출하는 쪽이 넘긴다(승인 조건은 costume-guard와 같음: approved && artMatched). ui를 불러오지 않는다. 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import type { GameState } from './model';

export type WearStage = 'show' | 'concert' | 'shoot';
const STAGES: readonly WearStage[] = ['show', 'concert', 'shoot'];
/** 상품 데이터 한 줄(ui/costume-guard.ts의 CostumeProduct와 같은 꼴 + 값). */
export interface CostumeProduct { id: string; member: string; art?: string; setId?: string; name?: string; artMatched?: boolean; approved?: boolean; price?: number }
export interface OwnedCostume {
  id: string; day: number;
  /** 값(가안, 상품 데이터에서 복사) */ price?: number;
  /** 값을 이미 냈나(구매 흐름이 냈으면 true, 콘서트 결산이 처음 한 번만 낼 것이면 false) */ billed: boolean;
}
export interface WearEntry { day: number; member: string; costume: string; stage: WearStage }
export interface CostumeState {
  owned: OwnedCostume[];
  worn: WearEntry[];
  /** 접은 옛 기록: `멤버|의상` → 횟수 */
  tally: Record<string, number>;
  /** 접은 가장 늦은 날(이보다 이른 날의 기록은 다시 받지 않음) */
  foldedDay?: number;
}
export interface CostumeRules { setMin: number; logCap: number; foldKeep: number }

/** costume-guard와 같은 조건: 승인되고 상반신 대조까지 끝난 상품만. */
export const isEligible = (p: CostumeProduct): boolean => p.approved === true && p.artMatched === true;
export const eligibleProducts = (products: readonly CostumeProduct[]): CostumeProduct[] => products.filter(isEligible);
export const productOf = (products: readonly CostumeProduct[], id: string): CostumeProduct | undefined => eligibleProducts(products).find((p) => p.id === id);
/** 실제 의상 id인가(승인 상품 목록 기준). */
export const isCostume = (id: string, products: readonly CostumeProduct[]): boolean => !!productOf(products, id);

export function ensureCostumes(s: GameState): CostumeState {
  const c = (s.costumes ??= { owned: [], worn: [], tally: {} });
  c.owned ??= []; // 옛 저장(owned 없음)
  return c;
}

/** 가진 의상 id. 실제 의상을 들인 적이 없으면 빈 목록. 읽기만 함. */
export const ownedCostumes = (s: GameState): string[] => (s.costumes?.owned ?? []).map((o) => o.id);
export const ownsCostume = (s: GameState, id: string): boolean => ownedCostumes(s).includes(id);

/** 의상 들이기(구매 · 지급이 끝난 뒤 부름). 승인 상품이 아니면 false, 이미 있으면 false. billed 기본 true = 값은 이미 냈음. */
export function grantCostume(s: GameState, products: readonly CostumeProduct[], id: string, day: number, opts: { billed?: boolean } = {}): boolean {
  const p = productOf(products, id);
  if (!p || !Number.isInteger(day) || ownsCostume(s, id)) return false;
  ensureCostumes(s).owned.push({ id, day, ...(p.price !== undefined ? { price: p.price } : {}), billed: opts.billed ?? true });
  return true;
}
/** 아직 값을 안 낸 의상의 값(콘서트 결산이 한 번만 더함). */
export const unbilledCost = (s: GameState, id: string): number => {
  const o = s.costumes?.owned.find((x) => x.id === id);
  return o && !o.billed ? o.price ?? 0 : 0;
};
export function markBilled(s: GameState, id: string): void {
  const o = s.costumes?.owned.find((x) => x.id === id);
  if (o) o.billed = true;
}

const key = (member: string, costume: string) => `${member}|${costume}`;

/** 멤버가 이 의상을 입은 횟수(접은 기록 + 남은 기록). */
export function wearCount(s: GameState, member: string, costume: string): number {
  const c = s.costumes;
  if (!c) return 0;
  return (c.tally[key(member, costume)] ?? 0) + c.worn.filter((w) => w.member === member && w.costume === costume).length;
}

function fold(c: CostumeState, R: Rules): void {
  const { logCap, foldKeep } = R.costumes;
  if (c.worn.length <= logCap) return;
  const cut = c.worn.length - Math.min(foldKeep, logCap);
  for (const w of c.worn.slice(0, cut)) {
    const k = key(w.member, w.costume);
    c.tally[k] = (c.tally[k] ?? 0) + 1;
    c.foldedDay = Math.max(c.foldedDay ?? 0, w.day);
  }
  c.worn = c.worn.slice(cut);
}

/**
 * 착용 기록 한 줄. 필요한 것: 실제(승인) 의상 id · 이미 가진 의상 · 있는 멤버 · 무대 당일(day, 오늘 이전) · 무대 종류.
 * 같은 날 · 멤버 · 의상 · 무대 종류는 한 번만. 새로 남겼으면 true. 흐름에서 자동으로 부르지 않음(화면 · 무대 흐름이 사실을 넘길 때만).
 */
export function recordWear(s: GameState, R: Rules, e: WearEntry, products: readonly CostumeProduct[]): boolean {
  if (productOf(products, e.costume)?.member !== e.member || !ownsCostume(s, e.costume) || !s.members.some((m) => m.id === e.member)) return false;
  if (!Number.isInteger(e.day) || e.day > s.day || !STAGES.includes(e.stage)) return false;
  const c = ensureCostumes(s);
  if (c.foldedDay !== undefined && e.day < c.foldedDay) return false;
  if (c.worn.some((w) => w.day === e.day && w.member === e.member && w.costume === e.costume && w.stage === e.stage)) return false;
  c.worn.push({ day: e.day, member: e.member, costume: e.costume, stage: e.stage });
  fold(c, R);
  return true;
}

/** 승인된 전용 상품만 묶는다. 상품 식별자만 남은 옛 저장도 현재 카탈로그로 판정한다. */
export function setComplete(s: GameState, R: Rules, setId: string, products: readonly CostumeProduct[]): boolean {
  if (!setId.trim() || !s.members.length) return false;
  const items = eligibleProducts(products).filter(p => p.setId === setId && ownsCostume(s, p.id));
  return s.members.every(m => items.some(p => p.member === m.id && wearCount(s, m.id, p.id) >= R.costumes.setMin));
}

export function completedSets(s: GameState, R: Rules, products: readonly CostumeProduct[]): string[] {
  const ids = new Set(products.flatMap(p => p.setId ? [p.setId] : []));
  return [...ids].filter(id => setComplete(s, R, id, products));
}
