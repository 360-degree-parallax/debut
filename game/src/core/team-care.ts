// 고정 네 사람 판(opening.flow 'fixed4'): 멤버가 팀을 떠나지 않는다. 풀지 못한 상담은 떠나는 대신 「풀지 못한 일」로 남고,
// 며칠 뒤 면담이나 식사 자리에서 다시 얘기하면 풀린다. 신뢰 하락 · 약속 · 계약 조건은 그대로다.
import T from '../../data/team-care.json';
import type { Rules } from './config';
import { apply, brief, ensureLife, say } from './life';
import type { GameState } from './model';

export const CARE_TEXT = T.text;
const V = T.value;
export interface Rift { member: string; day: number; reason: string; mended?: number }

/** 팀 구성이 바뀌지 않는 판인가. 보충 캐스팅과 탈퇴는 이 판에서 열리지 않는다 */
export const teamStays = (s: GameState): boolean => s.opening?.flow === 'fixed4';

export const openRift = (s: GameState, id: string): Rift | undefined => s.life?.rifts?.find((x) => x.member === id && x.mended === undefined);

/** 상담을 풀지 못했다. 같은 멤버에게 남은 일은 하나로 센다 */
export function leaveRift(s: GameState, R: Rules, id: string, reason: string): void {
  const life = ensureLife(s), was = openRift(s, id);
  if (was) Object.assign(was, { day: s.day, reason });
  else (life.rifts ??= []).push({ member: id, day: s.day, reason });
  apply(s, R, `life:rift:${s.day}:${id}`, 'exit_rift', [
    { kind: 'mgr', member: id, axis: 'rapport', by: V.rapport }, { kind: 'mgr', member: id, axis: 'guard', by: V.guard },
    { kind: 'state', member: id, stat: 'motivation', by: V.motivation },
  ]);
  brief(s, say(s, CARE_TEXT.riftBrief, id));
}

/** 면담 · 식사를 끝냈을 때. 상담한 날부터 며칠은 지나야 다시 꺼낸다 */
export function mendRift(s: GameState, R: Rules, task: string, members: string[]): string[] {
  if (!V.repairTasks.includes(task)) return [];
  return members.flatMap((id) => {
    const r = openRift(s, id);
    if (!r || s.day < r.day + V.repairAfter) return [];
    r.mended = s.day;
    apply(s, R, `life:mend:${s.day}:${id}`, 'exit_mend', [
      { kind: 'mgr', member: id, axis: 'rapport', by: V.repairRapport }, { kind: 'mgr', member: id, axis: 'guard', by: V.repairGuard },
    ]);
    return [say(s, CARE_TEXT.mended, id)];
  });
}

/** 옛 저장: 걸려 있던 보충 캐스팅과 후보 창을 닫는다. 팀 · 지난 결과 · 쓴 돈 · 계약은 건드리지 않는다 */
export function settleTeam(s: GameState): void {
  if (!teamStays(s) || s.opening!.stage === 'select') return;
  if (s.life) s.life.refill = false;
  if (Array.isArray(s.opening!.offers)) s.opening!.offers = [];
}
