import { levelOf, teamLevel } from './member-level';
// 지표 하나로 읽고 쓰기: 있던 값(호감도 · 체력 · 보컬 …)과 이벤트 툴에서 만든 새 지표(v.…)를 같은 함수로 다룬다.
import json from '../../data/event-db.json';
import type { Rules } from './config';
import type { LineEdit } from './event-edits';
import { expandOne } from './event-expand';
import { applyEvent } from './events';
import { ensureTrack } from './idol';
import { REL_LABEL, SKILL_LABEL, STATE_LABEL } from './labels';
import { APT_NAME, SKILL_NAME } from './manager';
import { clamp, type GameState, type SkillId } from './model';
import { isOutsider, meet, outsideRel } from './outside';
import { points } from './points';
import { reclassify } from './relations';
import { hashStr, Rng } from './rng';
import { storyWeek, WEEK_STAT } from './story-week';

export interface StatDef { name: string; who: 'team' | 'member'; type: 'num' | 'flag'; init: number; min: number; max: number; desc?: string; group?: string }
export type Val = number | { rand: [number, number] } | { stat: string; who: string };
export interface StatSet { stat: string; who: string; op: '=' | '+' | '-' | '*' | '/' | '%'; a: Val }
export type { StatSet as Set };
export type Atom = { stat: string; who: string; grade: import('./reach').Grade; fallback: number }
  | { stat: string; who: string; min?: number; max?: number; not?: true }
  /** 지표끼리 견주기. min · max · not과 함께 쓰지 않는다 */
  | { stat: string; who: string; cmp: '>' | '>=' | '=' | '!=' | '<=' | '<'; to: { stat: string; who: string } } | { ev: string; beat?: string; ans?: string; not?: true }
  | { in: string; not?: true }; // 그 멤버가 지금 팀에 있는가
export type Cond = Atom | { during: { day: number; until: number } } | { all: Cond[] } | { any: Cond[] };
/** by = 「멤버마다 하나씩」 이벤트에서 멤버별로 다른 글. 펼칠 때 text · label에 들어간다 */
export interface Say { c: 'say'; who: string; text: string; by?: Record<string, string>; mood?: string; only?: Cond }
export interface Opt { id: string; label: string; by?: Record<string, string>; fx?: StatSet[]; list?: Say[]; go?: string; if?: Cond }
/** if가 있으면 그 조건, 없으면 min. 둘 다 없는 마지막 갈래 = 그 밖 */
export interface Arm { id: string; min?: number; if?: Cond; go?: string }
export type Cmd = Say | { c: 'ask'; opts: Opt[] } | ({ c: 'set' } & StatSet) | { c: 'if'; stat?: string; who?: string; arms: Arm[] };
export interface EventDef { title: string; kind: '장면' | 'LINK' | 'PULSE' | '메일'; who?: string[]; /** 있으면 이 멤버마다 하나씩. 자료 안의 'me' = 그 멤버 */ for?: string[]; art?: string; room?: string; cond?: Cond; /** 매니저와의 관계 이벤트: 이 멤버와 stage단계(0~4)부터 나온다 */ bond?: { who: string; stage: number }; cmds: Cmd[] }
export interface EventDb {
  stats: Record<string, StatDef>;
  maps: Record<string, { name: string; lanes: string[] }>;
  events: Record<string, EventDef>;
  start: Record<string, Record<string, number>>;
  marks: Record<string, { limits?: Record<string, { min: number; grade?: import('./reach').Grade; weeks?: Record<string, import('./reach').Grade> }>; if?: Cond; fx?: Record<string, StatSet[]>; at?: { day: number; until?: number } }>;
  lines: Record<string, LineEdit[]>;
}
/** 언제나 부를 때 읽는다. 테스트 플레이와 시험이 제자리에서 바꾼다 */
export const DB = json as unknown as EventDb;
/** 바뀐 뒤 화면에 그릴 값. max가 없으면 100, min이 없으면 0 */
export interface FxGauge { who: string; key: string; label: string; by: number; now: number; min?: number; max?: number; /** 기록에 적을 이름 */ name?: string }
export type StoryState = NonNullable<GameState['story']>;

