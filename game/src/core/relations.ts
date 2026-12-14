// 관계 값 · 분류 · 자연 변동. DEC-053 · 056 · 069 · 071. 경계 숫자는 config(가안).
import type { Rules } from './config';
import { clamp, type GameState, type MgrRel, type PairRel } from './model';

export type Band3 = '낮음' | '보통' | '높음';

/** 가드 · 크랙 · 기질 · 상태처럼 3띠로 나누는 값. */
export function band3(v: number, edges: { mid: number; high: number }): Band3 {
  if (v < edges.mid) return '낮음';
  if (v < edges.high) return '보통';
  return '높음';
}

/** 고저 판정(히스테리시스). prev가 없으면 최초 기준, 있으면 up/down 사이에서 이전 값 유지. */
export function hiLo(v: number, prev: boolean | undefined, r: Rules['hiLo']): boolean {
  if (prev === undefined) return v >= r.first;
  if (v >= r.up) return true;
  if (v < r.down) return false;
  return prev;
}

export const MGR_TYPE = { hh: '유대', hl: '존중', lh: '애착', ll: '무관심' } as const; // 이름 가안(bands.md)
export const PAIR_TYPE = { hh: '골든 듀오', hl: '소울메이트', lh: '라이벌', ll: '비즈니스' } as const; // DEC-071
export const LOYAL_STEPS = ['이탈', '고민', '유보', '잔류', '정착'] as const; // DEC-071

const key = (a: boolean, b: boolean) => (`${a ? 'h' : 'l'}${b ? 'h' : 'l'}`) as 'hh' | 'hl' | 'lh' | 'll';

export function mgrType(rel: MgrRel): string {
  const h = rel.high ?? { rapport: false, chemi: false };
  return MGR_TYPE[key(h.rapport, h.chemi)];
}
function hasMutualSupport(rel: PairRel, st: Pick<GameState, 'day' | 'memories'>, R: Rules): boolean {
  const earliest = st.day - R.soulmate.windowDays + 1;
  const evidence = new Map<string, { day: number; tag: string; a: boolean; b: boolean }>();
  for (const m of st.memories) {
    if (m.targetType !== 'pair' || m.eventDay < earliest || m.eventDay > st.day || m.learnedDay > st.day) continue;
    if (m.tag !== '상호_도움' && m.tag !== '갈등_해소') continue;
    const a = m.owner === rel.a && m.targets.includes(rel.b);
    const b = m.owner === rel.b && m.targets.includes(rel.a);
    if (!a && !b) continue;
    const id = JSON.stringify([m.eventId, m.eventDay, m.tag]);
    const prev = evidence.get(id);
    evidence.set(id, { day: m.eventDay, tag: m.tag, a: a || !!prev?.a, b: b || !!prev?.b });
  }
  const mutual = [...evidence.values()].filter((event) => event.a && event.b);
  return mutual.some((event) => event.tag === '상호_도움') &&
    new Set(mutual.map((event) => event.day)).size >= R.soulmate.mutualDays;
}

export function pairType(rel: PairRel, st: Pick<GameState, 'day' | 'memories'>, R: Rules): string {
  const h = rel.high ?? { combi: false, battle: false };
  const type = key(h.combi, h.battle);
  if (type !== 'hl') return PAIR_TYPE[type];
  if (rel.combi < R.soulmate.combiMin || !hasMutualSupport(rel, st, R)) {
    return PAIR_TYPE.ll;
  }
  return PAIR_TYPE.hl;
}
export function loyalStep(v: number, edges: number[]): (typeof LOYAL_STEPS)[number] {
  let i = 0;
  while (i < edges.length && v >= (edges[i] as number)) i++;
  return LOYAL_STEPS[i] as (typeof LOYAL_STEPS)[number];
}

/** 매니저 관계 단계 0~4. DEC-056 식, 경계 폭은 가안. */
export function stage(rel: MgrRel, width: number): number {
  const s = clamp((rel.rapport + rel.chemi - rel.guard) / 2);
  return Math.min(4, Math.floor(s / width));
}

/** 값이 바뀐 뒤 고저 이력을 다시 판정. 같은 값이면 결과가 같다(멱등). */
export function reclassify(st: GameState, R: Rules): void {
  for (const rel of Object.values(st.rel.mgr)) {
    const p = rel.high;
    rel.high = { rapport: hiLo(rel.rapport, p?.rapport, R.hiLo), chemi: hiLo(rel.chemi, p?.chemi, R.hiLo) };
  }
  for (const rel of Object.values(st.rel.pairs)) {
    const p = rel.high;
    rel.high = { combi: hiLo(rel.combi, p?.combi, R.hiLo), battle: hiLo(rel.battle, p?.battle, R.hiLo) };
  }
}

/** 하루치 자연 변동(DEC-069). 하한보다 높을 때만 줄고, 하한 아래 값은 그대로(자동 상승 없음). */
export function decayOneDay(st: GameState, day: number, R: Rules): void {
  const step = (cur: number, last: number, rule: Rules['decay'][keyof Rules['decay']]) => {
    if (!rule || rule.perDay === 0) return cur;
    if (day - last <= rule.graceDays) return cur;
    if (cur <= rule.floor) return cur;
    return Math.max(rule.floor, cur - rule.perDay);
  };
  for (const rel of Object.values(st.rel.mgr)) {
    rel.rapport = step(rel.rapport, rel.lastContact.rapport, R.decay.rapport);
    rel.chemi = step(rel.chemi, rel.lastContact.chemi, R.decay.chemi);
  }
  for (const rel of Object.values(st.rel.pairs)) {
    rel.combi = step(rel.combi, rel.lastContact.combi, R.decay.combi);
    rel.battle = step(rel.battle, rel.lastContact.battle, R.decay.battle);
  }
}

/** 경계심이 최근 days일 안에 오른 적이 있나(DEC-164). 기록이 없으면 오른 적 없음. */
export function guardRaisedWithin(rel: MgrRel, day: number, days: number): boolean {
  return rel.guardUpDay !== undefined && day - rel.guardUpDay < days;
}

/** G1 믿음이 쌓이면 풀림(DEC-164): 주가 바뀌는 날(7의 배수) 신뢰 「높음」 + 최근 경계 상승 없음 → 경계 −step, floor 아래로는 안 내림. reclassify 뒤에 부름. */
export function thawGuardWeekly(st: GameState, R: Rules): void {
  const T = R.guardThaw;
  if (st.day <= 0 || st.day % 7 !== 0) return;
  for (const rel of Object.values(st.rel.mgr)) {
    if (!rel.high?.rapport || rel.guard <= T.floor || guardRaisedWithin(rel, st.day, T.days)) continue;
    rel.guard = Math.max(T.floor, rel.guard - T.step);
  }
}
