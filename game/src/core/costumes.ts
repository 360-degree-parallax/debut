// 26 의상 컬렉션(엔진만). 목록은 데이터에서 만든다: 연습복 + 앨범 보드 visual 줄의 컴백 무대 의상. 새 그림 · 상품 · 글을 만들지 않는다(costume-guard.ts는 그대로).
// 가진 의상은 따로 저장하지 않고 팀 앨범 기록(team.plans)에서 읽는다. 새로 저장하는 것은 착용 기록뿐. 화면 · 브라우저 API 없음.
import { visuals } from './album-board';
import type { Rules } from './config';
import type { GameState } from './model';

export type WearStage = 'show' | 'concert' | 'shoot';
export interface WearEntry { day: number; member: string; costume: string; stage: WearStage }
export interface CostumeState {
  worn: WearEntry[];
  /** 접은 옛 기록: `멤버|의상` → 횟수 */
  tally: Record<string, number>;
  /** 접은 가장 늦은 날(이보다 이른 날의 기록은 다시 받지 않음) */
  foldedDay?: number;
}
export interface CostumeRules { setMin: number; logCap: number; foldKeep: number }

export const TRAINING = 'training';
export const stageCostumeId = (visual: string) => `stage:${visual}`;

export interface CostumeDef { id: string; kind: 'training' | 'stage'; visual?: string }
/** 목록 전체: 연습복 + 앨범 보드 visual마다 한 벌. */
export const CATALOG: readonly CostumeDef[] = [
  { id: TRAINING, kind: 'training' },
  ...visuals.map((v) => ({ id: stageCostumeId(v.visual), kind: 'stage' as const, visual: v.visual })),
];
export const isCostume = (id: string) => CATALOG.some((c) => c.id === id);

export function ensureCostumes(s: GameState): CostumeState {
  return (s.costumes ??= { worn: [], tally: {} });
}

/** 가진 의상: 연습복 + 팀 앨범 기록에 나온 컴백 의상(저장 칸 없이 읽음). */
export function ownedCostumes(s: GameState): string[] {
  const out = new Set<string>([TRAINING]);
  for (const p of s.team?.plans ?? []) {
    const id = p.album ? stageCostumeId(p.album.visual) : '';
    if (isCostume(id)) out.add(id);
  }
  for (const r of s.activity?.records ?? []) {
    const id = r.albumPlan ? stageCostumeId(r.albumPlan.visual) : '';
    if (isCostume(id)) out.add(id);
  }
  return CATALOG.filter((c) => out.has(c.id)).map((c) => c.id);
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

/** 착용 기록 한 줄. 같은 날 · 멤버 · 의상 · 무대 종류는 한 번만(다시 불러도 같음). 새로 남겼으면 true. */
export function recordWear(s: GameState, R: Rules, e: WearEntry): boolean {
  if (!isCostume(e.costume) || !s.members.some((m) => m.id === e.member)) return false;
  const c = ensureCostumes(s);
  if (c.foldedDay !== undefined && e.day < c.foldedDay) return false;
  if (c.worn.some((w) => w.day === e.day && w.member === e.member && w.costume === e.costume && w.stage === e.stage)) return false;
  c.worn.push({ ...e });
  fold(c, R);
  return true;
}

/** 컴백 무대 훅(기록만): 이번 컴백 앨범의 의상을 멤버 전원이 입은 것으로. 다른 값은 건드리지 않음. */
export function recordComebackWear(s: GameState, R: Rules, comeback: number | null | undefined): void {
  if (comeback == null) return;
  const visual = s.team?.plans.find((p) => p.comeback === comeback)?.album?.visual;
  if (!visual) return;
  for (const m of s.members) recordWear(s, R, { day: s.day, member: m.id, costume: stageCostumeId(visual), stage: 'show' });
}

/** 세트 완성: 모든 멤버가 같은 의상을 setMin번 이상 입음. */
export const setComplete = (s: GameState, R: Rules, costume: string): boolean =>
  isCostume(costume) && s.members.length > 0 && s.members.every((m) => wearCount(s, m.id, costume) >= R.costumes.setMin);

export const completedSets = (s: GameState, R: Rules): string[] => CATALOG.filter((c) => setComplete(s, R, c.id)).map((c) => c.id);
