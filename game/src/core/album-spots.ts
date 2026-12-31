// #379 P2 「곡별 첫 소절과 후렴 직전」. 화면 · 브라우저 API 없음. 글은 data/album-spots.json.
// 저장하는 것은 선택 칸뿐: AlbumTrack.spots(손으로 정한 두 자리), AlbumProduction.talked(짧은 대화를 봤는지), 발매 때 AlbumEntryTrack.spots.
// 파트 몫(%) · 성적 숫자 · 의욕 · 잔고 · 난수는 읽기만 한다. 기본값은 저장하지 않고 계산한다.
import textJson from '../../data/album-spots.json';
import type { AlbumProduction, AlbumTrack } from './album-producing';
import type { GameState } from './model';
import type { PartRank } from './profile';
import { planFor } from './team';
import { render } from '../text/josa';

export const SPOTS_TEXT = textJson;
const T = textJson;
/** 짧은 대화가 나오는 두 사람(첫 소절 · 먼저 부름, 이어받음) */
const LEAD = 'T20', NEXT = 'T02';
const RANK: Record<PartRank, number> = { 메인: 2, 리드: 1, 서브: 0 };

/** 첫 소절 한 사람, 후렴 직전 한 사람(마침) 또는 순서대로 두 사람 */
export interface Spots { first: string; pre: string[] }

const has = (s: GameState, id: string) => s.members.some((m) => m.id === id);
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? '';
const fill = (t: string, v: Record<string, string>) => render(t, v) ?? '';
function find(s: GameState, comeback: number, trackId: string): { p: AlbumProduction; t: AlbumTrack } | null {
  const p = s.producing?.[String(comeback)];
  const t = p?.tracks.find((x) => x.id === trackId);
  return p && t ? { p, t } : null;
}
const teaserItem = (s: GameState, comeback: number) => s.teasers?.[String(comeback)]?.items.find((x) => x.step === 'teaser');
/** 회의에서 고른 첫 소절 · 둘 이어 부르기(타이틀곡에만). 떠난 사람이 있으면 없음. */
export function spotsAim(s: GameState, comeback: number, trackId: string): { kind: 'first' | 'pair'; who: string[]; names: string[] } | null {
  const a = find(s, comeback, trackId)?.t.kind === 'title' ? planFor(s, comeback)?.aim : undefined;
  return a && (a.kind === 'first' || a.kind === 'pair') && a.who.every((id) => has(s, id)) ? { kind: a.kind, who: a.who, names: a.names } : null;
}

/** 계산한 기본값: 보컬 파트 등급 → 그 곡의 몫 → 멤버 순서. 타이틀은 회의 목표가 앞섬. */
export function defaultSpots(s: GameState, comeback: number, trackId: string): Spots | null {
  const x = find(s, comeback, trackId);
  if (!x || !s.members.length) return null;
  const rank = (id: string) => RANK[x.p.snapshot.ranks.vocal[id] ?? '서브'];
  const order = s.members.map((m) => m.id).sort((a, b) => rank(b) - rank(a) || (x.t.parts[b] ?? 0) - (x.t.parts[a] ?? 0));
  const aim = spotsAim(s, comeback, trackId);
  const first = aim?.kind === 'first' ? aim.who[0]! : order[0]!;
  return { first, pre: aim?.kind === 'pair' ? [...aim.who] : [order.find((id) => id !== first) ?? first] };
}

/** 앞으로 부를 두 자리: 손으로 정한 것 → (타이틀) 티저에 직접 고른 사람 → 기본값. 떠난 사람만 기본값으로. */
export function plannedSpots(s: GameState, comeback: number, trackId: string): Spots | null {
  const sp = chosenSpots(s, comeback, trackId), rec = sp && recordedPre(s, comeback, trackId);
  return rec ? { first: sp.first, pre: rec } : sp;
}
/** 녹음을 마친 후렴 직전(타이틀곡만, #381). 부른 사람이 그대로라 더는 바뀌지 않는다 */
export function recordedPre(s: GameState, comeback: number, trackId: string): string[] | null {
  const x = find(s, comeback, trackId), t = x?.t.kind === 'title' ? x.p.takes?.rec : undefined;
  return t && t.title === (planFor(s, comeback)?.title ?? null) && t.who.every((id) => has(s, id)) ? [...t.who] : null;
}
function chosenSpots(s: GameState, comeback: number, trackId: string): Spots | null {
  const d = defaultSpots(s, comeback, trackId);
  if (!d) return null;
  const { t } = find(s, comeback, trackId)!;
  if (t.spots) {
    const pre = t.spots.pre.filter((id) => has(s, id));
    return { first: has(s, t.spots.first) ? t.spots.first : d.first, pre: pre.length ? pre : d.pre };
  }
  const it = t.kind === 'title' ? teaserItem(s, comeback) : undefined;
  return overlay(s, d, it?.scene);
}
function overlay(s: GameState, sp: Spots, scene: { kind: string; who: string[] } | null | undefined): Spots {
  if (!scene || !scene.who.every((id) => has(s, id))) return sp;
  if (scene.kind === 'first') return { ...sp, first: scene.who[0]! };
  return scene.kind === 'pair' ? { ...sp, pre: [...scene.who] } : sp;
}

