// 실시간 재화 「활력」(DEC-147, 작업 이름 vigor — 게임 안 매니저 「기력」 · 멤버 「체력」과 다른 것). 계정 단위.
// 새 주를 시작할 때 1 씀(같은 주를 이어 하거나 편성을 고쳐도 다시 안 씀) · 30분에 1 참 · 최대 8(패스 중 16) — 값은 rules.vigor(DEC-169, UX-09)
// 첫 주(튜토리얼 DAY 1~7)는 무료 · 새 계정은 가득 시작.
// 엔진은 시계 · 브라우저 API를 읽지 않음: 시각(ms)과 로컬 날짜(YYYY-MM-DD)는 화면이 넘김. 타이머 없이 저장된 시각에서 늦게 계산.
// 값은 config/rules.json의 vigor(전부 가안). 저장은 ui/vigor-store.ts.

export interface VigorRules {
  cap: number;
  passCap: number;
  energyRegenMinutes: number;
  /** 새 주를 시작할 때 쓰는 양(DEC-169). */
  weekCost: number;
  tutorialDays: number;
  adRefill: number;
  adPerDay: number;
  adWaitSec: number;
}

export interface Vigor {
  version: 2;
  /** 마지막 계산 시점의 값. 최대치를 넘을 수 있음(패스가 끝난 뒤 남은 몫). */
  value: number;
  /** 다음 1이 차기 시작한 기준 시각(ms). 가득 차 있으면 의미 없음(계산할 때 지금으로 당김). */
  at: number;
  /** 광고로 채운 날(로컬 YYYY-MM-DD)과 그날 횟수. */
  adDate: string | null;
  adCount: number;
}

export interface VigorState {
  value: number;
  cap: number;
  /** 다음 1이 찰 때까지(ms). 최대치 이상이면 null. */
  nextInMs: number | null;
  /** 최대치까지 다 찰 때까지(ms). 이미 최대치 이상이면 0. */
  fullInMs: number;
}

export const VIGOR_VERSION = 2 as const;
/** 1판(최대 7 · 패스 14) 저장의 「가득」을 새 최대치로 옮길 때 쓰는 옛 값. */
const V1_CAP = 7, V1_PASS_CAP = 14;

export const capOf = (R: VigorRules, passActive: boolean): number => (passActive ? R.passCap : R.cap);
/** 내부 날 번호(0 = DAY 1) 기준. 첫 tutorialDays일은 무료. */
export const isTutorialDay = (day: number, R: VigorRules): boolean => day < R.tutorialDays;

/** 주 번호를 매길 기준 날(그 주의 첫날, 내부 번호). 달력 요일은 화면 · 엔진이 계산해 넘긴다(weekStartOf). */
export type WeekKey = number;
/**
 * 이 날을 시작하려면 활력을 써야 하나. 첫 주(튜토리얼)는 무료, 이미 값을 낸 주(paidWeek)를 이어 하면 무료.
 * weekKey = 시작할 날이 속한 주의 첫날.
 */
export function weekCharge(day: number, weekKey: WeekKey, paidWeek: WeekKey | undefined, R: VigorRules): 'free' | 'paid' | 'charge' {
  if (isTutorialDay(day, R)) return 'free';
  return paidWeek === weekKey ? 'paid' : 'charge';
}

/** 새 계정: 가득 찬 값으로 시작(튜토리얼 뒤 며칠 막힘 없이). */
export function newVigor(nowMs: number, R: VigorRules): Vigor {
  return { version: VIGOR_VERSION, value: R.cap, at: nowMs, adDate: null, adCount: 0 };
}

/** 저장 글에서 읽기. 깨졌으면 새 계정처럼. */
export function parseVigor(raw: string | null, nowMs: number, R: VigorRules): Vigor {
  if (!raw) return newVigor(nowMs, R);
  try {
    const j = JSON.parse(raw) as Partial<Omit<Vigor, 'version'>> & { version?: number };
    if ((j.version !== VIGOR_VERSION && j.version !== 1) || !Number.isFinite(j.value) || !Number.isFinite(j.at)) return newVigor(nowMs, R);
    let value = Math.max(0, Math.floor(j.value!));
    // 1판(최대 7/14, 하루마다 씀) → 2판: 가득 차 있던 값만 새 최대치로 올림. 그 밖의 값과 차오르던 시각은 그대로(UX-09)
    if (j.version === 1) value = value >= V1_PASS_CAP ? Math.max(value, R.passCap) : value === V1_CAP ? R.cap : value;
    return { version: VIGOR_VERSION, value, at: j.at!, adDate: typeof j.adDate === 'string' ? j.adDate : null, adCount: Math.max(0, Math.floor(j.adCount ?? 0)) };
  } catch { return newVigor(nowMs, R); }
}

