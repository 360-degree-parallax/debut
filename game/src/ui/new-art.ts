// 새 화풍 그림 경로(2026-12-21 · 22 승인본). 옛 경로로 되돌아가지 않게 여기 한 곳에서만 정함(tests/old-art.test.ts).
import { hasArt } from '../art';
import { dress } from './wear';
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

/** 첫 팀 상반신(큰 칸). 승인 기본 얼굴 하나만 씀(옛 표정 여러 벌은 쓰지 않음) */
export const bustArt = (id: string, scene?: string): string => dress(`roster/pixel/vn-1221/${id}.png`, scene);
/** 무대 · 단체 자리: 상반신이 있으면 상반신, 없으면 얼굴 */
export const standArt = (id: string, scene?: string): string => (hasArt(bustArt(id, scene)) ? bustArt(id, scene) : faceArt(id));
/** 작은 원형 · 사각 얼굴 */
export const faceArt = (id: string): string => `roster/pixel/portrait/${id}.webp`;
/** 첫 기록 사진: 옛 가로 원화 대신 LINK 새 사진을 씀(새 가로 원화를 받으면 여기만 바꿈) */
export const takeArt = (id: string): string => `art/link-live/${id}.webp`;
/** 방 배경(옛 studio/* 대신) */
export const ROOM_ART: Record<string, string> = {
  day: PRACTICE_BG,
  night: 'scene/portrait/practice-small-night.webp',
  dorm: LOUNGE_BG,
  tv: 'scene/portrait/backstage.webp',
  record: 'scene/portrait/recording-booth.webp',
  office: 'scene/portrait/ilshin-office.webp',
};
