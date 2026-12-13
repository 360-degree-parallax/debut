// 기억 태그(원인). 일별 관계 변화 없음. 사건을 겪거나 실제로 안 멤버만 소유. (DEC-054 · 056, memory.md 가안)
import type { Rules } from './config';
import type { GameState, Memory } from './model';

export interface MemorySpec {
  owner: string;
  targets: string[];
  targetType: Memory['targetType'];
  tag: string;
  importance: Memory['importance'];
  unresolved?: boolean;
}

export function memoryId(eventId: string, owner: string, targets: string[], tag: string): string {
  return `${eventId}#${owner}>${[...targets].sort().join(',')}:${tag}`;
}

/** 같은 event_id + owner + targets + tag는 한 번만. */
export function addMemory(st: GameState, eventId: string, day: number, spec: MemorySpec): boolean {
  const id = memoryId(eventId, spec.owner, spec.targets, spec.tag);
  if (st.memories.some((m) => m.id === id)) return false;
  st.memories.push({
    id, eventId, owner: spec.owner, targets: [...spec.targets], targetType: spec.targetType,
    tag: spec.tag, importance: spec.importance, eventDay: day, learnedDay: day,
    status: spec.unresolved ? 'unresolved' : 'active', resolvedDay: null,
  });
  return true;
}

/** 미해결 기억을 해결로. 해결 뒤 그 등급 기간 동안 회상 대상, 그다음 만료. */
export function resolveMemories(st: GameState, day: number, match: (m: Memory) => boolean): number {
  let n = 0;
  for (const m of st.memories) {
    if (m.status === 'unresolved' && match(m)) { m.status = 'resolved'; m.resolvedDay = day; n++; }
  }
  return n;
}

/** 하루가 끝날 때 만료 판정. 미해결 · 각인(영구)은 만료하지 않음. 기록은 지우지 않는다. */
export function expireMemories(st: GameState, day: number, R: Rules): void {
  for (const m of st.memories) {
    if (m.status === 'unresolved' || m.status === 'expired') continue;
    const life = R.memoryLifetime[String(m.importance)];
    if (life === null || life === undefined) continue;
    const from = m.status === 'resolved' ? (m.resolvedDay ?? m.learnedDay) : m.learnedDay;
    if (day - from >= life) m.status = 'expired';
  }
}

/**
 * 오래된 만료 기억을 저장에서 덜어냄(저장이 끝없이 커지지 않게).
 * 만료된 기억은 글 엔진 · 꼬리표가 안 읽고, 관계 유형만 「최근 windowDays일 안에 일어난 일」을 보므로(relations hasMutualSupport)
 * 그 창 밖(eventDay < day − windowDays)의 만료 기억은 아무도 안 봄. 미해결 · 해결 · 활성은 건드리지 않음.
 * 지운 개수를 돌려줌.
 */
export function pruneMemories(st: GameState, day: number, R: Rules): number {
  const cut = day - R.soulmate.windowDays;
  const keep = st.memories.filter((m) => !(m.status === 'expired' && m.eventDay < cut));
  const n = st.memories.length - keep.length;
  if (n > 0) st.memories.splice(0, st.memories.length, ...keep);
  return n;
}

/** 글 엔진이 쓸 수 있는 기억: 그 주체가 알고 있고, 활성 또는 미해결. */
export function usableMemories(st: GameState, owner: string, target: string): Memory[] {
  return st.memories.filter(
    (m) => m.owner === owner && m.targets.includes(target) && (m.status === 'active' || m.status === 'unresolved'),
  );
}
