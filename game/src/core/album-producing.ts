// 앨범 프로듀싱(08, 08-spec/systems/backlog-engine.md). 화면 · 브라우저 API 없음. 지금 흐름에는 적용하지 않는 판정 · 계산만.
// 포지션(리더 · 센터 · 파트 등급)은 team.roles에 있고(센터 회의 pickCenter가 바꿈) 여기서 다시 저장하지 않는다.
// 여기에는 곡(트랙)마다 달라질 수 있는 「파트 몫」만 둔다. 파트 몫의 처음 값은 pickCenter가 정한 파트 등급(메인 · 리드 · 서브)에
// team.parts.weight를 곱해 만들고(무대 판정 stageCore와 같은 가중), 만든 당시의 포지션을 snapshot으로 함께 보존한다.
import type { Rules } from './config';
import type { GameState } from './model';
import type { PartRank } from './profile';
import { centerId, leaderId, partsOf, planFor, PART_AXES, TEAM, type PartAxis, type TitleId } from './team';

export interface ProducingRules { partTotal: number; minShare: number; centerMinShare: number; bSideCount: number; centerStageBonus: number }
/** 곡 하나의 파트 배분. 곡마다 센터 · 몫이 따로라 곡별로 늘릴 수 있다. */
export interface AlbumTrack {
  id: string; kind: 'title' | 'b';
  /** 이 곡의 센터(만들 당시). 포지션이 아니라 곡 기록 */
  center: string | null;
  /** 멤버 id → 파트 몫(%). 합 = partTotal */
  parts: Record<string, number>;
  /** #379 손으로 정한 첫 소절 · 후렴 직전(선택 칸, album-spots.ts). 없으면 계산한 기본값 */
  spots?: { first: string; pre: string[] };
}
/** 만든 당시의 포지션(team.roles를 읽은 사본). 나중에 센터 · 파트 등급이 바뀌어도 그대로 */
export interface PositionSnapshot { day: number; leader: string | null; center: string | null; ranks: Record<PartAxis, Record<string, PartRank>> }
export interface AlbumProduction {
  comeback: number;
  cycle: number;
  tracks: AlbumTrack[];
  snapshot: PositionSnapshot;
  locked: boolean;
  /** #379 두 자리를 정한 뒤의 짧은 대화를 이미 봤는지(선택 칸) */
  talked?: boolean;
  /** #381 녹음 · 안무에서 채택한 버전(선택 칸 — 없으면 고른 적 없음) */
  takes?: Partial<Record<import('./album-take').TakeKind, import('./album-take').Take>>;
}
/** 읽기용 묶음: 저장된 것 + 지금 회의 결과에서 읽은 타이틀 */
export interface ProductionView extends AlbumProduction { center: string | null; title: TitleId | null; parts: Record<string, number> }

export const ensureProducing = (s: GameState): Record<string, AlbumProduction> => (s.producing ??= {});
const PR = (R: Rules) => R.producing;

/** 지금 포지션을 사본으로(저장하지 않음). */
export function positionSnapshot(s: GameState): PositionSnapshot {
  return { day: s.day, leader: leaderId(s), center: centerId(s), ranks: structuredClone(partsOf(s)) };
}

/** 파트 몫 검사. 오류 코드만 돌려줌(글 없음): 'members' · 'sum' · 'min:<id>' · 'center'. center는 그 곡의 센터(기본 지금 센터). */
export function checkProduction(s: GameState, parts: Record<string, number>, R: Rules, center: string | null = centerId(s)): string[] {
  const P = PR(R);
  const errs: string[] = [];
  const ids = s.members.map((m) => m.id);
  if (Object.keys(parts).length !== ids.length || ids.some((id) => typeof parts[id] !== 'number' || !Number.isFinite(parts[id]))) return ['members'];
  if (ids.reduce((a, id) => a + parts[id]!, 0) !== P.partTotal) errs.push('sum');
  for (const id of ids) if (parts[id]! < P.minShare) errs.push('min:' + id);
  if (center && parts[center] != null && parts[center]! < P.centerMinShare) errs.push('center');
  return errs;
}

