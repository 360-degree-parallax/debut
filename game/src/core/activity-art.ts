// 활동 카드 그림 대응(data/activity-art.json): 업무 id(+방식) → public/activity-cards/<번호>.webp. 화면 · DOM 없음.
// 표에 없거나 파일이 없으면 null — 화면은 기존 그림 · CSS 무늬로 대신한다.
import table from '../../data/activity-art.json';

interface Entry { code: string; task: string; approach?: string }
const ENTRIES = table.entries as Entry[];
export const ACTIVITY_ART_DIR = table.dir;
/** 그림 번호 → public 기준 경로. */
export const activityArtFile = (code: string): string => `${ACTIVITY_ART_DIR}/${code}.webp`;

/** 업무(+방식)에 맞는 활동 카드 그림 경로. 방식까지 맞는 줄이 먼저, 없으면 업무 전체 줄. 파일이 없으면(has 거짓) null. */
export function activityArt(task: string, approach: string | null | undefined, has: (p: string) => boolean): string | null {
  const hit = ENTRIES.find((e) => e.task === task && e.approach !== undefined && e.approach === approach) ?? ENTRIES.find((e) => e.task === task && e.approach === undefined);
  if (!hit) return null;
  const p = activityArtFile(hit.code);
  return has(p) ? p : null;
}
