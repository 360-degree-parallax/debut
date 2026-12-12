import { describe, expect, it } from 'vitest';
import { STILL_ART_KEY, readStillArt, saveStillArt, stillArtOn, onStillArt } from '../src/ui/still-art';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
describe('그림 움직임 끄기 설정', () => {
  it('기본 꺼짐, 켜면 저장 · 끄면 키 지움', () => {
    const s = mem();
    expect(readStillArt(s)).toBe(false);
    saveStillArt(true, s);
    expect(s.m.get(STILL_ART_KEY)).toBe('on');
    expect(readStillArt(s)).toBe(true);
    saveStillArt(false, s);
    expect(s.m.has(STILL_ART_KEY)).toBe(false);
  });
  it('저장소가 없거나 깨져도 꺼짐', () => {
    expect(readStillArt(null)).toBe(false);
    expect(readStillArt({ getItem: () => { throw new Error('x'); }, setItem() {}, removeItem() {} })).toBe(false);
    expect(() => saveStillArt(true, null)).not.toThrow();
  });
  it('정지 여부 = 기기 움직임 줄이기 OR 설정', () => {
    expect(stillArtOn(false, false)).toBe(false);
    expect(stillArtOn(true, false)).toBe(true);
    expect(stillArtOn(false, true)).toBe(true);
    expect(stillArtOn(true, true)).toBe(true);
  });
  it('바뀌면 구독자에게 알림, 해제하면 안 옴', () => {
    const s = mem();
    let n = 0;
    const off = onStillArt(() => n++);
    saveStillArt(true, s);
    off();
    saveStillArt(false, s);
    expect(n).toBe(1);
  });
});
