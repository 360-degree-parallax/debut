// 사건에 답하기 전후의 공개 관계 값(호감도 · 신뢰도 · 경계심, DEC-138) 차이. 결과 창의 관계 연출(DEC-195)용.
// 값 계산은 하지 않고 읽기만 함. 숨김 값은 읽지 않음.
import { stageDef, stageOfMember } from './chat';
import { savedName } from './link-status';
import type { Rules } from './config';
import type { GameState, ResultCard } from './model';

/** 멤버별 공개 관계 값 · 단계 · 저장해 둔 이름. */
export const relNow = (s: GameState, R: Rules) => s.members.flatMap((m) => {
  const r = s.rel.mgr[m.id];
  if (!r) return [];
  const n = stageOfMember(s, m.id, R);
  return [{ id: m.id, c: Math.round(r.chemi), r: Math.round(r.rapport), g: Math.round(r.guard), n, name: savedName(s, m.id, stageDef(n).saved, R) }];
});

/** fn(답하기)을 돌리고, 새 결과 카드에 관계 변화를 적음. 바뀐 멤버가 없으면 적지 않음. */
export function withRelDelta<T>(s: GameState, R: Rules, fn: () => T): T {
  const before = relNow(s, R), seen = new Set<ResultCard>(s.results);
  const out = fn();
  const card = s.results.filter((c) => !seen.has(c)).at(-1);
  if (!card) return out;
  const after = relNow(s, R);
  const rel = before.flatMap((b) => {
    const a = after.find((x) => x.id === b.id);
    if (!a || (a.c === b.c && a.r === b.r && a.g === b.g && a.n === b.n)) return [];
    return [{ id: b.id, c: a.c - b.c, r: a.r - b.r, g: a.g - b.g, from: b.n, to: a.n, was: b.name, now: a.name }];
  });
  if (rel.length) card.rel = rel;
  return out;
}
