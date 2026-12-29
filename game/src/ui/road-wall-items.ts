// 사진 벽(DEC-249)에 올릴 것. 상태를 읽기만 한다. 본 장면 · 이미 얻은 기록만 담고, 못 본 장면의 제목 · 그림은 만들지 않는다.
import type { GameState, MonthReport } from '../core/model';
import { R } from '../game';
import { knownSources, dueToday } from '../core/book-pages';
import { reviewHistory } from '../core/wordReview';
import { buzzRecords } from '../core/buzzNotes';
import { timeline, type MemoryRow } from '../core/career-history';
import { libraryFor, seriesLines, type Episode } from '../core/series';
import { availableSong } from '../core/one-song';
import { THEME_TEXT, goalOf } from '../core/week-theme';
import { weekendShelf } from '../core/weekend';
import { extras, shortIntro } from '../core/tutorial-b';
import { FINALE, fullTeam } from '../core/finale';
import { scraps } from './pulse/Stories';
import { albumPosts } from './pulse/album-posts';
import { recordRows } from './notebook-view';
import { roadGroups, type RoadGroup } from './team-road-groups';
import { TEAM, fill } from './team-view';
import { takeArt } from './new-art';
import stories from '../../data/first-takes.json';
import type { Promotion } from '../core/first-takes';
import { homeWeek, spreadImages } from './road-wall-view';
import { sceneArt } from './scene-art';

const T = TEAM.road;
export const weekOf = (day: number) => Math.floor(day / 7) + 1;

export type Tile = { key: string; day: number; from: number; to: number; title: string; image?: string; others?: string[]; /** 사진이 없는 칸의 밑그림(어둡게 깔고 제목을 얹음) */ cover?: string } & (
  | { kind: 'scene'; group: RoadGroup }
  | { kind: 'finale' }
  | { kind: 'report'; report: MonthReport }
  | { kind: 'annual' }
  | { kind: 'song' }
  | { kind: 'story'; ids: string[] }
  | { kind: 'keep'; line: string }
  | { kind: 'practice'; rows: { member: string; name: string; day: number; task: string }[] }
  | { kind: 'rise'; member: string; list: Promotion[] }
);

const at = (names: string[], n: number) => `scene/portrait/${names[n % names.length]}.webp`;
const OFFICE = ['ceo-office', 'ilshin-office-night', 'ilshin-office'], PLACE = ['dorm-rooftop', 'practice-room', 'ilshin-stairs-dusk', 'backstage', 'practice-small-night'];

const nowFaces = (g: RoadGroup): RoadGroup => ({ ...g, image: sceneArt(g.image), scenes: g.scenes.map((c) => ({ ...c, image: sceneArt(c.image) })) });

/** 오래된 것부터 */
export function wallTiles(s: GameState, groups: RoadGroup[] = roadGroups(s)): Tile[] {
  const out: Tile[] = [];
  const add = (day: number, t: Omit<Tile, 'day' | 'from' | 'to'> & Record<string, unknown>) =>
    out.push({ day, from: weekOf(day), to: weekOf(day), ...t } as Tile);
  const seenDay = new Map((s.book?.seen ?? []).map((x) => [x.id, x.day]));
  // 옛 얼굴이 든 원화는 지금 멤버 그림으로(DEC-420)
  for (const g of groups.map(nowFaces)) out.push({ kind: 'scene', key: g.key, group: g, from: g.from, to: g.to, day: seenDay.get(g.scenes[0]!.id) ?? (g.from - 1) * 7,
    title: g.title, image: g.image, others: g.scenes.map((c) => c.image) });
  // DEC-222 2주년 콘서트 끝에 남긴 사진
  const photo = s.groupLevel?.graduation && s.finale?.photo;
  if (photo) add(s.groupLevel!.graduation!.day, { kind: 'finale', key: 'concert-photo', title: FINALE.photo.record[photo], image: fullTeam(s) ? FINALE.art.photo : FINALE.art.room });
  for (const r of s.reports?.filter((x) => x.closed) ?? []) add(r.day, { kind: 'report', key: 'report:' + r.day, report: r, title: fill(T.report, { n: r.month }), cover: at(OFFICE, r.month - 1) });
  if (s.annual?.read) add(s.annual.day, { kind: 'annual', key: 'annual', title: T.annual, cover: at(['monthly-stage'], 0) });
  if (s.oneSong?.done || availableSong(s, R)) add(s.groupLevel?.graduation?.day ?? s.day, { kind: 'song', key: 'song', title: T.song, cover: at(['recording-booth'], 0) });
  // 읽은 이야기는 읽은 주마다 한 칸
  const read = new Map<number, string[]>();
  for (const e of libraryFor(s)) {
    const r = s.series?.[e.id];
    if (r?.done) { const w = weekOf(r.day); const list = read.get(w); if (list) list.push(e.id); else read.set(w, [e.id]); }
  }
  const titles = new Map(libraryFor(s).map((e) => [e.id, e.title]));
  for (const [w, ids] of read) add((w - 1) * 7 + 6, { kind: 'story', key: 'story:' + w, ids, title: ids.length === 1 ? titles.get(ids[0]!)! : fill(T.story, { n: ids.length }), cover: at(PLACE, w) });
  // DEC-338 금요일에 남긴 주간 목표 결과. 고른 목표마다 한 칸
  for (const [i, g] of (s.goalLog ?? []).entries()) add(g.day, { kind: 'keep', key: 'goal:' + g.week + (s.goalLog![i - 1]?.week === g.week ? ':2' : ''), title: g.title, line: [THEME_TEXT.result[g.state], g.line].filter(Boolean).join(' · '), cover: 'activity-cards/' + (goalOf(g.id)?.art ?? 'T07') + '.webp' });
  // DEC-273 주말에 남은 것: 방 선반 대신 여기(제목 + 한 줄). 옛 저장의 기록도 그대로
  for (const k of weekendShelf(s)) add(k.day, { kind: 'keep', key: 'keep:' + k.id, title: k.title, line: k.item,
    cover: k.id.startsWith('meet-') ? 'weekend/meeting-' + k.id.slice(5) + '.webp' : at(PLACE, Number(k.id.slice(4)) || 0) });
  // DEC-373 첫 연습(그 주에 한 칸) · 등급이 오른 장면(멤버마다 첫 상승의 날에 한 칸, 그 뒤 것은 안에서 넘겨 봄). 읽기만 함
  const practice = new Map<number, Extract<Tile, { kind: 'practice' }>['rows']>();
  for (const m of s.members) {
    const book = s.firstTakes?.[m.id];
    const p = book?.practice;
    if (p) { const w = weekOf(p.day); practice.set(w, [...practice.get(w) ?? [], { member: m.id, name: m.name, day: p.day, task: p.task }]); }
    const list = [...book?.promotions ?? [], ...book?.later ?? []].sort((a, b) => a.day - b.day || a.minute - b.minute);
    if (list.length) add(list[0]!.day, { kind: 'rise', key: 'rise:' + m.id, member: m.id, list, title: fill(T.firstRise, { name: m.name }),
      ...(m.id in stories ? { image: takeArt(m.id) } : { cover: at(PLACE, 1) }) });
  }
  for (const rows of practice.values()) add(Math.min(...rows.map((r) => r.day)), { kind: 'practice', key: 'practice:' + weekOf(rows[0]!.day), rows, title: T.firstPractice, cover: at(['practice-room'], 0) });
  return spreadImages(out.sort((a, b) => a.day - b.day), PLACE.map((_, i) => at(PLACE, i)));
}

