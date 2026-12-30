// LINK 답장 효과(DEC-198): 답하기 전후의 공개 값 차이를 내 말풍선에 남김. 값 계산은 하지 않고 읽기만 함.
// 숨김 값(기질 · 화법 등)은 읽지 않음.
import { linkBond } from './link-bond';
import { relStageOf, stageOfMember } from './chat';
import type { LineFx } from './chat-model';
import { RULES as R } from './config';
import type { GameState } from './model';
import { DB, read } from './stat';

type Key = Exclude<LineFx['bits'][number]['k'], 'x'>;
interface Snap { id: string; stage: number; v: Record<Key, number> }

const snap = (s: GameState, id: string): Snap | null => {
  const m = s.members.find((x) => x.id === id), rel = linkBond(s, id);
  if (!rel) return null;
  return { id, stage: m ? stageOfMember(s, id, R) : relStageOf(rel, R), v: {
    e: rel.exchange,
    c: Math.round(rel.chemi), r: Math.round(rel.rapport), g: Math.round(rel.guard),
    s: Math.round(m?.state.stamina ?? 0), m: Math.round(m?.state.motivation ?? 0), n: Math.round(m?.state.mental ?? 0),
  } };
};

/** 툴에서 만든 숫자 지표: 이 방 멤버의 것과 팀 것 */
const made = (s: GameState, ids: string[]) => Object.entries(DB.stats).filter(([, d]) => d.type === 'num')
  .flatMap(([key, d]) => (d.who === 'team' ? ['team'] : ids).map((id) => ({ id, label: d.name, v: read(s, id, key) ?? 0 })));

const lines = (s: GameState, room: string) => (s.chat?.threads ?? []).filter((t) => t.room === room).flatMap((t) => t.lines);

/** fn(답하기)을 돌리고, 새로 생긴 내 말풍선에 그 결과를 적음. 새 말풍선이 없으면 아무것도 안 함. 적은 줄을 돌려줌. */
export function withReplyFx(s: GameState, room: string, fn: () => void) {
  const ids = room === 'group' ? s.members.map((m) => m.id) : [room];
  const before = ids.map((id) => snap(s, id)).filter((x): x is Snap => !!x);
  const was = made(s, ids), seen = new Set(lines(s, room));
  fn();
  const mine = lines(s, room).filter((l) => !seen.has(l) && l.from === 'manager' && l.kind !== 'note').at(-1);
  if (!mine) return undefined;
  const fx: LineFx = { bits: [] };
  for (const b of before) {
    const a = snap(s, b.id);
    if (!a) continue;
    for (const k of Object.keys(b.v) as Key[]) if (a.v[k] !== b.v[k]) fx.bits.push({ id: b.id, k, d: a.v[k] - b.v[k] });
    const ch = s.chat!;
    if (a.stage > b.stage && a.stage > (ch.cheered?.[b.id] ?? 0)) {
      (ch.cheered ??= {})[b.id] = a.stage;
      fx.up = { id: b.id, from: b.stage, to: a.stage };
    }
  }
  made(s, ids).forEach(({ id, label, v }, i) => {
    const d = Math.round((v - was[i]!.v) * 10) / 10;
    if (d) fx.bits.push({ id, k: 'x', d, label });
  });
  mine.fx = fx;
  return mine;
}

/** 좋은 쪽인가: 경계심은 내려가야 좋음. */
export const goodBit = (b: LineFx['bits'][number]) => (b.k === 'g' ? b.d < 0 : b.d > 0);
