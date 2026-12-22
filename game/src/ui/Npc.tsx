// NPC 얼굴(대표 · 트레이너 · 선배 매니저)과 장면 배경. 그림 목록(virtual:art)에 있는 것만 그림 — 없으면 아무것도 안 그림(이름표만).
// 얼굴: public/roster/pixel/npc/<who>.webp(96×96, 화면에선 48 · 96 정수배, pixelated). 매니저(나)는 얼굴 없음.
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import sceneMap from '../../data/scene-map.json';
import './npc.css';
import { NPC_PHOTO, OFFICE_BG, PRACTICE_BG } from './new-art';

export const npcPath = (who: string): string => NPC_PHOTO[who] ?? `roster/pixel/npc/${who}.webp`;
export const npcHas = (who: string): boolean => who !== 'manager' && hasArt(npcPath(who));

export function NpcFace({ who, size = 48 }: { who: string; size?: number }) {
  if (!npcHas(who)) return null;
  return <img class={NPC_PHOTO[who] ? 'npc-face npc-photo' : 'npc-face'} src={portraitUrl(npcPath(who))} width={size} height={size} alt="" aria-hidden="true" />;
}

/** 튜토리얼 장면 → 배경 그림 표. 그림이 목록에 있을 때만 씀(연습실은 파일이 생기면 DAY 2~3에 자동으로). */
export const SCENE_ART: Record<string, string> = {
  'day1-intake': OFFICE_BG,
  'day7-report': OFFICE_BG,
  'day2-schedule': PRACTICE_BG,
  'day3-approach': PRACTICE_BG,
  'day4-link': OFFICE_BG,
  'day5-social': OFFICE_BG,
  'day6-casting': OFFICE_BG,
};
export const sceneArtOf = (scene: string): string | null => { const p = SCENE_ART[scene]; return p && hasArt(p) ? p : null; };

/** 장면 무대에 서는 NPC 그림: 상반신 그림이 없는 사람은 얼굴 그림을 사진처럼 세움 */
export const npcBodyPath = (who: string): string => npcPath(who);
export const npcBodyHas = (who: string): boolean => who !== 'manager' && hasArt(npcBodyPath(who));

/** 진행 중 업무 → 장면 그림 경로(data/scene-map.json: 값은 그림 경로, 업무 id 먼저, 없으면 영역). 그림이 목록에 없으면 null. */
export function runSceneOf(task: string, area: string): string | null {
  const m = sceneMap as { byTask: Record<string, string>; byArea: Record<string, string> };
  const name = m.byTask[task] ?? m.byArea[area];
  return name && hasArt(name) ? name : null;
}
