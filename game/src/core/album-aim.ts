// #378 P1 「이번 앨범에서 보여 줄 장면」. 화면 · 브라우저 API 없음. 글은 data/album-aim.json.
// 저장하는 것은 선택 칸뿐: ConceptMeeting.aim → ConceptPlan.aim(목표), TeaserItem.scene(영상 티저에 담을 · 담긴 장면),
// AlbumEntry.aim · shown(장기 기록), CycleRecord.aimLine(결산 문장).
// 성적 숫자 · 의욕 · 신임 · 잔고 · 난수는 읽기만 하거나 건드리지 않는다. 「공개됐다」의 근거는 나간 영상 티저(item.published)뿐.
import textJson from '../../data/album-aim.json';
import type { AlbumEntry } from './album-shelf';
import { plannedSpots, setTrackSpots } from './album-spots';
import type { Rules } from './config';
import type { GameState } from './model';
import { productionCostAt } from './budget';
import { won } from './ledger';
import { planFor } from './team';
import type { TeaserItem } from './teaser-plan';
import { render } from '../text/josa';

export const AIM_TEXT = textJson;
const T = textJson;
/** 첫 대화가 나오는 두 사람(직전 앨범 공개 장면이 이 순서의 pair일 때만) */
const TALK_PAIR = ['T20', 'T02'];
/** 밤 HOME에 고르기 줄이 보이는 날 수(티저 공개일 3일 전 ~ 전날) */
const ASK_DAYS = 3;
const RECENT = 3;

export type SceneKind = 'first' | 'pair' | 'four';
/** 공개할 수 있는 장면. who = 멤버 id(first 1 · pair 2 순서 있음 · four는 나간 때의 전원), names = 그때 전체 이름(떠난 뒤에도 같은 문장) */
export interface Scene { kind: SceneKind; who: string[]; names: string[] }
/** 회의에서 고른 목표. cost는 base = 직전 결산 제작비 */
export type Aim = Scene | { kind: 'cost'; base: number };
export interface AimPick { kind: SceneKind | 'cost'; who?: string[] }

const fill = (t: string, v: Record<string, string>) => render(t, v) ?? '';
const nameOf = (st: GameState, id: string) => st.members.find((m) => m.id === id)?.name ?? '';
const allHere = (st: GameState, who: string[]) => who.every((id) => st.members.some((m) => m.id === id));
const size: Record<SceneKind, number> = { first: 1, pair: 2, four: 0 };

/** 고른 사람으로 장면을 만듦. 없는 멤버 · 같은 두 사람 · 두 명 미만이면 null. */
function sceneOf(st: GameState, kind: SceneKind, who: string[] = []): Scene | null {
  if (who.length !== size[kind] || !allHere(st, who) || new Set(who).size !== who.length) return null;
  if (kind !== 'first' && st.members.length < 2) return null;
  return { kind, who: [...who], names: who.map((id) => nameOf(st, id)) };
}

/** 장면 짧은 이름(결산 · 티저 글 · 기록). four는 담긴 사람 수(목표는 지금 인원)로 「네」·「모두」. */
export function shortName(a: Aim, members = 0): string {
  if (a.kind === 'cost') return T.short.cost;
  if (a.kind === 'four') return (a.who.length || members) === 4 ? T.short.four : T.short.fourAll;
  return fill(T.short[a.kind], { A: a.names[0]!, B: a.names[1] ?? '' });
}
/** 칩에 쓰는 고른 내용 */
export function chipName(a: Aim, members: number): string {
  if (a.kind === 'cost') return T.chipText.cost;
  if (a.kind === 'four') return (a.who.length || members) === 4 ? T.chipText.four : T.chipText.fourAll;
  return fill(T.chipText[a.kind], { A: a.names[0]!, B: a.names[1] ?? '' });
}

// ── 지난 기록 ─────────────────────────────────────────
/** 팀 앨범(멤버 작업물 제외)을 발매 순서로. */
const teamAlbums = (st: GameState): AlbumEntry[] =>
  (st.albumShelf ?? []).filter((e) => e.kind !== 'member').sort((a, b) => a.day - b.day || a.cycle - b.cycle);
