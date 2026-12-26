// DEC-129 ③ 인지도가 여는 문 · 단골 등급의 가벼운 값 읽기(가져오는 것이 적어 어디서든 불러도 고리가 안 생김). 숨김 값은 안 읽음: 보이는 값 「인기」(group.popularity)만.
import recJson from '../../data/recognition.json';
import type { Rules } from './config';
import type { Effects } from './effects';
import type { GameState } from './model';

export type GateId = 'low' | 'mid' | 'high' | 'top';
export interface RecognitionRules {
  gates: { id: GateId; at: number; pay: number }[];
  doors: Partial<Record<GateId, string>>;
  payTasks: string[];
  clients: { levels: number[]; payPerLevel: number; weightPerLevel: number };
  barSteps: number;
  /** DEC-132 인기 오름 체감(데뷔 평가 기준 26 위부터): 인기 구간별 배수(at 오름차순, 사이는 직선). */
  postDebutGain: { at: number; mult: number }[];
  /** DEC-159 팬덤 오름 체감: 팬덤 구간별 배수(같은 꼴). 없으면 1. */
  fandomGain?: { at: number; mult: number }[];
  /** DEC-159 신뢰도(rapport) 오름 체감: 지금 신뢰도 구간별 배수(같은 꼴). 없으면 1. */
  rapportGain?: { at: number; mult: number }[];
  /** DEC-411 인기 · 팬덤을 보이는 점수로: scale = 줄어들기 전 1에 몇 점, band = 활동(업무) 한 번에 오르는 점수, ease = 원래 양이 클수록 위쪽으로 가는 정도 */
  crowd?: { scale: number; band: [number, number]; ease: number };
}
export const RECOG_TEXT = recJson as unknown as {
  bar: string; allOpen: string; doors: Record<string, string>; locked: string; client: string[]; open: Record<string, string>;
};

const idx = (R: Rules, id: GateId | string): number => Math.max(0, R.recognition.gates.findIndex((g) => g.id === id));

/** 지금 인기에서 읽은 단계 번호(0 낮음 ~ 3 아주 높음). */
export function derivedTier(st: GameState, R: Rules): number {
  const G = R.recognition.gates;
  let t = 0;
  for (let i = 0; i < G.length; i++) if (st.group.popularity >= G[i]!.at) t = i;
  return t;
}
/** 쓰는 단계: 지금 인기 단계와 한 번 열었던 단계 중 높은 쪽(저장 칸 없는 옛 판은 지금 인기로만). */
export const tierNow = (st: GameState, R: Rules): number => Math.max(derivedTier(st, R), st.recog?.best ?? 0);
export const tierId = (st: GameState, R: Rules): GateId => R.recognition.gates[tierNow(st, R)]!.id;
export const tierAtLeast = (st: GameState, R: Rules, gate: GateId | undefined): boolean => !gate || tierNow(st, R) >= idx(R, gate);
const debuted = (st: GameState): boolean => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
/** 방식 잠금용: 데뷔 준비 중에는 문이 안 잠김(데뷔 평가 인기 기준을 채우는 길이 막히면 안 됨). 데뷔 뒤부터 단계를 봄. */
export const gateOpen = (st: GameState, R: Rules, gate: GateId | undefined): boolean => !gate || !debuted(st) || tierAtLeast(st, R, gate);

/** 아침마다: 새로 열린 단계를 저장하고, 새로 열린 문 이름 키를 돌려줌(알림용). */
export function noteTier(st: GameState, R: Rules): GateId[] {
  const t = derivedTier(st, R);
  const was = st.recog?.best ?? 0;
  if (t <= was && st.recog) return [];
  const s = (st.recog ??= { best: 0, clients: {}, doors: {} });
  const opened: GateId[] = [];
  for (let i = was + 1; i <= t; i++) { const id = R.recognition.gates[i]!.id; s.doors[id] = st.day; opened.push(id); }
  s.best = Math.max(was, t);
  return opened;
}

// ── 단골 등급 ─────────────────────────────────────────
export const clientCount = (st: GameState, task: string): number => st.recog?.clients[task] ?? 0;
export function clientLevel(st: GameState, R: Rules, task: string): number {
  const n = clientCount(st, task);
  return R.recognition.clients.levels.filter((x) => n >= x).length;
}
/** 돈 버는 일을 성공으로 마침 → 횟수 +1. payTasks만. */
export function noteClient(st: GameState, R: Rules, task: string): void {
  if (!R.recognition.payTasks.includes(task)) return;
  const s = (st.recog ??= { best: derivedTier(st, R), clients: {}, doors: {} });
  s.clients[task] = (s.clients[task] ?? 0) + 1;
}
/** 섭외 카드가 뽑힐 몫(1 + 단골 등급 × weightPerLevel). */
export const clientWeight = (st: GameState, R: Rules, task: string): number => 1 + clientLevel(st, R, task) * R.recognition.clients.weightPerLevel;

