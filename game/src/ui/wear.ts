// DEC-234: 입힌 옷의 그림을 고르는 한 곳. vnBust · bustArt · lineBust와 상반신 경로를 직접 만드는 곳이 dress()를 거침.
// 바꾸는 것은 첫 팀 상반신(vn-v21 · vn-1221)뿐. 옷이 정해진 장면(data/wardrobe.json fixed)은 그대로.
import { WARDROBE, wornOutfit, type OutfitId } from '../core/wardrobe';
import type { GameState } from '../core/model';
import { hasArt } from '../art';
import { memberArtOn } from './member-art';

const CODE: Record<string, string> = { T01: 'sj', T02: 'tg', T03: 'dh', T20: 'jh' };
const FIXED = new Set<string>(WARDROBE.fixed);
let current: GameState | null = null;
/** App이 그릴 때마다 지금 판을 알려 줌. */
export const wearFrom = (s: GameState | null): void => { current = s; };

/** 지금 판에서 그 멤버가 입은 옷. */
export const wornNow = (id: string): OutfitId => (current ? wornOutfit(current, id) : 'base');

/** 그 옷의 상반신. 그림이 없으면 같은 옷의 A0, 그것도 없으면 처음 옷. */
export function outfitArt(id: string, outfit: OutfitId, face = 'A0', has: (p: string) => boolean = hasArt): string {
  // 새 그림 세트: 없는 칸은 member-art가 대신 고름(옛 옷 그림이 있는지는 보지 않음)
  if (outfit !== 'base' && memberArtOn()) return `roster/pixel/vn-wear/${id}-${outfit}-${face}.webp`;
  if (outfit !== 'base') for (const f of [face, 'A0']) {
    const p = `roster/pixel/vn-wear/${id}-${outfit}-${f}.webp`;
    if (has(p)) return p;
  }
  const p = `roster/pixel/vn-v21/${CODE[id]}-${face}.webp`;
  return has(p) ? p : `roster/pixel/vn-v21/${CODE[id]}-A0.webp`;
}

const BASE = /^roster\/pixel\/(?:vn-v21\/(sj|tg|dh|jh)-([A-C]\d)\.webp|vn-1221\/(T\d+)\.png)$/;
/** 상반신 경로를 지금 입은 옷의 것으로. scene = 옷이 정해진 장면 id면 그대로. */
export function dress(path: string, scene?: string): string {
  if (!memberArtOn()) path = path.replace(/(\/vn-v21\/[^/]+-)[ABC]\d\.webp$/, "$1A0.webp");
  const m = current && !(scene && FIXED.has(scene)) ? BASE.exec(path) : null;
  if (!m) return path;
  const id = m[3] ?? Object.keys(CODE).find((k) => CODE[k] === m[1])!;
  if (!CODE[id]) return path;
  const worn = wornOutfit(current!, id);
  if (worn === 'base') return path;
  const art = outfitArt(id, worn, m[2] ?? 'A0');
  return art.startsWith('roster/pixel/vn-wear/') ? art : path;
}
