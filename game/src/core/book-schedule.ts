// 수첩 오늘 일정 장(DEC-153): 손패에서 오전 · 오후 칸 이름을 읽음. book.ts가 엔진을 불러오지 않게 따로 둠.
import { BOOK_UI } from './book';
import type { GameState } from './model';
import { taskDef } from './tasks';

/** 오늘 일정 두 칸(오전 · 오후)의 이름. 손패가 오늘 것이 아니면 미정 */
export function scheduleRows(st: GameState | undefined): { slot: 'am' | 'pm' | 'eve'; label: string; name: string }[] {
  const U = BOOK_UI.schedule;
  const hand = st?.hand?.day === st?.day ? st?.hand : null;
  return (['am', 'pm', 'eve'] as const).map((slot) => {
    const pick = hand?.slots[slot];
    const task = pick?.type === 'program' ? pick.task : pick?.type === 'card' ? hand?.cards.find((c) => c.uid === pick.card)?.task : hand?.played[slot]?.task;
    const name = pick?.type === 'fixed' ? pick.label : pick?.type === 'rest' ? U.rest : pick?.type === 'practice' ? U.practice : task ? taskDef(task)?.name : null;
    return { slot, label: slot==='eve'?'저녁':U[slot], name: name ?? U.none };
  });
}
