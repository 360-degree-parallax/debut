import { expect, it } from 'vitest';
import { lineBust, lineMood, moodSlot } from '../src/ui/vn-expression';
import { hasArt } from '../src/art';
import { halfFile } from '../src/ui/member-art';
it('표정 59칸 모두 연결(승재 C3 제외), 그림이 없는 칸도 있는 그림으로', () => {
  const keys = 'neutral smile laugh shy surprise serious angry down moved upset focus tired concern relief polite flat excited playful smug forced cynical stern proud'.split(' ');
  const ids = ['T01','T02','T03','T20','ceo'], all = ['A','B','C'].flatMap(r=>[0,1,2,3].map(c=>r+c));
  const slots = new Set(ids.flatMap(id=>keys.map(k=>id+'-'+moodSlot(id,k))));
  expect(slots.size).toBe(59);
  expect(slots).toEqual(new Set(ids.flatMap(id=>all.map(c=>id+'-'+c)).filter(x=>x!=='T01-C3')));
  expect(moodSlot('T01','shy')).toBe('A3');
  for (const id of ids) for (const k of keys) expect(hasArt(lineBust(id,k)!.src), id+k).toBe(true);
  expect(lineBust('T01','neutral')?.src).toBe(halfFile('T01','base','A0'));
  expect(lineBust('ceo','angry')?.src).toBe('roster/pixel/npc/ceo-half.webp');
  expect(lineMood('T02','다행이다.','neutral')).toBe('neutral');
  expect(lineMood('T20','괜찮아. 하하')).toBe('forced');
  expect(lineMood('T01','네?')).toBe('surprise');
});
