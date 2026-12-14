import { expect, it } from 'vitest';
import { newStoryGame, R } from '../src/game';
import { tutScene, tutView } from '../src/core/tutscene';
import { firstCeoCut } from '../src/ui/vn-logic';

it('첫날 대사와 위치 연출을 함께 유지하고 CG에는 반응을 덧붙이지 않는다', () => {
  const s = newStoryGame(12345);
  const cues = ['d1.pro-b', 'd1.meet', 'd1.name'].flatMap(id =>
    tutView(s, R, tutScene(id)!).lines.flatMap((line, i) => {
      if (!line.standingCue) return [];
      expect(firstCeoCut(id, i)).toBeUndefined();
      return [[line.who, line.text, line.standingCue]];
    }));
  expect(cues).toEqual([
    ['ceo', '나야.', 'hold'],
    ['ceo', '하하하! 야, 그렇게까지 놀랄 일이냐?', 'lift'],
    ['T20', '아! 안준희입니다!', 'lift'],
    ['T01', '아, 네. 죄송합니다. 표승재입니다.', 'dip'],
    ['T03', '아, 진짜요?', 'lift'],
    ['T02', '전적으로 동의합니다.', 'dip'],
  ]);
});
