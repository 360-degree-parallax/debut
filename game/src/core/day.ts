// 하루 흐름: 아침 → 업무 큐 짜기 → 진행(게임 분 단위) → 밤 정산 → 다음 날.
// 공백기 한 주 = 안에서 7일을 하루씩 돈다(7일 일괄 = 하루씩 7번).
import type { Fixture, Rules } from './config';
import { applyEvent, type GameEvent } from './events';
import { expireMemories } from './memory';
import { clamp, type GameState, type TaskKind, type TaskOrder } from './model';
import { decayOneDay, reclassify } from './relations';
import { Rng } from './rng';
import { evaluateTags } from './tags';
import { resolveTask, taskArity, taskMinutes, type TaskResult } from './tasks';

export function queueMinutes(st: GameState, F: Fixture): number {
  return st.queue.reduce((a, o) => a + taskMinutes(o.kind, F), 0);
}

export type QueueError = '인원' | '시간' | '단계' | '중복 인원';

export function enqueue(st: GameState, kind: TaskKind, members: string[], R: Rules, F: Fixture): QueueError | null {
  if (st.phase !== 'morning' && st.phase !== 'queue') return '단계';
  if (members.length !== taskArity(kind)) return '인원';
  if (new Set(members).size !== members.length) return '중복 인원';
  if (queueMinutes(st, F) + taskMinutes(kind, F) > R.workdayMinutes) return '시간';
  const n = st.queue.length + st.processed.filter((p) => p.startsWith(`d${st.day}:`)).length;
  st.queue.push({ uid: `q${n}`, kind, members: [...members] });
  st.phase = 'queue';
  return null;
}

export function dequeue(st: GameState, uid: string): void {
  if (st.phase !== 'queue') return;
  st.queue = st.queue.filter((o) => o.uid !== uid);
}

/** 큐를 돌리기 시작. */
export function startRun(st: GameState, F: Fixture): void {
  if (st.phase !== 'queue' && st.phase !== 'morning') return;
  st.phase = 'running';
  startNext(st, F);
}

function startNext(st: GameState, F: Fixture): void {
  const next = st.queue.shift();
  if (!next) { st.running = null; st.phase = 'night'; return; }
  st.running = { order: next, endsAt: st.minute + taskMinutes(next.kind, F) };
}

/**
 * 게임 시간을 minutes만큼 흘린다. 끝난 업무는 판정 → 사건 반영.
 * onResult: 결과마다 부름(글 엔진이 메시지 · 결과 줄을 붙이는 자리).
 */
export function advance(
  st: GameState, minutes: number, R: Rules, F: Fixture,
  onResult?: (st: GameState, r: TaskResult) => void,
): TaskResult[] {
  const out: TaskResult[] = [];
  let left = minutes;
  while (st.phase === 'running' && st.running && left > 0) {
    const need = st.running.endsAt - st.minute;
    if (need > left) { st.minute += left; left = 0; break; }
    st.minute = st.running.endsAt;
    left -= need;
    const rng = new Rng(st.rng);
    const res = resolveTask(st, st.running.order, st.minute, rng, R, F);
    st.rng = rng.state;
    applyEvent(st, res.event, R);
    out.push(res);
    onResult?.(st, res);
    startNext(st, F);
  }
  return out;
}

/** 남은 큐를 모두 끝냄(개발용 즉시 진행). */
export function finishAll(st: GameState, R: Rules, F: Fixture, onResult?: (st: GameState, r: TaskResult) => void): TaskResult[] {
  return advance(st, 24 * 60, R, F, onResult);
}

/** 밤 정산 + 다음 날. 회복 · 자연 변동 · 기억 만료 · 꼬리표 재판정. */
export function endDay(st: GameState, R: Rules, F: Fixture): void {
  for (const m of st.members) {
    m.state.stamina = clamp(m.state.stamina + F.dailyRecovery.stamina);
    m.state.mental = clamp(m.state.mental + F.dailyRecovery.mental);
  }
  st.day += 1;
  decayOneDay(st, st.day, R);
  expireMemories(st, st.day, R);
  reclassify(st, R);
  evaluateTags(st, st.day, R);
  st.queue = [];
  st.running = null;
  st.minute = R.dayStartMinute;
  st.phase = 'morning';
}

/**
 * 여러 날을 한 번에(공백기 주 = 7). 날마다 그날 사건을 먼저 반영하고 정산.
 * eventsByDay[i]는 i번째 날(시작 day + i)의 사건들.
 */
export function advanceDays(st: GameState, n: number, R: Rules, F: Fixture, eventsByDay: GameEvent[][] = []): void {
  for (let i = 0; i < n; i++) {
    for (const ev of eventsByDay[i] ?? []) applyEvent(st, ev, R);
    endDay(st, R, F);
  }
}

export type { TaskOrder };
