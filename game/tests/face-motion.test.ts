import art from '../data/dialogue-art.json';
import { faceRig } from '../src/ui/face-rigs';
import { expect, it } from 'vitest';
import { junheeBase, junheeSurprised, lipBeats, speechOf } from '../src/ui/face-motion';
import { vnBust } from '../src/ui/vn-art';
import { autoDelay } from '../src/ui/script-log';
import { tutScene } from '../src/core/tutscene';

it('지문·통화·타인·침묵은 말하지 않는다', () => {
  const line = {who:'T20',text:'아! 안준희입니다!'};
  expect(speechOf(line, 'T20')).toBe(line.text);
  expect(speechOf({...line,who:'manager'}, 'T20')).toBe('');
  expect(speechOf({...line,kind:'inner'}, 'T20')).toBe('');
  expect(speechOf({...line,speakerphone:true}, 'T20')).toBe('');
  expect(lipBeats('…….',1000)).toEqual([]);
});

it('문장부호와 관계없이 짧은 대사는 한 번, 긴 대사는 두 번만 연다', () => {
  const lips = (text:string) => lipBeats(text,4000).map(b=>b.lip);
  expect(lips('아! 안준희입니다!')).toEqual(['rest','open']);
  expect(lips('오')).toEqual(['rest','round']);
  expect(lipBeats('……네?', 4000)).toEqual([{ lip: 'rest', ms: 240 }, { lip: 'part', ms: 185 }]);
  expect(lips('아, 진짜. 매니저님 저 원래 안 이래요!')).toEqual(['rest','open','rest','part']);
  expect(lips('가'.repeat(100))).toEqual(['rest','open','rest','part']);
  expect(lips('가'.repeat(9))).toEqual(['rest','open']);
  expect(lips('가'.repeat(10))).toEqual(['rest','open','rest','part']);
});

it('첫 만남에서 자동 넘김 직전에는 발화가 끝난다', () => {
  for (const line of tutScene('d1.meet')!.lines.filter(l=>l.who==='T20')) {
    const budget = autoDelay(line.text,60,800)-180;
    const beats = lipBeats(speechOf(line, 'T20'),budget);
    expect(beats.reduce((total,b)=>total+b.ms,0)).toBeLessThanOrEqual(budget);
    expect(beats.every(b=>b.ms > 0)).toBe(true);
  }
});

it('VN 5인은 대사 감정과 관계없이 승인 기본컷만 표시한다', () => {
  expect(Object.keys(art.standing).sort()).toEqual(['T01','T02','T03','T20','ceo']);
  for (const [who, cast] of Object.entries(art.standing)) {
    expect(speechOf({who, text:'네?'}, who)).toBe('네?');
    expect(speechOf({who, text:'네?'}, 'other')).toBe('');
    const src = `roster/pixel/vn-1221/${who}.png`;
    expect(cast.expressions).toEqual({neutral: src});
    for (const mood of [undefined, 'smile', 'surprised', 'wink', 'stern', 'focus', 'angry']) {
      expect(vnBust(who, mood)).toEqual({src, pixel:true});
    }
    expect([junheeBase, junheeSurprised]).not.toContain(src);
    expect(faceRig(src)).toBeUndefined();
  }
  expect(faceRig('scene/ceo/ceo-03-cafe.webp')).toBeUndefined();
});
