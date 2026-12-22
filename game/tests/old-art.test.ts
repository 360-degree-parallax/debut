// 새 화풍으로 바꾼 옛 그림이 다시 섞이지 않게: src · data에서 옛 경로를 부르면 실패.
import { describe, expect, it } from 'vitest';

const files = import.meta.glob(['../src/**/*.{ts,tsx,css}', '../data/**/*.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const OLD: RegExp[] = [
  /npc-bust\//,
  /npc-fullbody/,
  /scene\/(ceo-office|practice-room|dorm-lounge)\.webp/,
  /pixel\/npc\/(trainer|senior)/,
  /member-bust\//,
  /['"]first-takes\//,
  /studio\/(day|night|dorm|office|record|tv)\.webp|portraitUrl\(['"]studio\//,
];

describe('옛 그림 경로', () => {
  it('src · data에서 부르지 않음', () => {
    // face-motion.ts의 member-bust 글은 입 모양 좌표를 고르는 열쇠일 뿐 그림을 불러오지 않음
    const hit = Object.entries(files).filter(([file]) => !file.endsWith('/face-motion.ts')).flatMap(([file, text]) => OLD.filter((re) => re.test(text)).map((re) => file + ' ' + re.source));
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(hit).toEqual([]);
  });
});