/** 이 업무의 보수 배수: 단계 배수 × (1 + 단골 등급 × payPerLevel). payTasks가 아니면 1. */
export function payMult(st: GameState, R: Rules, task: string): number {
  if (!R.recognition.payTasks.includes(task)) return 1;
  const g = R.recognition.gates[debuted(st) ? tierNow(st, R) : 0]!; // 단계 배수는 데뷔 뒤부터(데뷔 전 돈은 그대로)
  return g.pay * (1 + clientLevel(st, R, task) * R.recognition.clients.payPerLevel);
}
/** 효과 묶음에서 버는 돈(양수 co.balance)만 보수 배수로. 비용 · 그 밖 효과는 그대로. */
export function payEffects(st: GameState, R: Rules, task: string, eff: Effects): Effects {
  const m = payMult(st, R, task);
  const b = eff['co.balance'];
  return m === 1 || b === undefined || b <= 0 ? eff : { ...eff, 'co.balance': Math.round(b * m) };
}

// ── 홈 「다음 문」 막대 ───────────────────────────────
export interface NextDoor { key: string; name: string; filled: number; total: number }
/** 다음 단계 문까지 막대(칸 수). 모든 문이 열렸으면 null. 인기 숫자는 안 냄. */
export function nextDoor(st: GameState, R: Rules): NextDoor | null {
  const G = R.recognition.gates;
  const t = derivedTier(st, R);
  const next = G[t + 1];
  if (!next) return null;
  const key = R.recognition.doors[next.id] ?? next.id;
  const from = G[t]!.at, to = next.at;
  const total = R.recognition.barSteps;
  const f = Math.max(0, Math.min(1, (st.group.popularity - from) / Math.max(1, to - from)));
  return { key, name: RECOG_TEXT.doors[next.id] ?? key, filled: Math.min(total - 1, Math.floor(f * total)), total };
}
export const doorBar = (d: NextDoor): string => '▮'.repeat(d.filled) + '▯'.repeat(d.total - d.filled);

// ── DEC-132 인기 오름 체감(데뷔 평가 기준 26 위부터) ─────────────────────
/** 지금 인기에서 읽은 오름 배수(점 사이는 직선, 양 끝 밖은 끝 점 값). */
export function curveMult(P: { at: number; mult: number }[] | undefined, x: number): number {
  if (!P?.length) return 1;
  if (x <= P[0]!.at) return P[0]!.mult;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1]!, b = P[i]!;
    if (x <= b.at) return a.mult + ((b.mult - a.mult) * (x - a.at)) / Math.max(1e-9, b.at - a.at);
  }
  return P[P.length - 1]!.mult;
}
export const popGainMult = (R: Rules, pop: number): number => curveMult(R.recognition.postDebutGain, pop);
/** DEC-159 팬덤 · 신뢰도 오름 체감(오르는 변화만, 인기와 같은 꼴). 바뀌는 곳은 events.ts 한 군데. */
export const adjustFandom = (st: GameState, R: Rules, by: number): number =>
  by > 0 ? by * curveMult(R.recognition.fandomGain, st.group.fandom) : by;
export const adjustRapport = (R: Rules, cur: number, by: number): number =>
  by > 0 ? by * curveMult(R.recognition.rapportGain, cur) : by;
/** 인기 변화량 하나를 적용 전에 고침: 오르는 변화만 지금 인기에 맞는 배수로. 인기가 바뀌는 곳은 events.ts 한 군데라 여기서만 부름.
 *  데뷔 날짜로는 안 가름: 균형 플레이는 데뷔(약 83일) 전에 인기가 이미 60~80이라 데뷔 뒤만 줄이면 문이 안 늦춰짐. 대신 데뷔 평가 인기 기준(26)까지는 배수 1이라 그 앞 속도 · 첫 평가는 그대로. */
export const adjustPopularity = (st: GameState, R: Rules, by: number): number =>
  by > 0 ? by * popGainMult(R, st.group.popularity) : by;
