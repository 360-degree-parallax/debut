import { expect, it } from 'vitest';
import { lineBust, lineMood } from '../src/ui/vn-expression';
import { artList } from '../src/art';
it('대화 감정과 관계없이 다섯 명의 기본 그림만 사용', () => {
  const keys = 'neutral smile laugh shy surprise serious angry down moved upset focus tired concern relief polite flat excited playful smug forced cynical stern proud'.split(' ');
  const paths = new Set(['T01','T02','T03','T20','ceo'].flatMap(id=>keys.map(k=>lineBust(id,k)?.src)));
  expect(paths.size).toBe(5);
  expect(paths).toEqual(new Set(artList().filter(p=>p.includes('/vn-v21/'))));
  expect(lineBust('T01','shy')?.src).toMatch(/sj-A0.webp$/);
  expect(lineMood('T02','다행이다.','neutral')).toBe('neutral');
  expect(lineMood('T20','괜찮아. 하하')).toBe('forced');
  expect(lineMood('T01','네?')).toBe('surprise');
});