/** before 날보다 앞선 마지막 팀 앨범 */
const previousAlbum = (st: GameState, before: number) => teamAlbums(st).filter((e) => e.day < before).at(-1);
/** 직전 첫 소절 담당: 직전 앨범의 공개 장면 → 그 앨범 타이틀곡의 첫 소절 → 데뷔곡 기록. */
function lastFirstVerse(st: GameState, before: number): string | null {
  const prev = previousAlbum(st, before);
  if (prev?.shown?.kind === 'first') return prev.shown.who[0]!;
  return prev?.spots?.t1?.first ?? st.song?.record?.firstVerse ?? null;
}

/** 회의 시트 맨 위 줄. keep = 데뷔곡 첫 결산 메모 원문(회의에 이미 들어온 값만 읽음), scene = 직전 앨범에 공개된 장면. */
export function recallView(st: GameState, keepLines: Record<string, string>): { keep: string; scene: string; talk: { who: string; say: string }[] } {
  const mt = st.team?.meeting;
  const shown = mt ? previousAlbum(st, mt.comeback)?.shown : undefined;
  const talk = shown?.kind === 'pair' && shown.who.join() === TALK_PAIR.join() && allHere(st, TALK_PAIR)
    ? T.talk.map((l) => ({ who: l.who === 'manager' ? T.manager : nameOf(st, l.who), say: l.say })) : [];
  return {
    keep: (mt?.keep && keepLines[mt.keep]) || '',
    scene: shown ? fill(T.recall, { A: chipName(shown, shown.who.length) }) : '',
    talk,
  };
}

// ── 회의 목표 ─────────────────────────────────────────
export interface AimOption { kind: SceneKind | 'cost'; label: string; /** 고를 수 있는 사람(first · pair) */ who: string[] }
/** 지금 열린 회의에서 고를 수 있는 목표. */
export function aimOptions(st: GameState, R: Rules): AimOption[] {
  const mt = st.team?.meeting;
  if (!mt || mt.step === 'done') return [];
  const ids = st.members.map((m) => m.id);
  const out: AimOption[] = [];
  const last = lastFirstVerse(st, mt.comeback);
  const fresh = ids.filter((id) => id !== last);
  if (fresh.length) out.push({ kind: 'first', label: last ? T.options.first : T.options.firstPlain, who: fresh });
  if (ids.length >= 2) {
    out.push({ kind: 'pair', label: T.options.pair, who: ids });
    out.push({ kind: 'four', label: ids.length === 4 ? T.options.four : T.options.fourAll, who: [] });
  }
  const prev = st.activity?.records.at(-1);
  if (prev && !prev.debut && prev.production > productionCostAt(st, 'basic', R)) out.push({ kind: 'cost', label: T.options.cost, who: [] });
  return out;
}
// 명시적으로 고른 답만 기록한다. 목표를 열지 않거나 티저를 닫아 기본값이 들어간 경우는 제외.
export const albumDraft = (step: 'aim' | 'teaser', day: number) => 'album:draft:'+step+':'+day;
function chose(st: GameState, step: 'aim' | 'teaser', day: number) {
  const key = albumDraft(step, day);
  if (!st.processed.includes(key)) st.processed.push(key);
}
export function takeAlbumDraft(st: GameState, step: 'aim' | 'teaser', day: number) {
  const i = st.processed.indexOf(albumDraft(step, day));
  if (i < 0) return false;
  st.processed.splice(i, 1);
  return true;
}
/** 목표를 정함(null = 직접 정할게요). 타이틀 확정 전에만. */
export function setAim(st: GameState, pick: AimPick | null, R: Rules): boolean {
  const mt = st.team?.meeting;
  if (!mt || mt.step === 'done') return false;
  if (!pick) { delete mt.aim; chose(st, 'aim', mt.comeback); return true; }
  const opt = aimOptions(st, R).find((o) => o.kind === pick.kind);
  if (!opt || (pick.who ?? []).some((id) => !opt.who.includes(id))) return false;
  const aim: Aim | null = pick.kind === 'cost' ? { kind: 'cost', base: st.activity!.records.at(-1)!.production } : sceneOf(st, pick.kind, pick.who);
  if (!aim) return false;
  mt.aim = aim;
  chose(st, 'aim', mt.comeback);
  return true;
}
/** 아직 유효한 목표(떠난 멤버가 있으면 없음). */
export const validAim = (st: GameState, a: Aim | undefined): Aim | undefined =>
  a && (a.kind === 'cost' || allHere(st, a.who)) ? a : undefined;

