// 판 테두리는 얇고 매끈한 선(DEC-314). 계단 모서리(--px-step)는 그림(얼굴 칸 · 게이지 · 도장 · 작은 표식)에만 남김.
import { describe, expect, it } from 'vitest';

const files = import.meta.glob('../src/ui/**/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// 계단 모서리를 써도 되는 그림. 판 · 카드 · 사진 틀은 var(--panel-clip)
const PICTURE = /px-face|\.pf\b|pf-slot|px-stat|tb-bar|t1-bar|mx-av|mx-stamp|rr-heart|rr-streak|pu-l1>svg/;

describe('판 테두리', () => {
  it('계단 모서리는 그림에만', () => {
    const wrong = Object.entries(files).flatMap(([path, css]) => css.split('\n')
      .filter((line) => line.includes('clip-path:var(--px-step)') && !PICTURE.test(line.split('{')[0]!))
      .map((line) => `${path.replace('../src/ui/', '')}: ${line.trim().slice(0, 80)}`));
    expect(wrong).toEqual([]);
  });
});
