import { describe, expect, it } from 'vitest';
import { bayer, dotTile } from '../src/ui/pixel';
import { pxCut, pxRoad, ay } from '../src/ui/day-arc-view';

describe('HOME · TEAM 픽셀 재질', () => {
  it('길은 2칸 네모로만 그린다', () => {
    const d = pxRoad(0, 40, 4);
    expect(d.match(/M\d+ -?\d+h2v4h-2z/g)).toHaveLength(20);
    expect(pxRoad(0, 48, 4, [4, 8]).match(/M/g)).toHaveLength(8);
    expect(pxCut(560, 96).startsWith(`M560 ${Math.round(ay(560) / 2) * 2}`)).toBe(true);
    expect(dotTile(4, 4, '#000', () => bayer(0, 0) + 1)).toContain('svg');
  });
  it('화면이 부르는 그림이 public에 있다', async () => {
    const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { existsSync, readFileSync } = await import(/* @vite-ignore */ spec);
    const css = ['home-px.css', 'team-px.css', 'px-btn.css'].map((f: string) => readFileSync(`src/ui/${f}`, 'utf8')).join('');
    const files = [...css.matchAll(/url\('(\/ui\/[^']+)'\)/g)].map((m) => m[1]!);
    expect(files.length).toBeGreaterThan(8);
    for (const f of [...files, ...['T01', 'T02', 'T03', 'T20'].map((id) => `/ui/px-face-${id}.webp`)]) expect(existsSync(`public${f}`), f).toBe(true);
  });
});
