// NPC 얼굴(대표 · 트레이너 · 선배 매니저)과 장면 배경. 그림 목록(virtual:art)에 있는 것만 그림 — 없으면 아무것도 안 그림(이름표만).
// 얼굴: public/roster/pixel/npc/<who>.png(96×96, 화면에선 48 · 96 정수배, pixelated). 매니저(나)는 얼굴 없음.
import { hasArt } from '../art';
import { portraitUrl } from './Face';
import './npc.css';

export const npcPath = (who: string): string => `roster/pixel/npc/${who}.png`;
export const npcHas = (who: string): boolean => who !== 'manager' && hasArt(npcPath(who));

export function NpcFace({ who, size = 48 }: { who: string; size?: number }) {
  if (!npcHas(who)) return null;
  return <img class="npc-face" src={portraitUrl(npcPath(who))} width={size} height={size} alt="" aria-hidden="true" />;
}

/** 튜토리얼 장면 → 배경 그림 표. 그림이 목록에 있을 때만 씀(연습실은 파일이 생기면 DAY 2~3에 자동으로). */
export const SCENE_ART: Record<string, string> = {
  'day1-intake': 'scene/ceo-office.png',
  'day7-report': 'scene/ceo-office.png',
  'day2-schedule': 'scene/practice-room.png',
  'day3-approach': 'scene/practice-room.png',
};
export const sceneArtOf = (scene: string): string | null => { const p = SCENE_ART[scene]; return p && hasArt(p) ? p : null; };

/** 대화 창 위 장면 칸: 320×180 원본을 폭에 맞춰 cover, 아래로 갈수록 면 색으로 어두워짐. */
export function SceneArt({ src }: { src: string }) {
  return <div class="scene-art" aria-hidden="true" style={{ backgroundImage: `url("${portraitUrl(src)}")` }} />;
}