/** 합 partTotal · 최소 몫 · 센터 최소 몫을 맞춰 정수로 정리(큰 몫에서 덜어 냄). */
function settle(s: GameState, raw: Record<string, number>, c: string | null, R: Rules): Record<string, number> {
  const P = PR(R);
  const ids = s.members.map((m) => m.id);
  const floor = (id: string) => (id === c ? Math.max(P.centerMinShare, P.minShare) : P.minShare);
  const sum = ids.reduce((a, id) => a + (raw[id] ?? 0), 0) || 1;
  const out: Record<string, number> = {};
  for (const id of ids) out[id] = Math.floor(((raw[id] ?? 0) / sum) * P.partTotal);
  let rest = P.partTotal - ids.reduce((a, id) => a + out[id]!, 0);
  for (const id of [...ids].sort((a, b) => (raw[b] ?? 0) - (raw[a] ?? 0))) { if (rest <= 0) break; out[id]!++; rest--; }
  for (const id of ids) {
    while (out[id]! < floor(id)) {
      const donor = ids.filter((d) => d !== id && out[d]! > floor(d)).sort((a, b) => out[b]! - out[a]!)[0];
      if (!donor) break;
      out[donor]!--; out[id]!++;
    }
  }
  return out;
}

/** 파트 등급(pickCenter가 정한 team.roles) → 처음 파트 몫. 축마다 team.parts.weight를 더함. 저장하지 않음. 새로 고르게 하지 않음. */
export function defaultParts(s: GameState, R: Rules, snap: PositionSnapshot = positionSnapshot(s)): Record<string, number> {
  const W = TEAM(R).parts.weight;
  const raw: Record<string, number> = {};
  for (const m of s.members) raw[m.id] = PART_AXES.reduce((a, ax) => a + W[snap.ranks[ax]?.[m.id] ?? '서브'], 0);
  return settle(s, raw, snap.center, R);
}

/** 포지션 사본에서 곡 목록을 만든다(타이틀 1 + B면 bSideCount). 곡마다 같은 처음 값 — 곡별로 따로 바꿀 수 있음. */
export function defaultTracks(s: GameState, R: Rules, snap: PositionSnapshot = positionSnapshot(s)): AlbumTrack[] {
  const parts = defaultParts(s, R, snap);
  const tracks: AlbumTrack[] = [{ id: 't1', kind: 'title', center: snap.center, parts: { ...parts } }];
  for (let i = 1; i <= PR(R).bSideCount; i++) tracks.push({ id: 'b' + i, kind: 'b', center: snap.center, parts: { ...parts } });
  return tracks;
}

/** 앨범 전체 파트 몫(곡 평균, 소수). 곡이 없으면 빈 객체. */
export function albumParts(tracks: AlbumTrack[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!tracks.length) return out;
  for (const t of tracks) for (const [id, x] of Object.entries(t.parts)) out[id] = (out[id] ?? 0) + x / tracks.length;
  return out;
}

/** 이 컴백의 프로듀싱 기록을 만든다(이미 있으면 그대로). 콘셉트를 정한 컴백만. 만든 당시 포지션을 snapshot으로 보존. */
export function startProduction(s: GameState, comeback: number, R: Rules): AlbumProduction | null {
  const key = String(comeback);
  const have = s.producing?.[key];
  if (have) return have;
  const plan = planFor(s, comeback);
  if (!plan || !s.members.length) return null;
  const rec = s.activity?.records.find((r) => r.comeback === comeback);
  const cycle = s.activity?.comeback === comeback ? s.activity.cycle : rec?.cycle ?? 0;
  const snapshot = positionSnapshot(s);
  const p: AlbumProduction = { comeback, cycle, tracks: defaultTracks(s, R, snapshot), snapshot, locked: false };
  ensureProducing(s)[key] = p;
  return p;
}

