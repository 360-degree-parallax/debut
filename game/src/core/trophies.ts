// 27 트로피 전시(엔진만). 실제로 이긴 일 · 받은 상만 트로피다. 1위 후보(지명)는 트로피가 아니라 따로 읽는 기록(nominationsOf).
// 읽는 곳: 주간 순위(activity.ranks, 활동이 바뀌면 비워짐) · 활동 기록(activity.records, 8개까지) · 시상(activity.awards) · 보관(s.trophies, syncTrophies가 채움).
// 옛 저장(보관 칸 · prizes · 활동 기록 일부가 없음)도 있는 것만으로 목록이 복원된다. 첫 1위는 한 번만(그 1위가 곧 first_win, 같은 사건을 둘로 세지 않음).
// 콘서트 트로피는 미확정: rules.json `concert.trophy`가 꺼져 있으면(기본) 목록에 넣지 않는다. 다시 보기는 상태 · 보상을 바꾸지 않음. 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import type { AwardResult, CycleRecord, WeekRank } from './activity';
import type { ConcertResult } from './concert';
import { LIFE_TEXT } from './life';
import type { GameState } from './model';

export type TrophyKind = 'first_win' | 'show_win' | 'rookie' | 'main' | 'popular' | 'concert';
export interface Trophy { id: string; kind: TrophyKind; day: number; cycle?: number; award?: string; ref: string }
export type ReplayRank = Omit<WeekRank, 'music'>;
export type Replay =
  | { kind: 'rank'; rank: ReplayRank }
  | { kind: 'cycle'; record: Omit<CycleRecord, 'albumPlan' | 'concept'> }
  | { kind: 'award'; award: AwardResult }
  | { kind: 'concert'; result: ConcertResult };
/** 보관 한 줄: 트로피 + 그때의 다시 보기 자료(원본이 사라져도 남음). */
export interface TrophyKeep { trophy: Trophy; replay: Replay }
export interface TrophyState { kept: TrophyKeep[] }
/** 1위 후보(지명) — 트로피 아님. */
export interface Nomination { cycle: number; week: number; day: number; rank: number }

// life.json awards.kinds 순서 = 신인상 · 인기상 · 본상(activity.ts judgeAwards와 같음)
const PRIZE_KINDS: TrophyKind[] = ['rookie', 'popular', 'main'];
const rankRef = (r: Pick<WeekRank, 'cycle' | 'week'>) => `rank:${r.cycle}:${r.week}`;
const cycleRef = (cycle: number) => `cycle:${cycle}`;
const awardRef = (r: Pick<AwardResult, 'year' | 'award'>) => `award:${r.year}:${r.award}`;
const concertRef = (r: Pick<ConcertResult, 'day' | 'tier' | 'kind'>) => `concert:${r.day}:${r.tier}:${r.kind}`;
export const concertWon = (r: ConcertResult, R: Rules) => !r.cancelled && r.sell >= R.concert.result.mid.min;
const isWin = (t: Trophy) => t.kind === 'first_win' || t.kind === 'show_win';

const stripRank = (r: WeekRank): ReplayRank => { const { music: _hidden, ...rest } = r; return structuredClone(rest); };
const stripRecord = (r: CycleRecord): Omit<CycleRecord, 'albumPlan' | 'concept'> => { const { albumPlan: _a, concept: _c, ...rest } = r; return structuredClone(rest); };

/** 지금 상태에서 읽히는 후보들(첫 1위 표시 전). 새 객체만 만들고 상태는 안 바꿈. */
function derive(s: GameState, R: Rules): TrophyKeep[] {
  const out: TrophyKeep[] = [];
  const ranks = s.activity?.ranks ?? [];
  const rankCycles = new Set(ranks.filter((r) => r.win).map((r) => r.cycle));
  for (const r of ranks) if (r.win) out.push({ trophy: { id: rankRef(r), kind: 'show_win', day: r.day, cycle: r.cycle, ref: rankRef(r) }, replay: { kind: 'rank', rank: stripRank(r) } });
  // 순위표가 이미 비워진 지난 활동: 활동 기록의 win만 남아 있음(주차는 모름 → 활동당 한 번)
  for (const rec of s.activity?.records ?? []) {
    if (rec.win && !rankCycles.has(rec.cycle)) out.push({ trophy: { id: cycleRef(rec.cycle), kind: 'show_win', day: rec.end, cycle: rec.cycle, ref: cycleRef(rec.cycle) }, replay: { kind: 'cycle', record: stripRecord(rec) } });
  }
  const kinds = LIFE_TEXT.awards.kinds;
  for (const a of s.activity?.awards ?? []) {
    const prizes = a.prizes ?? (a.prize ? [a.prize] : []); // 옛 저장은 prize 하나
    for (const p of prizes) {
      const i = kinds.indexOf(p);
      const kind = i >= 0 ? PRIZE_KINDS[i] : undefined;
      if (kind) out.push({ trophy: { id: `${awardRef(a)}:${kind}`, kind, day: a.day, award: a.award, ref: awardRef(a) }, replay: { kind: 'award', award: structuredClone(a) } });
    }
  }
  if (R.concert.trophy) {
    for (const c of s.concert?.history ?? []) if (concertWon(c, R)) out.push({ trophy: { id: concertRef(c), kind: 'concert', day: c.day, ref: concertRef(c) }, replay: { kind: 'concert', result: structuredClone(c) } });
  }
  return out;
}

