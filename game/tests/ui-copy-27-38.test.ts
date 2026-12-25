import { expect, it } from 'vitest';
import { sameCallDay, startQuestion } from '../src/core/call-work';
import { pickNote } from '../src/ui/big/annual-pick';

it('질문지 안내는 통화한 날의 자정 경계를 따른다', () => {
  const work = startQuestion(3 * 1440 - 1, '1');
  expect(sameCallDay(work, 2)).toBe(true);
  expect(sameCallDay(work, 3)).toBe(false);
});

it('행사 정원과 교체 안내를 구분하고 실패 원인을 먼저 표시한다', () => {
  expect(pickNote(null, 2, false)).toContain('최대 2명');
  expect(pickNote(null, 1, true)).toContain('처음 고른 멤버');
  expect(pickNote('인원', 2, true)).toBe('최대 2명까지 고를 수 있어요.');
  expect(pickNote('없는 멤버', 2, true)).toContain('다시 골라');
  for (const reason of ['단계', '없음'] as const) {
    expect(pickNote(reason, 2, false)).toContain('답할 수 없는');
  }
});
