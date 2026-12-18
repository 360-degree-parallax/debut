// 2026-12-18 플레이 검수 막힘: ① 주간 블록 칩에 데뷔 전 인기(pre.group.popularity)가 맨 앞에 보임 ② 데뷔 뒤에는 안 보임
import { describe, expect, it } from 'vitest';
import { newStoryGame, R } from '../src/game';
import { effectOf } from '../src/core/week-blocks';

describe('주간 블록 칩: 인기', () => {
  const job = (s: ReturnType<typeof newStoryGame>) => ({ task: 'pr_fan', approach: 'live', members: ['T01'] });
  it('데뷔 전 팬 소통 방송은 인기가 첫 칩', () => {
    const s = newStoryGame(1);
    expect(effectOf(s, R, job(s)).gain.startsWith('인기')).toBe(true);
  });
  it('데뷔 뒤에는 데뷔 전 인기 효과를 칩에 안 씀', () => {
    const s = newStoryGame(1);
    s.company.debutDay = 0;
    expect(effectOf(s, R, job(s)).gain).not.toContain('인기');
  });
});