/** 보관 + 지금 읽히는 것을 합침(같은 id는 보관본 우선). 이긴 일 중 가장 이른 하나만 first_win. */
function merge(s: GameState, R: Rules): TrophyKeep[] {
  const byId = new Map<string, TrophyKeep>();
  for (const k of s.trophies?.kept ?? []) byId.set(k.trophy.id, k);
  const wasFirst = (s.trophies?.kept ?? []).find((k) => k.trophy.kind === 'first_win');
  const kept = [...byId.values()];
  const keptRefs = new Set(kept.map((k) => k.trophy.ref));
  const keptCycles = new Set(kept.filter((k) => isWin(k.trophy)).map((k) => k.trophy.cycle));
  for (const d of derive(s, R)) {
    if (keptRefs.has(d.trophy.ref) && !byId.has(d.trophy.id)) continue; // 같은 일이 first_win 이름으로 보관됨
    if (d.trophy.ref.startsWith('cycle:') && keptCycles.has(d.trophy.cycle)) continue; // 주차 기록이 이미 보관됨
    if (!byId.has(d.trophy.id)) byId.set(d.trophy.id, d);
  }
  const all = [...byId.values()].map((k) => ({ trophy: { ...k.trophy }, replay: k.replay }));
  const wins = all.filter((k) => isWin(k.trophy)).sort((a, b) => a.trophy.day - b.trophy.day || (a.trophy.cycle ?? 0) - (b.trophy.cycle ?? 0));
  // 이미 first_win으로 보관된 사건이 있으면 그대로, 없으면 가장 이른 이긴 일. 나머지는 show_win.
  const first = wasFirst ? wins.find((k) => k.trophy.ref === wasFirst.trophy.ref) ?? wins[0] : wins[0];
  for (const k of wins) {
    if (k === first) { k.trophy.id = 'first_win'; k.trophy.kind = 'first_win'; } else { k.trophy.id = k.trophy.ref; k.trophy.kind = 'show_win'; }
  }
  return all.sort((a, b) => a.trophy.day - b.trophy.day);
}

/** 트로피 목록(읽기만). 후보 지명 · 미확정 종류(콘서트, 규칙이 꺼져 있을 때)는 넣지 않음. */
export const trophiesOf = (s: GameState, R: Rules): Trophy[] => merge(s, R).map((k) => k.trophy);

/** 1위 후보(지명)만 · 이긴 주는 뺌. 현재 활동의 순위표에서만 읽을 수 있음. */
export const nominationsOf = (s: GameState): Nomination[] =>
  (s.activity?.ranks ?? []).filter((r) => r.nominee && !r.win).map((r) => ({ cycle: r.cycle, week: r.week, day: r.day, rank: r.rank }));

/**
 * 보관하기(활동이 바뀌어 순위표가 비워지기 전에 · 시상 뒤에 흐름이 부름). 보관 칸만 바꾸고 다른 값 · 보상은 안 건드림.
 * 같은 일은 한 번만(여러 번 불러도 같음). 새로 보관한 줄 수를 돌려줌.
 */
export function syncTrophies(s: GameState, R: Rules): number {
  const next = merge(s, R);
  const before = s.trophies?.kept.length ?? 0;
  if (!next.length && !s.trophies) return 0;
  s.trophies = { kept: next };
  return next.length - before;
}

/** 트로피의 원래 장면 자료(복사본, 읽기만). 원본 상태 · seen · 보상은 건드리지 않음. */
export function replayOf(s: GameState, R: Rules, id: string): Replay | null {
  const k = merge(s, R).find((x) => x.trophy.id === id);
  return k ? structuredClone(k.replay) : null;
}
