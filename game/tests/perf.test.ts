// 폰에서 가볍게: 작은 그림 고르기(art-size) · 지연 로딩 기본값(perf) · 작은 판 목록(art-plugin).
import activityCards from '../public/activity-cards/manifest.json';
import { describe, expect, it } from 'vitest';
import smallWidths from 'virtual:art-sm';
import list from 'virtual:art';
import { pickArt, smallPath } from '../src/ui/art-size';
import { lazyProps } from '../src/ui/perf';

const FILES = new Set(Object.keys(import.meta.glob('../public/{activity-cards,scene,weekend,first-takes}/**/*.webp')).map((f) => f.replace('../public/', '')));
const W = { 'activity-cards/C01.webp': 480, 'first-takes/T01.webp': 836 };

describe('작은 그림 고르기', () => {
  it('그려질 가로 픽셀이 작은 판 이하일 때만 작은 판', () => {
    expect(pickArt('activity-cards/C01.webp', W, 390, 1)).toBe('activity-cards/C01.sm.webp'); // 390 ≤ 480
    expect(pickArt('activity-cards/C01.webp', W, 390, 2)).toBe('activity-cards/C01.webp'); // 780 > 480: 흐려짐
    expect(pickArt('activity-cards/C01.webp', W, 390, 3, 0.5)).toBe('activity-cards/C01.webp'); // 585 > 480
    expect(pickArt('activity-cards/C01.webp', W, 390, 2, 0.5)).toBe('activity-cards/C01.sm.webp'); // 390 ≤ 480
    expect(pickArt('first-takes/T01.webp', W, 390, 2)).toBe('first-takes/T01.sm.webp'); // 780 ≤ 836
    expect(pickArt('first-takes/T01.webp', W, 1363, 1)).toBe('first-takes/T01.webp'); // 데스크톱
  });
  it('데이터 절약이면 1.35배까지 받아들임', () => {
    expect(pickArt('activity-cards/C01.webp', W, 390, 1.5, 1, true)).toBe('activity-cards/C01.sm.webp'); // 585 ≤ 648
    expect(pickArt('activity-cards/C01.webp', W, 390, 3, 1, true)).toBe('activity-cards/C01.webp');
  });
  it('작은 판이 없거나 값이 이상하면 원본', () => {
    expect(pickArt('scene/x.webp', W, 300, 1)).toBe('scene/x.webp');
    expect(pickArt('activity-cards/C01.webp', W, 0, 1)).toBe('activity-cards/C01.webp');
    expect(pickArt('activity-cards/C01.webp', W, NaN, 1)).toBe('activity-cards/C01.webp');
    expect(pickArt('activity-cards/C01.webp', W, 390, 0)).toBe('activity-cards/C01.webp');
    expect(smallPath('a/b.webp')).toBe('a/b.sm.webp');
  });
  it('작은 판 목록은 실제 파일이고 그림 목록(virtual:art)에는 안 섞임', () => {
    const keys = Object.keys(smallWidths);
    expect(keys.length).toBeGreaterThan(40);
    for (const k of keys) {
      expect(FILES.has(smallPath(k)), k).toBe(true);
      expect(FILES.has(k), k).toBe(true);
      expect(smallWidths[k]!, k).toBeGreaterThanOrEqual(480);
    }
    expect(list.some((p) => p.endsWith('.sm.webp'))).toBe(false);
    expect(list.filter((p) => p.startsWith('activity-cards/')).length).toBe(activityCards.length);
  });
});

describe('지연 로딩 기본값', () => {
  it('큰 그림 폴더의 <img>에만, 이미 적은 값은 그대로', () => {
    expect(lazyProps('img', { src: '/play/activity-cards/C01.webp' })).toEqual({ loading: 'lazy', decoding: 'async' });
    expect(lazyProps('img', { src: 'first-takes/T01.sm.webp', loading: 'eager' })).toEqual({ decoding: 'async' });
    expect(lazyProps('img', { src: 'weekend/room.webp', loading: 'lazy', decoding: 'async' })).toBeNull();
    expect(lazyProps('img', { src: 'roster/pixel/a.webp' })).toBeNull(); // 도트는 바로
    expect(lazyProps('img', { src: 'scene/portrait/ceo-office.webp' })).toBeNull(); // 장면 배경은 바로
    expect(lazyProps('div', { src: 'studio/day.webp' })).toBeNull();
    expect(lazyProps('img', null)).toBeNull();
    expect(lazyProps('img', { src: 3 })).toBeNull();
  });
});
