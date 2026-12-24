// 각 서비스에서 지금 읽을 수 있는 새 항목의 식별자만 비교한다. 예약 시각, 본문, 숨은 점수는 보관하지 않는다.
import { arrived, linkOpen } from '../core/chat';
import { feedOpen, openTasks } from '../core/feed';
import { postLock } from '../core/first-week08';
import type { GameState } from '../core/model';
import { offerCards } from '../core/post';
import { R } from '../game';
import { play } from './sfx';

export type AlertSound = 'receive' | 'pulseAlert' | 'postAlert';
export type Arrivals = Record<AlertSound, string[]>;
export function arrivals(s: GameState): Arrivals {
  const receive: string[] = [], pulseAlert: string[] = [], postAlert: string[] = [];
  const link = linkOpen(s, R), post = !postLock(s);
  for (const m of s.inbox) {
    if (m.read || m.from === 'manager') continue;
    const id = 'msg:' + m.id;
    if (m.channel === 'news') pulseAlert.push(id); // SCOOP은 소셜 해금 전에도 열림
    else if (m.channel === 'mail' || m.channel === 'system') {
      if (post) postAlert.push(id);
    } else if (link && (m.channel === 'group' || s.members.some(x => x.id === m.from))) receive.push(id);
  }
  if (link) for (const t of s.chat?.threads ?? []) {
    if (t.read || t.kind === 'call' || t.kind === 'junk' || !arrived(s,t)) continue;
    if (t.lines.some(l => l.from !== 'manager' && l.from !== 'system' && l.kind !== 'note' && l.kind !== 'result' && arrived(s,l)))
      receive.push('chat:' + t.id);
  }
  for (const c of offerCards(s)) {
    const rec = s.post?.cases[c.uid];
    if (!rec?.read && (!rec || rec.status === 'hold' || rec.status === 'open')) postAlert.push('offer:' + c.uid);
  }
  const f = s.feed;
  if (f && feedOpen(s,R)) {
    const now = s.day * 1440 + s.minute;
    for (const p of f.posts) if (p.kind !== 'official' && p.at <= now && p.at > (f.seen?.pulse ?? -1)) pulseAlert.push('post:' + p.id);
    for (const b of f.buzz) if (!b.read && b.at <= now && now - b.at < 2880 && b.at > (f.seen?.buzz ?? -1)) pulseAlert.push('buzz:' + b.id);
    for (const t of openTasks(s)) if (t.kind !== 'draft') pulseAlert.push('task:' + t.uid);
    if (f.badge) pulseAlert.push('fan:' + f.notes.length + ':' + f.badge);
  }
  return {receive, pulseAlert, postAlert};
}

// 같은 틱에 여러 서비스가 바뀌면 한 번만. 읽어서 사라진 항목이나 같은 수의 새 글 교체를 구분한다.
export function newAlert(before: Arrivals, after: Arrivals): AlertSound | null {
  for (const sound of ['receive', 'postAlert', 'pulseAlert'] as const) {
    if (!after[sound].length) continue;
    const old = new Set(before[sound]);
    if (after[sound].some(id => !old.has(id))) return sound;
  }
  return null;
}

// 열린 채팅방과 전역 수신 감시가 같은 톡을 볼 수 있다. 연속 말풍선도 한 묶음으로 듣는다.
export function alertGate() {
  const last = new Map<AlertSound,number>();
  return (sound: AlertSound, now: number) => {
    const gap = now - (last.get(sound) ?? -Infinity);
    last.set(sound, now);
    return gap >= (sound === 'receive' ? 2400 : 1200);
  };
}
const pass = alertGate();
/** 냈으면 true. */
export function playAlert(sound: AlertSound): boolean {
  if (typeof document === 'undefined' || document.hidden || !pass(sound, performance.now())) return false;
  play(sound);
  return true;
}
