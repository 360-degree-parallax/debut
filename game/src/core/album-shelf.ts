// 앨범 컬렉션(24, 08-spec/systems/backlog-engine.md). 화면 · 브라우저 API 없음.
// activity.records · team.plans는 각각 8개까지만 보관(옛 것은 지워짐)이라 앨범은 따로 쌓는다. 개수 제한 없음.
// 등록은 실제 발매(컴백 날 활동 첫날) — registerRelease. 결산(CycleRecord이 만들어질 때) — recordAlbum은 성적만 갱신하고 발매 때 기록
// (참여 멤버 · 발매일 · 센터 · 파트)은 그대로 둔다. 두 훅 모두 GameState.albumShelf 말고는 아무 값도 바꾸지 않음(프로듀싱 기록도 만들지 않음).
import type { CycleRecord } from './activity';
import { publishedScene, type Aim, type Scene } from './album-aim';
import { trackSpots, type Spots } from './album-spots';
import { takesOf, type Take, type TakeKind } from './album-take';
import type { Rules } from './config';
import type { GameState } from './model';
import { albumParts, defaultTracks, positionSnapshot } from './album-producing';
import { planFor, type TitleId } from './team';

export interface AlbumEntryTrack { id: string; kind: 'title' | 'b'; center: string | null; parts: Record<string, number> }
export interface AlbumEntry {
  cycle: number;
  /** 발매일(컴백 날) */
  day: number; name: string; theme: string; visual: string; sound: string; title: TitleId | null;
  /** 발매 때 활동에 참여한 멤버 */
  members?: string[];
  /** 발매 때 센터(포지션) · 앨범 전체 파트 몫(곡 평균) · 곡마다의 배분 사본 */
  center?: string; parts?: Record<string, number>; tracks?: AlbumEntryTrack[];
  sales?: number; bestRank?: number; win?: boolean;
  /** 'member' = 공백기 멤버 작업물(PR #238, 「멤버 작업물」). cycle은 -1, credit = 곡 주인. 없으면 팀 앨범 */
  kind?: 'member'; credit?: string;
  /** #378 회의에서 고른 목표와 영상 티저에 실제로 나간 장면(선택 칸 — 없으면 기록 없음) */
  aim?: Aim; shown?: Scene;
  /** #379 발매 때의 곡별 첫 소절 · 후렴 직전(곡 id → 두 자리, 선택 칸 — tracks의 곡). 발매 뒤에는 바뀌지 않음 */
  spots?: Record<string, Spots>;
  /** #381 타이틀곡의 녹음 · 안무에서 채택한 버전(선택 칸) */
  takes?: Partial<Record<TakeKind, Take>>;
  /** 그 활동의 실제 날(결산 때 옮겨 적음 — 활동 순환이 바뀌면 원본이 비워짐) · 음악방송 · 팬사인회 횟수. 옛 기록은 없음 */
  days?: AlbumDay[]; shows?: number; fansigns?: number;
}
export interface AlbumDay { day: number; kind: 'release' | 'show' | 'fansign' | 'win' | 'award'; show?: string }

/** 지금 활동 순환에서 실제로 한 음악방송 · 팬사인회 날. 읽기만. */
export function activityDays(s: GameState, comeback: number): AlbumDay[] {
  const a = s.activity;
  if (!a) return [];
  const shows: AlbumDay[] = (a.stages ?? []).filter((x) => x.show && x.day >= comeback).map((x) => ({ day: x.day, kind: 'show', show: x.show! }));
  const signs: AlbumDay[] = Object.entries(a.sched ?? {})
    .filter(([d, v]) => Number(d) >= comeback && Number(d) <= s.day && v.pm?.task === 'act_fansign')
    .map(([d]) => ({ day: Number(d), kind: 'fansign' as const }))
    .sort((x, y) => x.day - y.day).slice(0, a.fansigns ?? 0);
  return [...shows, ...signs].sort((x, y) => x.day - y.day);
}

export const ensureShelf = (s: GameState): AlbumEntry[] => (s.albumShelf ??= []);

