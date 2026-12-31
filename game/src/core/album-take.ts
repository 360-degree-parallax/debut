// #381 P3 「녹음실과 안무실에서 결정하는 한 가지」. 컴백 준비의 녹음 · 안무를 끝낸 날 밤에 채택할 버전 하나를 고른다. 글은 data/album-take.json(초안).
// 시간 · 성장 · 체력 · 돈 · 난수는 건드리지 않는다. 저장하는 것은 선택 칸뿐: AlbumProduction.takes(채택본), 발매 때 AlbumEntry.takes.
// 끝낸 업무에서만 열리므로 취소된 녹음은 남지 않는다. 앨범마다 녹음 한 번 · 안무 한 번, 한 주에 하나.
import json from '../../data/album-take.json';
import { absentToday } from './absence';
import { prepTaskOn } from './activity';
import type { AlbumProduction } from './album-producing';
import type { Scene } from './album-aim';
import { trackSpots } from './album-spots';
import type { Rules } from './config';
import type { GameState } from './model';
import { note } from './story-mark';
import { planFor } from './team';
import { render } from '../text/josa';

export type TakeKind = 'rec' | 'dance';
/** 채택본 하나. who = 구간에 실제로 참여한 사람(순서대로), names = 그때 이름. both · keep은 버전을 정하지 않음 */
export interface Take { pick: string; key: string; title: string | null; day: number; who: string[]; names: string[]; /** 장면을 끝까지 읽음 */ read?: true }
interface Option { label: string; reply: string[] }
interface SceneText { lines: string[]; options: Record<string, Option> }
export const TAKE_TEXT = json as unknown as { ui: Record<'rec' | 'dance' | 'recPlace' | 'dancePlace' | 'undecided' | 'used', string>; rec: Record<string, SceneText>; dance: Record<string, SceneText>; memo: Record<string, string> };
export const TAKE_TASK: Record<TakeKind, string> = { rec: 'act_prep_record', dance: 'act_prep_dance' };
const KINDS: TakeKind[] = ['rec', 'dance'], TITLE = 't1';
const week = (day: number) => Math.floor(day / 7);
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';
const fill = (t: string, names: readonly string[]) => render(t, { A: names[0] ?? '', B: names[1] ?? '' }) ?? t;

function albumNow(s: GameState): { p: AlbumProduction; cb: number } | null {
  const cb = s.activity?.phase === 'prep' ? s.activity.comeback : null, p = cb == null ? undefined : s.producing?.[String(cb)];
  // 데뷔 앨범에는 따로 쓴 녹음 이야기가 있어 그 뒤 컴백부터
  return p && !p.locked && s.company.debutDay != null && s.day > s.company.debutDay && s.day < cb! ? { p, cb: cb! } : null;
}
/** 이 앨범의 채택본. 그사이 타이틀이 바뀌었으면 옛 곡의 것이라 읽지 않는다 */
export function takeOf(s: GameState, comeback: number, kind: TakeKind): Take | undefined {
  const t = s.producing?.[String(comeback)]?.takes?.[kind];
  return t && t.title === (planFor(s, comeback)?.title ?? null) ? t : undefined;
}
const did = (s: GameState, kind: TakeKind) => s.processed.some((id) => id.startsWith(`d${s.day}:${TAKE_TASK[kind]}.`));

