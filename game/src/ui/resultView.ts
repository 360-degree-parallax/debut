// 결과 카드 요약(DEC-135 P2): 위 큰 도장(등급) + 멤버 그림 위 큰 +N + 나머지는 접음. 화면용 순수 함수 — 엔진 값은 읽기만 함.
// 보이는 변화(Change)만 다룸. 숨김 값은 Change에 오지 않으므로 여기서도 받지 않음.
import type { Change, GameState, Grade, ResultCard } from '../core/model';
import { rankChanges } from '../core/today';

export interface RvItem { x: Change; label: string }
export interface RvMember { id: string; name: string; items: RvItem[] }
export interface RvView {
  grade: Grade | null;
  /** 위 큰 변화: 멤버별(그림 위) · 그 밖(매니저 · 그룹 · 회사, 큰 숫자 줄) */
  members: RvMember[];
  others: RvItem[];
  /** 접힌 나머지 */
  rest: Change[];
}


/** 결과 카드 → 요약. 위 n개(rules hand.view.topChanges)만 큰 칸에, 나머지는 접음. 큰 변화가 멤버에게 몰리면 그림은 최대 2명. */
export function resultView(s: GameState, c: ResultCard, n: number, maxFaces = 2): RvView {
  const { top, rest } = rankChanges(s, c.changes, n);
  const members: RvMember[] = [];
  const others: RvItem[] = [];
  const over: Change[] = [];
  for (const x of top) {
    const m = s.members.find((y) => x.label.startsWith(y.name + ' '));
    if (!m) { others.push({ x, label: x.label }); continue; }
    let g = members.find((y) => y.id === m.id);
    if (!g) {
      if (members.length >= maxFaces) { over.push(x); continue; }
      members.push((g = { id: m.id, name: m.name, items: [] }));
    }
    g.items.push({ x, label: x.label.slice(m.name.length + 1) });
  }
  return { grade: c.roll?.grade ?? null, members, others, rest: [...over, ...rest] };
}
