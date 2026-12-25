// 구매 화면의 「CG 40장」(07-ideation/purchase-screen 6절): 게임에 연결된 그림 수와 다르면 실패.
import { describe, expect, it } from 'vitest';
import T from '../data/edition-ui.json';
import { GALLERY } from '../src/ui/gallery-defs';
import { WEEKLY_STILL_KEYS } from '../src/ui/WeeklyStill';

const images = (pick: (d: (typeof GALLERY)[number]) => boolean) => [...new Set(GALLERY.filter(pick).map((d) => d.image))];

const files = new Set(Object.keys(import.meta.glob('../public/art/**/*.webp', { query: '?url' })).map((p) => p.replace('../public/', '')));

describe('구매 화면의 CG 수', () => {
  const main = WEEKLY_STILL_KEYS.map((key) => `art/story/${key}.webp`);
  const bond = images((d) => d.id.startsWith('bond:'));
  const birthday = images((d) => d.id.startsWith('bday:') && d.id.endsWith(':evening'));

  it('본편 12 + 관계 장면 24 + 생일 4 = 화면의 숫자', () => {
    expect([main.length, bond.length, birthday.length]).toEqual([12, 24, 4]);
    expect(T.stats.cg.n).toBe(new Set([...main, ...bond, ...birthday]).size);
  });

  it('센 그림이 모두 파일로 있음', () => {
    for (const path of [...main, ...bond, ...birthday]) expect(files.has(path), path).toBe(true);
  });
});
