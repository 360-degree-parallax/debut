// HOME 「알림」(DEC-423): 보낸 사람마다 한 장, 본문 대신 짧은 정리, 누르면 갈 곳
import { expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import type { GameState } from '../src/core/model';
import { alertCards, alertPage, senderArt, type AlertCard } from '../src/ui/alert-view';
import type { HomeChip } from '../src/ui/home-chips';
import { homeNews } from '../src/ui/home-view';

function setup(): GameState {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = 9; s.minute = R.dayStartMinute; s.phase = 'morning'; s.incidents = []; s.inbox = [];
  return s;
}
const mail = (s: GameState, id: string) => s.inbox.push({ id, from: 'system', channel: 'mail', text: '아주 긴 본문입니다. 둘째 문장.', day: s.day, minute: 540, read: false } as never);
const talk = (room: string): HomeChip => ({ key: 'talk:' + room, kind: 'talk', room, label: '', short: '', open: () => undefined });

it('답할 것이 앞, 읽기만 할 메일은 한 장으로 모이고 본문은 없음', () => {
  const s = setup();
  mail(s, 'a'); mail(s, 'b'); mail(s, 'c');
  const list = alertCards(s, R, { chips: [talk('T03')], news: homeNews(s, R, {}, [], 30) });
  expect(list[0]).toMatchObject({ key: 'room:T03', who: '남도하', need: true, go: { t: 'room', room: 'T03' } });
  const mails = list.filter((c) => c.key === 'mails');
  expect(mails).toHaveLength(1);
  expect(mails[0]).toMatchObject({ who: 'POST', note: '새 메일 3통', need: false, go: { t: 'post' } });
  expect(JSON.stringify(list)).not.toContain('본문');
  expect(new Set(list.map((c) => c.key)).size).toBe(list.length);
});
it('사건 메일은 보낸 사람과 무슨 일인지로 나눔', () => {
  const s = setup();
  s.incidents.push({ uid: 'u1', id: 'skip_practice', status: 'open', members: ['T02'], day: s.day } as never);
  const [c] = alertCards(s, R, { chips: [], news: [], inc: 'u1' });
  expect(c).toMatchObject({ key: 'inc:u1', who: '트레이너', note: '연습 불참', today: true });
  expect(c!.art).toBe(senderArt(s, 'trainer'));
});
it('네 장씩 넘김', () => {
  const list = Array.from({ length: 6 }, (_, i) => ({ key: String(i) }) as AlertCard);
  expect(alertPage(list, 0)).toMatchObject({ rest: 2 });
  expect(alertPage(list, 1).rows.map((c) => c.key)).toEqual(['4', '5']);
  expect(alertPage(list, 2).rows).toHaveLength(4);
  expect(alertPage([], 0)).toEqual({ rows: [], rest: 0 });
});
