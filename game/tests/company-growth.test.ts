import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { serialize, deserialize } from '../src/core/save';
import {
  buyBlock, buyFacility, chargeUpkeep, companySummary, officeStage, practiceMult, staffCount, studioTimeMult, upkeepPerMonth,
} from '../src/core/company-growth';
import * as companyGrowth from '../src/core/company-growth';

const game = () => { const s = newGame(7, F.memberIds, R, F); s.company.balance = 20_000_000; return s; };

describe('15 회사 시설', () => {
  it('구입비는 잔고에서 빠지고 장부에 한 번 적힌다', () => {
    const s = game();
    expect(buyFacility(s, 'practice')).toBe(true);
    expect(s.company.balance).toBe(20_000_000 - 6_000_000);
    expect(s.ledger?.out['시설 구입']).toBe(6_000_000);
    expect(buyFacility(s, 'booth')).toBe(true);
    expect(s.company.balance).toBe(20_000_000 - 11_000_000);
  });
  it('연습실 · 부스는 하나만, 스태프는 체급 칸까지', () => {
    const s = game();
    buyFacility(s, 'practice');
    expect(buyBlock(s, 'practice')).toBe('full');
    expect(buyFacility(s, 'practice')).toBe(false);
    const slots = 2; // 신생 2칸
    for (let i = 0; i < slots; i++) expect(buyFacility(s, 'staff')).toBe(true);
    expect(buyFacility(s, 'staff')).toBe(false);
    expect(staffCount(s)).toBe(2);
  });
  it('잔고가 모자라면 못 산다(잔고는 그대로)', () => {
    const s = game(); s.company.balance = 5_999_999;
    expect(buyBlock(s, 'practice')).toBe('money');
    expect(buyFacility(s, 'practice')).toBe(false);
    expect(s.company.balance).toBe(5_999_999);
  });
  it('유지비는 달마다 한 번만 청구된다', () => {
    const s = game();
    buyFacility(s, 'practice'); buyFacility(s, 'staff'); buyFacility(s, 'booth');
    expect(upkeepPerMonth(s)).toBe(300_000 + 600_000);
    const before = s.company.balance;
    expect(chargeUpkeep(s, 3)).toBe(900_000);
    expect(chargeUpkeep(s, 3)).toBe(0);
    expect(s.company.balance).toBe(before - 900_000);
  });
  it('효과 배수', () => {
    const s = game();
    expect([practiceMult(s), studioTimeMult(s)]).toEqual([1, 1]);
    buyFacility(s, 'practice'); buyFacility(s, 'booth'); buyFacility(s, 'staff');
    expect(practiceMult(s)).toBeCloseTo(1.1);
    expect(studioTimeMult(s)).toBeCloseTo(0.8);
    expect('energyBonus' in companyGrowth).toBe(false); // 스태프가 매니저 기력을 올려 주지 않음(기력 폐지)
  });
  it('사옥 단계: 회사 체급으로만 오른다(시설을 사도 안 바뀜)', () => {
    const s = game();
    expect(officeStage(s)).toBe('s1');
    buyFacility(s, 'practice'); buyFacility(s, 'booth'); buyFacility(s, 'staff');
    expect(officeStage(s)).toBe('s1');
    s.company.tier = R.company.tiers[1]!;
    expect(officeStage(s)).toBe('s2');
    s.company.tier = '공룡';
    expect(officeStage(s)).toBe('s5'); // 체급이 다섯이라 마지막 단계 s6은 체급 오름 6단계가 생길 때까지 비어 있음
  });
  it('장부 요약: 투자 · 대출 유입은 영업이익과 분리', () => {
    const s = game();
    s.ops = { plus: 0, bestPlus: 0, minus: 0, offer: null, cuts: {}, loan: null, invested: true, lastBreak: null, history: [
      { month: 1, day: 30, income: { 음원: 100, 투자: 5000, 대출: 300 }, spend: { 고정비: 40 }, net: 60, tier: '신생', opinion: 0 },
      { month: 2, day: 60, income: { 음원: 10 }, spend: { 고정비: 40 }, net: -30, tier: '신생', opinion: 0 },
    ] };
    const sum = companySummary(s);
    expect(sum.months[0]).toEqual({ month: 1, income: 100, spend: 40, net: 60, investment: 5000, loan: 300 });
    expect(sum.totals).toMatchObject({ net: 30, investment: 5000, loan: 300 });
  });
  it('장부 요약은 읽기만 하고 판을 바꾸지 않는다 · 저장 왕복', () => {
    const s = game();
    buyFacility(s, 'practice');
    const before = serialize(s);
    const sum = companySummary(s);
    expect(sum.months).toEqual([]);
    expect(sum.invested).toBe(false);
    expect(serialize(s)).toBe(before);
    const back = deserialize(before);
    expect(back.facilities).toEqual(s.facilities);
    expect(serialize(back)).toBe(before);
  });
});
