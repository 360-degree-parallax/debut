// 1년(470일) 시드 21~30 × 섞기: 오류 없이 끝남. 30 시드를 세 파일로 나눠 병렬로 돌림(cards.test.ts에서 옮김).
import { describe, expect, it } from 'vitest';
import { simulateYear } from './year-sim';

describe('직접 일정으로 1년 시뮬(시드 21~30)', () => {
  it('1년(470일) 시드 21~30 × 섞기: 오류 없이 끝남', () => {
    for (let seed = 21; seed <= 30; seed++) {
      const r = simulateYear('mixed', seed, 470);
      expect(r.lastDay).toBeGreaterThan(100);
    }
  }, 120000);
});
