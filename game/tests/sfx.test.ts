// 효과음 제한 규칙(AudioContext 없이): 같은 소리 80ms · 동시 6개 · 설정 기본값.
import { describe, expect, it } from 'vitest';
import { clamp01, createGate, play } from '../src/ui/sfx';

describe('sfx gate', () => {
  it('같은 소리는 80ms 안에 한 번만', () => {
    const g = createGate();
    expect(g.pass('tap', 0, 50)).toBe(true);
    expect(g.pass('tap', 79, 50)).toBe(false);
    expect(g.pass('tap', 80, 50)).toBe(true);
    expect(g.pass('coin', 81, 50)).toBe(true);
  });
  it('동시에 6개까지', () => {
    const g = createGate();
    for (let i = 0; i < 6; i++) expect(g.pass(`s${i}`, i, 1000)).toBe(true);
    expect(g.pass('s6', 10, 1000)).toBe(false);
    expect(g.pass('s6', 1100, 1000)).toBe(true);
  });
  it('볼륨은 0~1로 자르고 이상한 값은 기본 0.6', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(NaN)).toBe(0.6);
  });
  it('브라우저 없는 곳에서 play는 던지지 않음', () => {
    expect(() => play('tap')).not.toThrow();
  });
});
