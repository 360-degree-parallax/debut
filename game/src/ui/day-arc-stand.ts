// DEC-266 HOME에 새 멤버 그림을 세우는 자리. 확정 시안(C-04)의 크기 · 위치. 좌표 993×459. 화면 · DOM 없음.
import { H, W, ay } from './day-arc-view';

/** x = 얼굴 가운데, head = 머리 위, face = 머리 위~턱 높이. */
export interface Spot { x: number; head: number; face: number; /** 낮은 화면(568)에서 글이 올라갈 때의 자리 */ tight?: { x: number; head: number; face: number } }
export interface Stand { spots: Spot[]; /** 혼자 서서 글을 옆으로 옮길 때의 글 시작 x */ textX?: number }

/** 칸(a..b)에 n명. textY = 그 칸의 글 첫 줄: 여럿이면 턱이 글 위에서 끝나고, 혼자면 글 옆에 섬. */
export function stand(n: number, a: number, b: number, textY: number, right: boolean, beside = true): Stand {
  const w = b - a;
  if (n === 1 && beside) {
    const narrow = w < 450, face = narrow ? 100 : 118;
    if (right) return { spots: [{ x: b - (narrow ? 66 : 115), head: 112, face }] };
    return { spots: [{ x: a + (narrow ? 125 : 165), head: 112, face }], textX: a + (narrow ? 245 : 320) };
  }
  const face = Math.max(48, Math.min([118, 104, 92, 82][Math.min(n, 4) - 1]!, textY - 70, (w - 40) / n));
  const lo = a + (a > 0 ? 0 : 20), hi = b - (b < W ? 55 : 20);
  // 낮은 화면의 오른쪽 칸은 글이 위로 올라가(day-arc.css) 그 위에 설 자리가 없음 → 글 오른쪽에 작게
  const small = Math.min(60, 150 / n);
  return { spots: Array.from({ length: n }, (_, i) => ({ x: lo + (hi - lo) * (i + .5) / n, head: textY - 8 - face, face,
    ...(right ? { tight: { x: b - 113 + 95 * (i + .5) / n, head: 150, face: small } } : {}) })) };
}

/** 칸(a..b)의 사람을 가두는 비스듬한 양옆. 길 위로는 머리가 나와야 해서 위는 자르지 않음. */
export function sides(a: number, b: number, slant: number): string {
  const at = (x: number, y: number) => x - slant * (y - ay(x)) / (H - ay(x));
  const p = (x: number, y: number) => `${+(x / W * 100).toFixed(2)}% ${+(y / H * 100).toFixed(2)}%`;
  const left = a > 0 ? [p(at(a, 0), 0), p(at(a, H), H)] : ['0% 0%', '0% 100%'];
  const right = b < W ? [p(at(b, H), H), p(at(b, 0), 0)] : ['100% 100%', '100% 0%'];
  return `polygon(${[...left, ...right].join(',')})`;
}
