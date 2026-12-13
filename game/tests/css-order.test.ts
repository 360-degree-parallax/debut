// CSS 덮는 순서 목록(src/ui/css-order.ts)에 모든 CSS 파일이 있는지. 빠진 파일은 늦게 받는 화면 순서대로 붙어 덮는 순서가 흔들림.
import { describe, expect, it } from 'vitest';
import list from '../src/ui/css-order.ts?raw';

// 아직 어느 화면에도 안 붙은 컴포넌트의 CSS는 빼 둠(붙일 때 css-order.ts에 넣고 여기서 지움)
const UNUSED = ['brief-paper.css'];

describe('CSS 순서 목록', () => {
  it('화면 코드가 쓰는 CSS 파일은 모두 css-order.ts에 한 번씩', () => {
    const listed = [...list.matchAll(/^import '\.\/(.+\.css)';$/gm)].map((m) => m[1]);
    const all = Object.keys(import.meta.glob('../src/ui/**/*.css')).map((p) => p.replace('../src/ui/', '')).filter((p) => !UNUSED.includes(p.split('/').pop()!));
    expect(all.filter((p) => !listed.includes(p))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
  });
});
