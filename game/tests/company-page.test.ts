// TEAM 「회사 성장」(DEC-383): 조건 막대 값 · 숨김 값 · 시설 칸 상태 · 승급 답 · 가장 큰 회사 · 옛 길 · 읽기만.
import { describe, expect, it } from 'vitest';
import { newTestGame, R } from '../src/game';
import { answerTier, ensureOps, fixedPerMonth } from '../src/core/company';
import { buyFacility } from '../src/core/company-growth';
import { buyableFacility, conditions, facilityCards, incomeTimes, man } from '../src/ui/team-company-view';
import { stackFor, TEAM } from '../src/ui/team-view';
import app from '../src/ui/App.tsx?raw';

const game = () => { const s = newTestGame(); ensureOps(s); return s; };
const month = (tier: string, net: number, opinion = 77) => ({ day: 0, month: 1, tier, income: {}, spend: {}, net, opinion });
const row = (s: ReturnType<typeof game>, name: string) => conditions(s).rows.find((r) => r.name === name)!;
const NET = '최근 3개월 합산 흑자';

describe('조건 줄', () => {
  it('셀 수 있는 것만 막대가 차고, 되고 안 되고는 가득 또는 빈 막대', () => {
    const s = game();
    s.company.balance = 5_400_000;
    s.ops!.history = [month(s.company.tier, 100_000)] as never;
    const need = fixedPerMonth(s.company.tier, R, s.ops!.cuts) * 18;
    expect(row(s, NET)).toMatchObject({ done: false, have: '1', need: '3달' });
    expect(row(s, NET).fill).toBeCloseTo(1 / 3);
    expect(row(s, TEAM.office.cash)).toMatchObject({ done: false, have: '540만', need: man(need) });
    expect(row(s, TEAM.office.cash).fill).toBeCloseTo(5_400_000 / need);
    expect(row(s, TEAM.office.opinion)).toMatchObject({ done: true, fill: 1, value: TEAM.office.done });
    expect(row(s, '첫 정산 흑자(멤버 몫)')).toMatchObject({ done: false, fill: 0, value: TEAM.office.notYet });
  });
  it('세 달을 채워도 합이 적자면 빈 막대, 흑자면 가득', () => {
    const s = game();
    s.ops!.history = [1, 2, 3].map(() => month(s.company.tier, -1_000_000)) as never;
    expect(row(s, NET)).toMatchObject({ done: false, fill: 0, value: '−300만' });
    s.ops!.history = [1, 2, 3].map(() => month(s.company.tier, 1_000_000)) as never;
    expect(row(s, NET)).toMatchObject({ done: true, fill: 1, value: TEAM.office.done });
  });
  it('바깥 평판의 숫자는 어디에도 없음', () => {
    const s = game();
    s.group.opinion = 77;
    s.ops!.history = [month(s.company.tier, 0, 77)] as never;
    const r = row(s, TEAM.office.opinion);
    expect(JSON.stringify(r)).not.toMatch(/77|45/);
  });
  it('화면에 쓸 값을 읽어도 상태가 안 바뀜', () => {
    const s = game();
    delete (s as { ops?: unknown }).ops;
    const before = JSON.stringify(s);
    conditions(s); facilityCards(s); buyableFacility(s); incomeTimes(s, '중소');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('가장 큰 회사는 조건이 없음', () => {
    const s = game();
    s.company.tier = '공룡';
    expect(conditions(s)).toEqual({ to: null, rows: [] });
  });
});

describe('시설 칸', () => {
  it('모자람 → 살 수 있음 → 설치 완료', () => {
    const s = game();
    s.company.balance = 5_400_000;
    const [practice, booth] = facilityCards(s);
    expect(practice).toMatchObject({ id: 'practice', state: 'money', short: '60만', price: '600만 · 월 유지비 30만' });
    expect(booth).toMatchObject({ id: 'booth', state: 'open', rest: '40만', price: '500만' });
    expect(buyableFacility(s)).toEqual({ name: '녹음 부스', price: '500만' });
    s.company.balance = 20_000_000;
    buyFacility(s, 'practice'); buyFacility(s, 'booth');
    expect(facilityCards(s).map((c) => c.state)).toEqual(['full', 'full']);
    expect(buyableFacility(s)).toBeNull();
  });
});

describe('승급 답과 길', () => {
  it('올라가기 · 미루기', () => {
    for (const yes of [true, false]) {
      const s = game();
      const from = s.company.tier;
      s.ops!.offer = { kind: 'tier', to: '중소' };
      answerTier(s, R, yes);
      expect(s.company.tier).toBe(yes ? '중소' : from);
      expect(s.ops!.offer).toBeNull();
    }
  });
  it('시설로 가던 길은 「회사 성장」으로', () => {
    expect(stackFor({ n: 1, to: 'growth' }).at(-1)).toEqual({ page: 'company', k: 'growth', id: undefined });
    expect(app).toMatch(/const openGrowth = [\s\S]{0,120}openTeam\('growth'\)/); // 통장의 목표 그림도 여기로(DEC-376)
    expect(app).not.toContain("'facility'");
  });
});