// ── 영상 티저 ─────────────────────────────────────────
const teaserItem = (st: GameState, comeback: number): TeaserItem | undefined =>
  st.teasers?.[String(comeback)]?.items.find((x) => x.step === 'teaser');
/** 영상 티저에 실제로 나간 장면(안 나갔거나 담지 않았으면 null). */
export function publishedScene(st: GameState, comeback: number): Scene | null {
  const it = teaserItem(st, comeback);
  return (it?.published && it.scene) || null;
}
/** 첫 소절 · 둘 장면의 사람은 타이틀곡에 정한 두 자리에서 가져옴(후렴 직전이 혼자면 둘 장면은 없음). 곡 기록이 없으면 그대로. */
function fromTitle(st: GameState, comeback: number, s: Scene): Scene | null {
  const sp = s.kind === 'four' ? null : plannedSpots(st, comeback, 't1');
  return sp ? sceneOf(st, s.kind, s.kind === 'first' ? [sp.first] : sp.pre) : s;
}
/** 지금 담길 장면: 직접 고른 것, 안 골랐으면 회의 목표(장면인 것만). 떠난 멤버가 있으면 담지 않음. */
export function teaserScene(st: GameState, comeback: number): Scene | null {
  const it = teaserItem(st, comeback);
  if (!it) return null;
  if (it.published) return it.scene ?? null;
  const s = it.scene !== undefined ? it.scene : planFor(st, comeback)?.aim;
  return s && s.kind !== 'cost' && allHere(st, s.who) ? fromTitle(st, comeback, s) : null;
}
/** 티저에서 고를 수 있는 것. 타이틀곡 기록이 있으면 첫 소절 · 둘은 거기 정한 사람 그대로(who 빈 배열 = 다시 안 고름). */
export function teaserOptions(st: GameState, comeback: number): AimOption[] {
  const ids = st.members.map((m) => m.id);
  const out: AimOption[] = [];
  const sp = plannedSpots(st, comeback, 't1');
  const named = (label: string, who: string[]) => label + '　' + who.map((id) => nameOf(st, id)).join('\u00a0→\u00a0');
  if (ids.length) out.push(sp ? { kind: 'first', label: named(T.teaser.first, [sp.first]), who: [] } : { kind: 'first', label: T.teaser.first, who: ids });
  if (ids.length >= 2) {
    if (!sp) out.push({ kind: 'pair', label: T.teaser.pair, who: ids });
    else if (sp.pre.length === 2) out.push({ kind: 'pair', label: named(T.teaser.pair, sp.pre), who: [] });
    out.push({ kind: 'four', label: ids.length === 4 ? T.teaser.four : T.teaser.fourAll, who: [] });
  }
  return out;
}
/** 티저에 담을 장면(null = 담지 않기). 나간 뒤에는 못 바꿈. 사람을 지정하면 타이틀곡의 두 자리도 그 사람으로 바꿈. */
export function setTeaserScene(st: GameState, comeback: number, pick: AimPick | null): boolean {
  const it = teaserItem(st, comeback);
  if (!it || it.published) return false;
  if (!pick) { it.scene = null; chose(st, 'teaser', comeback); return true; }
  if (pick.kind === 'cost') return false;
  const sp = pick.kind === 'four' ? null : plannedSpots(st, comeback, 't1');
  const scene = sceneOf(st, pick.kind, pick.who ?? (sp ? (pick.kind === 'first' ? [sp.first] : sp.pre) : undefined));
  if (scene && sp) {
    const next = scene.kind === 'first' ? { ...sp, first: scene.who[0]! } : { ...sp, pre: [...scene.who] };
    if ((next.first !== sp.first || next.pre.join() !== sp.pre.join()) && setTrackSpots(st, comeback, 't1', next)) return false;
  }
  if (scene) { it.scene = scene; chose(st, 'teaser', comeback); }
  return !!scene;
}
/** 고르기를 열었다가 그냥 닫아도 확인한 것으로(지금 값을 그대로 적음). */
export function confirmTeaserScene(st: GameState, comeback: number): void {
  const it = teaserItem(st, comeback);
  if (it && !it.published && it.scene === undefined) it.scene = teaserScene(st, comeback);
}
/** 밤 HOME에 「티저에 담을 장면」 줄을 보일 컴백(없으면 null). */
export function teaserAsk(st: GameState): number | null {
  const c = st.activity?.phase === 'prep' ? st.activity.comeback : null;
  if (c === null || c === undefined || st.phase !== 'night' || !planFor(st, c)) return null;
  const it = teaserItem(st, c);
  const left = it ? it.day - st.day : 0;
  return it && !it.published && it.scene === undefined && left >= 1 && left <= ASK_DAYS ? c : null;
}
/**
 * 영상 티저가 나가는 순간(feed.publishTeasers, markPublished 뒤 한 번): 담긴 장면을 항목에 고정하고,
 * 발매일에 나가면 이미 올라간 앨범 기록에도 적음. 공식 글에 붙일 짧은 말을 돌려줌(없으면 빈 글).
 */
