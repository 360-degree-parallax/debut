// VN에서 통째로 보이는 그림의 가로 / 세로(DEC-348). 값이 없으면 그림이 아니라 장소 배경 · 작은 사물 칸.
import { isScene, SCENE_H, SCENE_W } from './scene-focus';

/** 주말 사람 그림(764×508) · 배우기 일정 카드(768×512) */
const PHOTO_RATIO = 1.5;
/** shot = 보일 그림 경로, story = 이야기 컷 키('bond/…' 포함), ceo = 대표 컷, picture = 배경 자리로 온 그림 */
export function pictureRatio(shot: string, story?: string, ceo?: string, picture?: string): number | undefined {
  if (isScene(shot)) return SCENE_W / SCENE_H;
  // 2:1 원화: 주차 컷(w08 · w12 …) · 첫 주 w1-01 · w1-09 · 옛 관계 컷 · 대표 컷
  if (story ? /^(w\d{2,3}|w1-0[19]|bond\/.+)$/.test(story) : ceo === '01-phone' || ceo === '03-cafe' || ceo === '04-tape') return 2;
  return picture && shot === picture ? PHOTO_RATIO : undefined;
}
