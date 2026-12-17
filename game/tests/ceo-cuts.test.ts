import { expect, it } from 'vitest';
import { hasArt } from '../src/art';
import { firstCeoCut } from '../src/ui/vn-logic';
import { scenes } from '../data/tutorial-scenes.json';

it('첫 출근에서 대표가 보이는 시점과 회상·소품 전환을 원문에 맞춘다', () => {
  const transitions = (id: string) => scenes.find(s => s.id === id)!.lines!
    .map((line, i) => [firstCeoCut(id, i), line.text])
    .filter(([cut], i) => i === 0 || cut !== firstCeoCut(id, i - 1));
  expect(transitions('d1.pro-a')).toEqual([
    ['stairs', expect.stringContaining('주소를 잘못')],
    ['01-phone', expect.stringContaining('뒤를 돌아보니')],
    ['02-door', expect.stringContaining('A4 용지')],
  ]);
  expect(transitions('d1.pro-b')).toEqual([
    ['03-cafe', expect.stringContaining('면접 때만')],
    [undefined, '아이고. 잠깐만.'],
    ['04-tape', expect.stringContaining('양말에 붙은 테이프')],
    [undefined, '앉아, 앉아. 왜 서 있어.'],
  ]);
  expect(firstCeoCut('d3.files', 0)).toBeUndefined();
});

it('카페와 첫 출근 네 컷을 빌드 목록에서 찾는다', () => {
  for (const key of ['cafe', 'ceo-01-phone', 'ceo-02-door', 'ceo-03-cafe', 'ceo-04-tape']) {
    expect(hasArt(`scene/ceo/${key}.webp`), key).toBe(true);
  }
});

it('이어폰과 대표의 웃음은 대사만 남기고 원화 목록에서 제외한다', () => {
  const lines = scenes.find(s => s.id === 'd1.pro-b')!.lines!;
  for (const text of ['무선 이어폰', '그렇게까지 놀랄 일이냐']) {
    const i = lines.findIndex(l => l.text.includes(text));
    expect(i).toBeGreaterThan(6);
    expect(firstCeoCut('d1.pro-b', i)).toBeUndefined();
  }
  expect(hasArt('scene/ceo/ceo-05-earbud.webp')).toBe(false);
  expect(hasArt('art/story/ceo-result.webp')).toBe(false);
});
