// 마지막 질문부터 도감까지: 고른 결과를 한 번만 정하고, 팀 결과 → 네 사람 → 나의 후일담 순서로 넘긴다.
import type { GameState } from './model';
import { isOutsider, outsideRel, outsideStage } from './outside';
import { pathOf, type EndState } from './path';
import { END, judge, resolve, resultOf, type Line } from './path-judge';
import { read } from './stat';
import { check } from './story-mark';

/** 고를 것이 있는가. 없으면 예전 순서(사진 → 퇴사 예정일) 그대로 */
export const hasWays = (s: GameState): boolean => { if (s.opening?.flow !== 'fixed4' || s.path?.end) return false; const j = judge(s); return !!j.forced || !!j.offers.length || !!Object.keys(j.fields).length; };

/** 지금 만나는 사람(팀 밖). 서로 마음을 확인한 이야기가 번호로 적어 둔다 */
const lover = (s: GameState): string | undefined => { const n = read(s, 'team', 'v.lover'); return n ? `T${String(n).padStart(2, '0')}` : undefined; };
/** 후일담의 상대: 만나는 사람이 있으면 그 사람. 없으면 지금 팀원과 연락하는 바깥 사람 가운데 신뢰가 가장 높은 한 사람. 만난 적 없는 사람은 나오지 않는다 */
export function closest(s: GameState): { id: string; near: boolean } | undefined {
  const love = lover(s), near = END.mine.near;
  if (love) return { id: love, near: true };
  const team = s.members.filter((m) => END.mine[m.id]).map((m) => ({ id: m.id, v: s.rel.mgr[m.id]?.rapport ?? 0, near: (s.rel.mgr[m.id]?.rapport ?? 0) >= near }));
  const out = Object.keys(s.outside ?? {}).filter((id) => END.mine[id] && isOutsider(s, id) && s.outside![id]!.link !== undefined && outsideStage(s, id) >= 1)
    .map((id) => ({ id, v: outsideRel(s, id).rapport, near: true }));
  const best = [...team, ...out].sort((a, b) => b.v - a.v)[0];
  return best && { id: best.id, near: best.near };
}
/** 정하기. 이미 정했으면 그대로 둔다 */
export function fixEnd(s: GameState, pick: string): boolean {
  if (s.path?.end) return false;
  const v = resolve(s, pick);
  if (!v) return false;
  const who = closest(s);
  pathOf(s).end = { id: v.id, day: s.day, rule: v.rule, proof: v.proof, out: judge(s).out.map(({ id, miss }) => ({ id, miss })), step: 'team', ...(who ? { mine: `${who.id}:${who.near ? 'near' : 'far'}` } : {}) };
  return true;
}
const NEXT: Record<EndState['step'], EndState['step']> = { team: 'four', four: 'mine', mine: 'done', done: 'done' };
export function nextEnd(s: GameState): void {
  const e = s.path?.end;
  if (e) e.step = e.step === 'four' && !mineText(s) ? 'done' : NEXT[e.step];
}
const shown = (s: GameState, l: Line[]) => l.filter((x) => check(s, x.if));
/** 팀 결과의 글 */
export const teamLines = (s: GameState, id = s.path?.end?.id ?? ''): Line[] => shown(s, resultOf(id)?.lines ?? []);
/** 네 사람마다 한 줄. 조건이 맞는 첫 글 */
export const fourLines = (s: GameState): { id: string; name: string; text: string }[] => {
  const r = resultOf(s.path?.end?.id ?? '');
  return s.members.flatMap((m) => { const l = shown(s, r?.four[m.id] ?? [])[0]; return l ? [{ id: m.id, name: m.name, text: l.text }] : []; });
};
/** 나의 후일담. 사건의 결과와 따로, 정한 날의 관계로 고른다 */
export function mineText(s: GameState): { id: string; text: string } | undefined {
  const e = s.path?.end, [id, how] = (e?.mine ?? '').split(':') as [string, 'near' | 'far' | undefined];
  if (!e || !id || !how) return;
  const text = END.mine[id]?.[how];
  return text ? { id, text } : undefined;
}