export const freshStories = (s: GameState): Episode[] => libraryFor(s).filter((e) => !s.series?.[e.id]?.done);

/** 지금 처리할 것: 오늘 마감 글 + 답이 남은 기록 */
export function openItems(s: GameState) {
  const due = dueToday(s, R);
  const rows = recordRows(s).filter((r) => r.state === 'open');
  return { due, rows, n: due.length + rows.length };
}

/** 장면이 아닌 것들. 주마다 모아 그 주 사진 옆에 한 줄씩 */
export function weekLeftovers(s: GameState) {
  const at = <T>(list: T[], day: (x: T) => number) => list.map((x) => ({ week: weekOf(day(x)), x }));
  const photos = albumPosts(s, R);
  const media: MemoryRow[] = photos.map((p) => ({ key: 'photo:' + p.key, photo: p.key, day: p.day - 1, label: p.label }));
  const marks = timeline(s, media);
  return {
    record: at(recordRows(s), (r) => r.day),
    keyword: at(knownSources(s), (k) => k.day),
    review: at(reviewHistory(s), (v) => v.day),
    ending: at(s.endingRecords ?? [], (e) => e.day),
    buzz: at(buzzRecords(s, R), (b) => Math.floor(b.note.at / 1440)),
    scrap: at(scraps(s), (p) => Math.floor(p.at / 1440)),
    heard: at((s.chat?.heard ?? []).slice(-12).reverse(), (h) => h.day),
    note: at((s.feed?.notes ?? []).slice(-6).reverse(), (n) => n.day),
    // 첫 연습 · 첫 등급 상승은 사진 칸으로 따로 나옴(DEC-373)
    mark: at(marks.filter((m) => !m.photo && !/첫 (연습|등급 상승)$/.test(m.key)), (m) => m.day),
    photo: at(marks.flatMap((m) => photos.filter((p) => p.key === m.photo)), (p) => p.day - 1),
    bonus: at(shortIntro(s) ? extras.filter((p) => p.id !== 'b.drama' && s.day >= p.day) : [], (p) => p.day),
  };
}
export type Leftovers = ReturnType<typeof weekLeftovers>;
export type LeftKind = keyof Leftovers;

/** 그 칸(주차 from~to)에 붙는 것만 */
export function leftoversFor(all: Leftovers, tile: { from: number; to: number }, spans: { from: number; to: number }[]) {
  const mine = (week: number) => { const w = homeWeek(week, spans); return w !== null && tile.from <= w && w <= tile.to; };
  return Object.fromEntries(Object.entries(all).map(([k, list]) => [k, (list as { week: number }[]).filter((r) => mine(r.week))])) as Leftovers;
}

/** 찾기: 제목 · 인물 · 문장(본 것만) */
export function storyText(s: GameState, e: Episode): string {
  return [e.title, ...seriesLines(e, s.series?.[e.id]?.choice).flat()].join(' ').toLowerCase();
}
