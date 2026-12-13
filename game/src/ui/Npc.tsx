// NPC 얼굴(대표 · 트레이너 · 선배 매니저)과 장면 배경. 그림 목록(virtual:art)에 있는 것만 그림 — 없으면 아무것도 안 그림(이름표만).
// 얼굴: public/roster/pixel/npc/<who>.webp(96×96, 화면에선 48 · 96 정수배, pixelated). 매니저(나)는 얼굴 없음.
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import sceneMap from '../../data/scene-map.json';
import './npc.css';

export const npcPath = (who: string): string => `roster/pixel/npc/${who}.webp`;
export const npcHas = (who: string): boolean => who !== 'manager' && hasArt(npcPath(who));

export function NpcFace({ who, size = 48 }: { who: string; size?: number }) {
  if (!npcHas(who)) return null;
  return <img class="npc-face" src={portraitUrl(npcPath(who))} width={size} height={size} alt="" aria-hidden="true" />;
}

/** 튜토리얼 장면 → 배경 그림 표. 그림이 목록에 있을 때만 씀(연습실은 파일이 생기면 DAY 2~3에 자동으로). */
export const SCENE_ART: Record<string, string> = {
  'day1-intake': 'scene/ceo-office.webp',
  'day7-report': 'scene/ceo-office.webp',
  'day2-schedule': 'scene/practice-room.webp',
  'day3-approach': 'scene/practice-room.webp',
};
export const sceneArtOf = (scene: string): string | null => { const p = SCENE_ART[scene]; return p && hasArt(p) ? p : null; };

export const npcBodyPath = (who: string): string => `roster/pixel/npc-fullbody/${who}.webp`;
export const npcBodyHas = (who: string): boolean => who !== 'manager' && hasArt(npcBodyPath(who));

/** 진행 중 업무 → 장면 그림 경로(data/scene-map.json: 업무 id 먼저, 없으면 영역). 그림이 목록에 없으면 null. */
export function runSceneOf(task: string, area: string): string | null {
  const m = sceneMap as { byTask: Record<string, string>; byArea: Record<string, string> };
  const name = m.byTask[task] ?? m.byArea[area];
  const p = name ? `scene/${name}.webp` : null;
  return p && hasArt(p) ? p : null;
}
