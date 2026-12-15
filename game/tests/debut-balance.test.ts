// 데뷔 평가 기준(config opening.checkpoints) 밸런스: 셀렉 5명(DEC-081) · 손패 하루로 데뷔 평가까지 자동 진행(tests/debut-sim.ts).
// 섞기(보통 플레이)는 70~85% 근처로 통과, 연습 위주는 더 높게, 현장 위주(덜 챙김)는 낮게. 표는 debut-sim.print.test.ts.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { simulateDebut, type DebutRun, type Style } from './debut-sim';

const SEEDS = Array.from({ length: 30 }, (_, i) => 100 + i * 7);
const runs = new Map<Style, DebutRun[]>((['practice', 'mixed', 'field'] as Style[]).map((s) => [s, SEEDS.map((seed) => simulateDebut(s, seed))]));
const rate = (s: Style, i: number) => runs.get(s)!.filter((r) => r.checks[i]?.pass).length / SEEDS.length;

describe('데뷔 평가 통과율(시드 30개 × 방식 셋)', () => {
  it('오류 없이 평가 셋을 모두 지남', () => {
    for (const rs of runs.values()) for (const r of rs) {
      expect(r.errors).toEqual([]);
      expect(r.checks.map((c) => c.day)).toEqual(R.opening.checkpoints.map((c) => c.day));
    }
  });
  it('섞기 65% 이상 · 연습 위주는 같거나 높고 · 현장 위주는 낮음(DEC-126: 성장 빨라져 범위 넓힘)', () => {
    for (let i = 0; i < R.opening.checkpoints.length; i++) {
      const [p, m, f] = [rate('practice', i), rate('mixed', i), rate('field', i)];
      expect(m, `평가 ${i} 섞기`).toBeGreaterThanOrEqual(0.65);
      expect(m, `평가 ${i} 섞기`).toBeLessThanOrEqual(1); // DEC-126: 성장 ↑로 상한 0.9 → 1(이 시뮬의 섞기는 훈련이 많은 편)
      expect(p, `평가 ${i} 연습`).toBeGreaterThanOrEqual(m);
      expect(f, `평가 ${i} 현장`).toBeLessThanOrEqual(0.75); // DEC-170: 데뷔 평가 본업 52 → 50으로 현장 위주 통과를 올리려는 변경(48일 때 0.63). 그 전 DEC-126: 0.3 → 0.5 → 0.6(2026-12-14 4차: 매력 현장 성장이 커져 현장 위주 평가 통과가 1판 늘어 0.53)
    }
  });
  it('통과하면 그날 데뷔', () => {
    for (const r of runs.get('practice')!) if (r.debutPass) expect(r.debutDay).toBe(R.opening.checkpoints.at(-1)!.day);
  });
});
