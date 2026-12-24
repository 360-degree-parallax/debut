// POST 픽셀(DEC-267): 날 단추는 「주 + 요일」을 나눠 쓰고, 얼굴을 맞춘 그림 이름은 실제 배치 표에 있어야 함.
import { describe, expect, it } from 'vitest';
import post from '../data/post-ui.json';

describe('POST 픽셀', () => {
  it('날 이름은 마지막 띄어쓰기에서 주와 요일로 나뉨', () => {
    for (const label of Object.values(post.mail.slots)) expect(label).toMatch(/^(이번 주|다음 주) [월화수목금]$/);
  });
  it('CSS에서 자리를 맞춘 그림은 POST 그림 표에 있음', async () => {
    const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { readFileSync } = await import(/* @vite-ignore */ spec);
    const css = readFileSync(new URL('../src/ui/post.css', import.meta.url), 'utf8') as string;
    expect(css).toContain('data-art=');
    const used = JSON.stringify(post.art);
    for (const [, code] of css.matchAll(/data-art=(\w+)/g)) expect(used).toContain(`"${code}"`);
  });
});
