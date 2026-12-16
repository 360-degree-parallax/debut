import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { buyFacility } from '../src/core/company-growth';
import { deserialize, serialize } from '../src/core/save';
import type { GameState } from '../src/core/model';
import {
  delegate, ensureCareer, freedMinutes, influenceBand, negotiate, promote, promotionCheck, raiseSalary, refreshInfluence,
  skillGainMult, staffAbility, takeBack, tenureMonths, trustBand,
} from '../src/core/manager-career';

const game = () => { const s = newGame(7, F.memberIds, R, F); s.company.balance = 50_000_000; ensureCareer(s); return s; };
const wins = (s: GameState, n: number, prize = false) => {
  (s as any).activity = { stats: { shows: 0, bestRank: null, nominees: 0, wins: n }, awards: prize ? [{ prize: '신인상' }] : [] };
};
const later = (s: GameState, months: number) => { s.day += months * R.idol.monthDays; };

describe('14 매니저 커리어 · 승진', () => {
  it('신임 숫자는 구간으로만 읽는다', () => {
    const s = game();
    const band = (t: number) => { s.company.trust = t; return trustBand(s); };
    expect([band(0), band(19), band(20), band(59), band(60), band(100)]).toEqual([0, 0, 1, 2, 3, 4]);
  });
  it('선임: 근속 · 성과 · 신임 구간을 모두 채워야 한다', () => {
    const s = game(); s.company.trust = 50;
    expect(promotionCheck(s)).toMatchObject({ to: 'senior', ok: false, missing: ['months', 'performance'] });
    later(s, 6); wins(s, 1);
    expect(promotionCheck(s).ok).toBe(true);
    s.company.trust = 10;
    expect(promotionCheck(s).missing).toEqual(['trust']);
    s.company.trust = 50;
    expect(promote(s)).toBe(true);
    expect(s.career!.rank).toBe('senior');
    expect(s.career!.salary).toBe(2_200_000);
  });
  it('시상 한 번이면 1위 횟수가 모자라도 성과를 채운다', () => {
    const s = game(); s.company.trust = 50; later(s, 6); wins(s, 0, true);
    expect(promotionCheck(s).ok).toBe(true);
  });
  it('실장 시험은 체급 3(중견)부터', () => {
    const s = game(); s.company.trust = 90; later(s, 6); wins(s, 5);
    promote(s); later(s, 18);
    expect(s.career!.rank).toBe('senior');
    s.company.tier = '중소';
    expect(promotionCheck(s)).toMatchObject({ to: 'chief', ok: false, missing: ['tier'] });
    expect(promote(s)).toBe(false);
    s.company.tier = '중견';
    expect(promotionCheck(s).ok).toBe(true);
    expect(promote(s)).toBe(true);
    expect(promotionCheck(s)).toEqual({ to: null, ok: false, missing: [] });
    expect(tenureMonths(s)).toBe(0);
  });
});

describe('14 연봉 협상 · 영향력', () => {
  it('결과 단계만 돌려준다(숫자 없음)', () => {
    const s = game(); s.company.trust = 90; later(s, 10); wins(s, 3, true);
    const stages = [1, 10, 35, 41].map((p) => negotiate(s, p));
    expect(stages.every((x) => ['accepted', 'partial', 'refused', 'offended'].includes(x))).toBe(true);
    expect(negotiate(s, 1)).toBe('accepted');
    expect(negotiate(s, 41)).toBe('offended');
    expect(typeof negotiate(s, 5)).toBe('string');
  });
  it('영향력이 낮으면 거절, 요구가 허용의 두 배 안이면 일부', () => {
    const s = game(); s.company.trust = 50; // 구간 2 → 점수 24 → 허용 7.2%
    expect(negotiate(s, 7)).toBe('accepted');
    expect(negotiate(s, 14)).toBe('partial');
    expect(negotiate(s, 20)).toBe('refused');
  });
  it('받아들이면 월급이 오르고 이력이 남는다 · 일부는 허용 폭만', () => {
    const s = game(); s.company.trust = 50;
    expect(raiseSalary(s, 5)).toBe('accepted');
    expect(s.career!.salary).toBe(Math.round(1_500_000 * 1.05));
    const now = s.career!.salary;
    expect(raiseSalary(s, 14)).toBe('partial');
    expect(s.career!.salary).toBe(Math.round(now * 1.07));
    const keep = s.career!.salary;
    expect(raiseSalary(s, 30)).toBe('refused');
    expect(s.career!.salary).toBe(keep);
    expect(s.career!.history.filter((h) => h.kind === 'raise')).toHaveLength(2);
  });
  it('영향력 구간은 신임 · 성과 · 근속이 오르면 오른다', () => {
    const s = game(); s.company.trust = 0;
    expect(influenceBand(s)).toBe(0);
    s.company.trust = 90; wins(s, 3, true); later(s, 12);
    expect(influenceBand(s)).toBeGreaterThanOrEqual(2);
    refreshInfluence(s);
    expect(s.career!.influence).toBeGreaterThan(0);
  });
});

describe('14 맡기기', () => {
  it('스태프가 있어야 맡길 수 있고, 확보 시간은 맡긴 일의 합', () => {
    const s = game();
    expect(delegate(s, 'road')).toBe(false);
    buyFacility(s, 'staff'); buyFacility(s, 'staff');
    expect(delegate(s, 'road')).toBe(true);
    expect(delegate(s, 'road')).toBe(false);
    expect(delegate(s, 'unknown')).toBe(false);
    expect(delegate(s, 'trainer')).toBe(true);
    expect(delegate(s, 'pr')).toBe(false); // 스태프 2명이 한도
    expect(freedMinutes(s)).toBe(60 + 90);
    expect(takeBack(s, 'road')).toBe(true);
    expect(freedMinutes(s)).toBe(90);
  });
  it('맡긴 일은 역량이 안 자라고, 결과 기준은 스태프 능력', () => {
    const s = game(); buyFacility(s, 'staff'); delegate(s, 'road');
    expect(skillGainMult(s, 'road')).toBe(0);
    expect(skillGainMult(s, 'trainer')).toBe(1);
    expect(staffAbility(s)).toBe(2);
    s.company.tier = '중견';
    expect(staffAbility(s)).toBe(4);
  });
  it('스태프가 줄면(구조조정) 모자란 몫은 시간으로 안 셈', () => {
    const s = game(); buyFacility(s, 'staff'); buyFacility(s, 'staff');
    delegate(s, 'road'); delegate(s, 'trainer');
    s.facilities = s.facilities!.slice(0, 1);
    expect(freedMinutes(s)).toBe(60);
  });
  it('저장 왕복', () => {
    const s = game(); buyFacility(s, 'staff'); delegate(s, 'pr'); raiseSalary(s, 1);
    const text = serialize(s);
    expect(serialize(deserialize(text))).toBe(text);
    expect(deserialize(text).career!.delegated).toEqual(['pr']);
  });
});
