// 시험용 업무 3종(일정 조율 · 합동 연습 · 갈등 중재). 변화량 · 확률은 fixtures(시험 전용).
// 판정은 처리 전 스냅샷으로, 결과는 사건(GameEvent) 하나로 만든다.
import type { Fixture, Rules } from './config';
import type { Contact, Delta, GameEvent } from './events';
import type { MemorySpec } from './memory';
import { pairKey, type GameState, type SkillId, type TaskKind, type TaskOrder } from './model';
import type { Rng } from './rng';

export type Outcome = 'success' | 'partial' | 'fail';

export interface TaskResult {
  order: TaskOrder;
  outcome: Outcome;
  event: GameEvent;
}

type TaskCfg = Fixture['tasks'][TaskKind];

export function taskMinutes(kind: TaskKind, F: Fixture): number {
  return F.tasks[kind].minutes;
}

/** 이 업무에 필요한 인원(일정 1명, 합동 · 중재 2명). */
export function taskArity(kind: TaskKind): number {
  return kind === 'schedule' ? 1 : 2;
}

function roll(p: number, rng: Rng): Outcome {
  const x = rng.next();
  const pp = Math.max(0.05, Math.min(0.95, p));
  if (x < pp) return 'success';
  if (x < pp + (1 - pp) / 2) return 'partial';
  return 'fail';
}

/** 연습 성장: 기본 × 센스 × 포텐까지 남은 거리. 매력은 타고남 쪽(DEC-063) 계수. */
export function growthAmount(st: GameState, memberId: string, skill: SkillId, slots: number, R: Rules): number {
  const m = st.members.find((x) => x.id === memberId);
  if (!m) return 0;
  const G = R.growth;
  const gap = Math.max(0, m.potential.ceiling[skill] - m.skills[skill]);
  const f = skill === 'charm' ? G.charmFactor : 1;
  return G.basePerSlot * (m.sense / G.senseRef) * (gap / 100) * slots * f;
}

export function resolveTask(st: GameState, order: TaskOrder, minute: number, rng: Rng, R: Rules, F: Fixture): TaskResult {
  const cfg = F.tasks[order.kind] as TaskCfg & Record<string, any>;
  const odds = cfg.odds as Record<string, any>;
  const comp = st.manager.comps[odds.comp] ?? 0;
  const [a, b] = order.members as [string, string | undefined];
  const id = `d${st.day}:${order.kind}:${order.members.join('+')}:${order.uid}`;
  const deltas: Delta[] = [];
  const contacts: Contact[] = [];
  const memories: MemorySpec[] = [];
  const rivalry: { from: string; to: string }[] = [];
  let resolve: GameEvent['resolve'];
  let p = odds.base + comp * odds.perComp;

  if (order.kind === 'schedule') {
    const rel = st.rel.mgr[a]!;
    p += (rel.rapport - 50) * odds.axisWeight;
    const outcome = roll(p, rng);
    const e = cfg[outcome] as Record<string, any>;
    if (e.rapport) deltas.push({ kind: 'mgr', member: a, axis: 'rapport', by: e.rapport });
    if (e.guard) deltas.push({ kind: 'mgr', member: a, axis: 'guard', by: e.guard });
    contacts.push({ kind: 'mgr', member: a, axis: 'rapport' });
    if (e.memory) memories.push({ owner: a, targets: ['manager'], targetType: 'manager', tag: e.memory[0], importance: e.memory[1] });
    return { order, outcome, event: { id, day: st.day, minute, kind: order.kind, deltas, contacts, memories } };
  }

  const pr = st.rel.pairs[pairKey(a, b!)]!;
  if (order.kind === 'jointPractice') {
    const ma = st.members.find((m) => m.id === a)!;
    const mb = st.members.find((m) => m.id === b)!;
    p += (pr.combi - 50) * odds.axisWeight - pr.crack * odds.crackPenalty;
    if (Math.min(ma.state.stamina, mb.state.stamina) < odds.lowStamina) p -= 0.15;
    const outcome = roll(p, rng);
    const e = cfg[outcome] as Record<string, any>;
    if (e.combi) deltas.push({ kind: 'pair', a, b: b!, axis: 'combi', by: e.combi });
    if (e.battle) deltas.push({ kind: 'pair', a, b: b!, axis: 'battle', by: e.battle });
    if (e.crack) deltas.push({ kind: 'pair', a, b: b!, axis: 'crack', by: e.crack });
    const skill = cfg.skill as SkillId;
    for (const who of [a, b!]) {
      deltas.push({ kind: 'skill', member: who, skill, by: growthAmount(st, who, skill, e.growthSlots ?? 0, R) });
      deltas.push({ kind: 'state', member: who, stat: 'stamina', by: -cfg.staminaCost });
    }
    contacts.push({ kind: 'pair', a, b: b!, axis: 'combi' }, { kind: 'pair', a, b: b!, axis: 'battle' });
    if (e.memory) for (const [o, t] of [[a, b!], [b!, a]]) {
      // 마찰은 해결 사건 전까지 미해결로 남음
      memories.push({ owner: o!, targets: [t!], targetType: 'pair', tag: e.memory[0], importance: e.memory[1], unresolved: outcome === 'fail' });
    }
    // 경쟁 의식 기록: 성공 = 서로, 부분 = 실력이 낮은 쪽만 상대를 의식(시험 규칙)
    if (outcome === 'success') rivalry.push({ from: a, to: b! }, { from: b!, to: a });
    else if (outcome === 'partial') {
      const [lo, hi] = ma.skills[skill] <= mb.skills[skill] ? [a, b!] : [b!, a];
      rivalry.push({ from: lo, to: hi });
    }
    return { order, outcome, event: { id, day: st.day, minute, kind: order.kind, deltas, contacts, memories, rivalry } };
  }

  // 갈등 중재
  const ra = st.rel.mgr[a]!, rb = st.rel.mgr[b!]!;
  p += ((ra.rapport + rb.rapport) / 2 - 50) * odds.axisWeight - pr.crack * odds.crackPenalty;
  const outcome = roll(p, rng);
  const e = cfg[outcome] as Record<string, any>;
  if (e.crack) deltas.push({ kind: 'pair', a, b: b!, axis: 'crack', by: e.crack });
  if (e.rapportBoth) for (const who of [a, b!]) deltas.push({ kind: 'mgr', member: who, axis: 'rapport', by: e.rapportBoth });
  contacts.push({ kind: 'mgr', member: a, axis: 'rapport' }, { kind: 'mgr', member: b!, axis: 'rapport' });
  if (e.memory) for (const [o, t] of [[a, b!], [b!, a]]) {
    memories.push({ owner: o!, targets: [t!], targetType: 'pair', tag: e.memory[0], importance: e.memory[1] });
  }
  const conflictTags = ['숙소_마찰', '약속_위반', '공로_침해', '파트_뺏김'];
  if (outcome === 'success') resolve = [{ owner: a, tags: conflictTags, targets: [b!] }, { owner: b!, tags: conflictTags, targets: [a] }];
  return { order, outcome, event: { id, day: st.day, minute, kind: order.kind, deltas, contacts, memories, resolve } };
}
