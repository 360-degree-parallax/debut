// DEC-234 의상: 가진 옷 = 본 이야기 기록에서 계산(저장하지 않음), 입힌 옷만 저장. 능력 효과 없음. 화면 · 브라우저 API를 쓰지 않는다.
import data from '../../data/wardrobe.json';
import { pendingBond } from './bond-scenes';
import type { Rules } from './config';
import type { GameState } from './model';
import { tutPick } from './tutscene';

export type OutfitId = 'base' | 'practice' | 'home';
export const OUTFITS: readonly OutfitId[] = ['base', 'practice', 'home'];
export interface Outfit { name: string; need?: string; stories?: string[]; bond?: string[] }
export const WARDROBE = data;
const LIST = data.members as unknown as Record<string, Record<OutfitId, Outfit>>;
export const WARDROBE_MEMBERS = Object.keys(LIST);
let forced: boolean | null = null;
/** 시험용: 의상을 열거나 닫음(null = data 값) */
export const forceWardrobe = (v: boolean | null): void => { forced = v; };
/** 의상을 쓰는가. 보류 중(DEC-297)에는 입구 · 알림이 없고 모두 처음 옷. */
export const wardrobeOpen = (): boolean => forced ?? data.open;
export const outfit = (member: string, id: OutfitId): Outfit => LIST[member]![id];

export function ownsOutfit(s: GameState, member: string, id: OutfitId): boolean {
  const o = LIST[member]?.[id];
  if (!o) return false;
  if (id === 'base') return true;
  return !!o.stories?.some((x) => s.opening?.t4?.flags?.['s:' + x]) || !!o.bond?.some((x) => s.bondScenes?.seen[x]);
}
/** 지금 입고 있는 옷(고른 적이 없거나 갖지 않은 옷이면 base). */
export function wornOutfit(s: GameState, member: string): OutfitId {
  const id = s.wardrobe?.[member];
  return wardrobeOpen() && id && ownsOutfit(s, member, id) ? id : 'base';
}
export function putOn(s: GameState, member: string, id: OutfitId): boolean {
  if (!s.members.some((m) => m.id === member) || !ownsOutfit(s, member, id)) return false;
  (s.wardrobe ??= {})[member] = id;
  return true;
}
/** 그 옷의 이야기를 지금 바로 볼 수 있나(HOME에 떠 있거나 다음에 뜰 장면). */
export function storyNow(s: GameState, R: Rules, member: string, id: OutfitId): boolean {
  if (ownsOutfit(s, member, id) || !s.members.some((m) => m.id === member)) return false;
  const o = LIST[member]![id];
  if (o.bond) return o.bond.includes(pendingBond(s)?.id ?? '');
  const scene = tutPick(s, R, s.phase === 'night' ? 'night' : 'morning');
  return !!scene && !!o.stories?.includes(scene.id);
}
/** 받은 옷(처음 옷 제외) 목록: "멤버:옷". 팀을 떠난 멤버는 뺌. */
export const gotOutfits = (s: GameState): string[] => !wardrobeOpen() ? [] : s.members.flatMap((m) =>
  OUTFITS.filter((o) => o !== 'base' && ownsOutfit(s, m.id, o)).map((o) => `${m.id}:${o}`));
/** 의상 화면에서 아직 안 본 새 옷. */
export const freshOutfits = (s: GameState): string[] => gotOutfits(s).filter((k) => !s.wardrobeSeen?.includes(k));
export function seeOutfits(s: GameState, member?: string): void {
  const add = freshOutfits(s).filter((k) => !member || k.startsWith(member + ':'));
  if (add.length) s.wardrobeSeen = [...(s.wardrobeSeen ?? []), ...add];
}
