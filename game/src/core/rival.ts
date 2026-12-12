// 라이벌 NHF 선데뷔(DEC-117, 새 저장 opening.flow 'fixed4'만). 화면 · 브라우저 API 없음.
// 명단 = data/first-cast.json rivalPlan 'nova'(첫 담당 4인과 겹치지 않는 5명), 날 = rules opening.fixed4Schedule.novaDebutDay(가안).
// 옛 저장은 null → 우리 데뷔 14일 뒤(activity.json novaGroup.debutOffset) · 셀렉 탈락자 명단 그대로.
import firstCast from '../../data/first-cast.json';
import rosterJson from '../../data/roster-seeds.json';
import type { Rules } from './config';
import type { GameState } from './model';

const roster = (rosterJson as { members: { id: string; name: string }[] }).members;
export const NOVA_PLAN = firstCast.rivalPlan.groups.find((g) => g.id === 'nova')!;

export interface FixedRival { name: string; ids: string[]; members: string[]; debut: number }

/** 새 저장이면 NHF의 이름 · 멤버 · 데뷔 날(우리 데뷔 날과 무관). 옛 저장은 null. */
export function fixedRival(st: GameState, R: Rules): FixedRival | null {
  if (st.opening?.flow !== 'fixed4') return null;
  const ids = NOVA_PLAN.members;
  return {
    name: NOVA_PLAN.name, ids,
    members: ids.map((id) => roster.find((m) => m.id === id)?.name ?? id),
    debut: R.opening.fixed4Schedule.novaDebutDay,
  };
}

/** NHF가 이미 데뷔했나(새 저장만). */
export const rivalDebuted = (st: GameState, R: Rules): boolean => {
  const r = fixedRival(st, R);
  return !!r && st.day >= r.debut;
};