/**
 * 센터 회의(pickCenter)가 끝난 뒤 파트 등급이 바뀌었으면 프로듀싱을 현재 포지션에서 다시 만든다(잠기기 전, 손으로 바꾼 몫은 버리고 두 자리는 남김).
 * 오류 코드 또는 null. 'none'(기록 없음) · 'locked'.
 */
export function resyncFromRoles(s: GameState, comeback: number, R: Rules): string | null {
  const p = s.producing?.[String(comeback)];
  if (!p) return 'none';
  if (p.locked) return 'locked';
  p.snapshot = positionSnapshot(s);
  // 손으로 정한 두 자리는 남김(떠난 사람만 album-spots가 기본값으로 돌림)
  const spots = new Map(p.tracks.map((t) => [t.id, t.spots]));
  p.tracks = defaultTracks(s, R, p.snapshot).map((t) => { const x = spots.get(t.id); return x ? { ...t, spots: x } : t; });
  return null;
}

/** 파트 몫 바꾸기. trackId를 주면 그 곡만, 없으면 모든 곡. 오류 코드(첫 번째) 또는 null. 잠기면 'locked'. 곡 이름이 없으면 'track'. */
export function setPartShares(s: GameState, comeback: number, parts: Record<string, number>, R: Rules, trackId?: string): string | null {
  const p = s.producing?.[String(comeback)];
  if (!p) return 'none';
  if (p.locked) return 'locked';
  const targets = trackId ? p.tracks.filter((t) => t.id === trackId) : p.tracks;
  if (!targets.length) return 'track';
  for (const t of targets) { const errs = checkProduction(s, parts, R, t.center); if (errs.length) return errs[0]!; }
  for (const t of targets) t.parts = { ...parts };
  return null;
}

/** 발매(컴백 날 이후)된 기록을 잠근다. 몇 개 잠갔는지. */
export function lockReleased(s: GameState): number {
  let n = 0;
  for (const p of Object.values(s.producing ?? {})) if (!p.locked && p.comeback <= s.day) { p.locked = true; n++; }
  return n;
}

export function productionView(s: GameState, comeback: number): ProductionView | null {
  const p = s.producing?.[String(comeback)];
  if (!p) return null;
  return { ...p, center: p.snapshot.center, title: planFor(s, comeback)?.title ?? null, parts: albumParts(p.tracks) };
}

/** 파트 쏠림 정도 0~1: 균등 분배와의 차이(0 = 모두 같은 몫, 1 = 한 명이 전부). */
export function partSkew(parts: Record<string, number>): number {
  const v = Object.values(parts);
  const n = v.length;
  if (n < 2) return 0;
  const tot = v.reduce((a, b) => a + b, 0);
  if (tot <= 0) return 0;
  const even = tot / n;
  const dev = v.reduce((a, x) => a + Math.abs(x - even), 0) / 2;
  return Math.min(1, dev / (tot - even));
}

/** 곡 하나의 멤버별 무대 몫(합 partTotal, 소수): 파트 몫 + 그 곡 센터 가산을 다시 100으로 맞춤. */
export function trackStageShares(t: AlbumTrack, R: Rules): Record<string, number> {
  const raw: Record<string, number> = {};
  for (const [id, x] of Object.entries(t.parts)) raw[id] = x + (id === t.center ? PR(R).centerStageBonus : 0);
  const sum = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const out: Record<string, number> = {};
  for (const [id, x] of Object.entries(raw)) out[id] = (x / sum) * PR(R).partTotal;
  return out;
}

/** 멤버별 무대 몫(곡 평균, 합 partTotal, 소수). trackId를 주면 그 곡만. 질투 · 기대 사건 · 콘서트 세트리스트가 읽을 값. */
export function stageShares(s: GameState, comeback: number, R: Rules, trackId?: string): Record<string, number> {
  const p = s.producing?.[String(comeback)];
  if (!p) return {};
  const ts = trackId ? p.tracks.filter((t) => t.id === trackId) : p.tracks;
  const out: Record<string, number> = {};
  for (const t of ts) for (const [id, x] of Object.entries(trackStageShares(t, R))) out[id] = (out[id] ?? 0) + x / ts.length;
  return out;
}
