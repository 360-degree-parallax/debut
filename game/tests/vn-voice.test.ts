import { describe, expect, it } from 'vitest';
import { vnVoice } from '../src/ui/pixel';

// CSS ?raw는 시험 환경에서 빈 글이 되므로 파일을 직접 읽음(light-label-colors.test.ts와 같은 방식)
type Fs = { readFileSync: (f: string, e: string) => string };
const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as Fs;
const css = fs.readFileSync('src/ui/vn-pixel.css', 'utf8');

describe('VN 대사 판의 이름 · 지문 (DEC-270 · 285)', () => {
  it('이름이 없으면 지문, 매니저는 나, 그 밖의 이름은 사람', () => {
    expect(vnVoice({ who: '', name: '' })).toBe('none');
    expect(vnVoice({ who: 'manager', name: '나' })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재', inner: true })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재' })).toBe('person');
    expect(vnVoice({ who: 'ceo', name: '대표' })).toBe('person');
    expect(vnVoice(undefined)).toBe('none');
  });
  it('누가 말하는지는 이름 색으로만 보이고 번지는 색은 없음. 고른 답은 늘 보라(DEC-285)', () => {
    const look = fs.readFileSync('src/ui/pixel.css', 'utf8');
    for (const [id, color] of [['T01', '#dccfff'], ['T02', '#a5f0b8'], ['T03', '#bcd8ff'], ['T20', '#ffe3a6']]) {
      expect(look).toContain(`--px-name-${id}: ${color};`);
      expect(css).toContain(`--px-name:var(--px-name-${id})`);
    }
    expect(look + css).not.toMatch(/px-glow|vn-stain/);
    expect(css).toContain('background:var(--px-opt-on)');
    expect(css).not.toContain('data-pick');
  });
});
