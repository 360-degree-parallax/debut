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

/** 실제 참여자만 일정에 맞춰 동작을 바꾼다. 나머지는 각자의 개인 활동을 유지한다. */
export function studioMotion(mode: 'dance'|'phone'|'vocal'|'rest', task?: string) {
  if (task === 'sched_rest' || task === 'care_leave') return 'rest';
  if (task && ['care_talk','care_dinner','rel_meal','rel_mediate','ext_meeting','ext_fee','pr_fan'].includes(task)) return 'talk';
  return ({dance:'practice',phone:'work',vocal:'vocal',rest:'rest'} as const)[mode];
}

/** 첫 주 연습 대본의 장면 시작 시각(게임 분). 문구나 플레이어 이름에 의존하지 않는다. */
export function practiceCue(scene: 'first'|'second'|'camera', minute: number, answer?: string) {
  if (scene === 'first') {
    if (minute >= 21 && minute < 38) return 'T01';
    if (answer === 'yes' && minute >= 62 && minute < 71) return 'T20';
  }
  if (scene === 'second' && minute >= 13 && minute < 21) return 'T20';
  if (scene === 'camera' && answer && minute >= 34 && minute < 44) return 'T02';
  return undefined;
}
