// 업무 18개(data/tasks.json). 업무마다 접근 방식 2~4개, 일부는 기술 단계가 있어야 열림.
// 판정은 처리 전 스냅샷으로: 성공 가능성 → d100 → 4단계(DEC-073). 결과는 사건(GameEvent) 하나.
import tasksJson from '../../data/tasks.json';
import handJson from '../../data/hand.json';
import activityJson from '../../data/activity.json';
import type { Rules } from './config';
import { buildEvent, growthAmount, mergeEffects, type Effects } from './effects';
export { growthAmount };
import type { GameEvent } from './events';
import { chance, rollCheck, type CheckSpec } from './judge';
import { meetsNeed } from './manager';
import type { GameState, Grade, Roll, SkillId, TaskOrder } from './model';
import type { Rng } from './rng';

export interface Approach {
  id: string;
  label: string;
  mod: number;
  need?: Record<string, number>;
  always?: Effects;
  scale?: number;
  minutes?: number;
  grow?: SkillId | 'weakest';
  xp?: number;
  stubbornGuard?: number;
}

export interface TaskDef {
  id: string;
  area: string;
  name: string;
  arity: 0 | 1 | 2;
  minutes: number;
  skill: string;
  apt: string;
  energy: number;
  success: Effects;
  fail: Effects;
  text: Record<Grade, string>;
  approaches: Approach[];
  /** 판정 없이 성공 효과만(고정 메뉴: 연습 맡기기 · 쉬게 하기, DEC-078). */
  nocheck?: boolean;
  /** 데뷔 뒤 확률로 붙는 덤 효과(다 같이 외출 → 목격담). 확률은 rules hand.outingRisk. */
  risk?: { after: 'debut'; effects: Effects; note: string };
  /** 활동기 일정 · 준비 카드(data/activity.json, 엔진은 activity.ts). */
  act?: Record<string, unknown>;
}

export const TASKS: TaskDef[] = (tasksJson as unknown as { tasks: TaskDef[] }).tasks;
export const AREAS: string[] = [...new Set(TASKS.map((t) => t.area))];
/** 하루 카드의 고정 메뉴(data/hand.json fixed). 업무 목록(TASKS · AREAS)에는 안 들어감. */
export const FIXED_TASKS: TaskDef[] = (handJson as unknown as { fixed: TaskDef[] }).fixed;
/** 활동기 일정 · 준비 카드(data/activity.json tasks). 업무 목록(TASKS · AREAS)에는 안 들어감. */
export const ACT_TASKS: TaskDef[] = (activityJson as unknown as { tasks: TaskDef[] }).tasks;

export function taskDef(id: string): TaskDef | undefined {
  return TASKS.find((t) => t.id === id) ?? FIXED_TASKS.find((t) => t.id === id) ?? ACT_TASKS.find((t) => t.id === id);
}
export function approachOf(t: TaskDef, id: string): Approach | undefined {
  return t.approaches.find((a) => a.id === id);
}

export function taskMinutes(o: Pick<TaskOrder, 'task' | 'approach'> & { minutes?: number }): number {
  if (o.minutes !== undefined) return o.minutes; // 하루 카드 칸: 칸 시간 그대로
  const t = taskDef(o.task);
  if (!t) return 0;
  return Math.max(30, t.minutes + (approachOf(t, o.approach)?.minutes ?? 0));
}

export function approachOpen(st: GameState, a: Approach, R: Rules): boolean {
  return meetsNeed(st, a.need, R);
}

export function checkSpec(t: TaskDef, a: Approach, members: string[]): CheckSpec {
  return { skill: t.skill, apt: t.apt, mod: a.mod, members };
}

/** 화면이 보여 줄 성공 가능성(%). 판정과 같은 식. */
export function taskChance(st: GameState, o: Pick<TaskOrder, 'task' | 'approach' | 'members'>, R: Rules): number {
  const t = taskDef(o.task), a = t && approachOf(t, o.approach);
  return t && a ? chance(st, checkSpec(t, a, o.members), R) : 0;
}

export interface TaskResult {
  order: TaskOrder;
  def: TaskDef;
  approach: Approach;
  roll: Roll;
  event: GameEvent;
  /** 덤 효과가 붙었을 때 결과 글 끝에 붙일 한 줄 */
  note?: string;
}

export function resolveTask(st: GameState, order: TaskOrder, minute: number, rng: Rng, R: Rules): TaskResult {
  const def = taskDef(order.task);
  const appr = def && approachOf(def, order.approach);
  if (!def || !appr) throw new Error(`없는 업무: ${order.task}/${order.approach}`);
  // 고정 메뉴는 판정 없이 성공(난수를 쓰지 않음 — 결과 카드에 주사위도 없음)
  const roll: Roll = def.nocheck ? { target: 100, roll: 0, grade: 'success', skill: null } : rollCheck(st, checkSpec(def, appr, order.members), rng, R);
  const good = roll.grade === 'great' || roll.grade === 'success';
  const scale = R.gradeScale[roll.grade] * (appr.scale ?? 1);
  const id = `d${st.day}:${order.task}.${order.approach}:${order.members.join('+')}:${order.uid}`;
  const base = { id, day: st.day, minute, kind: order.task };
  const ev = buildEvent(st, base, good ? def.success : def.fail, { members: order.members, scale, grow: appr.grow }, R);
  // 접근 방식의 고정 효과 · 기력 소모는 결과와 상관없이 그대로
  const fixed: Effects = mergeEffects(appr.always, { 'me.energy': -def.energy });
  if (appr.stubbornGuard) {
    for (const mid of order.members) {
      const m = st.members.find((x) => x.id === mid);
      if (m && m.temper.stubborn >= R.bandEdges.high) fixed['m.guard'] = (fixed['m.guard'] ?? 0) + appr.stubbornGuard;
    }
  }
  const ev2 = buildEvent(st, base, fixed, { members: order.members, scale: 1, grow: appr.grow }, R);
  ev.deltas.push(...ev2.deltas);
  ev.contacts.push(...ev2.contacts);
  ev.memories.push(...ev2.memories);
  // 매니저 경험: 대성공 2 · 그 밖 1 (+ 접근 방식 보너스). 대실패에서도 배운다(가안)
  if (!def.nocheck) Object.assign(ev, { roll, actors: order.members }); // 아이돌 성장 유형: 활동 판정 기록
  if (!def.nocheck) ev.deltas.push({ kind: 'xp', skill: def.skill, by: (roll.grade === 'great' ? 2 : 1) + (appr.xp ?? 0) });
  let note: string | undefined;
  if (def.risk && typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay && rng.next() < R.hand.outingRisk) {
    const ev3 = buildEvent(st, base, def.risk.effects, { members: order.members, scale: 1 }, R);
    ev.deltas.push(...ev3.deltas);
    note = def.risk.note;
  }
  return { order, def, approach: appr, roll, event: ev, note };
}
