// 가로 새 장면 그림(scene-focus.ts): 표의 파일이 모두 있고 1216×832이며, 자리 계산이 칸 모양에 맞는지.
import { describe, expect, it } from 'vitest';
import { isScene, SCENE_FOCUS, SCENE_H, SCENE_W, scenePos } from '../src/ui/scene-focus';
import { VN_FACE_UP } from '../src/ui/vn-face-up';

const files = import.meta.glob(['../public/art/{bond,story}/**/*.webp', '../public/first-takes/*.webp'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** WebP(손실) 머리글의 너비 · 높이 */
function size(path: string): [number, number] {
  const url = files['../public/' + path]!;
  const b = atob(url.slice(url.indexOf(',') + 1, url.indexOf(',') + 41));
  expect(b.slice(12, 16)).toBe('VP8 ');
  const at = (i: number) => (b.charCodeAt(i) | (b.charCodeAt(i + 1) << 8)) & 0x3fff;
  return [at(26), at(28)];
}

describe('새 장면 그림', () => {
  it('표의 58장이 모두 있고 1216×832', () => {
    expect(Object.keys(SCENE_FOCUS)).toHaveLength(58);
    for (const p of Object.keys(SCENE_FOCUS)) expect([p, ...size(p)]).toEqual([p, SCENE_W, SCENE_H]);
  });
  it('첫 장면 그림은 작은 판도 같은 비율', () => {
    for (const id of ['T01', 'T02', 'T03']) expect(size(`first-takes/${id}.sm.webp`)).toEqual([SCENE_W / 2, SCENE_H / 2]);
  });
  it('옛 그림용 위로 올림 값이 새 그림에 남지 않음', () => {
    for (const p of Object.keys(SCENE_FOCUS)) expect(VN_FACE_UP[p.replace(/^art\/(story\/)?/, '').replace(/\.webp$/, '')]).toBeUndefined();
  });
  it('좁은 칸은 가로 자리, 넓은 칸은 위에 맞춤, 다른 그림은 그대로', () => {
    expect(scenePos('art/bond/B01.webp', 2.16)).toBe('50% 0%');
    expect(scenePos('art/story/week2/video-1.webp', 1)).toBe('66% 0%');
    expect(scenePos('art/story/bday-T03.webp', 1)).toBe('0% 0%');
    expect(isScene('art/story/w12.webp')).toBe(false);
    expect(scenePos('art/story/w12.webp', 1, '50% 30%')).toBe('50% 30%');
  });
});
