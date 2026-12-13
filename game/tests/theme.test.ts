import { describe, expect, it } from 'vitest';
import { THEME_COLOR, applyTheme } from '../src/ui/theme';

describe('화면 테마(흑백 하나)', () => {
  it('문서가 없어도 늘 mono', () => {
    expect(applyTheme()).toBe('mono');
  });
  it('주소창 색은 바탕(#0a0a0a)', () => {
    expect(THEME_COLOR).toBe('#0a0a0a');
  });
});
