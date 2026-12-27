// 배포 뒤 확인하는 그림(tools/check-pages.py)이 저장소에 모두 있는지. 그림을 지우고 목록을 안 고치면 배포가 막힌다(2026-12-27).
import { describe, expect, it } from 'vitest';
import source from '../tools/check-pages.py?raw';

const files = new Set(Object.keys(import.meta.glob('../public/{scene,roster}/**/*.webp')).map((p) => p.replace('../public/', '')));

describe('배포 확인 그림', () => {
  it('목록의 그림이 모두 있음', () => {
    const plain = [...source.matchAll(/^ {4}'([\w/.-]+\.webp)',$/gm)].map((m) => m[1]!);
    const members = ['T01', 'T02', 'T03', 'T20'].flatMap((id) => ['', '.face'].map((kind) => `roster/pixel/member/${id}-base-A0${kind}.webp`));
    expect(plain.length).toBeGreaterThanOrEqual(4);
    expect(source).toContain("f'roster/pixel/member/{member}-base-A0{kind}.webp'");
    for (const path of [...plain, ...members]) expect(files.has(path), path).toBe(true);
  });
});
