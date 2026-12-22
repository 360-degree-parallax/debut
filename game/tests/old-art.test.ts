// 새 화풍으로 바꾼 옛 그림이 다시 섞이지 않게: src · data에서 옛 경로를 부르면 실패.
import { describe, expect, it } from 'vitest';

const files = import.meta.glob(['../src/**/*.{ts,tsx,css}', '../data/**/*.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const OLD: RegExp[] = [
  /npc-bust\//,
  /npc-fullbody/,
  /scene\/(ceo-office|practice-room|dorm-lounge)\.webp/,
  /pixel\/npc\/(trainer|senior)/,
];

describe('옛 그림 경로', () => {
  it('src · data에서 부르지 않음', () => {
    const hit = Object.entries(files).flatMap(([file, text]) => OLD.filter((re) => re.test(text)).map((re) => file + ' ' + re.source));
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(hit).toEqual([]);
  });
});
