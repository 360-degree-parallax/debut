// DEC-239 멤버 비교 「겹친 별」의 계산(화면 없음).
export type Pt = [number, number];
/** 별 꼭대기 값: 네 명 가장 높은 값보다 한 칸 위의 등급 경계. 넘치지도 너무 작지도 않게 */
export function scaleTop(values: number[], floors: Record<string, number>, max = 10000): number {
  const most = Math.max(0, ...values);
  const next = Object.values(floors).sort((a, b) => a - b).find((f) => f > most);
  return Math.min(max, next ?? max);
}
/** n각형 꼭짓점: i번째 축에 values[i] */
export function points(values: number[], cx: number, cy: number, radius: number, max: number): Pt[] {
  const n = values.length;
  return values.map((v, i) => {
    const r = radius * Math.max(0, Math.min(1, v / max)), a = 2 * Math.PI * i / n;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  });
}
/** 겹친 점을 축의 옆 방향으로 벌림 */
export function spread(dots: Pt[], axis: number, n: number, gap = 9): Pt[] {
  const a = 2 * Math.PI * axis / n, dx = Math.cos(a), dy = Math.sin(a);
  return dots.map(([x, y], i) => {
    const same = dots.map(([u, v], j) => ({ j, near: Math.hypot(u - x, v - y) < gap })).filter((o) => o.near).map((o) => o.j);
    const off = (same.indexOf(i) - (same.length - 1) / 2) * gap;
    return [x + dx * off, y + dy * off];
  });
}
/** 무대 왼쪽 자리(993 좌표). 네 명이 시안 자리, 셋 · 둘 · 하나도 가운데 별을 비움 */
export function columns(n: number): { x: number; w: number }[] {
  const at = (xs: number[], w = 112) => xs.map((x) => ({ x, w }));
  if (n <= 1) return at([132]);
  if (n === 2) return at([132, 749]);
  if (n === 3) return at([72, 192, 749]);
  if (n === 4) return at([72, 192, 689, 809]);
  const left = Math.ceil(n / 2), w = Math.floor(232 / left) - 8;
  return Array.from({ length: n }, (_, i) => ({ x: (i < left ? 72 + i * (w + 8) : 689 + (i - left) * (w + 8)), w }));
}
/** 멤버를 눌렀을 때: 처음이면 켜고, 켜진 사람을 다시 누르면 상세 */
export const tapMember = (who: string | null, id: string): { who: string | null; detail: string | null } =>
  who === id ? { who, detail: id } : { who: id, detail: null };