const GROUP: Record<string, string> = { popularity: '인기', fandom: '팬덤', opinion: '여론' };
const LABEL: Record<string, string> = { ...REL_LABEL, ...STATE_LABEL, ...SKILL_LABEL, ...GROUP };
const mem = (s: GameState, id: string) => s.members.find((m) => m.id === id);
const r1 = (n: number) => Math.round(n * 10) / 10;

export const defOf = (k: string): StatDef | undefined => DB.stats[k];
/** 이벤트 하나(e.x 또는 멤버의 것 e.x@T01) */
export const eventOf = (id: string): EventDef | undefined => expandOne(DB.events, id);
/** 씨앗은 s.rng를 읽기만 한다. 이벤트가 난수를 써도 뒤의 연습 · 손패는 달라지지 않는다 */
/** 툴에서 만든 매니저와의 관계 이벤트를 마지막으로 본 날. 없으면 -99 */
export const lastBond = (s: GameState): number => Math.max(-99, ...Object.entries(s.story?.seen ?? {}).filter(([id]) => { const b = DB.events[id]?.bond; return b && !isOutsider(s, b.who); }).map(([, day]) => day));
export const storyOf = (s: GameState): StoryState => (s.story ??= { rng: hashStr(`story:${s.rng}:${s.day}`), vars: {}, seen: {}, runs: {}, due: [] });

/** 있던 지표가 들어 있는 칸. 숨긴 값(신임 · 양심 …)과 떠난 멤버는 없는 것으로 본다 */
function box(s: GameState, who: string, k: string): Record<string, number> | undefined {
  const m = mem(s, who);
  const b = who === 'team' ? k in GROUP && s.group : who === 'company' ? k === 'balance' && s.company
    : who === 'manager' ? (k in APT_NAME ? s.manager.apt : k in SKILL_NAME && s.manager.xp)
    : !m && k in REL_LABEL && isOutsider(s, who) ? outsideRel(s, who)
    : m && (k in REL_LABEL ? s.rel.mgr[who] : k in STATE_LABEL ? m.state : k in SKILL_LABEL && m.skills);
  return (b || undefined) as Record<string, number> | undefined;
}
const varKey = (d: StatDef, who: string, k: string) => `${d.who === 'team' ? 'team' : who}.${k}`;
/** 이 지표에 넣을 수 있는 값으로: 최소 · 최대 · 실력 천장 */
function fit(s: GameState, who: string, k: string, v: number): number {
  const d = defOf(k);
  if (d) return clamp(d.type === 'flag' ? Math.round(v) : r1(v), d.min, d.max);
  if (k === 'balance') return Math.round(v);
  if (who === 'manager' && k in SKILL_NAME) return Math.max(0, v);
  return k in SKILL_LABEL ? clamp(v, 0, mem(s, who)!.potential.ceiling[k as SkillId]) : r1(clamp(v));
}

// 레벨은 조건 전용. 파생값을 story.vars에 복사하지 않는다.
const levelKey = (k:string) => k==='memberLevel' || k==='memberXp' || k==='teamLevel' || k===WEEK_STAT;
/** 조건과 견줄 값. 팀 기준 레벨은 평균이라 39.75가 40을 넘기지 않게 그대로 두고, 나머지는 화면처럼 정수로 */
export const exact = (k: string, v: number): number => k === 'teamLevel' ? v : Math.round(v);
export function read(s: GameState, who: string, k: string): number | undefined {
  if (k===WEEK_STAT) return who==='team' ? storyWeek(s) : undefined;
  if (k==='teamLevel') return who==='team' && s.members.length ? teamLevel(s) : undefined;
  if (k==='memberLevel' || k==='memberXp') {
    const m=mem(s,who);
    return !m ? undefined : k==='memberLevel' ? levelOf(m) : Math.floor(m.progress?.xp ?? 0);
  }
  const d = defOf(k);
  if (d) return d.who === 'member' && !mem(s, who) ? undefined : fit(s, who, k, s.story?.vars[varKey(d, who, k)] ?? d.init);
  const b = box(s, who, k);
  return b && (b[k] ?? (who === 'manager' ? 0 : undefined));
}

