// 27 트로피 전시(엔진만). 따로 저장하지 않고 이미 있는 기록에서 읽어 만든다: 주간 순위(activity.ranks) · 시상(activity.awards) · 콘서트 기록(concert.history).
// 상태를 바꾸지 않음(seen 같은 한 번 표시 칸도 그대로). 숨김 값(음원 점수)은 다시 보기 자료에서 뺀다. 화면 · 브라우저 API 없음.
import type { Rules } from './config';
import type { AwardResult, WeekRank } from './activity';
import type { ConcertResult } from './concert';
import { LIFE_TEXT } from './life';
import type { GameState } from './model';

export type TrophyKind = 'first_win' | 'show_win' | 'rookie' | 'main' | 'popular' | 'concert';
export interface Trophy { id: string; kind: TrophyKind; day: number; cycle?: number; award?: string; ref: string }
export type ReplayRank = Omit<WeekRank, 'music'>;
export type Replay =
  | { kind: 'rank'; rank: ReplayRank }
  | { kind: 'award'; award: AwardResult }
  | { kind: 'concert'; result: ConcertResult };

// life.json awards.kinds 순서 = 신인상 · 인기상 · 본상(activity.ts judgeAwards와 같음)
const PRIZE_KINDS: TrophyKind[] = ['rookie', 'popular', 'main'];
const rankRef = (r: Pick<WeekRank, 'cycle' | 'week'>) => `rank:${r.cycle}:${r.week}`;
const awardRef = (r: Pick<AwardResult, 'year' | 'award'>) => `award:${r.year}:${r.award}`;
const concertRef = (r: Pick<ConcertResult, 'day' | 'tier' | 'kind'>) => `concert:${r.day}:${r.tier}:${r.kind}`;
export const concertWon = (r: ConcertResult, R: Rules) => !r.cancelled && r.sell >= R.concert.result.mid.min;

export function trophiesOf(s: GameState, R: Rules): Trophy[] {
  const out: Trophy[] = [];
  const wins = (s.activity?.ranks ?? []).filter((r) => r.win).slice().sort((a, b) => a.day - b.day || a.cycle - b.cycle || a.week - b.week);
  wins.forEach((r, i) => {
    if (i === 0) out.push({ id: 'first_win', kind: 'first_win', day: r.day, cycle: r.cycle, ref: rankRef(r) });
    out.push({ id: rankRef(r), kind: 'show_win', day: r.day, cycle: r.cycle, ref: rankRef(r) });
  });
  const kinds = LIFE_TEXT.awards.kinds;
  for (const a of s.activity?.awards ?? []) {
    const prizes = a.prizes ?? (a.prize ? [a.prize] : []);
    for (const p of prizes) {
      const i = kinds.indexOf(p);
      const kind = i >= 0 ? PRIZE_KINDS[i] : undefined;
      if (kind) out.push({ id: `${awardRef(a)}:${kind}`, kind, day: a.day, award: a.award, ref: awardRef(a) });
    }
  }
  for (const c of s.concert?.history ?? []) {
    if (concertWon(c, R)) out.push({ id: concertRef(c), kind: 'concert', day: c.day, ref: concertRef(c) });
  }
  return out.sort((a, b) => a.day - b.day);
}

/** 트로피의 원래 장면 자료(복사본). 원본 상태 · seen은 건드리지 않음. */
export function replayOf(s: GameState, R: Rules, id: string): Replay | null {
  const t = trophiesOf(s, R).find((x) => x.id === id);
  if (!t) return null;
  if (t.ref.startsWith('rank:')) {
    const r = s.activity?.ranks.find((x) => rankRef(x) === t.ref);
    if (!r) return null;
    const { music: _hidden, ...rest } = r;
    return { kind: 'rank', rank: structuredClone(rest) };
  }
  if (t.ref.startsWith('award:')) {
    const a = s.activity?.awards.find((x) => awardRef(x) === t.ref);
    return a ? { kind: 'award', award: structuredClone(a) } : null;
  }
  const c = s.concert?.history.find((x) => concertRef(x) === t.ref);
  return c ? { kind: 'concert', result: structuredClone(c) } : null;
}
