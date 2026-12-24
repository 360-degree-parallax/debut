// 매니저 능력 단계와 「그 단계에서 열리는 답」(DEC-201). 읽기만 하고 저장 · 계산은 바꾸지 않는다.
// 이미 보여 준 단계는 이 기기에만 적어 둠(localStorage) — 저장 형식은 그대로.
import { COMPETENCES, skillLevel, SKILL_NAME } from '../core/manager';
import { TEST_FIXTURE } from '../core/config';
import { TASKS } from '../core/tasks';
import type { GameState } from '../core/model';
import { R } from '../game';

export type Levels = Record<string, number>;
export interface Answer { task: string; label: string; need: Record<string, number> }

const IDS: string[] = COMPETENCES.flatMap((c) => c.skills.map(([id]) => id as string));
export const levelsOf = (s: GameState): Levels => Object.fromEntries(IDS.map((id) => [id, skillLevel(s, id, R)]));
/** 처음 시작할 때의 단계(시작 값은 모든 새 게임이 같음) */
export const startLevels = (): Levels => Object.fromEntries(IDS.map((id) => [id, R.skillLevels.filter((t) => ((TEST_FIXTURE.manager.xp as Record<string, number>)[id] ?? 0) >= t).length]));

const meets = (need: Record<string, number>, lv: Levels) => Object.entries(need).every(([k, v]) => (lv[k] ?? 0) >= v);
/** 조건이 있는 답 가운데 지금 단계로 열린 것 */
export function openAnswers(lv: Levels): Answer[] {
  return TASKS.flatMap((t) => t.approaches.flatMap((a) => a.need && meets(a.need, lv) ? [{ task: t.name, label: a.label, need: a.need }] : []));
}
export interface Rise { raised: { id: string; name: string; level: number }[]; answers: Answer[] }
export function riseSince(before: Levels, now: Levels): Rise {
  const raised = IDS.filter((id) => (now[id] ?? 0) > (before[id] ?? 0)).map((id) => ({ id, name: SKILL_NAME[id] ?? id, level: now[id]! }));
  const had = new Set(openAnswers(before).map((a) => a.task + '|' + a.label));
  return { raised, answers: raised.length ? openAnswers(now).filter((a) => !had.has(a.task + '|' + a.label)) : [] };
}

const KEY = 'debut.manager-levels';
/** 지난번 주간 결과에서 본 단계(주간 결과 뒤 화면을 띄울지 정함). 켠 별은 manager-stars.ts에 따로. 기록이 없거나 더 앞선 날의 기록(새 게임 · 옛 저장 불러오기)이면 시작 값 */
export function seenLevels(s: GameState): Levels {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { day: number; levels: Levels } | null;
    if (v && v.day <= s.day) return v.levels;
  } catch { /* 저장 제한 환경 */ }
  return startLevels();
}
export function markLevels(s: GameState) {
  try { localStorage.setItem(KEY, JSON.stringify({ day: s.day, levels: levelsOf(s) })); } catch { /* 저장 제한 환경 */ }
}