/** 값을 넣고 바뀐 양을 돌려준다. 실력 · 돈은 성장 기록과 장부가 따라오도록 applyEvent로 */
export function write(s: GameState, R: Rules, who: string, k: string, v: number): number {
  if (levelKey(k)) return 0;
  const was = read(s, who, k), d = defOf(k);
  if (was === undefined || !Number.isFinite(v) || v === was) return 0;
  const now = fit(s, who, k, v), by = now - was, skill = k in SKILL_LABEL;
  if (d) storyOf(s).vars[varKey(d, who, k)] = now;
  else if (by && (skill || k === 'balance')) applyEvent(s, {
    id: `story:${s.processed.length}`, day: s.day, minute: s.minute, kind: 'story', contacts: [], memories: [],
    deltas: [skill ? { kind: 'skill', member: who, skill: k as SkillId, by } : { kind: 'company', key: 'balance', by, cat: '이벤트' }],
  }, R);
  else (mem(s, who) || !isOutsider(s, who) ? box(s, who, k)! : meet(s, who).rel as unknown as Record<string, number>)[k] = now;
  if (k in REL_LABEL && !d && mem(s, who)) {
    if (k === 'guard' && by > 0) s.rel.mgr[who]!.guardUpDay = s.day;
    reclassify(s, R);
  }
  return by;
}

/** lo~hi 가운데 하나(양 끝 포함). 저장에 남는 이벤트 전용 난수만 쓴다 */
export function dice(s: GameState, lo: number, hi: number): number {
  const g = storyOf(s), r = new Rng(g.rng), n = r.int(Math.round(Math.min(lo, hi)), Math.round(Math.max(lo, hi)));
  g.rng = r.state;
  return n;
}
const valOf = (s: GameState, a: Val) => typeof a === 'number' ? a : 'rand' in a ? dice(s, ...a.rand) : read(s, a.who, a.stat);
/** 나누기 · 나머지는 소수를 버린 정수. 0으로 나누면 그대로 둔다 */
const CALC: Record<StatSet['op'], (was: number, a: number) => number> = {
  '=': (_, a) => a, '+': (n, a) => n + a, '-': (n, a) => n - a, '*': (n, a) => n * a,
  '/': (n, a) => a ? Math.trunc(n / a) : n, '%': (n, a) => a ? Math.trunc(n % a) : n,
};

/** 차례대로 넣고, 화면에 보일 변화만 돌려준다. label = 고른 답(수첩의 「최근 행동」). 없으면 적지 않는다 */
export function applySets(s: GameState, R: Rules, sets: StatSet[], label: string): FxGauge[] {
  const sum = new Map<string, { who: string; key: string; by: number }>();
  /** 'all' = 지금 팀의 멤버마다 한 줄. 다른 지표를 넣으면 모두 같은 값이고, 랜덤은 따로 뽑는다 */
  function* spread(x: StatSet): Generator<StatSet> {
    if (x.who !== 'all') return void (yield x);
    const d = defOf(x.stat), a = typeof x.a === 'object' && 'stat' in x.a ? read(s, x.a.who, x.a.stat) : x.a;
    if (a !== undefined && (!d || d.who === 'member')) for (const m of s.members) yield { ...x, who: m.id, a };
  }
  for (const each of sets) for (const { who, stat: key, op, a } of spread(each)) {
    const was = read(s, who, key), n = was === undefined ? undefined : valOf(s, a);
    const by = n === undefined ? 0 : write(s, R, who, key, CALC[op](was!, n));
    if (!by) continue;
    const id = `${who}.${key}`, row = sum.get(id) ?? { who, key, by: 0 };
    row.by += by;
    sum.set(id, row);
    if (label && key in REL_LABEL && !defOf(key)) (s.talk ??= { expDay: -1, expN: 0, paid: [], recent: {} }).recent[who] =
      { key: 'vn', label: label.length > R.talk.recentLabelMax ? label.slice(0, R.talk.recentLabelMax) + '…' : label, day: s.day };
  }
  return [...sum.values()].flatMap((x) => (r1(x.by * 100) ? gaugeOf(s, R, x.who, x.key, x.by) ?? [] : []));
}

