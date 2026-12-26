// 능력 등급마다 색(DEC-290): 9등급 모두 글자 수대로 칸이 넓어지고, 같은 토큰 색을 씀.
import { describe, expect, it } from 'vitest';
import { SKILL_GRADES } from '../src/core/grade';
import { PxGrade } from '../src/ui/pixel';

describe('능력 등급 색', () => {
  it('9등급 모두 색 토큰이 있고 글자 · 색이 맞음', async () => {
    const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { readFileSync } = await import(/* @vite-ignore */ spec);
    const css = readFileSync(new URL('../src/ui/pixel.css', import.meta.url), 'utf8') as string;
    for (const g of SKILL_GRADES) {
      const k = g.toLowerCase();
      for (const t of ['', '-d', '-t']) expect(css).toContain(`--grade-${k}${t}:`);
      expect(css).toContain(`[data-grade="${g}"]{--g:var(--grade-${k});--g-d:var(--grade-${k}-d);--g-t:var(--grade-${k}-t)}`);
      const el = PxGrade({ g }) as unknown as { props: Record<string, unknown> };
      expect(el.props['data-grade']).toBe(g);
      expect(el.props['aria-label']).toBe(g);
      expect(el.props.width).toBe(2 * (13 + (g.length - 1) * 6));
    }
  });
});
