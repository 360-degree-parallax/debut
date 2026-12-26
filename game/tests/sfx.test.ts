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

describe('효과음 목록 (2026-12-14 추가)', async () => {
  const { SFX_NAMES, SFX_LABEL, sfxLength } = await import('../src/ui/sfx');
  it('모든 이름에 레시피 · 한국어 이름이 있고 길이는 40ms~2초', () => {
    expect(SFX_NAMES.length).toBeGreaterThanOrEqual(45);
    expect(new Set(SFX_NAMES).size).toBe(SFX_NAMES.length);
    for (const n of SFX_NAMES) {
      expect(SFX_LABEL[n], n).toBeTruthy();
      expect(sfxLength(n), n).toBeGreaterThanOrEqual(40);
      expect(sfxLength(n), n).toBeLessThanOrEqual(2000);
    }
  });
  it('브라우저 없는 곳에서 새 소리도 던지지 않음', () => {
    for (const n of SFX_NAMES) expect(() => play(n)).not.toThrow();
  });
});

describe('악기로 만든 효과음 묶음 (2026-12-23)', async () => {
  const { SFX_NAMES, sampleAt, sampleGain } = await import('../src/ui/sfx');
  const files = Object.keys(import.meta.glob('../public/audio/sfx/*'));
  it('박수 · 환호를 뺀 모든 소리가 묶음에 있고 서로 겹치지 않음', () => {
    const rows = SFX_NAMES.filter((n) => n !== 'applause' && n !== 'cheer').map((n) => { expect(sampleAt(n), n).toBeTruthy(); return sampleAt(n)!; });
    rows.sort((a, b) => a[0] - b[0]);
    rows.forEach(([at, len], i) => { expect(len).toBeGreaterThan(0.04); expect(len).toBeLessThan(2.6); if (i) expect(at).toBeGreaterThan(rows[i - 1]![0] + rows[i - 1]![1]); });
    expect(sampleAt('applause')).toBeUndefined();
  });
  it('ogg · mp3가 짝으로 있고, 크기는 설정을 따름', () => {
    expect(files.map((f) => f.split('.').pop()).sort()).toEqual(['mp3', 'ogg']);
    expect(sampleGain(0.6)).toBeCloseTo(0.25, 3); // 배경음 기본 0.25와 같은 자
    expect(sampleGain(0)).toBe(0);
  });
});
