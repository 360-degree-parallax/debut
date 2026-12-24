// 이야기 장면 그림(art/story · art/bond)을 무엇으로 보일지(DEC-296, data/scene-stand.json).
// ① 새 그림(public/art/new/<art/ 아래 경로 그대로>)이 있거나 같은 이름으로 이미 바꿨으면(scene-focus.ts) 그것 → ② 옛 얼굴이 든 그림이면 장소 배경 + 새 멤버 → ③ 아니면 지금 그림.
import data from '../../data/scene-stand.json';
import art from '../../data/member-art.json';
import { hasArt } from '../art';
import { memberArtOn } from './member-art';
import { isScene } from './scene-focus';

export interface Stand { who?: string[]; bg?: string }
export type SceneShot = { kind: 'art'; src: string } | { kind: 'stand'; who: string[]; bg?: string };
const CUTS = data.cuts as Record<string, Stand | undefined>;
const OLD = new Set((art.scenes as { file: string }[]).map((x) => x.file));

export const newScenePath = (path: string): string => path.replace(/^art\//, 'art/new/');
/** 이야기 장면 그림 경로 → 새 그림 · 지금 그림 · 세울 멤버 */
export function sceneShot(path: string, has: (p: string) => boolean = hasArt): SceneShot {
  const fresh = newScenePath(path);
  if (fresh !== path && has(fresh)) return { kind: 'art', src: fresh };
  if (isScene(path) && has(path)) return { kind: 'art', src: path }; // 같은 이름으로 이미 새 그림을 넣은 장면(DEC-292)
  if (!memberArtOn('story') || memberArtOn() || !OLD.has(path)) return { kind: 'art', src: path };
  const s = CUTS[path];
  return { kind: 'stand', who: s?.who ?? [], bg: s?.bg };
}
