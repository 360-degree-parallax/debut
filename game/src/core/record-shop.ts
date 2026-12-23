// 컬렉션 「넷의 색이 섞인 판」(DEC-229): 앨범 선반 · 트로피 · 활동 기록을 읽어 화면에 보일 것만 만든다.
// 값을 바꾸는 곳은 「본 판 · 오른 테두리」(GameState.recordShop) 두 함수뿐. 규칙 · 난수 · 다른 수치는 건드리지 않음. 숨김 값(완성도 등)은 읽지 않음.
import type { Rules } from './config';
import type { GameState } from './model';
import { activityDays, shelfInOrder, type AlbumDay, type AlbumEntry } from './album-shelf';
import { trophiesOf } from './trophies';

/** 0 없음 · 1 은 · 2 금 · 3 백금 */
export type Tier = 0 | 1 | 2 | 3;
export interface ShopState { /** 「새 판이 되는 순간」을 본 판 */ seen: string[]; /** 움직임까지 보여 준 테두리(내려가지 않음) */ tier: Record<string, Tier> }
export interface ShopDay extends AlbumDay { /** 트로피 다시 보기 id */ trophy?: string; first?: boolean; award?: string }

export const albumKey = (e: AlbumEntry): string => `${e.kind ?? 'team'}:${e.cycle}:${e.day}:${e.name}`;
export const borderNeeds = (R: Rules): number[] => [R.recordShop.border.silver, R.recordShop.border.gold, R.recordShop.border.platinum];
export const tierOfSales = (R: Rules, sales: number | undefined): Tier => (sales === undefined ? 0 : borderNeeds(R).filter((n) => sales >= n).length as Tier);
/** 판에 두르는 테두리: 판매로 계산한 것과 이미 오른 것 중 높은 쪽 */
export const tierOf = (s: GameState, R: Rules, e: AlbumEntry): Tier => Math.max(tierOfSales(R, e.sales), s.recordShop?.tier[albumKey(e)] ?? 0) as Tier;

/** 파트 몫(합 100). 옛 기록처럼 파트가 없으면 같은 비율. 개인 작업물은 주인 한 사람. */
export function albumShares(s: GameState, e: AlbumEntry): [string, number][] {
  if (e.kind === 'member') return [[e.credit ?? e.members?.[0] ?? '', 100]];
  const own = e.members?.length ? e.members : s.members.map((m) => m.id);
  const parts = e.parts && Object.values(e.parts).some((n) => n > 0) ? e.parts : null;
  const ids = parts ? [...own.filter((id) => (parts[id] ?? 0) > 0), ...Object.keys(parts).filter((id) => !own.includes(id) && parts[id]! > 0)] : own;
  const total = ids.reduce((a, id) => a + (parts ? parts[id]! : 1), 0) || 1;
  return ids.map((id) => [id, (100 * (parts ? parts[id]! : 1)) / total]);
}

/** 다음 팀 앨범이 나온 날(그 앨범 활동의 끝). 없으면 무한. */
export function nextAlbumDay(s: GameState, e: AlbumEntry): number {
  return shelfInOrder(s).find((x) => x.kind !== 'member' && x.day > e.day)?.day ?? Infinity;
}

/** 그 활동의 실제 날(발매 · 음악방송 · 1위 · 팬사인회 · 시상). 기록에 있는 것만. */
export function albumDays(s: GameState, R: Rules, e: AlbumEntry): ShopDay[] {
  const out: ShopDay[] = [{ day: e.day, kind: 'release' }];
  if (e.kind === 'member') return out;
  const end = nextAlbumDay(s, e);
  out.push(...(e.days ?? (s.activity?.cycle === e.cycle ? activityDays(s, e.day) : [])).map((d) => ({ ...d })));
  for (const t of trophiesOf(s, R)) {
    // 옛 저장의 활동 기록에서 되살린 1위(ref cycle:)는 날짜가 결산 날이라 뺌
    if (t.day < e.day || t.day >= end || t.kind === 'concert' || t.ref.startsWith('cycle:')) continue;
    if (t.cycle !== undefined && t.cycle !== e.cycle) continue;
    const win = t.kind === 'first_win' || t.kind === 'show_win';
    if (!win && out.some((d) => d.kind === 'award' && d.day === t.day)) continue;
    out.push({ day: t.day, kind: win ? 'win' : 'award', trophy: t.id, ...(t.kind === 'first_win' ? { first: true } : {}), ...(t.award ? { award: t.award } : {}) });
  }
  return out.sort((a, b) => a.day - b.day);
}

/** 판에 박을 날 고르기: 발매 · 1위 · 시상을 먼저, 남는 자리는 방송 · 팬사인회를 고르게. 날짜 순. */
export function pickDays(days: ShopDay[], max = 7): ShopDay[] {
  if (days.length <= max) return days;
  const rank = { release: 0, win: 1, award: 2, fansign: 3, show: 3 } as const;
  const head = days.filter((d) => rank[d.kind] < 3).sort((a, b) => rank[a.kind] - rank[b.kind] || a.day - b.day).slice(0, max);
  const rest = days.filter((d) => rank[d.kind] === 3);
  const n = Math.max(0, Math.min(rest.length, max - head.length));
  const some = Array.from({ length: n }, (_, i) => rest[Math.floor((i * rest.length) / n)]!);
  return [...head, ...some].sort((a, b) => a.day - b.day);
}

/** 발매일이 정해졌을 때만: 다음 앨범까지 남은 날. */
export function daysToNextRelease(s: GameState): number | null {
  const later = (s.calendar?.comebacks ?? []).filter((d) => d > s.day);
  return later.length ? Math.min(...later) - s.day : null;
}

export type Moment = { kind: 'born'; key: string } | { kind: 'rise'; key: string; from: Tier; to: Tier };
/** 이 화면을 열 때 한 번 보일 것. 새 판이 먼저, 그다음 테두리(여럿이면 가장 새 앨범). */
export function shopMoment(s: GameState, R: Rules): Moment | null {
  const albums = shelfInOrder(s).reverse();
  const born = albums.find((e) => !s.recordShop?.seen.includes(albumKey(e)));
  if (born) return { kind: 'born', key: albumKey(born) };
  for (const e of albums) {
    const from = s.recordShop?.tier[albumKey(e)] ?? 0;
    const to = tierOfSales(R, e.sales);
    if (to > from) return { kind: 'rise', key: albumKey(e), from: from as Tier, to };
  }
  return null;
}
const ensureShop = (s: GameState): ShopState => (s.recordShop ??= { seen: [], tier: {} });
export function markBorn(s: GameState): void {
  const st = ensureShop(s);
  for (const e of shelfInOrder(s)) if (!st.seen.includes(albumKey(e))) st.seen.push(albumKey(e));
}
export function markRise(s: GameState, R: Rules): void {
  const st = ensureShop(s);
  for (const e of shelfInOrder(s)) {
    const to = tierOfSales(R, e.sales);
    if (to > (st.tier[albumKey(e)] ?? 0)) st.tier[albumKey(e)] = to;
  }
}
