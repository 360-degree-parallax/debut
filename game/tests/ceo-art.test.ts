import { expect, it } from 'vitest';
import { hasArt } from '../src/art';
import { CEO_HALF, ceoBg, ceoImg } from '../src/ui/ceo-art';
import { CEO_FACE } from '../src/ui/new-art';

it('대표 새 반신과 작은 얼굴 파일이 있고, 화면은 반신을 잘라 씀(DEC-304)', () => {
  expect(hasArt(CEO_HALF)).toBe(true);
  expect(hasArt(CEO_FACE)).toBe(true);
  expect(ceoBg('talk', 1.28).backgroundImage).toContain(CEO_HALF);
  expect(ceoImg('talk', 1.3, { width: '130%' }).style.width).toBe('130%');
});
