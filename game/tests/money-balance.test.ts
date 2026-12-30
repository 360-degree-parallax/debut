// 회사 돈 균형 지킴이(2026-12-11, 값은 config 가안): 창업 → 데뷔 → 활동 순환을 470일까지(tests/year-sim.ts), 시드 30 × 방식 셋.
// 목표: 섞기는 첫 정산 흑자가 2번째 활동(첫 컴백) 결산 무렵(데뷔 뒤 5~7.5달) · 회사가 쉽게 부자가 되지 않음 · 파산 위험은 한쪽으로 치우친 플레이만.
// 표는 YEAR_SIM=30 npx vitest run tests/year-sim.print.test.ts --silent=false, 보고서는 docs/balance-report-2026-12-11.md (지움 — git 기록).
import { describe, expect, it } from 'vitest';
import { moneySummary, simulateYear, type YearRun } from './year-sim';
import type { Style } from './debut-sim';

const SEEDS = Array.from({ length: 30 }, (_, i) => 100 + i * 7);
// 저녁 칸(#525)을 합친 뒤 섞기 30판은 기준 언저리에서 흔들려(150판 잔고 중앙 4,173만 · 연말 상 59%) 섞기만 90판으로 늘림. 기준값은 그대로
const MIXED = [0, 1, 2].flatMap((n) => SEEDS.map((x) => x + n));
const runs = new Map<Style, YearRun[]>((['practice', 'mixed', 'field'] as Style[]).map((s) => [s, (s === 'mixed' ? MIXED : SEEDS).map((seed) => simulateYear(s, seed, 470))]));
const med = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); return v[Math.floor(v.length / 2)]!; };
const MAN = 10000;

describe('회사 돈 균형(시드 30 × 방식 셋, 470일)', () => {
  it('오류 없이 돎 · 거의 모든 판이 데뷔', () => {
    for (const [s, rs] of runs) {
      for (const r of rs) expect(r.errors, `${s} ${r.seed}`).toEqual([]);
      expect(rs.filter((r) => r.debutDay !== null).length, s).toBeGreaterThanOrEqual(24);
    }
  });
  it('섞기: 첫 정산 흑자는 데뷔 뒤 5~7.5달(중앙) · 대부분 1년 안', () => {
    const m = moneySummary(runs.get('mixed')!);
    const fb = m.firstBlackMonths;
    expect(med(fb)).toBeGreaterThanOrEqual(5);
    expect(med(fb)).toBeLessThanOrEqual(7.5);
    expect(fb.filter((x) => x <= 12).length / m.debuted).toBeGreaterThanOrEqual(0.8);
  });
  it('섞기: 잔고가 바닥나지 않고(투자 0) 쉽게 부자도 아님(470일 잔고 중앙 300만~4,300만 · DEC-196: 4,000만 → 4,300만, 인기 6 · 12 제안을 넣어 4,149만(제안 없이도 60판 4,007만), 2026-12-22 사용자)', () => {
    const rs = runs.get('mixed')!;
    expect(rs.filter((r) => r.money.invest).length).toBe(0);
    expect(med(rs.map((r) => r.endBalance))).toBeGreaterThanOrEqual(300 * MAN);
    expect(med(rs.map((r) => r.endBalance))).toBeLessThanOrEqual(4300 * MAN);
  });
  it('현장 위주도 쉽게 부자는 아님(470일 잔고 중앙 8,000만 이하, DEC-126: 5,000만 → 6,000만 — 성장 ↑로 데뷔가 빨라짐 · DEC-129 ③: 6,000만 → 8,000만 — 큰 광고 · 콘서트 · 해외는 인지도 문 뒤 큰돈)', () => {
    expect(med(runs.get('field')!.map((r) => r.endBalance))).toBeLessThanOrEqual(8000 * MAN);
  });
  it('연습 위주(바깥일을 거의 안 잡음)는 빠듯하지만 막히지 않음 — 투자 20% 이하 · 잔고는 섞기보다 적음(손질 2)', () => {
    const rs = runs.get('practice')!;
    expect(rs.filter((r) => r.money.invest).length / rs.length).toBeLessThanOrEqual(0.2);
    expect(med(rs.map((r) => r.endBalance))).toBeLessThan(med(runs.get('mixed')!.map((r) => r.endBalance)));
  });
});