/** 영상 티저로 이미 나가 못 바꾸는 자리(타이틀곡만). */
export function shownSpot(s: GameState, comeback: number, trackId: string): 'first' | 'pre' | null {
  const it = find(s, comeback, trackId)?.t.kind === 'title' ? teaserItem(s, comeback) : undefined;
  const kind = it?.published ? it.scene?.kind : undefined;
  return kind === 'first' ? 'first' : kind === 'pair' ? 'pre' : null;
}

/** 지금 유효한 두 자리(#381 녹음실 등이 읽음). 곡 기록이 없으면 null. 영상 티저로 나간 자리는 나간 그대로. */
export function trackSpots(s: GameState, comeback: number, trackId: string): Spots | null {
  const sp = plannedSpots(s, comeback, trackId);
  if (!sp || !shownSpot(s, comeback, trackId)) return sp;
  return overlay(s, sp, teaserItem(s, comeback)!.scene);
}

export const spotsLocked = (s: GameState, comeback: number): boolean => !!s.producing?.[String(comeback)]?.locked || s.day >= comeback;

/**
 * 두 자리를 저장. 오류 코드 또는 null: 'none' · 'locked' · 'track' · 'members' · 'same' · 'shown'(이미 나간 자리를 바꾸려 함) · 'recorded'(녹음을 마친 자리를 바꾸려 함).
 * 타이틀곡이면 아직 안 나간 영상 티저의 첫 소절 · 둘 장면을 여기 정한 사람으로 맞춤(혼자면 둘 장면은 담지 않기).
 */
export function setTrackSpots(s: GameState, comeback: number, trackId: string, spots: Spots): string | null {
  if (!s.producing?.[String(comeback)]) return 'none';
  if (spotsLocked(s, comeback)) return 'locked';
  const x = find(s, comeback, trackId);
  if (!x) return 'track';
  const { first, pre } = spots;
  if (pre.length < 1 || pre.length > 2 || ![first, ...pre].every((id) => has(s, id))) return 'members';
  if (new Set(pre).size !== pre.length) return 'same';
  const shown = shownSpot(s, comeback, trackId), now = trackSpots(s, comeback, trackId)!;
  if (shown === 'first' && first !== now.first || shown === 'pre' && pre.join() !== now.pre.join()) return 'shown';
  if (recordedPre(s, comeback, trackId) && pre.join() !== now.pre.join()) return 'recorded';
  x.t.spots = { first, pre: [...pre] };
  const it = x.t.kind === 'title' ? teaserItem(s, comeback) : undefined;
  if (it && !it.published && (it.scene?.kind === 'first' || it.scene?.kind === 'pair')) {
    const who = it.scene.kind === 'first' ? [first] : pre.length === 2 ? [...pre] : null;
    it.scene = who && { kind: it.scene.kind, who, names: who.map((id) => nameOf(s, id)) };
  }
  return null;
}

/** 회의 목표와 다르게 정할 때 적용 버튼 위에 보이는 한 줄(막지 않음). */
export function spotsWarning(s: GameState, comeback: number, trackId: string, spots: Spots): string {
  const a = spotsAim(s, comeback, trackId);
  if (!a) return '';
  if (a.kind === 'first') return spots.first === a.who[0] ? '' : fill(T.warnFirst, { A: a.names[0]! });
  return spots.pre.join() === a.who.join() ? '' : fill(T.warnPair, { A: a.names[0]!, B: a.names[1]! });
}

/** 타이틀곡에 적용한 뒤 한 번만 나오는 짧은 대화. 해당 조합이 아니면 빈 배열(다음에 그 조합이 되면 나옴). */
export function takeSpotsTalk(s: GameState, comeback: number): { who: string; say: string }[] {
  const p = s.producing?.[String(comeback)];
  const sp = trackSpots(s, comeback, 't1');
  if (!p || !sp || p.talked || sp.first !== LEAD) return [];
  const lines = sp.pre.join() === [LEAD, NEXT].join() ? T.talk : sp.pre.join() === LEAD ? T.solo : null;
  if (!lines) return [];
  p.talked = true;
  return lines.map((l) => ({ who: l.who === 'manager' ? T.manager : l.who && nameOf(s, l.who), say: l.say }));
}
