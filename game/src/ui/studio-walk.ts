export type StudioPoint = { x: number; y: number };
export type StudioFacing = 'south' | 'west' | 'east' | 'north';
type StudioSize = { width: number; height: number };

export const STUDIO_FACING_ROW: Record<StudioFacing, number> = { south: 0, west: 1, east: 2, north: 3 };
export const studioWalkPath = (id: string): string => `roster/pixel/fullbody/${id}-walk.png`;

const WALK_SPEED = 120;
const WALK_CYCLE_MS = 420;

export function studioDestination(point: StudioPoint): StudioPoint {
  return { x: Math.min(92, Math.max(8, point.x)), y: Math.min(99, Math.max(74, point.y)) };
}

export function studioRoute(from: StudioPoint, to: StudioPoint, size: StudioSize) {
  const dx = (to.x - from.x) * size.width / 100;
  const dy = (to.y - from.y) * size.height / 100;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return null;
  const facing: StudioFacing = Math.abs(dx) >= Math.abs(dy)
    ? dx < 0 ? 'west' : 'east'
    : dy < 0 ? 'north' : 'south';
  return { facing, duration: distance / WALK_SPEED * 1000 };
}

export function studioWalkPose(from: StudioPoint, to: StudioPoint, elapsed: number, duration: number) {
  if (elapsed >= duration) return { point: to, frame: 0 };
  const progress = Math.max(0, elapsed) / duration;
  const phase = Math.max(0, elapsed) % WALK_CYCLE_MS;
  const frame = phase < 110 ? 1 : phase < 210 ? 2 : phase < 320 ? 3 : 4;
  return {
    point: { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress },
    frame,
  };
}