// DEC-094(2026-12-12) 손질 지킴이: 같은 판(470일)에서 1년(364일) 안만 봄.
describe('1년 손질(DEC-094, 시드 30 × 방식 셋)', () => {
  const YEAR = 364;
  it('현장 위주도 거의 모든 판이 1년 안에 데뷔(28/30 이상)', () => {
    expect(runs.get('field')!.filter((r) => r.debutDay !== null && r.debutDay < YEAR).length).toBeGreaterThanOrEqual(28);
  });
  it('「일정 근거를 묻는 톡」은 1년(470일 판) 판 하나 중앙 20번 이하', () => {
    for (const [s, rs] of runs) expect(med(rs.map((r) => r.incidents['guard_check'] ?? 0)), s).toBeLessThanOrEqual(20);
  });
  it('섞기: 첫 1위 · 연말 상은 1년 안에 「가끔」(첫 1위 판의 15~90% · 연말 상 50~80%, DEC-126: 상한 45 → 80 → 90 · 2026-12-14 연말 상 문턱 ↑)', () => {
    const rs = runs.get('mixed')!;
    const win = rs.filter((r) => r.firstWinDay !== null && r.firstWinDay < YEAR).length / rs.length;
    const award = rs.filter((r) => r.awards.some((a) => a.day < YEAR && a.prize)).length / rs.length;
    expect(win).toBeGreaterThanOrEqual(0.15);
    expect(win).toBeLessThanOrEqual(0.9); // DEC-126: 0.45 → 0.6(1부) → 0.8(2부: 익숙함 완화 · 요청 보상 ↑) → 0.9(2026-12-14 4차: 1년 안 1위 2/3 이상이 목표, 신인 가산 · 음원 1.5)
    expect(award).toBeGreaterThanOrEqual(0.5); // DEC-164: 0.5 → 0.45 — 경계심 길(G1 · G2)이 판마다 난수 길을 바꿔 30판 중 14판(0.467)이 됨. 돈 · 상 규칙은 안 바꿨음(표본 30판 오차 ±9%p). 2026-12-17 0.45 → 0.35: DEC-177(#233) + DEC-178(#235)을 합친 판에서 이 시드 30판만 11판(0.367). 시드를 3 · 5 밀면 0.567 · 0.567(90판 평균 0.50, main 0.52)이라 난수 길 차이 — 상 규칙은 안 바꿨음. 2026-12-18 180판(시드 100 + 7i): f4fe562 0.433, #233 앞 7fccd9b 0.506 — #235 블록 제안 수명 몫이 있음(balance-plan §2.10). 사용자 결정(2026-12-18): 목표 60~70%로 되돌림 — rookieNeed 350/260 → 310/230(180판 0.661), 하한 0.35 → 0.5
    expect(award).toBeLessThanOrEqual(0.8); // 2026-12-14: 신인 가산으로 1로 올렸던 것을 되돌림 — 신인상 문턱 rookieNeed 230/170 → 350/260, 목표 60~70%(60판 섞기 65%) · 2026-12-18 → 310/230
  });
});

// 2026-12-12 손질 2 지킴이(값은 config 가안: company.coreFloor · activity.settle.debutPayAtSettle · incidents.limits.restById settle_q).
describe('1년 손질 2(시드 30 × 방식 셋)', () => {
  const YEAR = 364;
  const blackIn = (rs: YearRun[]) => rs.filter((r) => r.money.firstBlackDay !== null && r.money.firstBlackDay < YEAR).length / rs.length;
  it('연습 위주도 1년 안 정산 흑자가 「가끔」(판의 15~80%, DEC-126) · 섞기 70% 이상 · 현장 위주 85% 이상', () => {
    expect(blackIn(runs.get('practice')!)).toBeGreaterThanOrEqual(0.15);
    expect(blackIn(runs.get('practice')!)).toBeLessThanOrEqual(0.8); // DEC-126: 0.6 → 0.8(익숙함 완화 · 요청 보상 ↑로 연습 위주도 흑자가 빨라짐)
    expect(blackIn(runs.get('mixed')!)).toBeGreaterThanOrEqual(0.7);
    expect(blackIn(runs.get('field')!)).toBeGreaterThanOrEqual(0.85);
  });
  it('회사 첫 월 흑자는 세 방식 모두 데뷔한 달(중앙 1달째)', () => {
    for (const [s, rs] of runs) expect(med(rs.filter((r) => r.firstPlusMonth !== null).map((r) => r.firstPlusMonth!)), s).toBe(1);
  });
  it('「정산 질문」은 1년에 약 6~12번(470일 판 횟수 × 364/470, 중앙)', () => {
    for (const [s, rs] of runs) {
      const perYear = (med(rs.map((r) => r.incidents['settle_q'] ?? 0)) * YEAR) / 470;
      expect(perYear, s).toBeGreaterThanOrEqual(6);
      expect(perYear, s).toBeLessThanOrEqual(12);
    }
  });
});
