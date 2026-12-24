import { expect, it } from 'vitest';
import { hasArt } from '../src/art';
import { firstCeoCut } from '../src/ui/vn-logic';
import { dialogueCut } from '../src/ui/StoryArt';
import { PracticeStill } from '../src/ui/StoryStill';
import first from '../data/day1-practice.json';
import second from '../data/day2-practice.json';
import { scenes } from '../data/tutorial-scenes.json';

it('첫 출근에서 대표가 보이는 시점과 회상·소품 전환을 원문에 맞춘다', () => {
  const transitions = (id: string) => scenes.find(s => s.id === id)!.lines!
    .map((line, i) => [firstCeoCut(id, i), line.text])
    .filter(([cut], i) => i === 0 || cut !== firstCeoCut(id, i - 1));
  expect(transitions('d1.pro-a')).toEqual([
    ['stairs', expect.stringContaining('주소를 잘못')],
    ['02-phone', expect.stringContaining('뒤를 돌아보니')],
    [undefined, expect.stringContaining('발밑에 A4')],
  ]);
  expect(transitions('d1.pro-b')).toEqual([
    ['05-interview', expect.stringContaining('면접 때만')],
    [undefined, '아이고. 잠깐만.'],
  ]);
  expect(firstCeoCut('d3.files', 0)).toBeUndefined();
});

it('카페 배경과 첫 출근 두 컷을 빌드 목록에서 찾는다', () => {
  for (const key of ['cafe', 'ceo-02-phone', 'ceo-05-interview']) {
    expect(hasArt(`scene/ceo/${key}.webp`), key).toBe(true);
  }
});

it('이어폰과 대표의 웃음은 대사만 남기고 원화 목록에서 제외한다', () => {
  const lines = scenes.find(s => s.id === 'd1.pro-b')!.lines!;
  for (const text of ['무선 이어폰', '그렇게까지 놀랄 일이냐']) {
    const i = lines.findIndex(l => l.text.includes(text));
    expect(i).toBeGreaterThan(3);
    expect(firstCeoCut('d1.pro-b', i)).toBeUndefined();
  }
  expect(hasArt('scene/ceo/ceo-05-earbud.webp')).toBe(false);
  expect(hasArt('art/story/ceo-result.webp')).toBe(false);
});

it('첫 주 독립 삽화에는 무인 배경과 소품을 연결하지 않는다', () => {
  for (const sc of scenes) for (const l of sc.lines ?? []) {
    expect(['w1-08', 'ceo-report', 'ceo-week']).not.toContain(dialogueCut(sc.id, l.text));
  }
  const cued = (day: number) => [...first.opening, ...first.morning, ...first.afternoon, ...second.start]
    .flatMap(beat => beat.lines).flatMap(text => {
      const src = PracticeStill({ day, text })?.props;
      return src ? [JSON.stringify(src).match(/art\/story\/[\w-]+/)![0]] : [];
    });
  expect([...cued(0), ...cued(1)].sort()).toEqual(['art/story/w1-02', 'art/story/w1-09', 'art/story/w1-16']);
});
