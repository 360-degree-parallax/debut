// 앨범 컬렉션(24, 09-handoff/engine-backlog-20261216.md). 화면 · 브라우저 API 없음.
// activity.records · team.plans는 8개까지만 보관(옛 것은 지워짐)이라 앨범은 따로 쌓는다. 개수 제한 없음.
// 기록 훅 recordAlbum은 결산 기록(CycleRecord)이 만들어질 때 한 번 부름 — GameState.albumShelf 말고는 아무 값도 바꾸지 않음.
import type { CycleRecord } from './activity';
import type { GameState } from './model';
import { centerId, planFor, type TitleId } from './team';

export interface AlbumEntry {
  cycle: number; day: number; name: string; theme: string; visual: string; sound: string; title: TitleId | null;
  center?: string; parts?: Record<string, number>; sales?: number; bestRank?: number; win?: boolean;
}

export const ensureShelf = (s: GameState): AlbumEntry[] => (s.albumShelf ??= []);

/** 결산 기록 하나를 선반에 올린다. 같은 순환은 덮어씀(성적 갱신). 앨범 정보(albumPlan)가 없는 기록은 false. */
export function recordAlbum(s: GameState, rec: CycleRecord): boolean {
  const a = rec.albumPlan;
  if (!a) return false;
  const prod = s.producing?.[String(rec.comeback)];
  const center = centerId(s);
  const e: AlbumEntry = {
    cycle: rec.cycle, day: rec.comeback, name: a.name, theme: a.theme, visual: a.visual, sound: a.sound,
    title: planFor(s, rec.comeback)?.title ?? null,
    ...(center ? { center } : {}),
    ...(prod ? { parts: { ...prod.parts } } : {}),
    sales: rec.albumSales,
    ...(rec.bestRank != null ? { bestRank: rec.bestRank } : {}),
    win: rec.win,
  };
  const shelf = ensureShelf(s);
  const i = shelf.findIndex((x) => x.cycle === rec.cycle);
  if (i >= 0) shelf[i] = e; else shelf.push(e);
  return true;
}

/** 발매 순서(오래된 것부터). */
export const shelfInOrder = (s: GameState): AlbumEntry[] => [...(s.albumShelf ?? [])].sort((x, y) => x.day - y.day || x.cycle - y.cycle);
/** 그 멤버가 센터였던 앨범. */
export const shelfByCenter = (s: GameState, member: string): AlbumEntry[] => shelfInOrder(s).filter((e) => e.center === member);
/** 음악방송 1위를 한 앨범. */
export const shelfWins = (s: GameState): AlbumEntry[] => shelfInOrder(s).filter((e) => e.win);
