import { describe, expect, it } from 'vitest';
import { onceCache, stillSibling } from '../src/ui/still-frame';

describe('정지 사본 찾기', () => {
  const a = 'roster/illustration/standing/T01/idle/neutral.webp';
  it('목록에 .still.webp가 있으면 그 경로', () => {
    expect(stillSibling(a, (p) => p === a.replace('.webp', '.still.webp'))).toBe(a.replace('.webp', '.still.webp'));
  });
  it('없거나 이미 정지 사본이거나 webp가 아니면 null', () => {
    expect(stillSibling(a, () => false)).toBeNull();
    expect(stillSibling(a.replace('.webp', '.still.webp'), () => true)).toBeNull();
    expect(stillSibling('x/a.png', () => true)).toBeNull();
  });
});
describe('주소별 한 번만 풀기 캐시', () => {
  it('같은 주소는 한 번만 만들고 실패도 기억', async () => {
    let n = 0;
    const c = onceCache(async (k) => { n++; return k === 'bad' ? null : k + '!'; });
    expect(await c.get('a')).toBe('a!');
    expect(await c.get('a')).toBe('a!');
    expect(await c.get('bad')).toBeNull();
    expect(await c.get('bad')).toBeNull();
    expect(n).toBe(2);
    expect(c.size()).toBe(2);
  });
});
