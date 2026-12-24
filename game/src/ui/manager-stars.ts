// 매니저 별자리(DEC-246): 별의 상태(꺼짐 · 켤 수 있음 · 켜짐)와 별 글의 재료. 게임 상태는 읽기만 한다.
// 능력은 단계가 오른 순간 이미 쓸 수 있고 「켜기」는 표시일 뿐 — 켠 별은 이 기기(localStorage)에만 적는다(저장 형식 그대로).
import { COMPETENCES, SKILL_NAME, skillLevel } from '../core/manager';
import { ACT_TASKS, TASKS } from '../core/tasks';
import { people, places } from '../core/weekend';
import { studies } from '../core/week-plan';
import type { GameState } from '../core/model';
import { R } from '../game';
import { levelsOf, startLevels, type Levels, type Rise } from './manager-unlock';

export interface Star { skill: string; n: number }
export type StarState = 'on' | 'ready' | 'next' | 'far';

/** 이 능력으로 판정하는 업무(판정 없는 업무 · 튜토리얼 제외) */
const uses = (skill: string): string[] => {
  const of = (list: typeof TASKS) => list.filter((t) => t.skill === skill && !t.nocheck && !t.tutorial).map((t) => t.name);
  return [...new Set([...of(TASKS), ...of(ACT_TASKS)])];
};
/** 쓰는 일이 있는 능력만 하늘에 둠(DEC-254). 답을 열거나 업무 판정에 쓰이면 저절로 다시 나옴. 경험은 숨긴 동안에도 그대로 쌓임. */
export const inUse = (skill: string): boolean => uses(skill).length > 0 || TASKS.some((t) => t.approaches.some((a) => a.need?.[skill]));

/** 별자리 다섯 개. 케어력은 시안 줄 순서(마음 · 건강 · 중재) */
const ORDER: Record<string, string[]> = { care: ['mind', 'health', 'mediate'] };
export const SKIES = COMPETENCES.map((c) => ({
  id: c.id as string, name: c.name as string,
  skills: (ORDER[c.id] ?? c.skills.map(([id]) => id as string)).filter(inUse),
})).filter((c) => c.skills.length > 0);
export const skyOf = (skill: string) => SKIES.find((c) => c.skills.includes(skill))!;
export const STEPS = [1, 2, 3] as const;
export const ALL_STARS: Star[] = SKIES.flatMap((c) => c.skills.flatMap((skill) => STEPS.map((n) => ({ skill, n }))));

// ── 켠 별 기록 ─────────────────────────────────
const KEY = 'debut.manager-stars';
/** 켠 별(능력마다 몇 번째까지). 처음 시작 단계의 별은 켜진 것. 더 앞선 날의 기록(새 게임 · 다른 저장)은 버림. 지금 단계를 넘지 않음. */
export function litLevels(s: GameState): Levels {
  let rec: Levels = {};
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { day: number; levels: Levels } | null;
    if (v && v.day <= s.day) rec = v.levels;
  } catch { /* 저장 제한 환경 */ }
  const start = startLevels(), now = levelsOf(s);
  return Object.fromEntries(Object.keys(now).map((id) => [id, Math.min(now[id]!, Math.max(start[id] ?? 0, rec[id] ?? 0))]));
}
export function saveLit(s: GameState, levels: Levels) {
  try { localStorage.setItem(KEY, JSON.stringify({ day: s.day, levels })); } catch { /* 저장 제한 환경 */ }
}
export function light(s: GameState, stars: Star[]) {
  const lit = litLevels(s), now = levelsOf(s);
  for (const x of stars) lit[x.skill] = Math.max(lit[x.skill] ?? 0, Math.min(x.n, now[x.skill] ?? 0));
  saveLit(s, lit);
}

export function stateOf(star: Star, level: number, lit: number): StarState {
  if (star.n <= Math.min(level, lit)) return 'on';
  if (star.n <= level) return 'ready';
  return star.n === level + 1 ? 'next' : 'far';
}
export function readyStars(s: GameState): Star[] {
  const lv = levelsOf(s), lit = litLevels(s);
  return ALL_STARS.filter((x) => stateOf(x, lv[x.skill]!, lit[x.skill]!) === 'ready');
}

