// 매니저 수첩 지난 장면 다시 읽기(DEC-153 N6): 본 장면의 id와 본 날만 저장한다(글은 복사하지 않음 — 다시 읽을 때 장면 데이터에서 만든다).
// 다시 읽기는 읽기만: 값 · 고른 답 · 봤음 기록을 바꾸지 않는다. 화면 · 브라우저 API 없음.
import { BOOK } from './book';
import type { GameState } from './model';
import { ensureBook } from './todo';

/** 본 장면을 적음(한 번만). 목록에서 뺄 장면은 적지 않음. 새로 적었으면 true */
export function markSeen(st: GameState, id: string): boolean {
  if (BOOK.replay.skip.includes(id)) return false;
  const b = ensureBook(st);
  if (b.seen.some((x) => x.id === id)) return false;
  b.seen.push({ id, day: st.day });
  return true;
}

export interface SeenDay { day: number; ids: string[] }
/** 날짜별(오래된 날부터) 본 장면 id. 날 안에서는 본 순서 */
export function seenByDay(st: GameState): SeenDay[] {
  const out: SeenDay[] = [];
  for (const x of st.book?.seen ?? []) {
    const g = out.find((d) => d.day === x.day);
    if (g) g.ids.push(x.id); else out.push({ day: x.day, ids: [x.id] });
  }
  return out.sort((a, b) => a.day - b.day);
}
