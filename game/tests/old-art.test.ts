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
    // member-art.json은 새 그림으로 바꿔 끼울 파일 이름 목록일 뿐 그림을 부르지 않음
    const hit = Object.entries(files).filter(([file]) => !file.endsWith('/face-motion.ts') && !file.endsWith('/member-art.json')).flatMap(([file, text]) => OLD.filter((re) => re.test(text)).map((re) => file + ' ' + re.source));
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(hit).toEqual([]);
  });
});

// DEC-224: 도트(SD) 전신 그림은 화면에서 뺐고 파일도 지움. 다시 부르거나 다시 넣으면 실패.
const BODY: RegExp[] = [
  /pixel\/fullbody|['"]fullbody['"]/,
  /wardrobe\/training\.png/,
  /studio\/moves\.webp/,
  /\bBodySprite\b|\bbody(Still|Motion|Idle)Path\b/,
];
describe('도트 전신 그림', () => {
  it('src · data에서 쓰는 코드가 없음', () => {
    const hit = Object.entries(files).flatMap(([file, text]) => BODY.filter((re) => re.test(text)).map((re) => file + ' ' + re.source));
    expect(hit).toEqual([]);
  });
  it('그림 파일이 없음', () => {
    const left = import.meta.glob('../public/{roster/pixel/fullbody,roster/pixel/npc-fullbody,roster/pixel/wardrobe,studio/moves}*{,/**/*}');
    expect(Object.keys(left)).toEqual([]);
  });
});
