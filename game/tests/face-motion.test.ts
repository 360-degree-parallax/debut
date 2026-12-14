import { expect, it } from 'vitest';
import { junheeBase, lipBeats, speechOf } from '../src/ui/face-motion';
import { vnBust } from '../src/ui/vn-art';
import { autoDelay } from '../src/ui/script-log';
import { tutScene } from '../src/core/tutscene';

it('준희 기본 원화만 대상으로 삼고 지문·통화·타인·침묵은 말하지 않는다', () => {
  expect(vnBust('T20')?.src).toBe(junheeBase);
  expect(vnBust('T20','surprised')?.src).not.toBe(junheeBase);
  const line = {who:'T20',text:'아! 안준희입니다!'};
  expect(speechOf(line)).toBe(line.text);
  expect(speechOf({...line,who:'manager'})).toBe('');
  expect(speechOf({...line,kind:'inner'})).toBe('');
  expect(speechOf({...line,speakerphone:true})).toBe('');
  expect(lipBeats('…….',1000)).toEqual([]);
});

it('모음 폭, ㅁ 받침, 구두점에 맞춰 입을 바꾼다', () => {
  const lips = (text:string) => lipBeats(text,4000).map(b=>b.lip);
  expect(lips('아')).toContain('open');
  expect(lips('오')).toContain('round');
  expect(lips('이')).not.toContain('open');
  expect(lips('감사')).toEqual(['rest','open','rest','open','part']);
  expect(lipBeats('아, 아',4000).some(b=>b.lip==='rest' && b.ms>=170)).toBe(true);
});

it('첫 만남에서 자동 넘김 직전에는 발화가 끝난다', () => {
  for (const line of tutScene('d1.meet')!.lines.filter(l=>l.who==='T20')) {
    const budget = autoDelay(line.text,60,800)-180;
    const beats = lipBeats(speechOf(line),budget);
    expect(beats.reduce((total,b)=>total+b.ms,0)).toBeLessThanOrEqual(budget);
    expect(beats.every(b=>b.ms > 0)).toBe(true);
  }
});
