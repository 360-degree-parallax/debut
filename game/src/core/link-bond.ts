import { exchangeScore } from './exchange';
import type { ChatState, ChatThread } from './chat-model';
import type { GameState } from './model';

export type ContactHistory = { talks: number; warm: number; hurt: number; distant: number };
const empty = (): ContactHistory => ({ talks: 0, warm: 0, hurt: 0, distant: 0 });
const personal = (id: string) => !['group', 'oldgroup', 'junk', 'system', 'manager'].includes(id);
const score = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

function add(h: ContactHistory, t: ChatThread) {
  if (t.status === 'done' && t.lines.some(l => l.from === 'manager' && !l.kind)) h.talks++;
  for (const line of t.lines) {
    if (line.tone === 'warm') h.warm++;
    if (line.tone === 'hurt') h.hurt++;
    if (line.tone === 'line') h.distant++;
  }
}

// 정리되는 대화의 합계만 보관한다. 남아 있는 대화는 옛 저장에서도 바로 계산한다.
export function archiveContact(ch: ChatState, t: ChatThread) {
  if (!personal(t.room)) return;
  const history = ch.contactHistory ??= {};
  const key = 'room:' + t.room;
  add(history[key] ??= empty(), t);
}

export function linkBond(s: GameState, id: string) {
  if (!personal(id)) return;
  const h = { ...(s.chat?.contactHistory?.['room:' + id] ?? empty()) };
  for (const t of s.chat?.threads ?? []) if (t.room === id) add(h, t);
  const exchange = exchangeScore(s,id);
  const member = s.members.some(m => m.id === id);
  if (member) {
    const rel = s.rel.mgr[id];
    return rel && { chemi: rel.chemi, rapport: rel.rapport, guard: rel.guard, exchange };
  }
  // 회사 신임은 대표 개인 신뢰도에 일부만 반영한다.
  const work = id === 'ceo' ? Math.floor(s.company.trust / 20) * 2 : 0;
  return {
    chemi: score(30 + h.talks + 2 * h.warm - 3 * h.hurt - h.distant),
    rapport: score(35 + work + 2 * h.talks - 4 * h.hurt),
    guard: score(50 - h.talks - h.warm + 4 * h.hurt + h.distant),
    exchange,
  };
}
