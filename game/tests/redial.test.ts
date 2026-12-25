// DEC-350 받지 못한 전화와 다시 걸기: 기한(다음 날 일정 시작 전), 긴급 두 종류, 관계 · 첫 주 전화.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { answerCall, chooseCall, declineCall, drawChat, ensureChat, laterCall, redialOpen, returnCall } from '../src/core/chat';
import { deserialize, serialize } from '../src/core/save';

function incoming(script: string, urgent = false, member = 'T03') {
  const s = newStoryGame(7);
  act.nameCompany(s, '온결엔터'); act.prologue(s, '한결', 'f', 'nerve');
  act.t4.next(s); act.t4.done(s, false); act.t4.nameGroup(s, '온새미'); act.t4.done(s, false);
  s.day = 36; s.phase = 'night'; s.minute = 1330;
  const ch = ensureChat(s);
  ch.day = s.day;
  ch.call = { id: 'call36:' + member, at: s.day * 1440 + s.minute, member, script, status: 'ring', urgent, thread: null };
  return s;
}
const nextMorning = (s: ReturnType<typeof incoming>) => { s.day++; s.phase = 'morning'; s.minute = 600; drawChat(s, 'morning', R); };
const entry = (s: ReturnType<typeof incoming>) => s.chat!.callbacks!.find((x) => x.id === 'call36:T03')!;

describe('놓친 전화 다시 걸기', () => {
  it('안 받은 전화는 그날 밤과 다음 날 일정 시작 전까지 다시 걸 수 있음', () => {
    const s = incoming('call_cant_sleep');
    declineCall(s, R);
    expect(redialOpen(s, entry(s), R)).toBe(true);
    nextMorning(s);
    s.chat!.call = null;
    const saved = deserialize(serialize(s));
    expect(returnCall(saved, 'call36:T03', R)).toBe(true);
    const t = saved.chat!.threads.find((x) => x.id === 'call36:T03:talk')!;
    expect(t.vars._redial).toBe('1');
    expect(chooseCall(saved, 'r0', R)).toBe(true);
    expect(saved.chat!.callbacks).toHaveLength(0);
    expect(returnCall(saved, 'call36:T03', R)).toBe(false);
  });
  it('나중에 걸기로 두고 못 건 것도 같음', () => {
    const s = incoming('call_homesick');
    expect(laterCall(s)).toBe(true);
    nextMorning(s);
    expect(s.chat!.call!.status).toBe('missed');
    expect(redialOpen(s, entry(s), R)).toBe(true);
  });
  it('다음 날 일정을 시작하면 닫히고 기록은 남음', () => {
    const s = incoming('call_good_news');
    declineCall(s, R);
    nextMorning(s);
    s.phase = 'running';
    expect(returnCall(s, 'call36:T03', R)).toBe(false);
    s.day++; s.phase = 'morning';
    expect(returnCall(s, 'call36:T03', R)).toBe(false);
    drawChat(s, 'morning', R);
    expect(s.chat!.callbacks).toHaveLength(0);
    expect(s.chat!.threads.some((x) => x.id === 'call36:T03:missed')).toBe(true);
  });
  it.each([['call_urgent', true], ['call_fan_worry', false]] as const)('%s는 기한 없이 다시 걸 수 있음', (script, urgent) => {
    const s = incoming(script, urgent);
    declineCall(s, R);
    s.day += 5; s.phase = 'night'; drawChat(s, 'night', R);
    s.chat!.call = null;
    expect(returnCall(s, 'call36:T03', R)).toBe(true);
  });
  it('받고 답하기 전에 끊긴 다시 걸기는 기록이 겹치지 않음', () => {
    const s = incoming('call_urgent', true);
    declineCall(s, R);
    s.chat!.call = null;
    expect(returnCall(s, 'call36:T03', R)).toBe(true);
    nextMorning(s);
    s.chat!.call = null;
    expect(returnCall(s, 'call36:T03', R)).toBe(true);
    expect(s.chat!.threads.filter((x) => x.id === 'call36:T03:talk')).toHaveLength(1);
  });
  it('처음 받은 전화에는 다시 걸기 표시가 없음', () => {
    const s = incoming('call_night_talk');
    answerCall(s, R);
    expect(s.chat!.threads.at(-1)!.vars._redial).toBeUndefined();
  });
  it('관계 전화(lk:)와 첫 주 대본 전화는 다시 걸기를 붙이지 않음', () => {
    for (const script of ['lk:none:none', 'tut:call:d2.call:x']) {
      const s = incoming(script);
      declineCall(s, R);
      expect(s.chat!.callbacks ?? []).toHaveLength(0);
    }
  });
});
