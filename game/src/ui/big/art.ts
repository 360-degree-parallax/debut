// 곡 · 장면에 맞는 그림 고르기: 그림 속 사람 = 실제 멤버(data/home-day.json cards.people).
import { standArt } from '../new-art';
import { dress } from '../wear';
import day from '../../../data/home-day.json';

const CODE: Record<string, string> = { T01: 'sj', T02: 'tg', T03: 'dh', T20: 'jh' };
const PEOPLE = day.cards.people as Record<string, string>;
/** 무대 · 연습 · 함께 찍은 사진으로 쓸 수 있는 그림(눈으로 확인, 앞이 먼저). 멤버 밖 사람이 나오는 그림은 뺌. */
const STAGE = ['A09', 'C13', 'T14', 'S10', 'S05', 'A11', 'A08', 'A06', 'C05', 'C11', 'C06', 'T07', 'A07', 'A02', 'T02', 'T10', 'C04', 'T11', 'H10'];

/** 공연 당일 · 결산에 쓰는 무대 그림만(연습실 · 녹음실 · 오락실 그림이 공연 중에 나오지 않게). */
const LIVE = ['A09', 'S10', 'T14', 'S05', 'C13', 'A11', 'A10', 'S11', 'C05'];

export const card = (code: string) => 'activity-cards/' + code + '.webp';
export const bust = (id: string) => (CODE[id] ? 'roster/pixel/vn-1221/' + id + '.png' : standArt(id));
export const vn = (id: string, face = 'A1') => dress('roster/pixel/vn-v21/' + CODE[id] + '-' + face + '.webp');

/** 그 사람들만 나오는 그림 목록(무대 그림 먼저). 없으면 그 안의 가장 큰 모임, 그것도 없으면 빈 목록. */
export function cardsFor(members: readonly string[], from: readonly string[] = STAGE): string[] {
  const want = members.map((m) => CODE[m]).filter(Boolean) as string[];
  if (!want.length) return [];
  const rows = from.map((id) => [id, (PEOPLE[id] ?? '-').split(' ')] as const)
    .filter(([, p]) => p.every((x) => want.includes(x)));
  const best = Math.max(0, ...rows.map(([, p]) => p.length));
  return rows.filter(([, p]) => p.length === best).map(([id]) => id);
}
/** seed번째 그림. 맞는 게 없으면 첫 멤버의 상반신. */
export function artOf(members: readonly string[], seed = 0): string {
  const list = cardsFor(members);
  return list.length ? card(list[seed % list.length]!) : bust(members[0] ?? 'T01');
}
/** 공연 무대 그림(LIVE)에서 seed번째. */
export function liveArt(members: readonly string[], seed = 0): string {
  const list = cardsFor(members, LIVE);
  return list.length ? card(list[seed % list.length]!) : artOf(members, seed);
}
