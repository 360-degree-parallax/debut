// DEC-233 빈 화면: 언제 미리 보기를 보이는지(지나온 길 · 장면 목록). 화면 · 단추는 tests/empty-preview.mjs.
import { describe, expect, it } from 'vitest';
import { act, enterMain, newStoryGame } from '../src/game';
import { markSeen } from '../src/core/replay';
import { noRoad, noScripts } from '../src/ui/empty-state';
import copy from '../data/empty-preview.json';

const game = () => {
  const s = newStoryGame(123);
  act.prologue(s, '하늘', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '루멘'); act.t4.done(s, false);
  enterMain(s);
  s.day = 8; s.studio = undefined; s.book = undefined;
  return s;
};

describe('빈 화면 조건', () => {
  it('본 장면이 없으면 지나온 길 · 장면 목록 모두 빔', () => {
    const s = game();
    expect(noRoad(s)).toBe(true);
    expect(noScripts(s)).toBe(true);
  });
  it('장면 하나만 봐도 원래 화면', () => {
    const s = game();
    markSeen(s, 'd1.door');
    expect(noRoad(s)).toBe(false);
    expect(noScripts(s)).toBe(false);
  });
  it('예시 그림은 저장소에 있는 파일이고 도트 전신을 쓰지 않음', () => {
    const files = Object.keys(import.meta.glob(['../public/activity-cards/*.webp', '../public/art/story/*.webp']));
    for (const c of [...copy.art.saved, ...copy.art.road, ...copy.art.scene]) expect(files, c.src).toContain('../public/' + c.src);
  });
});
