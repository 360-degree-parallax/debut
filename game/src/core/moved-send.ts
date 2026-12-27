// 오늘 꼭 보내야 하는 옮긴 것(moved-due.ts)을 종류마다의 문으로 보낸다. 원래 뽑기보다 먼저 돈다.
import type { Rules } from './config';
import { followForce } from './followup';
import { casualForce } from './link-casual';
import { lkForce } from './link-events';
import { lifeForce } from './link-life';
import { memoryForce } from './link-memory';
import { introForce, talkForce } from './link-scenes';
import type { GameState } from './model';
import { mustSend, settle, type Sent } from './moved-due';
import { DB } from './stat';

/** 뽑기 확률 · 경쟁이 있는 종류. 전화(일반)와 스팸은 chat.ts가 갖고 있어 받아 쓴다 */
type Own = (s: GameState, R: Rules, ev: string) => Sent;
const BY: Record<string, Own> = {
  LINK: (s, R, ev) => lkForce(s, R, ev), CALL: (s, R, ev) => lkForce(s, R, ev),
  CASUAL: (s, _, ev) => casualForce(s, ev), TALK: (s, _, ev) => talkForce(s, ev), WEEK2: (s, _, ev) => introForce(s, ev),
  CONTACT: lifeForce, FREETALK: lifeForce, LINKLIFE: lifeForce, CARE: lifeForce,
  MEMORY: (s, _, ev) => memoryForce(s, ev), FOLLOW: (s, R, ev) => followForce(s, R, ev),
};
export const movedToday = (s: GameState) => Object.keys(DB.marks).filter((k) => k.endsWith('#main')).map((k) => k.slice(0, -5))
  .filter((ev) => /^(LINK|CALL|CHAT\/calls|CASUAL|TALK|WEEK2|CONTACT|FREETALK|LINKLIFE|CARE|MEMORY|FOLLOW|JUNK)\//.test(ev) && ev !== 'LINK/vocal-request' && mustSend(s, ev));
export function sendMoved(s: GameState, R: Rules, ids: string[], own: Record<'CHAT' | 'JUNK', Own>): void {
  for (const ev of ids) {
    const kind = ev.slice(0, ev.indexOf('/')) as 'CHAT' | 'JUNK';
    settle(s, ev, (own[kind] ?? BY[kind]!)(s, R, ev));
  }
}
