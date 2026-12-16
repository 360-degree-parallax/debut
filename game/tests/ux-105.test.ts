import {it,expect} from 'vitest';
import {weekTitle,exactWon} from '../src/ui/week-header';
import {newStoryGame} from '../src/game';
it('첫 주와 데뷔 기준을 구분하고 원 단위로 읽는다',()=>{
 const s=newStoryGame(4);
 expect(weekTitle(s)).toBe('데뷔 준비 1주차');
 s.day=6;expect(weekTitle(s)).toBe('데뷔 준비 1주차');
 s.day++;expect(weekTitle(s)).toBe('데뷔 준비 2주차');
 s.company.debutDay=111;s.day=118;expect(weekTitle(s)).toContain('2주차');
 expect(exactWon(-123456789)).toBe('-123,456,789원');
});
