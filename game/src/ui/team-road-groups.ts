// TEAM 「지나온 길」의 회차 묶음(DEC-208): 본 장면을 회차(장면 id)마다 카드 한 장으로 묶는다.
// 본 장면만 받으므로 못 본 장면의 수 · 제목 · 그림은 만들지 않는다. 저장은 읽기만.
import { R } from '../game';
import type { GameState } from '../core/model';
import { tutScene, tutView } from '../core/tutscene';
import { episode } from '../core/weekly-prologue';
import { dayTitle } from './chapter';
import { dialogueCut } from './StoryArt';
import { roadCards, type RoadCard } from './team-view';

/** 회차가 id에 드러나는 장면만 묶음. 그 밖(곁 이야기 · 이정표)은 혼자 카드 */
export function roadEpisode(id: string): number | null {
  return /^(w\d{2}|d[1-7]\.|b\.(drama|handover|ticket)$)/.test(id) ? episode(id) : null;
}

export interface RoadGroup { key: string; title: string; from: number; to: number; image: string; scenes: RoadCard[] }

/** 대표 장면의 무게: 내가 답을 고른 장면 > 그 장면의 원화가 있는 장면 > 긴 장면 */
function weight(s: GameState, id: string): number {
  const sc = tutScene(id);
  if (!sc) return 0;
  const v = tutView(s, R, sc);
  const cut = v.lines.some((l) => dialogueCut(v.id, l.text));
  return (v.choice?.picked ? 2000 : 0) + (cut ? 1000 : 0) + Math.min(999, v.lines.length);
}

/** 처음 본 순서대로. 묶음 안 장면도 본 순서 */
export function roadGroups(s: GameState, cards: RoadCard[] = roadCards(s)): RoadGroup[] {
  const by = new Map<string, RoadCard[]>();
  for (const c of cards) {
    const n = roadEpisode(c.id);
    const key = n === null ? c.id : 'ep' + n;
    const list = by.get(key);
    if (list) list.push(c); else by.set(key, [c]);
  }
  const out: RoadGroup[] = [];
  for (const [key, scenes] of by) {
    const main = scenes.length > 1 ? scenes.map((c) => ({ c, w: weight(s, c.id) })).sort((a, b) => b.w - a.w)[0]!.c : scenes[0]!;
    const prev = out.at(-1)?.image;
    const n = roadEpisode(scenes[0]!.id);
    out.push({
      key, scenes, from: Math.min(...scenes.map((c) => c.week)), to: Math.max(...scenes.map((c) => c.week)),
      title: scenes.length > 1 ? (n !== null && dayTitle(n)) || main.title : main.title,
      image: main.image !== prev ? main.image : scenes.find((c) => c.image !== prev)?.image ?? main.image,
    });
  }
  return out;
}
