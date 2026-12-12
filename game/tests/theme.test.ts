import { describe, expect, it } from 'vitest';
import { THEME_KEY, readTheme, resolveTheme, saveTheme } from '../src/ui/theme';

function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    m,
  };
}

describe('화면 테마', () => {
  it('읽기: 없거나 이상한 값은 라이트(DEC-135), 직접 고른 시스템은 그대로', () => {
    expect(readTheme(memStore())).toBe('light');
    expect(readTheme(memStore({ [THEME_KEY]: 'system' }))).toBe('system');
    expect(readTheme(memStore({ [THEME_KEY]: 'dark' }))).toBe('dark');
    expect(readTheme(memStore({ [THEME_KEY]: 'light' }))).toBe('light');
    expect(readTheme(memStore({ [THEME_KEY]: 'blue' }))).toBe('light');
    expect(readTheme(null)).toBe('light');
    expect(readTheme({ getItem: () => { throw new Error('막힘'); }, setItem: () => {}, removeItem: () => {} })).toBe('light');
  });
  it('저장: 다크 · 라이트 · 시스템 모두 키에 적음', () => {
    const st = memStore();
    saveTheme(st, 'light');
    expect(st.m.get(THEME_KEY)).toBe('light');
    expect(readTheme(st)).toBe('light');
    saveTheme(st, 'system');
    expect(st.m.get(THEME_KEY)).toBe('system');
    expect(readTheme(st)).toBe('system');
    expect(() => saveTheme({ getItem: () => null, setItem: () => { throw new Error('가득'); }, removeItem: () => {} }, 'dark')).not.toThrow();
  });
  it('시스템은 기기 설정을 따름(기본 다크)', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });
});
