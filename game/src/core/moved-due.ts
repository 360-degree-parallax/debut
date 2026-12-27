// 툴에서 날을 정한 것은 그날(기간이면 마지막 날) 확률 · 경쟁 · 횟수 한도와 상관없이 나간다. 보내는 곳은 moved-send.ts.
// 답 대기 · 통화처럼 곧 풀리는 것에 막히면 chat.used['owed:id']에 그 마지막 날을 적어 두고 풀린 뒤에 보낸다.
import linkLife from '../../data/link-life.json';
import type { GameState } from './model';
import { DB } from './stat';
import { check, movedAt } from './story-mark';

export type Sent = 'sent' | 'wait' | false;
const WORK = [0, 1, 2, 3, 4];
const slot = new Set((linkLife.stories as { id: string; room: string; trigger?: string }[])
  .filter((x) => !x.trigger && /^T\d/.test(x.room)).map((x) => 'LINKLIFE/' + x.id));
/** 일이 있어야 오는 것은 평일만 */
const daysOf = (ev: string) => ev === 'LINK/vocal-request' ? [0, 1, 2, 3]
  : slot.has(ev) || /^(TALK\/|CASUAL\/w|MEMORY\/sj$)/.test(ev) ? WORK : undefined;
function lastDay(ev: string) {
  const at = movedAt(ev)!, days = daysOf(ev);
  let d = at.until ?? at.day;
  while (days && d > at.day && !days.includes(d % 7)) d--;
  return d;
}
/** 오늘 꼭 보내야 하는가. 옮기지 않았으면 늘 false */
export function mustSend(s: GameState, ev: string): boolean {
  if (!movedAt(ev)) return false;
  const last = lastDay(ev);
  return s.day === last || s.day > last && s.chat?.used['owed:' + ev] === last;
}
export function settle(s: GameState, ev: string, r: Sent): void {
  if (r === 'wait') s.chat!.used['owed:' + ev] = lastDay(ev);
  else if (r === 'sent') delete s.chat!.used['owed:' + ev];
}
/** 툴에서 더한 조건(옮긴 때는 빼고) */
export const condOk = (s: GameState, ev: string) => check(s, DB.marks[ev + '#main']?.if);
