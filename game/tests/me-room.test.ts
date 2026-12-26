// LINK 「나에게」 방(DEC-381, ui/me-room.ts): 들은 말 · 본 것의 목록 · 정렬 · 돌아갈 곳. 읽기만.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { CHAT, freshChat, unreadCount } from '../src/core/chat';
import { newGame } from '../src/core/setup';
import { addNote, noteDef } from '../src/core/notes';
import { ensureBook } from '../src/core/todo';
import { linkLists } from '../src/ui/link-rooms';
import { meDays, meDayLabel, meEntries, meFilter, noteScene, roomReachable } from '../src/ui/me-room';
import { tutScene } from '../src/core/tutscene';
import scenes from '../data/tutorial-scenes.json';

const fresh = () => {
  const s = newGame(5, ['T01', 'T02', 'T03', 'T20'], R, F);
  s.day = 9;
  s.chat = freshChat(s);
  return s;
};
const name = (s: ReturnType<typeof fresh>, id: string) => s.members.find((m) => m.id === id)!.name;
const withHeard = CHAT.templates.find((t) => t.heard)!;
const said = withHeard.heard!.text.replace(/\{[^}]*\}/g, '그거');

function thread(s: ReturnType<typeof fresh>, id: string, room: string, tpl: string, day: number) {
  s.chat!.threads.push({ id, kind: 'member', room, tpl, members: [room], at: day * 1440 + 600, lines: [{ at: day * 1440 + 600, from: room, text: '말' }], turn: -1, status: 'read', read: true, chosen: [], vars: {} });
}

describe('「나에게」 목록', () => {
  it('기록이 없으면 비어 있음', () => {
    expect(meEntries(fresh())).toEqual([]);
  });

  it('들은 말은 그날의 원래 대화로 이어지고, 대화가 없으면 글만', () => {
    const s = fresh();
    thread(s, 'a', 'T02', withHeard.id, 5);
    s.chat!.heard.push({ day: 5, from: name(s, 'T02'), about: name(s, 'T20'), text: said },
      { day: 2, from: name(s, 'T02'), about: '', text: said });
    const [old, linked] = meEntries(s);
    expect(old).toMatchObject({ day: 2, kind: 'heard', members: ['T02'], to: undefined });
    expect(linked).toMatchObject({ day: 5, members: ['T02', 'T20'], speaker: { id: 'T02' }, to: { kind: 'chat', room: 'T02', line: 'a#0' } });
  });

  it('LINK가 잠겼거나 방의 주인이 팀을 떠나면 누를 수 없고, 기록은 「모두」에 남음', () => {
    const s = fresh();
    thread(s, 'a', 'T02', withHeard.id, 5);
    s.chat!.heard.push({ day: 5, from: name(s, 'T02'), about: '', text: said });
    const left = s.members.find((m) => m.id === 'T02')!;
    s.members = s.members.filter((m) => m !== left);
    s.alumni = { ...s.alumni, people: [{ id: 'T02', name: left.name }] } as never;
    expect(roomReachable(s, 'T02')).toBe(false);
    const [e] = meEntries(s);
    expect(e!.to).toBeUndefined();
    expect(e!.members).toEqual(['T02']);
  });

  it('본 것은 관찰 노트의 문장 그대로, 적은 장면을 본 적이 있을 때만 다시 보기', () => {
    const s = fresh();
    addNote(s, 'junhee.chorus');
    expect(meEntries(s)[0]).toMatchObject({ kind: 'seen', text: noteDef('junhee.chorus')!.text, members: ['T20'], to: undefined });
    const id = (scenes as unknown as { scenes: { id: string }[] }).scenes.map((x) => x.id).find((x) => tutScene(x)?.book?.note?.includes('junhee.chorus'))!;
    ensureBook(s).seen.push({ id, day: s.day });
    expect(noteScene(s, 'junhee.chorus', s.day)).toBe(id);
    expect(meEntries(s)[0]!.to).toEqual({ kind: 'scene', scene: id });
  });

  it('날짜순(오래된 날부터)으로 묶고, 멤버 탭은 그 사람이 얽힌 것만. PULSE 검수 키는 안 나옴', () => {
    const s = fresh();
    s.day = 8; addNote(s, 'junhee.chorus');
    ensureBook(s).notes.push({ key: 'review:place', day: 8 });
    s.chat!.heard.push({ day: 5, from: name(s, 'T02'), about: name(s, 'T20'), text: '가' }, { day: 5, from: '모르는 번호', about: '', text: '나' });
    const all = meEntries(s);
    expect(meDays(all).map((d) => [d.day, d.entries.length])).toEqual([[5, 2], [8, 1]]);
    expect(meFilter(all, 'T20').map((e) => e.text)).toEqual(['가', noteDef('junhee.chorus')!.text]);
    expect(meFilter(all, 'T01')).toEqual([]);
    expect(meDayLabel(s, 5)).toMatch(/^1주차 .요일$/);
  });

  it('읽기만: 목록을 만들어도 저장 · 안 읽음 · LINK 집계가 그대로', () => {
    const s = fresh();
    thread(s, 'a', 'T02', withHeard.id, 5);
    s.chat!.threads[0]!.read = false;
    s.chat!.heard.push({ day: 5, from: name(s, 'T02'), about: '', text: said });
    const before = JSON.stringify(s), counts = JSON.stringify([linkLists(s).counts, unreadCount(s, 'T02')]);
    meEntries(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(JSON.stringify([linkLists(s).counts, unreadCount(s, 'T02')])).toBe(counts);
  });
});