/** 어느 장면이고 누구 이야기인가. 참여하지 못한 사람이 있으면 없음 */
function cast(s: GameState, p: AlbumProduction, cb: number, kind: TakeKind): { key: string; who: string[] } | null {
  const sp = trackSpots(s, cb, TITLE), center = p.tracks.find((t) => t.id === TITLE)?.center;
  if (!sp || s.members.some((m) => absentToday(s, m.id))) return null;
  if (kind === 'rec') { const own = sp.pre.join('-'); return { key: sp.pre.length === 1 ? 'solo' : TAKE_TEXT.rec[own] ? own : 'pair', who: [...sp.pre] }; }
  const last = sp.pre.at(-1)!;
  return { key: center === 'T01' && s.members.length === 4 && s.members.some((m) => m.id === 'T03') ? 'T01-T03' : 'any', who: center && center !== last ? [last, center] : [] };
}
/** 오늘 밤 새로 열 것. 회의에서 넷의 동선을 목표로 골랐으면 같은 주에는 안무가 먼저다 */
function due(s: GameState, R: Rules): { kind: TakeKind; key: string; who: string[]; p: AlbumProduction; cb: number } | null {
  const a = albumNow(s);
  if (!a || s.phase !== 'night') return null;
  const first: TakeKind = planFor(s, a.cb)?.aim?.kind === 'four' ? 'dance' : 'rec';
  for (const kind of KINDS) {
    const other: TakeKind = kind === 'rec' ? 'dance' : 'rec', was = takeOf(s, a.cb, other);
    if (!did(s, kind) || takeOf(s, a.cb, kind) || (was && week(was.day) === week(s.day))) continue;
    if (kind !== first && !was && [...Array(6 - (s.day % 7)).keys()].some((i) => prepTaskOn(s, R, s.day + 1 + i) === TAKE_TASK[other])) continue;
    const c = cast(s, a.p, a.cb, kind);
    if (c) return { kind, ...c, ...a };
  }
  return null;
}
export interface TakeView { kind: TakeKind; key: string; place: string; who: string[]; lines: string[]; choices: { id: string; label: string }[]; picked?: { label: string; reply: string[] } }
/** 지금 열 장면 또는 고른 뒤 아직 닫지 않은 장면. 목록을 읽는 것만으로 저장을 바꾸지 않는다 */
export function takeView(s: GameState, R: Rules): TakeView | null {
  const a = albumNow(s);
  if (!a || s.phase !== 'night') return null;
  const open = KINDS.find((k) => { const t = takeOf(s, a.cb, k); return t && !t.read && t.day === s.day; }), t = open && takeOf(s, a.cb, open);
  const d = t ? { kind: open!, key: t.key, who: t.who } : due(s, R);
  if (!d) return null;
  const x = TAKE_TEXT[d.kind][d.key]!, names = d.who.map((id) => nameOf(s, id)), o = t && x.options[t.pick];
  return {
    kind: d.kind, key: d.key, who: d.who, place: TAKE_TEXT.ui[d.kind === 'rec' ? 'recPlace' : 'dancePlace'], lines: x.lines.map((l) => fill(l, names)),
    // 앞사람이 바뀌지 않는 곡에는 바뀌는 순간이 없다
    choices: Object.entries(x.options).filter(([id]) => id !== 'cross' || d.who.length === 2).map(([id, y]) => ({ id, label: fill(y.label, names) })),
    ...(o ? { picked: { label: fill(o.label, names), reply: o.reply.map((l) => fill(l, names)) } } : {}),
  };
}
export function pickTake(s: GameState, R: Rules, pick: string): boolean {
  const v = takeView(s, R), d = due(s, R);
  if (!v || v.picked || !d || !v.choices.some((c) => c.id === pick)) return false;
  (d.p.takes ??= {})[d.kind] = { pick, key: d.key, title: planFor(s, d.cb)?.title ?? null, day: s.day, who: [...d.who], names: d.who.map((id) => nameOf(s, id)) };
  note(s, R, `RECORD/${d.kind}-${d.key}`, pick);
  return true;
}
export function endTake(s: GameState): boolean {
  const a = albumNow(s), t = a && KINDS.map((k) => takeOf(s, a.cb, k)).find((x) => x && !x.read && x.day === s.day);
  if (t) t.read = true;
  return !!t;
}

/** 채택본 한 줄. 버전을 정하지 않았으면 그렇게 적는다 */
export const takeLine = (t: Take): string => (t.pick === 'both' ? TAKE_TEXT.ui.undecided : fill(TAKE_TEXT.memo[t.pick] ?? '', t.names));
/** 영상 티저에 실제로 나갔는가. 녹음은 같은 두 사람의 소절, 안무는 모두의 동선이 나갔을 때만 */
export const takeUsed = (kind: TakeKind, t: Take, shown: Scene | null | undefined): boolean =>
  !!shown && (kind === 'rec' ? t.pick !== 'both' && shown.kind === 'pair' && shown.who.join() === t.who.join() : t.pick === 'four' && shown.kind === 'four');
export const takeRows = (takes: Partial<Record<TakeKind, Take>> | undefined, shown: Scene | null | undefined) =>
  KINDS.flatMap((kind) => { const t = takes?.[kind]; return t ? [{ kind, label: TAKE_TEXT.ui[kind], text: takeLine(t), used: takeUsed(kind, t, shown) }] : []; });
export const takesOf = (s: GameState, comeback: number): Partial<Record<TakeKind, Take>> | undefined => {
  const out = Object.fromEntries(KINDS.flatMap((k) => { const t = takeOf(s, comeback, k); return t ? [[k, structuredClone(t)]] : []; }));
  return Object.keys(out).length ? out : undefined;
};
