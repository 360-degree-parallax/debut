import { describe, expect, it } from 'vitest';

// 조사 쌍은 받침 있는 쪽이 먼저(src/text/josa.ts). 거꾸로 적으면 「태건와」처럼 나옴.
const PAIRS = ['은/는', '이/가', '과/와', '을/를', '으로/로', '이랑/랑', '이라는/라는', '이면/면', '이에요/예요', '이요/요', '아/야', '이나/나'];
const files = import.meta.glob(['../data/**/*.json', '../config/**/*.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('데이터의 조사 쌍', () => {
  it('받침 있는 쪽이 먼저', () => {
    expect(Object.keys(files).length).toBeGreaterThan(10);
    const bad: string[] = [];
    for (const [file, text] of Object.entries(files))
      for (const m of text.matchAll(/\{[^{}":]+:([가-힣]+\/[가-힣]+)\}/g))
        if (!PAIRS.includes(m[1]!)) bad.push(`${file} ${m[0]}`);
    expect(bad).toEqual([]);
  });
});
