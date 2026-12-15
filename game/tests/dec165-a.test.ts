// DEC-165 A 후반 돈 쓸 곳: A1 큰 팬 행사 문 mid · A2 숙소 올린 다음 아침 한 줄 · A3 쌓인 돈 쓸 곳 알림(첫 컴백 뒤 · afterDays · cooldown).
import { describe, expect, it } from 'vitest';
import { ensureActivity } from '../src/core/activity';
import { ensureOps, fixedPerMonth } from '../src/core/company';
import { RULES as R } from '../src/core/config';
import { DORM_TEXT, fanGateOpen, upgradeDorm } from '../src/core/dorm';
import { takeLifeBrief } from '../src/core/life';
import type { GameState } from '../src/core/model';
import { signpostNight, spendOptions, SIGNPOST_TEXT } from '../src/core/signpost';
import { act, newStoryGame } from '../src/game';

function rich(): GameState {
  const st = newStoryGame(7);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  st.company.debutDay = 0;
  st.company.ceoStyle = '인정';
  st.company.balance = 30_000_000;
  st.company.trust = 80;
  st.group.popularity = 45;
  for (const m of st.members) { m.state.stamina = 80; m.state.motivation = 80; m.state.mental = 70; }
  ensureActivity(st, R);
  return st;
}
const comeback = (st: GameState): void => { st.activity!.records.push({ cycle: 0, comeback: 10, end: 20 } as never); };
const nights = (st: GameState, n: number): void => { for (let i = 0; i < n; i++) { signpostNight(st, R); st.day += 1; } };
const hintHead = (xs: string[]): boolean => xs.includes(SIGNPOST_TEXT.spendHint.head);

describe('DEC-165 A1 큰 팬 행사 문', () => {
  it('host_big 문 = mid(인기 40), 비용 · 쉬는 날은 그대로', () => {
    const e = R.fanEvent.events.find((x) => x.id === 'host_big')!;
    expect(e.gate).toBe('mid');
    expect(e.cost).toBe(5_000_000);
    expect(e.cooldown).toBe(28);
    const st = rich();
    st.group.popularity = R.recognition.gates.find((g) => g.id === 'mid')!.at;
    expect(fanGateOpen(st, 'host_big', R)).toBe(true);
    st.group.popularity = R.recognition.gates.find((g) => g.id === 'mid')!.at - 1;
    expect(fanGateOpen(st, 'host_big', R)).toBe(false);
  });
});

describe('DEC-165 A2 숙소 올린 다음 아침 한 줄', () => {
  it('올리면 단계별 줄이 아침 브리핑 자리에 올라가고, 못 올리면 안 올라감', () => {
    const st = rich();
    expect(takeLifeBrief(st)).toEqual([]);
    expect(upgradeDorm(st, R).ok).toBe(true);
    expect(takeLifeBrief(st)).toEqual([DORM_TEXT.dorm.upMorning[0]]);
    st.company.balance = 0;
    expect(upgradeDorm(st, R).ok).toBe(false);
    expect(takeLifeBrief(st)).toEqual([]);
  });
  it('글은 단계마다 한 줄 · 자리글', () => {
    expect(DORM_TEXT.dorm.upMorning).toHaveLength(R.dorm.levels.length - 1);
  });
});

describe('DEC-165 A3 쌓이면 쓸 곳 알림', () => {
  const H = R.signpost.spendHint;
  const flush = (st: GameState): void => { st.company.balance = fixedPerMonth(st.company.tier, R, ensureOps(st).cuts) * (H.fixedMonths + 1); };
  it('값: 가안 8달 · 7일 · 28일', () => {
    expect(H).toEqual({ fixedMonths: 8, afterDays: 7, cooldown: 28 });
  });
  it('첫 컴백 전에는 돈이 쌓여도 안 알림', () => {
    const st = rich(); flush(st);
    nights(st, H.afterDays + 3);
    expect(hintHead(takeLifeBrief(st))).toBe(false);
  });
  it('첫 컴백 뒤 afterDays일 이어져야 알림(하루 모자라면 안 함), 잔고가 떨어지면 세기 처음부터', () => {
    const st = rich(); comeback(st); flush(st);
    nights(st, H.afterDays - 1);
    expect(hintHead(takeLifeBrief(st))).toBe(false);
    st.company.balance = 0; nights(st, 1);
    flush(st); nights(st, H.afterDays - 1);
    expect(hintHead(takeLifeBrief(st))).toBe(false);
    nights(st, 1);
    const b = takeLifeBrief(st);
    expect(hintHead(b)).toBe(true);
    expect(b).toEqual(expect.arrayContaining(spendOptions(st, R)));
  });
  it('알린 뒤 cooldown 안에는 다시 안 알리고 지나면 다시 알림', () => {
    const st = rich(); comeback(st); flush(st);
    nights(st, H.afterDays);
    expect(hintHead(takeLifeBrief(st))).toBe(true);
    nights(st, H.cooldown - 1);
    expect(hintHead(takeLifeBrief(st))).toBe(false);
    nights(st, 1);
    expect(hintHead(takeLifeBrief(st))).toBe(true);
  });
  it('고정비 N달치 이하면 알리지 않음', () => {
    const st = rich(); comeback(st);
    st.company.balance = fixedPerMonth(st.company.tier, R, ensureOps(st).cuts) * H.fixedMonths;
    nights(st, H.afterDays + 2);
    expect(hintHead(takeLifeBrief(st))).toBe(false);
  });
});
