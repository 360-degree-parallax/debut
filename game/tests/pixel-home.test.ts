import { describe, expect, it } from 'vitest';
import { bayer, dotTile } from '../src/ui/pixel';
import { cutPath, roadPath, ay } from '../src/ui/day-arc-view';

describe('HOME · TEAM 픽셀 재질', () => {
  it('해 길 · 칸 선은 매끈한 선 하나', () => {
    const [x0, y0, cx, cy, x1, y1] = roadPath(100, 500).match(/-?[\d.]+/g)!.map(Number) as [number, number, number, number, number, number];
    expect([x0, x1]).toEqual([100, 500]);
    expect(y0).toBeCloseTo(ay(100), 1); expect(y1).toBeCloseTo(ay(500), 1);
    expect(.25 * y0 + .5 * cy + .25 * y1).toBeCloseTo(ay(cx), 1); // 가운데도 길 위
    expect(roadPath(500, 500)).toBe('');
    expect(cutPath(560, 96)).toBe(`M560 ${+ay(560).toFixed(2)}L464 459`);
    expect(dotTile(4, 4, '#000', () => bayer(0, 0) + 1)).toContain('svg');
  });
  it('화면이 부르는 그림이 public에 있다', async () => {
    const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { existsSync, readFileSync } = await import(/* @vite-ignore */ spec);
    const css = ['home-px.css', 'team-px.css', 'px-btn.css'].map((f: string) => readFileSync(`src/ui/${f}`, 'utf8')).join('');
    const files = [...css.matchAll(/url\('(\/ui\/[^']+)'\)/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const f of [...files, ...['T01', 'T02', 'T03', 'T20'].map((id) => `/ui/px-face-${id}.webp`)]) expect(existsSync(`public${f}`), f).toBe(true);
  });
});
