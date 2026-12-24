import { describe, expect, it } from 'vitest';
import { vnVoice } from '../src/ui/pixel';

// CSS ?raw는 시험 환경에서 빈 글이 되므로 파일을 직접 읽음(light-label-colors.test.ts와 같은 방식)
type Fs = { readFileSync: (f: string, e: string) => string };
const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as Fs;
const css = fs.readFileSync('src/ui/vn-pixel.css', 'utf8');

describe('VN 대사 판의 이름 판 · 지문 (DEC-262)', () => {
  it('이름이 없으면 지문, 매니저는 나, 그 밖의 이름은 사람', () => {
    expect(vnVoice({ who: '', name: '' })).toBe('none');
    expect(vnVoice({ who: 'manager', name: '나' })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재', inner: true })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재' })).toBe('person');
    expect(vnVoice({ who: 'ceo', name: '대표' })).toBe('person');
    expect(vnVoice(undefined)).toBe('none');
  });
  it('지문 · 나는 라일락 테두리, 멤버마다 이름 판 색이 있음', () => {
    expect(css).toMatch(/\[data-voice=none\][^{]*\[data-voice=me\][^{]*\{--px-edge:var\(--px-lilac\)/);
    for (const id of ['T01', 'T02', 'T03', 'T20']) expect(css).toContain(`[data-who=${id}]`);
  });
});