/** 읽기용 계산(저장값은 안 바꿈). 시계가 거꾸로 가면 지난 시간 0으로 봄 — 음수로 차지 않음. */
export function vigorState(v: Vigor, nowMs: number, R: VigorRules, passActive = false): VigorState {
  const cap = capOf(R, passActive);
  const step = R.energyRegenMinutes * 60000;
  // 최대치 이상(패스가 끝난 뒤 남은 몫 포함)이면 더 차지 않음. 최대치 아래로 내려올 때까지 그대로 둠
  if (v.value >= cap) return { value: v.value, cap, nextInMs: null, fullInMs: 0 };
  const elapsed = Math.max(0, nowMs - v.at);
  const gained = Math.floor(elapsed / step);
  const value = Math.min(cap, v.value + gained);
  if (value >= cap) return { value, cap, nextInMs: null, fullInMs: 0 };
  const nextInMs = step - (elapsed % step);
  return { value, cap, nextInMs, fullInMs: nextInMs + (cap - value - 1) * step };
}

/** 저장값에 계산 결과를 반영(쓰기 전에 부름). 남은 분 단위는 버리지 않고 이어 감. */
export function settle(v: Vigor, nowMs: number, R: VigorRules, passActive = false): VigorState {
  const st = vigorState(v, nowMs, R, passActive);
  const step = R.energyRegenMinutes * 60000;
  if (st.nextInMs === null) v.at = nowMs; // 가득 → 다음에 내려오면 그때부터 셈
  else v.at = nowMs - (step - st.nextInMs); // 이미 찬 몫만 빼고 나머지 경과 유지(앞으로 간 시계는 지금으로 당김)
  v.value = st.value;
  return st;
}

export type SpendResult = { ok: true; free: boolean } | { ok: false; nextInMs: number | null; need: number };

/** 새 주를 시작할 때(DEC-169). free = 첫 주 · 이미 낸 주. 모자라면 막고 아무것도 안 바꿈. */
export function spendWeek(v: Vigor, nowMs: number, R: VigorRules, passActive: boolean, free: boolean): SpendResult {
  if (free) return { ok: true, free: true };
  const st = settle(v, nowMs, R, passActive);
  if (v.value < R.weekCost) return { ok: false, nextInMs: st.nextInMs, need: R.weekCost };
  v.value -= R.weekCost; // 최대치 위에서 쓰면 남는 몫부터 줄어듦. 아래로 내려오면 at(=지금)부터 다시 참
  return { ok: true, free: false };
}

export type AdResult = { ok: true; added: number } | { ok: false; reason: 'full' | 'limit' };

/** 오늘(로컬 날짜) 남은 광고 횟수. */
export function adsLeft(v: Vigor, localDate: string, R: VigorRules): number {
  return v.adDate === localDate ? Math.max(0, R.adPerDay - v.adCount) : R.adPerDay;
}

/** 보상형 광고를 다 본 뒤 채움. 하루 횟수 제한. 이미 최대치면 거절(헛되이 횟수만 쓰지 않게). 최대치를 넘겨 채우지는 않음. */
export function adRefill(v: Vigor, nowMs: number, localDate: string, R: VigorRules, passActive = false): AdResult {
  if (adsLeft(v, localDate, R) <= 0) return { ok: false, reason: 'limit' };
  const st = settle(v, nowMs, R, passActive);
  if (st.value >= st.cap) return { ok: false, reason: 'full' };
  const added = Math.min(R.adRefill, st.cap - v.value);
  v.value += added;
  if (v.adDate !== localDate) { v.adDate = localDate; v.adCount = 0; }
  v.adCount += 1;
  return { ok: true, added };
}
