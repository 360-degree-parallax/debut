// DEC-094 밸런스 손질(2026-12-12, 값은 config 가안): 연장 데뷔 평가 기준 낮추기 · 단속 톡 그룹 쉼 · 흑자 두 가지 함께 보이기.
// 1년 시뮬 숫자(현장 위주 1년 안 데뷔 · 단속 톡 수 · 첫 1위 · 시상)는 tests/money-balance.test.ts.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { checkIncidents, forceIncident, idResting } from '../src/core/incidents';
import { blackPair, GOALS, goalMet } from '../src/core/notebook';
import { debutTarget } from '../src/core/opening';
import { Rng } from '../src/core/rng';
import { newGame } from '../src/core/setup';

describe('연장한 데뷔 평가는 기준이 조금씩 낮아짐', () => {
  it('연장 한 번마다 ease, 최대 easeMax', () => {
    const E = R.opening.extension;
    const base = R.opening.checkpoints.at(-1)!.target;
    expect(debutTarget(base, 0, R)).toBe(base);
    expect(debutTarget(base, 1, R)).toBe(base - E.ease!);
    expect(debutTarget(base, 99, R)).toBe(base - E.easeMax!);
    expect(E.easeMax!).toBeLessThanOrEqual(base / 4); // 크게 깎지 않음
  });
});

describe('단속 톡(guard_check)은 그룹 전체가 쉼', () => {
  it('누구에게든 열리면 restById 날 동안 다른 멤버에게도 안 열림 · 미룬 급한 일로도 안 열림', () => {
    const st = newGame(3, F.memberIds, R, F);
    const rest = R.incidents.restById!['guard_check']!;
    expect(rest).toBeGreaterThan(0);
    const [a, b] = st.members;
    expect(forceIncident(st, 'guard_check', [a!.id])).not.toBeNull();
    expect(idResting(st, 'guard_check', R)).toBe(true);
    expect(forceIncident(st, 'guard_check', [b!.id])).toBeNull();
    for (const m of st.members) st.rel.mgr[m.id]!.guard = 100; // 모두 문턱 위
    st.incidents.find((i) => i.id === 'guard_check')!.status = 'done';
    const rng = new Rng(9);
    for (let d = 1; d < rest; d++) {
      st.day += 1;
      expect(checkIncidents(st, rng, 4, R).some((i) => i.id === 'guard_check'), `day +${d}`).toBe(false);
    }
    st.day += 1;
    expect(idResting(st, 'guard_check', R)).toBe(false);
    let opened = false;
    for (let d = 0; d < 5 && !opened; d++, st.day++) opened = checkIncidents(st, rng, 4, R).some((i) => i.id === 'guard_check');
    expect(opened).toBe(true); // 쉼이 끝나면 다시 열림
  });
});

describe('흑자 두 가지(회사 월 손익 · 정산서)', () => {
  it('목표 장부에 「회사 첫 월 흑자」와 「첫 정산 흑자」가 따로 있음', () => {
    const plus = GOALS.find((g) => g.id === 'first_plus')!;
    const black = GOALS.find((g) => g.id === 'first_black')!;
    expect(plus.kind).toBe('plusStreak');
    expect(black.kind).toBe('black');
    expect(GOALS.indexOf(plus)).toBeLessThan(GOALS.indexOf(black)); // 쉬운 목표가 먼저
    const st = newGame(4, F.memberIds, R, F);
    st.company.debutDay = 0;
    st.day = 40;
    st.ops = { ...(st.ops ?? {}), bestPlus: 1 } as NonNullable<typeof st.ops>;
    expect(goalMet(st, plus, R)).toBe(true);
    expect(goalMet(st, black, R)).toBe(false);
  });
  it('blackPair: 보이는 돈 숫자와 흑자 멤버 수만', () => {
    const st = newGame(4, F.memberIds, R, F);
    expect(blackPair(st)).toEqual({ companyNet: null, blackMembers: 0, members: st.members.length });
    st.ops = { history: [{ month: 1, day: 27, income: {}, spend: {}, net: 120000, tier: '신생', opinion: 50 }] } as unknown as NonNullable<typeof st.ops>;
    st.settle = { [st.members[0]!.id]: { pnl: 1, months: 1, minus: 0, black: true, fuse: 0 } };
    const b = blackPair(st, 27);
    expect(b.companyNet).toBe(120000);
    expect(b.blackMembers).toBe(1);
    expect(Object.keys(b).sort()).toEqual(['blackMembers', 'companyNet', 'members']);
  });
});
