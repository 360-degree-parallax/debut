// 월말 평가 결과 화면(07-ideation/eval-result): 어떤 그림을 어디에 놓을지. 화면 · DOM 없음(시험 대상).
import ART from '../../data/eval-art.json';

export type ResultArt = { four: boolean; src: string; w: number; h: number; face?: number[] };
type Solo = Record<string, Record<'pass' | 'fail', Omit<ResultArt, 'four'>> | undefined>;

/** 4인 그림 파일이 있으면 그것, 없으면 멤버 × 결과의 1인 그림. 둘 다 없으면 null(화면이 반신으로 대신). */
export function resultArt(pass: boolean, id: string, has: (path: string) => boolean): ResultArt | null {
  const kind = pass ? 'pass' : 'fail';
  const four = ART.four[kind];
  if (has(four.src)) return { ...four, four: true };
  const one = (ART.solo as Solo)[id]?.[kind];
  return one && has(one.src) ? { ...one, four: false } : null;
}

/** 그림을 boxW × boxH 자리에 놓는 위치(px).
 *  1인: 자리를 꽉 채우고, 넘치는 만큼은 얼굴이 가운데 위쪽에 오게 옮김.
 *  4인: 가로를 맞춰 좌우는 자르지 않음. 세로가 남으면 가운데, 넘치면 위는 5%까지만 자름. */
export function placeArt(a: ResultArt, boxW: number, boxH: number) {
  const k = a.four ? boxW / a.w : Math.max(boxW / a.w, boxH / a.h) * 1.02;
  const width = a.w * k, height = a.h * k;
  if (a.four) return { left: 0, top: height <= boxH ? (boxH - height) / 2 : Math.max(boxH - height, -0.05 * height), width, height };
  const [fx = 0.5, fy = 0.34] = a.face ?? [];
  const at = (want: number, size: number, box: number) => Math.min(0, Math.max(box - size, want));
  return { left: at(boxW * 0.5 - fx * width, width, boxW), top: at(boxH * 0.34 - fy * height, height, boxH), width, height };
}
