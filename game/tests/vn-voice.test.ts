import { describe, expect, it } from 'vitest';
import { GLOWS, glowOf, vnVoice } from '../src/ui/pixel';

// CSS ?raw는 시험 환경에서 빈 글이 되므로 파일을 직접 읽음(light-label-colors.test.ts와 같은 방식)
type Fs = { readFileSync: (f: string, e: string) => string };
const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as Fs;
const css = fs.readFileSync('src/ui/vn-pixel.css', 'utf8');

describe('VN 대사 판의 이름 · 지문 (DEC-270)', () => {
  it('이름이 없으면 지문, 매니저는 나, 그 밖의 이름은 사람', () => {
    expect(vnVoice({ who: '', name: '' })).toBe('none');
    expect(vnVoice({ who: 'manager', name: '나' })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재', inner: true })).toBe('me');
    expect(vnVoice({ who: 'T01', name: '승재' })).toBe('person');
    expect(vnVoice({ who: 'ceo', name: '대표' })).toBe('person');
    expect(vnVoice(undefined)).toBe('none');
  });
  it('멤버마다 이름 글자색과 색 번짐 그림이 있고, 고른 답은 늘 보라(DEC-270)', () => {
    const look = fs.readFileSync('src/ui/pixel.css', 'utf8');
    for (const id of ['T01', 'T02', 'T03', 'T20']) expect(css).toContain(`--px-name:var(--px-name-${id})`);
    for (const id of GLOWS) expect(look).toContain(`url('/ui/vn-stain-${id}.webp')`);
    expect(css).toContain('background:var(--px-pick-bg)');
    expect(css).not.toContain('data-pick');
  });
  it('색 번짐: 지문 · 매니저는 없고, 같은 사람의 두 대사 사이 지문 한 줄은 반만', () => {
    const t01 = { who: 'T01' }, tell = { who: '' };
    expect(glowOf(t01, [], () => [])).toEqual({ who: 'T01' });
    expect(glowOf({ who: 'ceo' }, [], () => [])).toEqual({ who: 'other' });
    expect(glowOf({ who: 'manager' }, [], () => [])).toEqual({ who: null });
    expect(glowOf(tell, [t01], () => [t01])).toEqual({ who: 'T01', half: true });
    expect(glowOf(tell, [t01], () => [{ who: 'T02' }])).toEqual({ who: null });
    expect(glowOf(tell, [t01, tell], () => [t01])).toEqual({ who: null });
  });
});
