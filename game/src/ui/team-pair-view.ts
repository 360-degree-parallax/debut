// TEAM 「두 사람 상세」(DEC-369)가 읽는 값. 상태를 읽기만 한다. 말은 실제 발견 기록(s.duo의 discovered)과 실제 장면 줄만 씀.
import DATA from '../../data/team-pair.json';
import { recordedScene, type DuoEntry, type DuoScene } from '../core/duo';
import { pastScenes } from '../core/book-pages';
import { tutScene, tutView } from '../core/tutscene';
import { R } from '../game';
import { pairKey, type GameState } from '../core/model';
import { ROOM_ART } from './new-art';
import { scenePlace } from './chapter';

/** 둘만의 장면(data/duo.json) 화자 약자 */
const SPEAKER: Record<string, string> = { 승: 'T01', 태: 'T02', 도: 'T03', 준: 'T20' };

export interface PairArt { file: string; order: [string, string]; h: number; top: number }
export const pairScreenArt = (a: string, b: string): PairArt | null =>
  (DATA.art as unknown as Record<string, PairArt>)[pairKey(a, b)] ?? null;
/** 그림 속 왼쪽 → 오른쪽. 그림이 없는 짝은 받은 순서 */
export const pairOrder = (a: string, b: string): [string, string] => pairScreenArt(a, b)?.order ?? [a, b];

/** 장소 이름에 맞는 배경(장면에 맞는 그림이 없을 때) */
export const placeRoom = (place: string, shoot = false): string => ROOM_ART[
  shoot || /촬영|방송|대기실|무대/.test(place) ? 'tv' : place.includes('녹음') ? 'record' :
  /편집|사무|대표|회의/.test(place) ? 'office' : place.includes('숙소') ? 'dorm' : place.includes('밤') ? 'night' : 'day']!;
export const duoRoom = (d: DuoScene): string => placeRoom(d.place, d.context === 'photo' || d.context === 'field');

const pairEntries = (s: GameState, a: string, b: string): DuoEntry[] =>
  (s.duo ?? []).filter((e) => { const p = recordedScene(e)?.pair as string[] | undefined; return !!p && p.includes(a) && p.includes(b); });

export interface PairWord { from: string; to: string; tag: string; quote: string }
/** 발견한 말. 보는 쪽 = 장면의 pair[0](core/duo.ts의 rivalry from → to와 같음). 발견하지 않은 쪽은 없음. 여러 번이면 가장 나중 것 */
export function pairWords(s: GameState, a: string, b: string): Record<string, PairWord> {
  const out: Record<string, PairWord> = {};
  const seen = pairEntries(s, a, b);
  const quotes = DATA.quotes as Record<string, { scene: string; text: string }>;
  for (const e of seen) {
    if (!e.discovered) continue;
    const scene = recordedScene(e), [from, to] = scene.pair;
    const q = quotes[`${from}|${to}|${e.discovered}`];
    const quote = q && seen.some((x) => x.id === q.scene) ? q.text
      : scene.lines.filter(([k]) => SPEAKER[k] === from).at(-1)?.[1] ?? '';
    out[from] = { from, to, tag: e.discovered, quote };
  }
  return out;
}

export interface PairMoment {
  id: string; kind: 'duo' | 'story'; day: number; title: string; image: string;
  /** 두 사람 각자의 그 장면 마지막 말 */
  lines: Record<string, string>;
}
/** 함께한 순간: 둘만의 장면 + 둘이 함께 말한 본 이야기. 새것부터 */
export function pairMoments(s: GameState, a: string, b: string): PairMoment[] {
  const pictures = DATA.moments as Record<string, string>;
  const last = (lines: { who: string; text: string }[]) => Object.fromEntries([a, b].flatMap((id) => {
    const text = lines.filter((l) => l.who === id && l.text).at(-1)?.text;
    return text ? [[id, text]] : [];
  }));
  const duo: PairMoment[] = pairEntries(s, a, b).map((e) => {
    const scene = recordedScene(e);
    return { id: e.id, kind: 'duo', day: e.day, title: scene.title, image: pictures[e.id] ?? duoRoom(scene),
      lines: last(scene.lines.map(([k, text]) => ({ who: SPEAKER[k] ?? k, text }))) };
  });
  const past = pastScenes(s, R, [a, b]);
  const story: PairMoment[] = past.map((x) => {
    const v = tutView(s, R, tutScene(x.id)!);
    const answers = v.choice?.options.find((o) => o.id === v.choice?.picked)?.lines ?? [];
    return { id: x.id, kind: 'story', day: x.day, title: x.title.replace(/^(DAY|WEEK) \d+( · )?/, ''),
      // 옛 화풍 원화 · 짝 그림은 쓰지 않고 장소 배경
      image: placeRoom(scenePlace(x.id)),
      lines: last([...v.lines, ...answers, ...v.after]) };
  });
  return [...duo, ...story].sort((x, y) => y.day - x.day);
}
