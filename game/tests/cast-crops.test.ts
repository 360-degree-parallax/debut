import { expect, test } from 'vitest';
import { artList, hasArt } from '../src/art';

test('반신 25명은 대화와 프로필 경로를 모두 제공한다', () => {
  const root = 'roster/pixel/';
  for (const id of ['ceo', ...Array.from({length:24}, (_,i) => 'T'+String(i+1).padStart(2,'0'))]) {
    for (const path of ['vn-half/'+id+'.webp','vn-1221/'+id+'.png', id==='ceo'?'npc/ceo.webp':'portrait/'+id+'.webp']) {
      expect(hasArt(root+path),path).toBe(true);
    }
  }
  expect(artList().filter(p=>p.startsWith(root+'vn-half/'))).toHaveLength(25);
  expect(artList().filter(p=>/\/(vn-v21|vn-wear)\/.*-[ABC]\d\.webp$/.test(p) && !p.endsWith('-A0.webp'))).toEqual([]);
});