/** 발매 때 기록: 앨범 정보 + 참여 멤버 + 센터 + 파트(프로듀싱 기록이 있으면 그것, 없으면 그때 포지션으로 계산해 저장은 선반에만). */
function snapshotEntry(s: GameState, cycle: number, comeback: number, album: { name: string; theme: string; visual: string; sound: string }, R: Rules): AlbumEntry {
  const prod = s.producing?.[String(comeback)];
  const snap = prod?.snapshot ?? positionSnapshot(s);
  const tracks = (prod?.tracks ?? defaultTracks(s, R, snap)).map((t) => ({ id: t.id, kind: t.kind, center: t.center, parts: { ...t.parts } }));
  // 곡 기록이 없던 옛 판은 두 자리를 만들어 적지 않음
  const spots = Object.fromEntries((prod?.tracks ?? []).flatMap((t) => { const x = trackSpots(s, comeback, t.id); return x ? [[t.id, x]] : []; }));
  const aim = planFor(s, comeback)?.aim, shown = publishedScene(s, comeback), takes = takesOf(s, comeback);
  return {
    cycle, day: comeback, name: album.name, theme: album.theme, visual: album.visual, sound: album.sound,
    title: planFor(s, comeback)?.title ?? null,
    members: s.members.map((m) => m.id),
    ...(snap.center ? { center: snap.center } : {}),
    parts: albumParts(tracks), tracks,
    ...(prod ? { spots } : {}), ...(takes ? { takes } : {}),
    ...(aim ? { aim: structuredClone(aim) } : {}), ...(shown ? { shown: structuredClone(shown) } : {}),
  };
}

/** 실제 발매(컴백 날 활동 첫날)에 선반에 올린다. 같은 순환이 이미 있으면 그대로(false). 확정 앨범 정보(team.plans)가 없으면 false. 성적은 결산 때. */
export function registerRelease(s: GameState, cycle: number, comeback: number, R: Rules): boolean {
  const album = planFor(s, comeback)?.album;
  if (!album) return false;
  const shelf = ensureShelf(s);
  if (shelf.some((x) => x.cycle === cycle)) return false;
  shelf.push(snapshotEntry(s, cycle, comeback, album, R));
  return true;
}

/** 결산 기록 하나로 성적(판매 · 최고 순위 · 1위)을 갱신한다. 발매 때 올라간 항목이 있으면 참여 멤버 · 센터 · 파트는 그대로 둠.
 *  없으면(발매 훅을 놓친 옛 판) 지금 상태로 새로 올림. 앨범 정보(albumPlan)가 없는 기록은 false. */
export function recordAlbum(s: GameState, rec: CycleRecord, R: Rules): boolean {
  const a = rec.albumPlan;
  if (!a) return false;
  const shelf = ensureShelf(s);
  const i = shelf.findIndex((x) => x.cycle === rec.cycle);
  const base = i >= 0 ? shelf[i]! : snapshotEntry(s, rec.cycle, rec.comeback, a, R);
  const days = s.activity?.cycle === rec.cycle ? activityDays(s, rec.comeback) : [];
  const e: AlbumEntry = { ...base, sales: rec.albumSales, ...(rec.bestRank != null ? { bestRank: rec.bestRank } : {}), win: rec.win, ...(days.length ? { days, shows: rec.shows, fansigns: rec.fansigns } : {}) };
  if (i >= 0) shelf[i] = e; else shelf.push(e);
  return true;
}

/** 발매 순서(오래된 것부터). */
export const shelfInOrder = (s: GameState): AlbumEntry[] => [...(s.albumShelf ?? [])].sort((x, y) => x.day - y.day || x.cycle - y.cycle);
/** 그 멤버가 센터였던 앨범. */
export const shelfByCenter = (s: GameState, member: string): AlbumEntry[] => shelfInOrder(s).filter((e) => e.center === member);
/** 그 멤버가 참여한 앨범(발매 때 활동에 있던 멤버). */
export const shelfByMember = (s: GameState, member: string): AlbumEntry[] => shelfInOrder(s).filter((e) => e.members?.includes(member));
/** 음악방송 1위를 한 앨범. */
export const shelfWins = (s: GameState): AlbumEntry[] => shelfInOrder(s).filter((e) => e.win);
