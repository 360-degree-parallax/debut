import { arrived, linkOpen } from '../core/chat';
import { casualOptions } from '../core/link-casual';
import { sundayEvening, ticketThread } from '../core/day7';
import { eveView } from '../core/evening';
import type { GameState } from '../core/model';
import { pending as personalPending } from '../core/personal-pulse';
import { vocalRequest } from '../core/weekly-link';
import { F, R } from '../game';

// 멤버 카드와 방에서 같은 기준을 쓴다. 읽음과 별개로 오늘 고를 수 있는 답만 남긴다.
export function roomCasualOptions(s: GameState, room: string) {
  const options = casualOptions(s, room);
  const first = options?.[0];
  if (!first || !linkOpen(s, R)) return;
  const threads = s.chat!.threads.filter(t => t.room === room && arrived(s, t));
  if (!threads.some(t => t.id === first.thread)) return;
  if (threads.some(t => t.id.startsWith('personal:') && personalPending(s, t.id.slice(9)))) return;
  if (room === 'T01' && vocalRequest(s, R)) return;
  if (room === 'T20' && sundayEvening(s) && ticketThread(s)?.chosen.length === 0) return;
  if (s.studio?.eve?.who === room && threads.some(t => t.id === s.studio?.eve?.chat)) {
    const eve = eveView(s, R, F);
    if (eve?.place === 'link' && eve.pick === undefined && eve.options.length) return;
  }
  return options;
}
