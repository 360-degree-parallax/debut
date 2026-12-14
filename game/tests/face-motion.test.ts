import art from '../data/dialogue-art.json';
import { faceRig } from '../src/ui/face-rigs';
import { expect, it } from 'vitest';
import { junheeBase, junheeSurprised, lipBeats, speechOf } from '../src/ui/face-motion';
import { vnBust } from '../src/ui/vn-art';
import { autoDelay } from '../src/ui/script-log';
import { tutScene } from '../src/core/tutscene';

it('준희 기본·놀람 원화를 대상으로 삼고 지문·통화·타인·침묵은 말하지 않는다', () => {
  expect(vnBust('T20')?.src).toBe(junheeBase);
  expect(vnBust('T20','surprised')?.src).toBe(junheeSurprised);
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

it('실제 40개 스탠딩에 표정별 좌표가 있고 화면의 화자만 말한다', () => {
  const all = new Set<string>();
  for (const [who, cast] of Object.entries(art.standing)) {
    expect(speechOf({who, text:'네?'}, who)).toBe('네?');
    expect(speechOf({who, text:'네?'}, 'other')).toBe('');
    for (const src of Object.values(cast.expressions)) {
      all.add(src);
      if (src === junheeBase || src === junheeSurprised) continue;
      const rig = faceRig(src);
      expect(rig?.id, src).toBe(who);
      for (const [x,y,w,h] of rig!.eyes) {
        expect(x+w <= 128 && y+h <= 128).toBe(true);
      }
    }
  }
  expect(all.size).toBe(40);
  expect(faceRig(vnBust('T03','wink')!.src)?.eyes).toHaveLength(1);
  expect(faceRig(vnBust('T02','smile')!.src)?.eyes).toHaveLength(0);
  expect(faceRig('scene/ceo/ceo-03-cafe.webp')).toBeUndefined();
});
