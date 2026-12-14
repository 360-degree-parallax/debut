import script from '../../data/day5.json';
import type { GameState } from './model';
import type { ChatState } from './chat-model';

export const friday = script;
const id = 'intro:d5.taegun';
export const fridayThread = (s: GameState) => s.chat?.threads.find(t => t.id === id);

// 공개된 두 댓글이 순서대로 보일 때만 첫 줄을 보낸다. 이후 답장은 방을 열고 진행한다.
export function notifyFriday(chat: ChatState, at: number) {
  if (chat.threads.some(t => t.id === id)) return;
  chat.threads.push({id, tpl:id, room:'T02', members:['T02'], kind:'member', at,
    lines:[{from:'T02', at, text:script.pages[0]![0]!.text}],
    turn:-1, status:'done', chosen:[], vars:{}, read:false});
}

export function advanceFriday(s: GameState, page: number) {
  const t = fridayThread(s);
  if (!t || t.read || page !== t.chosen.length) return;
  const next = script.pages[page];
  if (!next) { t.read = true; return; }
  t.chosen.push(String(page));
  // 매니저의 속말은 개인 대화 기록에 남기지 않는다.
  for (const line of next) {
    if (!line.who || line === script.pages[0]![0]) continue;
    if (line.capture) t.lines.push({at:t.at, from:'manager', kind:'photo', meta:'PULSE 댓글', text:script.comments[0]!});
    t.lines.push({at:t.at, from:line.who, text:line.text});
  }
}
