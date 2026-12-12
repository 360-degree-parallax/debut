// 알림 배지 분류(ui/badges.ts): 답할 일 = 숫자, 새 소식만 = 점, 둘 다 없으면 없음. 계산만 하고 상태를 바꾸지 않음.
import { describe, expect, it } from 'vitest';
import { badgeLabel, badgeOf, badgeText, chatTabBadge, mailBadge, newsSegBadges, newsTabBadge, openIncidentCount, roomBadge } from '../src/ui/badges';
import { newTestGame } from '../src/game';
import type { GameState, Message } from '../src/core/model';

const msg = (s: GameState, o: Partial<Message>): Message => ({ id: `t${s.inbox.length}`, day: s.day, minute: 0, channel: 'dm', from: s.members[0]!.id, to: 'manager', text: '안내', read: false, ...o });

describe('badgeOf', () => {
  it('행동이 있으면 숫자, 없고 정보만 있으면 점, 둘 다 없으면 없음', () => {
    expect(badgeOf(2, 5)).toEqual({ kind: 'action', n: 2 });
    expect(badgeOf(0, 5)).toEqual({ kind: 'dot' });
    expect(badgeOf(0, 0)).toBeNull();
  });
  it('9 넘으면 9+ · 라벨', () => {
    expect(badgeText(9)).toBe('9');
    expect(badgeText(26)).toBe('9+');
    expect(badgeLabel({ kind: 'action', n: 3 })).toBe('답할 일 3개');
    expect(badgeLabel({ kind: 'dot' })).toBe('새 소식');
  });
});

describe('화면별 분류', () => {
  it('안 읽은 정보 메일 · 기사는 점, 사건이 달린 열린 연락은 숫자', () => {
    const s = newTestGame(1);
    s.inbox.length = 0; s.incidents.length = 0; s.chat = undefined; s.feed = undefined;
    s.inbox.push(msg(s, { channel: 'mail', from: 'system' }), msg(s, { channel: 'news', from: 'system' }));
    expect(mailBadge(s, ['mail', 'system'])).toEqual({ kind: 'dot' });
    expect(newsTabBadge(s)).toEqual({ kind: 'dot' });
    expect(chatTabBadge(s)).toBeNull();
    s.incidents.push({ uid: 'inc1', status: 'open' } as GameState['incidents'][number]);
    s.inbox.push(msg(s, { channel: 'mail', incident: 'inc1' }));
    expect(openIncidentCount(s, ['mail', 'system'])).toBe(1);
    expect(newsSegBadges(s).mail).toEqual({ kind: 'action', n: 1 });
    expect(newsSegBadges(s).news).toEqual({ kind: 'dot' });
    expect(newsTabBadge(s)).toEqual({ kind: 'action', n: 1 });
  });
  it('끝난 사건 연락은 읽지 않았어도 점(답할 일 아님)', () => {
    const s = newTestGame(1);
    s.inbox.length = 0; s.incidents.length = 0; s.chat = undefined; s.feed = undefined;
    s.incidents.push({ uid: 'inc2', status: 'done' } as GameState['incidents'][number]);
    s.inbox.push(msg(s, { channel: 'dm', incident: 'inc2' }));
    expect(chatTabBadge(s)).toEqual({ kind: 'dot' });
  });
  it('방 줄: 열린 사건 연락이 있는 방만 숫자', () => {
    const s = newTestGame(1);
    s.inbox.length = 0; s.incidents.length = 0; s.chat = undefined; s.feed = undefined;
    const id = s.members[0]!.id;
    s.incidents.push({ uid: 'inc3', status: 'open' } as GameState['incidents'][number]);
    s.inbox.push(msg(s, { channel: 'dm', from: id, incident: 'inc3' }));
    expect(roomBadge(s, id, 1)).toEqual({ kind: 'action', n: 1 });
    expect(roomBadge(s, s.members[1]!.id, 2)).toEqual({ kind: 'dot' });
    expect(roomBadge(s, s.members[1]!.id, 0)).toBeNull();
  });
  it('계산은 읽음 상태를 바꾸지 않음', () => {
    const s = newTestGame(1);
    const before = JSON.stringify(s.inbox);
    chatTabBadge(s); newsTabBadge(s);
    expect(JSON.stringify(s.inbox)).toBe(before);
  });
});
