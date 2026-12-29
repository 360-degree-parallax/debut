// 활동 한 번에 오르는 능력치의 범위(DEC-408, rules member.gainBand). 누가 더 오르는지의 순서는 원래 계산 그대로 두고, 폭만 범위 안으로 옮긴다.
import type { Rules } from './config';
import type { Delta } from './events';
import type { TaskOrder } from './model';
import { crowdBand } from './crowd';

/** 원래 오를 표시 점수 → 범위 안의 표시 점수 */
export function bandPoints(raw: number, kind: 'main' | 'side', R: Rules): number {
  const B = R.growth.band;
  if (!B || raw <= 0) return raw;
  const [lo, hi] = B[kind], scale = kind === 'main' ? B.mainScale : B.sideScale;
  return lo + (hi - lo) * (1 - Math.exp(-raw / scale));
}
/** 인기 · 팬덤(DEC-411). 나눠 하는 활동이면 다 합친 양이 범위 안에 들게 */
function bandCrowd(deltas: Delta[], R: Rules, parts: number): void {
  for (const key of ['popularity', 'fandom'] as const) {
    const own = deltas.filter((d) => d.kind === 'group' && d.key === key && d.by > 0), raw = own.reduce((n, d) => n + d.by, 0);
    for (const d of own) d.by *= crowdBand(raw * parts, R) / (raw * parts);
  }
}
/** 업무 하나가 활동의 몇 분의 1인지 */
export const partsOf = (order: { shortform?: unknown; members: readonly string[] }, team: number): number =>
  order.shortform ? Math.max(1, team / Math.max(1, order.members.length)) : 1;
/** 한 사람이 한 번에 여러 능력치가 오를 때 주 능력치. 고루 오르는 활동이면 없음 */
export function mainSkill(sums: ReadonlyMap<string, number>, task: string, R: Rules): string | null {
  const B = R.growth.band;
  if (!B || sums.size >= B.spread) return null;
  const set = B.mainOf[task];
  if (set && sums.has(set)) return set;
  return [...sums].reduce<[string, number] | null>((a, x) => (!a || x[1] > a[1] ? x : a), null)?.[0] ?? null;
}
/** 한 번의 활동에서 오르는 능력치와 인기 · 팬덤을 범위 안으로(제자리에서 고침). parts = 이 활동을 몇 업무로 나눠 하는지(숏폼은 멤버마다 한 업무) */
export function bandGains(deltas: Delta[], task: string, R: Rules, parts = 1, order?: Pick<TaskOrder, 'task' | 'share'>): void {
  bandCrowd(deltas, R, parts);
  if (!R.growth.band) return;
  const by = new Map<string, Map<string, number>>();
  for (const d of deltas) if (d.kind === 'skill' && d.by > 0) {
    const m = by.get(d.member) ?? new Map<string, number>();
    m.set(d.skill, (m.get(d.skill) ?? 0) + d.by);by.set(d.member, m);
  }
  const scale = R.studio.pointScale;
  // DEC-319 한 사람에게 집중한 개인 연습. 폭 안으로 옮긴 뒤에 나눠야 차이가 남는다
  const share = order?.share && order.task === 'train_solo' ? R.weekDaily.focusShare[order.share] : 1;
  for (const [member, sums] of by) {
    const main = mainSkill(sums, task, R);
    for (const d of deltas) if (d.kind === 'skill' && d.member === member && d.by > 0) {
      const raw = sums.get(d.skill)!;
      d.by *= bandPoints(raw * scale, d.skill === main ? 'main' : 'side', R) / (raw * scale) * share;
    }
  }
}
