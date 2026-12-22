// 새 화풍 그림 경로(2026-12-21 · 22 승인본). 옛 경로로 되돌아가지 않게 여기 한 곳에서만 정함(tests/old-art.test.ts).
export const OFFICE_BG = 'scene/portrait/ceo-office.webp';
export const PRACTICE_BG = 'scene/portrait/practice-room.webp';
export const LOUNGE_BG = 'art/story/dorm-pm.webp';
/** 대표 얼굴(작은 칸) */
export const CEO_FACE = 'roster/pixel/npc/ceo.webp';
/** 트레이너 · 선배 매니저: LINK 연락처와 같은 사람 */
export const NPC_PHOTO: Record<string, string> = {
  trainer: 'art/link-pfp/contacts/trainer.webp',
  senior: 'art/link-pfp/contacts/senior.webp',
};
