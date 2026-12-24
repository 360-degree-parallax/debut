import { expect, test } from 'vitest';
import { stageBust } from '../src/ui/vn-expression';

test('기본컷만 무대 반신으로 바꾸고 누락 시 기존 그림을 쓴다', () => {
  const root = 'roster/pixel/';
  for (const who of ['ceo', ...Array.from({length:24}, (_,i) => 'T' + String(i+1).padStart(2,'0'))]) {
    const src = root + 'vn-1221/' + who + '.png';
    expect(stageBust(who, src, () => true)).toBe(root + 'vn-half/' + who + '.webp');
    expect(stageBust(who, src, () => false)).toBe(src);
  }
  expect(stageBust('T20', root+'vn-v21/jh-A0.webp', () => true)).toBe(root+'vn-half/T20.webp');
  for (const src of ['vn-v21/jh-A1.webp','costume/vn-v21/jh-A0.webp']) {
    expect(stageBust('T20', root+src, () => true)).toBe(root+src);
  }
});
