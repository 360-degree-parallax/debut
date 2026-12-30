// 팀 밖의 사람들(NHF · ALT+1 · 런 온 레드 · ±0 · 다른 회사 연습생). 우리 팀원과 다른 칸에 적고 편성 · 급여 · 계약에는 들어가지 않는다.
// 만나는 장면에서 연락처를 받아야 LINK에 나온다. 지금 팀에 있거나 예전에 팀에 있던 사람은 여기서 다시 만들지 않는다.
import json from '../../data/outside.json';
import roster from '../../data/roster-seeds.json';
import type { GameState } from './model';

export interface OutsideRel { chemi: number; rapport: number; guard: number }
export interface Outsider { met: number; /** 연락처를 받은 날 */ link?: number; rel: OutsideRel; /** 마지막으로 둘의 일이 나온 날 */ last?: number; /** 「나중에」라고 답한 날 */ later?: number }
export const OUTSIDE = json.people as Record<string, { team: string; /** 상반신 그림에서 얼굴 가운데 · 머리 위 · 턱 */ face: number[] }>;
const names = new Map((roster.members as { id: string; name: string }[]).map((m) => [m.id, m.name]));

/** 이 판에서 팀 밖의 사람인가. 첫 네 사람 판에서만 */
export const isOutsider = (s: GameState, id: string): boolean => id in OUTSIDE && s.opening?.flow === 'fixed4'
  && !s.members.some((m) => m.id === id) && !s.life?.left.some((x) => x.member === id);
export const outsideName = (id: string): string | undefined => (id in OUTSIDE ? names.get(id) : undefined);
/** 읽기만. 아직 안 만났으면 처음 값 */
export const outsideRel = (s: GameState, id: string): OutsideRel => s.outside?.[id]?.rel ?? { ...json.start };
/** 만난 사람의 칸. 없으면 만든다 */
export function meet(s: GameState, id: string): Outsider {
  return ((s.outside ??= {})[id] ??= { met: s.day, rel: { ...json.start } });
}
export function shareLink(s: GameState, id: string): void {
  if (isOutsider(s, id)) meet(s, id).link ??= s.day;
}
export const hasLink = (s: GameState, id: string): boolean => isOutsider(s, id) && s.outside?.[id]?.link !== undefined;
/** 호감과 신뢰 가운데 낮은 쪽으로 보는 단계 */
export function outsideStage(s: GameState, id: string): number {
  const r = outsideRel(s, id), n = Math.min(r.chemi, r.rapport);
  return Math.max(0, json.stages.filter((x) => n >= x.min).length - 1);
}
export const stageName = (n: number): string => json.stages[n]!.name;

/** 오늘 이 사람의 일이 나와도 되는가: 하루에 만나는 사람 수, 같은 사람을 다시 만나기까지, 「나중에」 뒤에 다시 묻기까지(outside.json pace) */
export function paceOk(s: GameState, id: string): boolean {
  const all = Object.entries(s.outside ?? {}), me = s.outside?.[id], P = json.pace;
  return all.filter(([k, x]) => k !== id && x.last === s.day).length < P.perDay
    && (me?.last === undefined || s.day - me.last >= P.same) && (me?.later === undefined || s.day - me.later >= P.again);
}
/** 둘의 일이 나왔다 · 답했다. 답의 id가 later면 다시 묻기까지 센다 */
export function mark(s: GameState, id: string, ans?: string): void {
  const x = meet(s, id);
  x.last = s.day;
  if (ans === 'later') x.later = s.day;
}
