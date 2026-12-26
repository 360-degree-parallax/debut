// 신곡이 공개되는 날(DEC-351): 보여 주기만 · 두 번 읽고 공개 · 같은 저장 = 같은 결과 · 옛 저장 · 자동 진행.
import { describe, expect, it } from 'vitest';
import { act, F, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { ensureActivity, resolveOrder } from '../src/core/activity';
import { Rng } from '../src/core/rng';
import { serialize, deserialize } from '../src/core/save';
import { afterStage, finishShowDay, pendingShow } from '../src/core/stage-day';
import { closeLive, liveAnswers, liveCards, liveCount, liveSong, liveView, NEWSONG, nextChat, readChat } from '../src/core/newsong-live';
import scenes from '../data/activity-scenes.json';

function showcase(seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '온결엔터');
  act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '테스트');
  act.t4.done(s, false);
  s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.company.debutDay = 6;
  const a = ensureActivity(s, R)!;
  s.calendar = { ...(s.calendar ?? F.calendar), comebacks: [7] };
  a.phase = 'live'; a.cycle = 1; a.comeback = 7; a.started = 7;
  a.sched[7] = { pm: { task: 'act_showcase', label: '쇼케이스', time: '18:00', approach: 'go', members: [] } };
  resolveOrder(s, { uid: 'sc', task: 'act_showcase', members: [], approach: 'go' }, 900, new Rng(4), R);
  return s;
}
// 고른 것(activity.newsong)만 빼고 저장 전체가 그대로인지
const values = (s: ReturnType<typeof showcase>) => { const c = structuredClone(s); delete c.activity!.newsong; return serialize(c); };

describe('newsong-live', () => {
  it('카드 네 장은 종류가 서로 다르고, 질문 팬은 「.」이 아니며, 같은 저장이면 같음', () => {
    const s = showcase();
    const cards = liveCards(s);
    expect(cards).toHaveLength(4);
    expect(new Set(cards.map((c) => c.wants)).size).toBe(4);
    expect(cards.every((c) => c.nick && c.nick !== '.' && NEWSONG.notes.includes(c.index))).toBe(true);
    expect(cards.every((c) => !['도준광인', '새벽한시'].includes(c.nick))).toBe(true);
    expect(liveCards(deserialize(serialize(s)))).toEqual(cards);
  });
  it('라이브에 맞지 않는 쪽지(얼굴을 맞대야 하는 것)는 고르지 않음', () => {
    for (const i of NEWSONG.notes) expect((scenes.fansign.notes as string[][])[i]![1]).not.toMatch(/사인 옆|앞에서|사진 찍기 전|포토카드|첫 장/);
  });
  it('두 번 읽고 공개 · 연타는 무시 · 답하는 사람은 서로 다름 · 게임 값은 안 바뀜', () => {
    const s = showcase();
    const before = values(s);
    const cards = liveView(s)!.cards;
    expect(liveView(s)!.step).toBe('pick');
    expect(readChat(s, cards[1]!.index)).toBe(true);
    expect(readChat(s, cards[2]!.index)).toBe(false);
    expect(liveView(s)!.step).toBe('answer');
    closeLive(s);
    nextChat(s); nextChat(s);
    expect(liveView(s)!.step).toBe('pick');
    expect(readChat(s, cards[1]!.index)).toBe(false);
    expect(readChat(s, cards[0]!.index)).toBe(true);
    const loaded = deserialize(serialize(s));
    expect(liveView(loaded)!.step).toBe('answer');
    const [x, y] = liveAnswers(loaded);
    expect(x!.member).not.toBe(y!.member);
    expect(x!.line).not.toBe(y!.line);
    nextChat(loaded);
    expect(liveView(loaded)!.step).toBe('open');
    closeLive(loaded);
    expect(liveView(loaded)).toBeNull();
    expect(pendingShow(loaded)!.step).toBe('live');
    expect(values(s)).toBe(before);
  });
  it('화면을 안 본 자동 진행은 그대로 끝남 · 쇼케이스가 아니면 없음', () => {
    const s = showcase();
    finishShowDay(s, R);
    expect(liveView(s)).toBeNull();
    expect(s.activity!.newsong).toBeUndefined();
    const t = showcase();
    afterStage(t, R);
    expect(liveView(t)).toBeNull();
  });
  it('시청자 · 하트는 팬덤에서 계산해 장면마다 늘어남 · 곡 이름은 비어 있지 않음', () => {
    const s = showcase();
    const n = [0, 1, 2, 3].map((i) => liveCount(s, i).viewers);
    expect(n).toEqual([...n].sort((a, b) => a - b));
    expect(n[0]).toBeLessThan(n[3]!);
    expect(liveSong(s)).toBeTruthy();
  });
});
