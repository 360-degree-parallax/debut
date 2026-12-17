// iOS 홈 화면 웹 앱: 레이아웃 뷰포트가 화면보다 조금 짧게 잡히면 화면 높이로 채운다(아래 검은 띠 방지).
import { describe, expect, it } from 'vitest';
import { fillScreenHeight } from '../src/mobile-landscape';

const iphone15 = { w: 393, h: 852 }; // screen.width/height는 세로 기준 그대로 온다
describe('홈 화면 웹 앱 높이 채우기', () => {
  it('가로에서 59px 짧은 뷰포트(실기 캡처 393 중 334)를 화면 높이로 채운다', () => {
    expect(fillScreenHeight({ w: 852, h: 334 }, iphone15)).toBe(393);
    expect(fillScreenHeight({ w: 932, h: 371 }, { w: 430, h: 932 })).toBe(430);
  });
  it('세로에서도 같은 방식으로 채운다', () => {
    expect(fillScreenHeight({ w: 393, h: 793 }, iphone15)).toBe(852);
  });
  it('이미 화면을 다 쓰면 그대로 둔다', () => {
    expect(fillScreenHeight({ w: 852, h: 393 }, iphone15)).toBeNull();
    expect(fillScreenHeight({ w: 393, h: 852 }, iphone15)).toBeNull();
  });
  it('키보드처럼 크게 줄었거나 폭이 화면과 다르면(분할 화면 · 창) 건드리지 않는다', () => {
    expect(fillScreenHeight({ w: 852, h: 180 }, iphone15)).toBeNull();
    expect(fillScreenHeight({ w: 600, h: 340 }, iphone15)).toBeNull();
    expect(fillScreenHeight({ w: 0, h: 0 }, iphone15)).toBeNull();
  });
});
