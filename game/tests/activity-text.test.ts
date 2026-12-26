import { describe, expect, it } from 'vitest';
import scenes from '../data/activity-scenes.json';

/** 화면에 나오는 글만 모음(_todo · _about 같은 표시는 뺌). */
const texts = (v: unknown, path = ''): [string, string][] =>
  typeof v === 'string' ? [[path, v]]
    : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => !k.startsWith('_')).flatMap(([k, x]) => texts(x, path + '.' + k)) : [];

describe('DEC-220 활동기 화면 글', () => {
  it('화면에 「(자리글)」이 나오지 않는다(글을 넣기 전에는 실패)', () => {
    expect(texts(scenes).filter(([, t]) => t.includes('(자리글)')).map(([p]) => p)).toEqual([]);
  });
});
