// 멤버 소리 표식: 멤버 테마의 첫 두세 음을 그 멤버 악기로(승재 마림바 · 태건 기타 · 도하 클라리넷 · 준희 일렉 기타).
// 개인 톡이 오면 수신음 뒤에, 관계 단계가 오르면 관계음 뒤에 이어진다. 같은 멤버는 자주 되풀이하지 않는다.
import type { GameState } from '../core/model';
import type { Arrivals } from './channel-alerts';
import { play, type SfxName } from './sfx';

const SIGN: Record<string, SfxName> = { T01: 'signT01', T02: 'signT02', T03: 'signT03', T20: 'signT20' };
export const signOf = (id: string | null | undefined): SfxName | undefined => (id ? SIGN[id] : undefined);

/** 새로 온 개인 톡의 멤버. 여럿이 한꺼번에 왔거나 단체방이면 없음. */
export function senderOf(before: Arrivals, after: Arrivals, s: GameState): string | undefined {
  const old = new Set(before.receive), who = new Set<string>();
  for (const id of after.receive) {
    if (old.has(id)) continue;
    const from = id.startsWith('chat:') ? s.chat?.threads.find((t) => 'chat:' + t.id === id)?.room
      : s.inbox.find((m) => 'msg:' + m.id === id && m.channel !== 'group')?.from;
    who.add(from ?? '');
  }
  const [one] = who;
  return who.size === 1 && signOf(one) ? one : undefined;
}
export function signGate(gapMs = 20000) {
  const last = new Map<string, number>();
  return (id: string, now: number): boolean => {
    if (now - (last.get(id) ?? -Infinity) < gapMs) return false;
    last.set(id, now);
    return true;
  };
}
const pass = signGate();
/** 앞 소리(수신음 등)가 끝날 즈음 표식 하나. */
export function playSign(id: string | null | undefined, waitMs = 380): void {
  const n = signOf(id);
  if (!n || typeof performance === 'undefined' || !pass(id!, performance.now())) return;
  setTimeout(() => play(n), waitMs);
}