export function lockTeaserScene(st: GameState, comeback: number): string {
  const it = teaserItem(st, comeback);
  if (!it) return '';
  const s = it.scene !== undefined ? it.scene : planFor(st, comeback)?.aim;
  if (!s || s.kind === 'cost' || !allHere(st, s.who)) {
    if (it.scene) it.scene = null;
    return '';
  }
  const all = st.members.map((m) => m.id);
  const scene: Scene | null = s.kind === 'four' ? { kind: 'four', who: all, names: all.map((id) => nameOf(st, id)) }
    : fromTitle(st, comeback, structuredClone(s));
  // 없는 구간은 담지 않음(회의에서 둘을 골랐지만 후렴 직전이 혼자로 바뀐 경우)
  if (it.scene !== undefined || scene) it.scene = scene;
  if (!scene) return '';
  const entry = st.albumShelf?.find((e) => e.day === comeback && e.kind !== 'member');
  if (entry) entry.shown = structuredClone(scene);
  return shortName(scene);
}

// ── 결산 ──────────────────────────────────────────────
const same = (a: Scene, b: Scene) => a.kind === b.kind && (a.kind === 'four' || a.who.join() === b.who.join());
/** 결산 한 줄. 목표도 공개 장면도 없으면 빈 글. 성적과 잇지 않음. */
export function settleLine(st: GameState, comeback: number, production: number): string {
  const aim = planFor(st, comeback)?.aim;
  const shown = publishedScene(st, comeback);
  const S = T.settle;
  const only = () => (shown ? fill(S.only, { A: shortName(shown) }) : '');
  if (!aim) return only();
  if (aim.kind === 'cost') {
    const cost = !production ? '' : production < aim.base ? fill(S.costDown, { 결과: won(aim.base - production) }) : S.costSame;
    return [cost, only()].filter(Boolean).join(' ');
  }
  const goal = shortName(aim, st.members.length);
  if (!shown) return fill(teaserItem(st, comeback)?.published ? S.left : S.noTeaser, { A: goal });
  if (!same(aim, shown)) return fill(S.other, { A: goal, B: shortName(shown) });
  if (shown.kind === 'four') return shown.who.length === 4 ? S.four : S.fourAll;
  return fill(S[shown.kind], { A: shown.names[0]!, B: shown.names[1] ?? '' });
}

// ── 요즘 자주 보이는 모습 ─────────────────────────────
export interface Look { kind: SceneKind; label: string; albums: AlbumEntry[] }
/** 최근 팀 앨범 세 장에 두 번 이상 공개된 장면 종류(최대 두 줄, 계산만). first는 사람이 모두 다를 때만. */
export function recentLooks(st: GameState): Look[] {
  const recent = teamAlbums(st).slice(-RECENT);
  const rows = (['first', 'four', 'pair'] as const).flatMap((kind) => {
    const albums = recent.filter((e) => e.shown?.kind === kind);
    if (albums.length < 2) return [];
    if (kind === 'first' && new Set(albums.map((e) => e.shown!.who[0])).size !== albums.length) return [];
    const label = kind !== 'four' ? T.looks[kind] : albums.at(-1)!.shown!.who.length === 4 ? T.looks.four : T.looks.fourAll;
    return [{ kind, label, albums }];
  });
  // 정렬: 횟수, 최근 공개일, 종류 id(위 배열이 id 순)
  return rows.sort((a, b) => b.albums.length - a.albums.length || b.albums.at(-1)!.day - a.albums.at(-1)!.day).slice(0, 2);
}
