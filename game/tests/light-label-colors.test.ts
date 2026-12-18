// 밝은 운영 화면(service-clear.css)에서 이름표 색(--p-good 등)이 어두운 판 값(흰색)으로 남지 않는지.
// :root의 --p-good: var(--t-good)은 :root에서 값이 정해져 상속되므로, 밝은 판 범위에서 --t-good만 바꾸면 --p-good은 흰색 그대로다.
// (데뷔 활동 결산의 「+3,620」 · 「+234만원」이 거의 안 보였던 원인, 2026-12-18 플레이 기록)
import { describe, expect, it } from 'vitest';

// CSS ?raw는 시험 환경에서 빈 글이 되므로 파일을 직접 읽는다(playlog.test.ts와 같은 방식).
type Fs = { readFileSync: (f: string, e: string) => string };
const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as Fs;
const clear = fs.readFileSync('src/ui/service-clear.css', 'utf8');
const tokens = fs.readFileSync('src/ui/tokens.css', 'utf8');

const block = clear.slice(0, clear.indexOf('}'));
const decl = (css: string, name: string) => new RegExp(`--${name}\\s*:\\s*([^;]+);`).exec(css)?.[1]?.trim();

describe('밝은 판 이름표 색', () => {
  for (const name of ['p-good', 'p-warn', 'p-member', 'p-official']) {
    it(`--${name}를 밝은 판 범위에서 다시 정한다`, () => {
      expect(decl(tokens, name)).toBeDefined(); // :root 쪽 정의가 있는 이름만 검사
      const v = decl(block, name);
      expect(v).toBeDefined();
      expect(v).not.toMatch(/#f2f2f2|#d9d9d9|rgba\(255,\s*255,\s*255/i);
    });
  }
  it('.pos는 --p-good을 쓴다(결산 플러스 숫자)', () => {
    expect(decl(block, 'p-good')).toBe('var(--t-good)');
    expect(decl(block, 't-good')).toBe('#146958');
  });
});
