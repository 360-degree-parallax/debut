import { it, expect } from 'vitest';
import { dayTitle, nextChapter } from '../src/ui/chapter';
import { sceneHeader } from '../src/ui/script-log';
import { vnClock } from '../src/ui/vn-logic';

const originals = [
  '삼십만 원짜리 이면지', '저만 일찍 오면 안 돼요?', '한 명이 없는데요',
  '형이라고 불러도 돼요?', '태건아 너 벌써 팬 생겼다', '매니저님도 오세요?', '다음 주에도 나오세요?',
];
it.each(originals.map((title,day) => ({day,title})))('대본과 회차 표지의 제목 일치 $title', ({day,title}) => {
  const label = sceneHeader(vnClock({ day, minute: 480 }), '연습실')[0]!;
  expect(dayTitle(Number(label.slice(4)))).toBe(title);
  if (day) expect(nextChapter(day-1)).toEqual({label, title});
});
it('첫 출근 전·제목 없는 다음 날에는 표지를 만들지 않는다', () => {
  for (const day of [-1, 6, 7, 20]) expect(nextChapter(day)).toBeUndefined();
  expect(dayTitle(8)).toBeUndefined();
});
