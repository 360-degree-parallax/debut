// DEC-221 콘서트: 새 화면이 쓰는 칸(앙코르 제외 · 마지막 인사 · 대표 제안)이 기존 결산 값을 바꾸지 않음.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { applyConcert, settleConcert, setPlan, type ConcertPlan } from '../src/core/concert';
import { devShow, finishShow, offerShow } from '../src/core/shows';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import rules from '../config/rules.json';

const game = () => {
  const s = newGame(5, F.memberIds, R, F);
  s.day = 400; devShow(s, true);
  for (const m of s.members) { m.state.stamina = 60; m.state.motivation = 60; }
  return s;
};
const finish = (tweak: (p: ConcertPlan) => void) => {
  const s = game(); tweak(s.concert!.plan!); expect(finishShow(s, R)).toBe(true); return s;
};
const states = (s: ReturnType<typeof game>) => s.members.map((m) => [m.id, m.state.stamina, m.state.motivation]);
const totals = (s: ReturnType<typeof game>) => [s.company.balance, s.group.fandom, s.group.opinion];

describe('DEC-221 콘서트', () => {
  it('앙코르를 그대로 두면 예전과 같고, 부르지 않으면 「앙코르 제외」와 같은 값', () => {
    const kept = finish((p) => { p.live = true; });
    const same = finish(() => undefined);
    expect(states(kept)).toEqual(states(same));
    expect(totals(kept)).toEqual(totals(same));
    const dropped = finish((p) => { p.live = true; delete p.encore; });
    const on = kept.members.map((m) => m.state.stamina);
    dropped.members.forEach((m, i) => expect(m.state.stamina).toBe(on[i]! + rules.showOperations.value.encoreStamina));
    expect(totals(dropped)).toEqual(totals(kept));
  });
  it('마지막 인사: 고른 멤버만 의욕 가안 +2, 돈 · 팬덤은 그대로', () => {
    const plain = finish(() => undefined);
    const id = plain.members[1]!.id;
    const s = finish((p) => { p.greet = id; });
    s.members.forEach((m, i) => expect(m.state.motivation).toBe(plain.members[i]!.state.motivation + (m.id === id ? rules.showOperations.value.greetMotivation : 0)));
    expect(totals(s)).toEqual(totals(plain));
    expect(s.concert!.history.at(-1)!.greet).toBe(id);
    expect(plain.concert!.history.at(-1)!.greet).toBeUndefined();
  });
  it('취소한 공연에는 마지막 인사 값이 없음', () => {
    const s = game(); const p = s.concert!.plan!;
    s.group.fandom = 0; s.group.opinion = 0; s.group.popularity = 0; p.bookedSell = 0.2;
    p.greet = s.members[0]!.id; p.rescue = 'cancel';
    applyConcert(s, R, p);
    expect(s.members[0]!.state.motivation).toBe(60);
    expect(s.concert!.history.at(-1)!.cancelled).toBe(true);
    expect(s.concert!.history.at(-1)!.greet).toBeUndefined();
  });
  it('공연 당일 칸(live · greet)은 저장 왕복에 남고, 없는 옛 저장도 결산됨', () => {
    const s = game(); s.concert!.plan!.live = true; s.concert!.plan!.greet = s.members[0]!.id;
    expect(deserialize(serialize(s)).concert!.plan).toEqual(s.concert!.plan);
    const old = game();
    expect(finishShow(deserialize(serialize(old)), R)).toBe(true);
  });
  it('대표 제안: 체급마다 한 번, 글만 더하고 값은 그대로', () => {
    const s = game(); delete s.concert!.plan;
    const before = [JSON.stringify(s.members), JSON.stringify(s.group), s.company.balance];
    offerShow(s, R); offerShow(s, R);
    expect(s.inbox.filter((m) => m.id.startsWith('concert:offer:'))).toHaveLength(1);
    expect([JSON.stringify(s.members), JSON.stringify(s.group), s.company.balance]).toEqual(before);
  });
  it('같은 계획은 같은 결산(값 함수는 상태를 바꾸지 않음)', () => {
    const s = game(); const p: ConcertPlan = s.concert!.plan!;
    const a = settleConcert(s, R, p); setPlan(s, p);
    expect(settleConcert(s, R, p)).toEqual(a);
  });
});
