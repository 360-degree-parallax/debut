// 이벤트 목록의 묶음: 톡(LINK · 단톡)은 어떤 톡인지, 나머지는 종류로 나눈다. 등급 보드의 왼쪽 칸과 거르기가 같이 읽는다.
import { chName } from './time.mjs';

const NAMES = { DAILY: '내가 먼저 건 말', LINKLIFE: '생활 이야기', FREETALK: '생활 이야기', SERIES: '이어지는 사건', TALK: '연습 · 촬영한 날', URGENT: '급한 부탁', INC: '돌발 사건', REPLY: '앞 일의 뒷말', HISTORY: '앞 일의 뒷말', PP: '앞 일의 뒷말', WORK: '개인 연습 부탁', FOLLOW: '일 결과 뒤 톡' };
export const isTalk = (v) => v.kind === 'LINK' || v.kind === '단톡';
/** 'talk:이름' 또는 'ch:종류' */
export function groupOf(r) {
  if (!isTalk(r.v)) return 'ch:' + r.e.ch;
  const p = r.id.split('/')[0];
  return 'talk:' + (p === 'CASUAL' ? (r.v.kind === '단톡' ? '단톡 잡담' : '먼저 온 안부') : NAMES[p] ?? '그 밖의 톡');
}
export const groupName = (g) => (g === 'all' ? '모든 이벤트' : g === 'talk' ? '모든 톡' : g.startsWith('ch:') ? chName(g.slice(3)) : g.slice(5));
export const inGroup = (g, r) => !g || g === 'all' || (g === 'talk' ? isTalk(r.v) : groupOf(r) === g);
