// 전신 그림 경로 · 배율 도우미(순수 함수, 화면 없음). 도트 그림은 정수배로만 키움.
export type BodyScale = 1 | 2 | 3;
export const BODY_PX = 64;
/** 멤버 id → 전신 정지 그림 경로(public/ 기준). */
export const bodyStillPath = (id: string): string => `roster/pixel/fullbody/${id}.webp`;
/** 정지 그림 경로 → 움직이는 idle 경로. */
export const bodyIdlePath = (still: string): string => still.replace(/\.(png|webp)$/, '-idle.webp');
/** 활동 움직임 그림 경로(Codex, 예: T01-practice.webp). 파일이 있으면 정지 · idle 대신 씀. */
export const bodyMotionPath = (id: string, art: string): string => `roster/pixel/fullbody/${id}-${art}.webp`;
/** 배율을 1·2·3 정수로 맞춤(소수 · 범위 밖은 가장 가까운 정수). */
export const clampBodyScale = (n: number): BodyScale => {
  const r = Math.round(Number.isFinite(n) ? n : 1);
  return (r < 1 ? 1 : r > 3 ? 3 : r) as BodyScale;
};
export const bodySize = (scale: number): number => BODY_PX * clampBodyScale(scale);