/** 이 별까지 남은 경험(이미 찼으면 0)과 지금 단계 구간의 진행 */
export function starXp(s: GameState, star: Star): { left: number; progress: number } {
  const xp = s.manager.xp[star.skill] ?? 0, need = R.skillLevels[star.n - 1]!, from = R.skillLevels[star.n - 2] ?? 0;
  return { left: Math.max(0, Math.round((need - xp) * 10) / 10), progress: Math.max(0, Math.min(1, (xp - from) / (need - from))) };
}
/** 아직 안 찬 별 가운데 가장 가까운 것(같으면 앞의 것) */
export function nearestStar(s: GameState, list: Star[] = ALL_STARS): Star | null {
  // 효과가 있고 지금 경험이 쌓일 곳이 있는 별만 가리킴
  const open = list.filter((x) => {
    const from = xpSources(x.skill);
    return skillLevel(s, x.skill, R) < x.n && starFx(x).kind !== 'none' && (from.tasks.length > 0 || from.weekend.length > 0 || from.talk || !!from.study);
  });
  return open.length ? [...open].sort((a, b) => starXp(s, a).left - starXp(s, b).left)[0]! : null;
}
/** 먼저 켤 별: 새 답이 있는 것부터, 낮은 단계부터 */
export function firstReady(s: GameState, list: Star[] = readyStars(s)): Star | null {
  return [...list].sort((a, b) => Number(!starFx(a).answers.length) - Number(!starFx(b).answers.length) || a.n - b.n)[0] ?? null;
}

// ── 별 글: 실제 효과에서만 ──────────────────────
export interface StarAnswer { task: string; label: string; need: Record<string, number>; old: string | null }
export interface StarFx {
  /** answer = 이 단계에서 답이 열림 · better = 이 능력을 쓰는 업무가 더 잘 풀림 · none = 실제 효과 없음 */
  kind: 'answer' | 'better' | 'none';
  answers: StarAnswer[];
  /** 이 능력으로 판정하는 업무 이름(판정 없는 업무 · 튜토리얼 제외) */
  tasks: string[];
}
export function starFx({ skill, n }: Star): StarFx {
  const answers = TASKS.flatMap((t) => t.approaches.flatMap((a) => a.need?.[skill] === n
    ? [{ task: t.name, label: a.label, need: a.need, old: t.approaches.filter((x) => !x.need).at(-1)?.label ?? null }] : []))
    .sort((a, b) => Object.keys(a.need).length - Object.keys(b.need).length); // 이 능력만으로 열리는 답 먼저
  const tasks = uses(skill);
  return { kind: answers.length ? 'answer' : tasks.length ? 'better' : 'none', answers, tasks };
}
/** 답의 다른 조건 가운데 아직 안 찬 것 */
export const missingFor = (a: { need: Record<string, number> }, lv: Levels): string[] =>
  Object.entries(a.need).filter(([k, v]) => (lv[k] ?? 0) < v).map(([k, v]) => `${SKILL_NAME[k] ?? k} ${v}단계`);

/** LINK 답에서 경험이 쌓이는 기술(core/talk.ts 규칙이 고르는 것) */
const TALK = new Set(['route', 'coord', 'health', 'mind', 'mediate', 'coach', 'negotiate', 'press', 'network', 'observe', 'office']);
/** 이 경험이 쌓이는 곳: 업무 · 주말 · LINK */
export function xpSources(skill: string): { tasks: string[]; weekend: string[]; talk: boolean; study: (typeof studies)[number] | null } {
  return {
    tasks: uses(skill),
    weekend: [...places, ...people].filter((a) => a.skill === skill).map((a) => a.name),
    talk: TALK.has(skill),
    study: studies.find((x) => x.skill === skill) ?? null,
  };
}

/** 주간 결과 뒤에 보여 줄 별: 이번에 오른 능력 가운데 새 답을 연 것. 이미 켠 별은 뺌. */
export function riseStars(s: GameState, rise: Rise): Star[] {
  const lit = litLevels(s);
  return rise.raised.filter((x) => rise.answers.some((a) => a.need[x.id]) && (lit[x.id] ?? 0) < x.level).map((x) => ({ skill: x.id, n: x.level }));
}
