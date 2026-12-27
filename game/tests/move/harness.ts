// 날을 옮길 수 있는 종류의 대표 시험 틀. 종류마다 「어느 날의 저장」과 「그날 게임이 뽑는 함수」를 적는다.
import { R } from '../../src/game';
import { ensureChat } from '../../src/core/chat';
import type { GameState } from '../../src/core/model';
import { debuted } from '../../src/dev/saves';

/** day = draw가 보는 날(0 = 1주 월요일). draw = 새 저장으로 뽑아 나온 이벤트 id(부를 때마다 처음부터) */
export type Case = () => { day: number; draw: () => string[]; out?: { day: number; draw: () => string[] } };
/** out = 원래 날 조건 밖의 저장. 옮기지 않으면 안 나오고, 그날로 옮기면 나와야 한다 */
/** 데뷔 뒤 저장의 day일 아침 */
export function on(day: number, seed = 12345): GameState {
  const s = debuted(seed);
  Object.assign(s, { day, minute: R.dayStartMinute });
  ensureChat(s);
  return s;
}
