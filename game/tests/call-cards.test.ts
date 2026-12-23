import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { answerCall, ensureChat, callOptions, chooseCall, declineCall, laterCall, liveCall } from '../src/core/chat';
import { callCards, cardCat, CARD_TEXT, PLACEHOLDER } from '../src/core/call-cards';
import { deserialize, serialize } from '../src/core/save';
import type { GameState } from '../src/core/model';

function incomingCall(script: string, member = 'T03'): GameState {
  const s = newStoryGame(7);
  act.nameCompany(s, '온결엔터'); act.prologue(s, '한결', 'f', 'nerve');
  act.t4.next(s); act.t4.done(s, false); act.t4.nameGroup(s, '온새미'); act.t4.done(s, false);
  s.day = 36; s.phase = 'morning';
  const ch = ensureChat(s);
  ch.day = s.day;
  ch.call = { id: 'call36:' + member, at: s.day * 1440 + 1330, member, script, status: 'ring', urgent: script === 'call_urgent', thread: null };
  return s;
}
function receipt(s: GameState, task: string, members: string[], approach?: string, parallel: Record<string, 'dance' | 'vocal' | 'rest' | 'phone'> = {}, day = s.day) {
  s.studio ??= { duties: {}, receipts: [] } as unknown as NonNullable<GameState['studio']>;
  s.studio.receipts.push({ id: 'r' + s.studio.receipts.length, day, title: task, approach, grade: 'success', task, members, parallel, minutes: 120, note: '' });
}
const L2 = R.skillLevels[1]!;
const kinds = (s: GameState) => callCards(s, liveCall(s)!, R).map((x) => x.id);
const live = (script: string, member = 'T03') => { const s = incomingCall(script, member); answerCall(s, R); return s; };

describe('전화 카드(DEC-216)', () => {
  it('업무를 여섯 갈래로 나눔', () => {
    expect(cardCat('train_solo', 'vocal', 1)).toBe('solo');
    expect(cardCat('train_joint', undefined, 2)).toBe('pair');
    expect(cardCat('train_team4', 'free', 4)).toBe('team');
    expect(cardCat('pr_fan', 'letter', 1)).toBe('content');
    expect(cardCat('train_variety', 'camera', 1)).toBe('content');
    expect(cardCat('fan_meeting', undefined, 4)).toBe('outside');
    expect(cardCat('rest_dorm', undefined, 1)).toBe('rest');
    expect(cardCat('co_report', undefined, 1)).toBeNull();
  });
  it('자리글인 카드는 게임에 나오지 않음', () => {
    const s = live('call_after_fight');
    receipt(s, 'train_solo', ['T03']);
    s.manager.xp.mediate = L2;
    s.manager.xp.coach = L2;
    expect(callCards(s, liveCall(s)!, R).filter((x) => x.kind !== 'locked' && x.label.includes(PLACEHOLDER))).toEqual([]);
    expect(kinds(s).filter((x) => x.startsWith('act:'))).toEqual([]);
    expect(kinds(s)).not.toContain('skill:mediate');
  });
  it('마음 단계에 따라 능력 카드와 잠긴 카드', () => {
    const s = live('call_night_talk');
    expect(kinds(s)).toEqual(['locked:mind']);
    s.manager.xp.mind = L2;
    expect(kinds(s)).toEqual(['skill:mind']);
    expect(chooseCall(s, 'locked:mind', R)).toBe(false);
  });
  it('급한 전화와 글이 없는 능력에는 카드가 없음', () => {
    for (const script of ['call_urgent', 'call_fan_worry']) {
      const s = live(script);
      receipt(s, 'train_solo', ['T03']);
      s.manager.xp.mind = L2;
      expect(kinds(s)).toEqual([]);
      expect(callOptions(s, R)).toHaveLength(2);
    }
  });
  it('나중에 걸기 · 안 받기 · 다시 걸기는 그대로', () => {
    const a = incomingCall('call_night_talk');
    expect(laterCall(a)).toBe(true);
    expect(answerCall(a, R)).toBe(true);
    const b = incomingCall('call_night_talk');
    expect(declineCall(b, R)).toBe(true);
    expect(b.chat!.call!.status).toBe('missed');
  });

  describe('글이 채워지면', () => {
    const keep = JSON.parse(JSON.stringify(CARD_TEXT));
    beforeAll(() => {
      for (const w of [...Object.values(CARD_TEXT.activity), ...Object.values(CARD_TEXT.ability)]) {
        if (w.label.includes(PLACEHOLDER)) w.label = '시험 말';
        for (const m of Object.keys(w.reply)) if (w.reply[m]!.includes(PLACEHOLDER)) w.reply[m] = '시험 대답';
      }
    });
    afterAll(() => { Object.assign(CARD_TEXT, keep); });

    it('오늘 활동 카드: 직접 한 것 먼저, 가장 늦은 것', () => {
      const s = live('call_night_talk');
      expect(kinds(s).some((x) => x.startsWith('act:'))).toBe(false);
      receipt(s, 'train_solo', ['T03']);
      receipt(s, 'pr_fan', ['T03'], 'letter');
      receipt(s, 'rest_dorm', ['T01'], undefined, { T03: 'dance' });
      expect(kinds(s)).toContain('act:content');
    });
    it('어제 일은 아침 전화에서만', () => {
      const s = live('call_night_talk');
      receipt(s, 'train_solo', ['T03'], undefined, {}, s.day - 1);
      expect(kinds(s).some((x) => x.startsWith('act:'))).toBe(false);
      liveCall(s)!.at = s.day * 1440 + 8 * 60;
      expect(kinds(s)).toContain('act:solo');
    });
    it('손은 다섯 장까지', () => {
      const s = live('call_night_talk');
      receipt(s, 'train_solo', ['T03']);
      s.manager.xp.mind = L2;
      expect(kinds(s)).toEqual(['act:solo', 'skill:mind', 'locked:mediate']);
      expect(callOptions(s, R).length + 1).toBeLessThanOrEqual(R.callCards.max);
    });
    it('답은 한 번만, 저장하고 다시 열어도 같음. 능력 경험은 실제 오른 만큼', () => {
      const s = live('call_night_talk');
      s.manager.xp.mind = L2;
      expect(chooseCall(s, 'skill:mind', R)).toBe(true);
      const g = liveCall(s) ?? s.chat!.call!;
      expect(g.gain).toMatchObject({ card: 'ability', skill: { id: 'mind', from: L2, to: L2 + R.talk.expPerTalk } });
      expect(g.gain!.c).toBeGreaterThan(0);
      const t = deserialize(serialize(s));
      const before = JSON.stringify([t.rel.mgr.T03, t.manager.xp]);
      expect(chooseCall(t, 'skill:mind', R)).toBe(false);
      expect(JSON.stringify([t.rel.mgr.T03, t.manager.xp])).toBe(before);
    });
    it('같은 갈래 활동 카드는 며칠 안에 다시 안 나옴', () => {
      const s = live('call_night_talk');
      receipt(s, 'train_solo', ['T03']);
      expect(chooseCall(s, 'act:solo', R)).toBe(true);
      expect(s.chat!.call!.gain!.r).toBeGreaterThan(0);
      s.day++;
      s.chat!.call = { id: 'next', member: 'T03', script: 'call_cant_sleep', at: s.day * 1440 + 1330, status: 'ring', urgent: false, thread: null };
      answerCall(s, R);
      receipt(s, 'train_solo', ['T03']);
      expect(kinds(s).some((x) => x === 'act:solo')).toBe(false);
    });
  });
});
