// 좁은 화면에서 큰 그림 대신 작은 판(`이름.sm.webp`, tools/make-small-images.py)을 고름. 화면 · 파일 목록은 모름 — 순수 함수 + 브라우저 값 읽기만.
// 기준: 그림이 그려질 가로 픽셀(= 화면 너비 × 그 그림이 차지하는 비율 × devicePixelRatio)이 작은 판의 너비 이하일 때만 작은 판. 그 밖에는 원본(흐려지지 않게).
// 데이터 절약(navigator.connection.saveData)이 켜져 있으면 1.35배까지(살짝 부드러워지는 것을 받아들임).
import smallWidths from 'virtual:art-sm';

/** 원본 경로 → 작은 판 경로. */
export const smallPath = (p: string): string => p.replace(/\.webp$/i, '.sm.webp');

/**
 * 순수 판단. widths = 작은 판이 있는 그림의 {경로: 작은 판 너비}, frac = 그림이 화면 너비에서 차지하는 최대 비율(모르면 1).
 * 작은 판이 없거나 값이 이상하면 원본.
 */
export function pickArt(p: string, widths: Readonly<Record<string, number>>, viewport: number, dpr: number, frac = 1, saveData = false): string {
  const w = widths[p];
  if (!w || !(viewport > 0) || !(dpr > 0)) return p;
  const need = viewport * Math.min(1, Math.max(0.05, frac)) * dpr;
  return need <= w * (saveData ? 1.35 : 1) ? smallPath(p) : p;
}

const saveData = (): boolean => {
  try { return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; } catch { return false; }
};

/** 지금 화면에서 쓸 그림 경로(public 기준). 브라우저가 아니면(시험 등) 원본. */
export function artFor(p: string, frac = 1): string {
  if (typeof window === 'undefined') return p;
  return pickArt(p, smallWidths, window.innerWidth, window.devicePixelRatio || 1, frac, saveData());
}
