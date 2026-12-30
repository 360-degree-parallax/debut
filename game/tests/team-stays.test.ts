// 고정 네 사람: 아무도 떠나지 않고 보충 캐스팅도 없다. 풀지 못한 상담은 남았다가 나중에 풀린다.
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { devOpenExit, exitMoney, exitTalk, exitView, closeExit, refillOpen } from '../src/core/exit';
import { castStage, routeBlock, teamSize, FIXED_TEAM } from '../src/core/opening';
import { ensureLife } from '../src/core/life';
import { mendRift, openRift } from '../src/core/team-care';
import { deserialize, serialize } from '../src/core/save';
import { exitStep } from '../src/ui/exit-screen';

const none = structuredClone(R);
none.life.exit.talk = { ...none.life.exit.talk, fit: 0, near: 0, prepNear: 0, wrong: 0, perAptPoint: 0, perMindLevel: 0, max: 0 };
none.life.exit.money.chance = 0;
function team(debut = true) {
  const s = newStoryGame(7);
  act.nameCompany(s, '온결엔터'); act.prologue(s, '한결', 'f', 'nerve');
  s.day = 120; s.opening!.stage = 'done'; if (debut) s.company.debutDay = 84;
  s.company.balance = 9_000_000;
  return s;
}
const ids = (s: ReturnType<typeof team>) => s.members.map((m) => m.id);

describe('네 사람이 그대로 남는다', () => {
  for (const pick of ['share', 'rest', 'solo', 'let']) it(`상담을 풀지 못하고 「${pick}」을 골라도 팀은 네 명`, () => {
    const s = team(), id = s.members[0]!.id, rapport = s.rel.mgr[id]!.rapport;
    expect(devOpenExit(s, none)).toBe(true);
    expect(exitStep(exitView(s, none)!, false || exitView(s, none)!.stays)).toBe('answer');
    expect(exitTalk(s, 'endure', none)).toBeNull();
    expect(exitMoney(s, pick, none)).toBeNull();
    expect(ids(s)).toEqual(FIXED_TEAM);
    expect(s.life!.exit!.result).toBe('rift');
    expect(exitStep(exitView(s, none)!, true)).toBe('rift');
    expect(s.life!.left).toEqual([]);
    expect(refillOpen(s, none)).toBe(false);
    expect(s.rel.mgr[id]!.rapport).toBeLessThan(rapport);
    expect(s.incidents.some((i) => i.id === 'exit_after')).toBe(false);
    closeExit(s);
    const back = deserialize(serialize(s));
    expect(openRift(back, id)?.day).toBe(120);
    // 바로 다음 날에는 다시 꺼내지 않고, 며칠 뒤 면담에서 풀린다. 두 번 풀리지 않는다
    back.day = 121; expect(mendRift(back, none, 'care_talk', [id])).toEqual([]);
    back.day = 124; expect(mendRift(back, none, 'train_solo', [id])).toEqual([]);
    expect(mendRift(back, none, 'care_talk', [id])).toHaveLength(1);
    expect(mendRift(back, none, 'care_talk', [id])).toEqual([]);
    expect(openRift(back, id)).toBeUndefined();
  });
  it('화면 글에 떠난다 · 보충 캐스팅이 없다', () => {
    const s = team(); devOpenExit(s, none);
    const seen: string[] = [];
    const read = () => { const v = exitView(s, none)!; seen.push(v.open, v.intro ?? '', ...v.reasons, ...v.lines, ...v.talk.map((x) => x.label), ...v.money.map((x) => x.label)); };
    read(); exitTalk(s, 'dream', none); read(); exitMoney(s, 'let', none); read();
    seen.push(...ensureLife(s).brief);
    expect(seen.join('\n')).not.toMatch(/떠났|떠난|그만두|보충 캐스팅|빈자리|붙잡지/);
  });
});

describe('보충 캐스팅은 닫혀 있다', () => {
  it('데뷔 전후 모두', () => {
    for (const debut of [false, true]) { const s = team(debut); if (!debut) s.opening!.stage = 'play'; expect(castStage(s, R)).toBe(false); expect(routeBlock(s, 'street', R)).toBe('빈자리 없음'); act.cast(s, 'street'); expect(s.opening!.offers).toEqual([]); }
  });
  it('예전에 한 명이 떠난 저장: 팀 · 돈 · 기록은 그대로, 열려 있던 보충만 닫히고 평가 인원은 남은 사람', () => {
    const s = team(), money = s.company.balance;
    s.members.pop(); ensureLife(s).refill = true;
    s.life!.left.push({ member: 'T20', name: '안준희', day: 110 });
    s.opening!.offers = [{ member: structuredClone(s.members[0]!), route: 'street', day: 118 } as never];
    const old = JSON.parse(serialize(s)); old.version = 38;
    const back = deserialize(JSON.stringify(old));
    expect(ids(back)).toEqual(FIXED_TEAM.slice(0, 3));
    expect([back.company.balance, back.life!.left.length, back.life!.refill, back.opening!.offers.length, teamSize(back, R)]).toEqual([money, 1, false, 0, 3]);
  });
});
