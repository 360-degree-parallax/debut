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
  it('어느 멤버 · 전화 · 일에서도 자리글은 화면에 나오지 않음', () => {
    const jobs: [string, number, string?][] = [['train_solo', 1, 'vocal'], ['train_joint', 2], ['train_team4', 4], ['pr_fan', 1, 'letter'], ['fan_meeting', 4], ['rest_dorm', 1]];
    for (const member of ['T01', 'T02', 'T03', 'T20']) for (const script of Object.keys(R.callCards.skillByScript)) for (const [task, n, approach] of jobs) {
      const s = live(script, member);
      liveCall(s)!.other = member === 'T02' ? 'T01' : 'T02';
      for (const id of ['mind', 'mediate', 'coach'] as const) s.manager.xp[id] = L2;
      receipt(s, task, [member, 'T01', 'T02', 'T03', 'T20'].filter((x, i, a) => a.indexOf(x) === i).slice(0, n), approach);
      const cards = callCards(s, liveCall(s)!, R);
      expect(JSON.stringify(cards), `${member} ${script} ${task}`).not.toContain(PLACEHOLDER);
      expect(cards.map((x) => x.kind), `${member} ${script} ${task}`).toEqual(['activity', 'ability']);
    }
  });
  it('중재 대답의 {상대}는 부르는 말로 바뀜', () => {
    for (const [member, other, word] of [['T02', 'T20', '준희'], ['T03', 'T01', '승재 형']] as const) {
      const s = incomingCall('call_after_fight', member);
      s.chat!.call!.other = other;
      s.manager.xp.mediate = L2;
      answerCall(s, R);
      expect(chooseCall(s, 'skill:mediate', R)).toBe(true);
      const said = s.chat!.threads.at(-1)!.lines.filter((l) => l.from === member).map((l) => l.text).join(' ');
      expect(said).toContain(word);
      expect(said).not.toContain('{');
    }
  });
  it('준희의 중재 카드는 상대가 형일 때만', () => {
    for (const [other, has] of [['T03', true], ['T99', false], [undefined, false]] as const) {
      const s = incomingCall('call_after_fight', 'T20');
      s.manager.xp.mediate = L2;
      liveCall(s);
      s.chat!.call!.status = 'live';
      s.chat!.call!.other = other;
      expect(kinds(s).includes('skill:mediate'), String(other)).toBe(has);
    }
  });
  it('글의 뜻과 맞지 않는 일은 활동 카드가 되지 않음', () => {
    for (const [task, approach] of [['care_clinic', 'together'], ['care_leave', 'short'], ['care_dinner', 'team'], ['rest_out', 'out'], ['lesson_ext', 'vocal'], ['pr_fan', 'live'],
      ['prod_session', 'lead'], ['rel_meal', 'corp'], ['rel_mediate', 'apart'], ['ad_big', 'fit'], ['overseas_offer', 'talk'], ['ext_meeting', 'tv']] as const)
      expect(cardCat(task, approach, 1), task).toBeNull();
  });
  it('둘이 연습은 한 사람씩 남아도 「둘이」 카드', () => {
    const s = live('call_night_talk');
    receipt(s, 'train_solo', ['T03'], 'dance');
    s.studio!.receipts.at(-1)!.duo = { with: 'T01' };
    expect(kinds(s)).toContain('act:pair');
  });
  it('마음 단계에 따라 능력 카드와 잠긴 카드', () => {
    const s = live('call_night_talk');
    expect(kinds(s)).toEqual(['locked:mind']);
    s.manager.xp.mind = L2;
    expect(kinds(s)).toEqual(['skill:mind', 'locked:mediate']);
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
