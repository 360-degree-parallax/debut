// PULSE 픽셀(DEC-268): @아이디 표 한 곳 · 글 카드는 모두 같은 높이 · 사진 칸은 정사각 하나.
import { describe, expect, it } from 'vitest';
import IDS from '../data/pulse-ids.json';
import roster from '../data/roster-seeds.json';
import feed from '../data/feed.json';
import stories from '../data/pulse-stories.json';
import { anonHandle, officialHandle, postHandle } from '../src/ui/pulse/ids';

const css = async () => {
  const spec = 'node:fs'; // tsconfig에 node 형식이 없어 이름을 변수로
  const { readFileSync } = await import(/* @vite-ignore */ spec);
  return readFileSync(new URL('../src/ui/pulse/pulse-px.css', import.meta.url), 'utf8') as string;
};

describe('PULSE @아이디', () => {
  const members = IDS.members as Record<string, string>;
  it('모든 멤버에게 아이디가 있고 겹치지 않음', () => {
    for (const m of roster.members) expect(members[m.id]).toMatch(/^[a-z0-9_]+$/);
    const fans = [...JSON.stringify([feed, stories]).matchAll(/"handle":"([^"]+)"/g)].map((x) => x[1]!);
    const ours = [...Object.values(members), IDS.news];
    expect(new Set(ours).size).toBe(ours.length);
    for (const h of ours) expect(fans).not.toContain(h);
  });
  it('공식 · 멤버 · 팬 · 익명', () => {
    expect(officialHandle('over time')).toBe('overtime_official');
    expect(postHandle('OVERTIME', { kind: 'official', authorId: null })).toBe('OVERTIME_official');
    expect(postHandle('OVERTIME', { kind: 'member', authorId: 'T03' })).toBe('nam_doha');
    expect(postHandle('OVERTIME', { kind: 'fan', authorId: 'fan_core' })).toBe('myaaaa_021');
    expect(postHandle('OVERTIME', { kind: 'fan', authorId: 'nobody' })).toBeUndefined();
    expect(anonHandle('a')).toBe(anonHandle('a'));
    expect(anonHandle('a')).toMatch(/^anon_\d{4}$/);
  });
});

describe('PULSE 글 카드', () => {
  it('첫 화면 · 목록 카드 높이는 글 길이와 상관없이 고정, 사진 칸은 정사각', async () => {
    const s = await css();
    expect(s).toMatch(/& \.pu-row\{[^}]*;height:calc\(var\(--c\) \* 88\)/);
    expect(s).toMatch(/& \.pu-row>\.pu-shot\{[^}]*width:calc\(var\(--c\) \* 80\);height:calc\(var\(--c\) \* 80\)/);
    expect(s).toMatch(/& button\.pd-card\.pd-card\{[^}]*;height:max\(68px/);
    expect(s).toContain('.pu-shot{position:relative;display:block;aspect-ratio:1');
    expect(s).toContain('-webkit-line-clamp:2');
  });
});