/** 새 게임의 시작값. 새 지표의 처음 값도 적어 두어, 나중에 표를 고쳐도 하던 판은 그대로다. 프롤로그의 답이 먼저 바꾼 만큼은 얹는다 */
export function startValues(s: GameState, R: Rules): void {
  const stats = Object.entries(DB.stats), start = Object.entries(DB.start);
  for (const [k, d] of stats) if (!levelKey(k)) for (const who of d.who === 'team' ? ['team'] : s.members.map((m) => m.id))
    storyOf(s).vars[varKey(d, who, k)] = fit(s, who, k, (DB.start[who]?.[k] ?? d.init) + read(s, who, k)! - d.init);
  for (const [who, row] of start) {
    for (const [k, v] of Object.entries(row)) {
      const b = box(s, who, k);
      if (b && Number.isFinite(v)) b[k] = fit(s, who, k, v);
    }
    const m = mem(s, who);
    if (!m) continue;
    // 성장 기준 · 공개 프로필 · 관계 단계는 고친 시작값에서 다시 센다
    if (m.progress) m.progress.peak=Object.values(m.skills).reduce((sum,v)=>sum+v,0);
    if (s.opening?.baseline) s.opening.baseline.skills[who] = { ...m.skills };
    delete s.idol[who];
    ensureTrack(s, m, R);
    Object.assign(s.rel.mgr[who]!, { high: null, stage: undefined });
  }
  if (start.length) reclassify(s, R);
}

/** 바뀐 뒤의 게이지 한 줄. 켜짐/꺼짐과 돈은 막대로 그리지 않는다 */
export function gaugeOf(s: GameState, R: Rules, who: string, key: string, by: number): FxGauge | null {
  const now = read(s, who, key), d = defOf(key);
  if (levelKey(key) || now === undefined || key === 'balance' || d?.type === 'flag') return null;
  if (d) return { who: d.who === 'team' ? 'team' : who, key, label: d.name, by: r1(by), now, ...(d.min ? { min: d.min } : {}), max: d.max };
  if (who === 'manager') {
    if (key in APT_NAME) return { who, key, label: APT_NAME[key]!, by: r1(by), now };
    const max = R.skillLevels.find((x) => x > now) ?? R.skillLevels.at(-1) ?? now;
    return { who, key, label: SKILL_NAME[key] + ' 경험', by, now, max: Math.max(max, 1) };
  }
  // 실력은 다른 화면처럼 10,000점 눈금으로
  if (key in SKILL_LABEL) return { who, key, label: LABEL[key]!, by: points(by, R), now: points(now, R), max: points(100, R) };
  return { who, key, label: LABEL[key]!, by: r1(by), now };
}
/** 대본이 준 변화 뒤에 툴에서 더한 변화를 잇는다. 같은 지표는 한 줄로 */
export function joinGauges(a: FxGauge[], b: FxGauge[]): FxGauge[] {
  const twin = (x: FxGauge, list: FxGauge[]) => list.find((y) => y.who === x.who && y.key === x.key);
  return [...a.filter((x) => !twin(x, b)), ...b.map((x) => ({ ...x, by: r1(x.by + (twin(x, a)?.by ?? 0)) }))].filter((x) => x.by);
}
