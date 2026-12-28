// 옛 화풍 집 옷 상반신 47장과 옛 도트 얼굴(member-bust · npc-bust)도 지움(2026-12-27, 사용자).
// 옛 화풍 연습복 상반신(vn-wear/*-practice-*)은 지움(2026-12-25, 사용자). 다시 들어오지 않게, 옛 저장에 연습복이 남아도 그림이 깨지지 않게.
import { describe, expect, it } from 'vitest';
import { hasArt } from '../src/art';
import { halfFile } from '../src/ui/member-art';
import { outfitArt } from '../src/ui/wear';

describe('옛 스탠딩', () => {
  it('public에 다시 들어오지 않음', () => {
    expect(Object.keys(import.meta.glob('../public/roster/pixel/{vn-wear,member-bust,npc-bust}/**/*'))).toEqual([]);
  });
  it('집 옷을 골라도 있는 그림(처음 옷)이 나옴', () => {
    for (const id of ['T01', 'T02', 'T03', 'T20']) for (const face of ['A0', 'A1', 'B2', 'C3']) expect(outfitArt(id, 'home', face)).toBe(halfFile(id, 'base', 'A0'));
  });
  it('연습복을 골라도 있는 그림(처음 옷)이 나옴', () => {
    for (const id of ['T01', 'T02', 'T03', 'T20']) for (const face of ['A0', 'A1', 'B2', 'C3']) {
      const p = outfitArt(id, 'practice', face);
      expect(p).not.toContain('-practice-');
      expect(hasArt(p), p).toBe(true);
    }
    expect(hasArt(halfFile('T01', 'base', 'A0'))).toBe(true);
  });
});
