// 관계 꼬리표(DEC-070 이름). 자동 변화량 없음, 사건 후보 · 글 조건으로만 씀. 문턱은 가안.
import type { Rules } from './config';
import type { ActiveTag, GameState, TagId } from './model';
import { pairKey } from './model';

function has(st: GameState, tag: TagId, subject: string, target: string) {
  return st.tags.find((t) => t.tag === tag && t.subject === subject && t.target === target);
}
function set(st: GameState, tag: TagId, subject: string, target: string, on: boolean, day: number) {
  const cur = has(st, tag, subject, target);
  if (on && !cur) st.tags.push({ tag, subject, target, since: day });
  if (!on && cur) st.tags = st.tags.filter((t) => t !== cur);
}

/** 관계 · 멘탈 · 기억 · 경쟁 기록이 바뀐 뒤와 하루 정산 때 부름. 발생/해제 문턱이 달라 깜빡이지 않음. */
export function evaluateTags(st: GameState, day: number, R: Rules): void {
  const T = R.tags;
  for (const m of st.members) {
    const rel = st.rel.mgr[m.id];
    if (!rel) continue;
    // 정서적 의지
    const relOn = !!has(st, 'reliance', m.id, 'manager');
    const reliance = relOn
      ? !(rel.chemi < T.reliance.off.chemiBelow || m.state.mental >= T.reliance.off.mentalAtLeast)
      : rel.chemi >= T.reliance.on.chemiMin && m.state.mental <= T.reliance.on.mentalMax;
    set(st, 'reliance', m.id, 'manager', reliance, day);
    // 경계심: 가드 높음 + 미해결 회사편_들음
    const unresolved = st.memories.some(
      (x) => x.owner === m.id && x.tag === T.wariness.on.memoryTag && x.status === 'unresolved',
    );
    const warOn = !!has(st, 'wariness', m.id, 'manager');
    const wariness = warOn
      ? !(rel.guard < T.wariness.off.guardBelow && !unresolved)
      : rel.guard >= T.wariness.on.guardMin && unresolved;
    set(st, 'wariness', m.id, 'manager', wariness, day);
  }
  for (const [k, p] of Object.entries(st.rel.pairs)) {
    const on = !!has(st, 'nemesis', k, k);
    const nemesis = on
      ? !(p.battle < T.nemesis.off.battleBelow || p.crack < T.nemesis.off.crackBelow)
      : p.battle >= T.nemesis.on.battleMin && p.crack >= T.nemesis.on.crackMin;
    set(st, 'nemesis', k, k, nemesis, day);
  }
  // 나홀로 라이벌: 최근 창 안 A→B ≥ minActs, B→A 0 (방향 기록)
  const recent = st.rivalry.filter((r) => day - r.day < T.soloRival.windowDays);
  const ids = st.members.map((m) => m.id);
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const ab = recent.filter((r) => r.from === a && r.to === b).length;
    const ba = recent.filter((r) => r.from === b && r.to === a).length;
    set(st, 'soloRival', a, b, ab >= T.soloRival.minActs && ba === 0, day);
  }
}

export function tagsOf(st: GameState, subject: string): ActiveTag[] {
  return st.tags.filter((t) => t.subject === subject);
}
export { pairKey };
