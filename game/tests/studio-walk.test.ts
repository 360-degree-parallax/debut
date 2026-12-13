import { describe, expect, it } from 'vitest';
import { STUDIO_FACING_ROW, studioDestination, studioRoute, studioWalkPath, studioWalkPose } from '../src/ui/studio-walk';

describe('연습실 방향별 전신 도트', () => {
  const from = { x: 50, y: 85 };
  const bounds = { width: 400, height: 225 };

  it('실제 화면 이동량을 기준으로 네 방향을 고른다', () => {
    expect(studioRoute(from, { x: 60, y: 75 }, bounds)?.facing).toBe('east');
    expect(studioRoute(from, { x: 40, y: 85 }, bounds)?.facing).toBe('west');
    expect(studioRoute(from, { x: 50, y: 78 }, bounds)?.facing).toBe('north');
    expect(studioRoute(from, { x: 50, y: 96 }, bounds)?.facing).toBe('south');
    expect(studioRoute(from, from, bounds)).toBeNull();
  });

  it('프레임 1–4를 반복하고 도착 즉시 정지 프레임으로 돌아간다', () => {
    const to = { x: 80, y: 85 };
    expect([0, 110, 210, 320, 420].map(t => studioWalkPose(from, to, t, 800).frame)).toEqual([1, 2, 3, 4, 1]);
    expect(studioWalkPose(from, to, 400, 800).point).toEqual({ x: 65, y: 85 });
    expect(studioWalkPose(from, to, 800, 800)).toEqual({ point: to, frame: 0 });
    expect(studioWalkPose(from, to, 1200, 800)).toEqual({ point: to, frame: 0 });
  });

  it('방 바닥과 방향별 시트 배치를 사용한다', () => {
    expect(studioDestination({ x: 0, y: 150 })).toEqual({ x: 8, y: 99 });
    expect(studioDestination({ x: 100, y: 0 })).toEqual({ x: 92, y: 74 });
    expect(STUDIO_FACING_ROW).toEqual({ south: 0, west: 1, east: 2, north: 3 });
    expect(studioWalkPath('T20')).toBe('roster/pixel/fullbody/T20-walk.png');
  });
});
