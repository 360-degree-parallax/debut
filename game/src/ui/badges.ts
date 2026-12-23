import { urgentHeld } from '../core/urgent-link';
import {isLifeThread} from '../core/link-life';
import {pulseLock} from '../core/first-week08';
import {arrived,linkOpen} from '../core/chat';
// 알림 배지 분류(한 곳). 종류는 둘뿐:
//  · 행동 배지(action) = 플레이어의 답·결정을 기다리는 것 → 빨간 숫자(9 넘으면 「9+」)
//  · 정보 점(dot)      = 새로 왔지만 답할 것은 없는 것 → 숫자 없는 작은 점(중립색)
// 한 칸에 행동이 하나라도 있으면 행동 숫자, 없고 안 읽은 정보가 있으면 점, 아니면 아무것도 없음.
// 계산만 한다(읽음 처리 · 게임 규칙은 그대로). 숨김 값은 읽지 않는다.
import { ringing, unreadCount, waitingCount } from '../core/chat';
import { feedOpen, feedUnread, tasksView } from '../core/feed';
import { followPending } from '../core/followup';
import type { GameState } from '../core/model';
import { postCounts } from '../core/post';
import { R } from '../game';

export type Badge = { kind: 'action'; n: number } | { kind: 'dot' } | null;

/** 행동 숫자가 있으면 숫자, 없고 정보가 있으면 점. */
export const badgeOf = (action: number, info: number): Badge => (action > 0 ? { kind: 'action', n: action } : info > 0 ? { kind: 'dot' } : null);
export const badgeText = (n: number) => (n > 9 ? '9+' : String(n));
export const badgeLabel = (b: NonNullable<Badge>) => (b.kind === 'action' ? `답할 일 ${b.n}개` : '새 소식');

type Chs = readonly string[];
/** 답을 기다리는(열린) 사건 연락: 사건 하나를 한 번만 센다. 읽었어도 답 전이면 센다. */
export function openIncidentCount(s: GameState, chs: Chs): number {
  const open = new Set(s.incidents.filter((i) => i.status === 'open').map((i) => i.uid));
  return new Set(s.inbox.filter((m) => m.incident && chs.includes(m.channel) && open.has(m.incident)).map((m) => m.incident)).size;
}
/** 안 읽은 받은편지함 글(사건이 달린 것도 포함 — 행동이 없을 때만 점으로 쓰임). */
export const unreadMail = (s: GameState, chs: Chs): number => s.inbox.filter((m) => !m.read && chs.includes(m.channel)).length;

/** 메일 · 기사 · 알림 · 개인 · 단톡 한 칸. */
export const mailBadge = (s: GameState, chs: Chs): Badge => badgeOf(openIncidentCount(s, chs), unreadMail(s, chs));

/** 하단 LINK(채팅) 탭: 답 기다리는 톡 · 사건 연락 · 울리는 전화 = 행동 / 안 읽은 톡 = 점. */
export function chatTabBadge(s: GameState): Badge {
  if(!linkOpen(s,R)) return null;
  return badgeOf(waitingCount(s) + openIncidentCount(s, ['dm', 'group']) + (ringing(s) ? 1 : 0), unreadMail(s, ['dm', 'group']) + unreadCount(s));
}
/** 방 한 줄: 그 방에 답할 톡이 있으면 숫자, 안 읽기만 하면 점. */
export function roomBadge(s: GameState, room: string, unread: number): Badge {
  const waits = (s.chat?.threads ?? []).filter((t) => t.room === room && arrived(s,t) && t.status === 'wait' && t.kind !== 'call' && t.kind !== 'group' && !isLifeThread(t) && !urgentHeld(t)).length;
  const inc = new Set(s.inbox.filter((m) => m.incident && (room === 'group' ? m.channel === 'group' : m.channel === 'dm' && m.from === room)).map((m) => m.incident));
  const incOpen = s.incidents.filter((i) => i.status === 'open' && inc.has(i.uid)).length;
  return badgeOf(waits + incOpen, unread);
}

export type SegKey = 'mail' | 'news' | 'pulse' | 'buzz';
/** 소식 칸별. PULSE = 검수 · 악플 대응 = 행동 / 팬 계정 변화 · 새 글 = 점. BUZZ = 점. */
export function newsSegBadges(s: GameState): Record<SegKey, Badge> {
  const u = feedUnread(s);
  const social = feedOpen(s, R);
  return {
    mail: mailBadge(s, ['mail', 'system']),
    news: mailBadge(s, ['news']),
    pulse: social ? badgeOf(tasksView(s).filter(t => t.kind !== 'draft').length, (s.feed?.badge ?? 0) + u.posts) : null,
    buzz: social ? badgeOf(0, u.buzz) : null,
  };
}
/** 칸 여럿을 한 배지로 합침: 행동은 더하고, 행동이 없으면 점 하나. */
const mergeBadges = (all: Badge[]): Badge => {
  const act = all.reduce((a, b) => a + (b?.kind === 'action' ? b.n : 0), 0);
  return badgeOf(act, all.some((b) => b?.kind === 'dot') ? 1 : 0);
};
/** 하단 소식 탭 = 칸들을 합침: 행동은 더하고, 행동이 없으면 점 하나. */
export const newsTabBadge = (s: GameState): Badge => mergeBadges(Object.values(newsSegBadges(s)));
/** 하단 PULSE 탭: PULSE + BUZZ + SCOOP(기사) 칸(2026-12-13 통합). */
export const pulseTabBadge = (s: GameState): Badge => {
  if (pulseLock(s)) return null;
  const b = newsSegBadges(s);
  const material = s.day === 1 && s.firstWeek08?.day2 === 'plan' && !s.firstWeek08.reference;
  return mergeBadges([b.pulse, b.buzz, b.news, material ? {kind:'dot'} : null]);
};
/** 하단 메일 탭: 메일 · 알림만(기사는 PULSE 탭의 SCOOP으로 옮김). */
export const mailTabBadge = (s: GameState): Badge => { const b = newsSegBadges(s); return mergeBadges([b.mail]); };
/** 수첩 기록 탭: 답 안 한 후속(톡 · 대응 카드) = 행동. */
export const followBadge = (s: GameState): Badge => badgeOf(followPending(s).length, 0);
/** 월말 정산서: 답 안 한 장 수 = 행동. */
export const settleBadge = (pending: number): Badge => badgeOf(pending, 0);

/** POST 탭 배지: 할 일 = 행동 숫자, 알림만 = 점. */
export const postTabBadge = (s: GameState): Badge => { const c = postCounts(s, R); return badgeOf(c.action, c.info); };
