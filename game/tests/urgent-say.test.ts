// DEC-274: HOME 앞에 서는 급한 톡의 말 · 들어준 뒤의 첫 답 · 「07:30 …」 한 줄. 저장한 앞에 설 멤버는 바꾸지 않음.
import { describe, expect, test } from 'vitest';
import { act, newStoryGame, enterMain, R } from '../src/game';
import { chatPulse, replyChat } from '../src/core/chat';
import { isUrgentLink } from '../src/core/urgent-link';
import { halfAt, urgentSay } from '../src/ui/urgent-say';
import type { HandCard } from '../src/core/model';
import HAND from '../data/hand.json';

function game() {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획'); act.prologue(s, '한결', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, 'OVERTIME'); act.t4.done(s, true); enterMain(s);
  const u = HAND.urgent.find((x) => x.id === 'stamina')!;
  s.hand!.cards.push({ uid: 'u1', kind: 'urgent', task: u.task, approach: u.approach, members: ['T02'], need: 'stamina', reason: '', day: s.day, expires: s.day + 1 } as HandCard);
  chatPulse(s, R);
  return s;
}

describe('급한 톡의 말', () => {
  test('기다리는 동안: 보낸 사람의 첫 말. 답하면 첫 답과 30분 전 시각', () => {
    const s = game(), front = s.homeFront;
    const t = s.chat!.threads.find(isUrgentLink)!;
    expect(urgentSay(s)).toMatchObject({ id: 'T02', ask: true, text: t.lines[0]!.text });
    expect(replyChat(s, t.id, 'yes', R)).toBe(true);
    const say = urgentSay(s);
    expect(say).toMatchObject({ id: 'T02', ask: false });
    expect(say!.text).not.toBe(t.lines[0]!.text);
    expect(halfAt(s, '08:00')).toBe('07:30 태건 쉬게 하기');
    expect(s.homeFront).toBe(front);
  });
  test('거절하면 HOME은 평소대로', () => {
    const s = game();
    replyChat(s, s.chat!.threads.find(isUrgentLink)!.id, 'no', R);
    expect(urgentSay(s)).toBeNull();
    expect(halfAt(s, '08:00')).toBe('');
  });
});
