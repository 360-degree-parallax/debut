// 앨범 프로듀싱(08, 09-handoff/engine-backlog-20261216.md). 화면 · 브라우저 API 없음. 지금 흐름에는 적용하지 않는 판정 · 계산만.
// 센터 · 타이틀 · 파트 등급은 이미 있는 team.roles · ConceptPlan에서 읽는다(다시 저장하지 않음). 여기엔 새로 생기는 것(트랙 · 파트 몫 · 잠금)만 둔다.
import type { Rules } from './config';
import type { GameState } from './model';
import { centerId, partsOf, planFor, PART_AXES, type TitleId } from './team';

export interface ProducingRules { partTotal: number; minShare: number; centerMinShare: number; bSideCount: number; centerStageBonus: number }
export interface AlbumTrack { id: string; kind: 'title' | 'b' }
export interface AlbumProduction {
  comeback: number;
  cycle: number;
  tracks: AlbumTrack[];
  /** 멤버 id → 파트 몫(%). 합 = partTotal */
  parts: Record<string, number>;
  locked: boolean;
}
/** 읽기용 묶음: 저장된 것 + 지금 회의 결과에서 읽은 센터 · 타이틀 */
export interface ProductionView extends AlbumProduction { center: string | null; title: TitleId | null }

export const ensureProducing = (s: GameState): Record<string, AlbumProduction> => (s.producing ??= {});
const PR = (R: Rules) => R.producing;

/** 파트 몫 검사. 오류 코드만 돌려줌(글 없음): 'members' · 'sum' · 'min:<id>' · 'center'. */
export function checkProduction(s: GameState, parts: Record<string, number>, R: Rules): string[] {
  const P = PR(R);
  const errs: string[] = [];
  const ids = s.members.map((m) => m.id);
  if (Object.keys(parts).length !== ids.length || ids.some((id) => typeof parts[id] !== 'number' || !Number.isFinite(parts[id]))) return ['members'];
  if (ids.reduce((a, id) => a + parts[id]!, 0) !== P.partTotal) errs.push('sum');
  for (const id of ids) if (parts[id]! < P.minShare) errs.push('min:' + id);
  const c = centerId(s);
  if (c && parts[c]! < P.centerMinShare) errs.push('center');
  return errs;
}

/** 합 partTotal · 최소 몫 · 센터 최소 몫을 맞춰 정수로 정리(큰 몫에서 덜어 냄). */
function settle(s: GameState, raw: Record<string, number>, R: Rules): Record<string, number> {
  const P = PR(R);
  const ids = s.members.map((m) => m.id);
  const c = centerId(s);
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

/** 지금 회의 결과(team.roles 파트 등급 · 센터)에서 처음 파트 몫을 만든다. 저장하지 않음. 새로 고르게 하지 않음. */
export function defaultParts(s: GameState, R: Rules): Record<string, number> {
  const W = R.team.parts.weight;
  const pt = partsOf(s);
  const raw: Record<string, number> = {};
  for (const m of s.members) raw[m.id] = PART_AXES.reduce((a, ax) => a + W[pt[ax][m.id]!], 0);
  return settle(s, raw, R);
}

/** 이 컴백의 프로듀싱 기록을 만든다(이미 있으면 그대로). 콘셉트를 정한 컴백만. */
export function startProduction(s: GameState, comeback: number, R: Rules): AlbumProduction | null {
  const key = String(comeback);
  const have = s.producing?.[key];
  if (have) return have;
  const plan = planFor(s, comeback);
  if (!plan || !s.members.length) return null;
  const rec = s.activity?.records.find((r) => r.comeback === comeback);
  const cycle = s.activity?.comeback === comeback ? s.activity.cycle : rec?.cycle ?? 0;
  const tracks: AlbumTrack[] = [{ id: 't1', kind: 'title' }];
  for (let i = 1; i <= PR(R).bSideCount; i++) tracks.push({ id: 'b' + i, kind: 'b' });
  const p: AlbumProduction = { comeback, cycle, tracks, parts: defaultParts(s, R), locked: false };
  ensureProducing(s)[key] = p;
  return p;
}

/** 파트 몫 바꾸기. 오류 코드(첫 번째) 또는 null. 잠기면 'locked'. */
export function setPartShares(s: GameState, comeback: number, parts: Record<string, number>, R: Rules): string | null {
  const p = s.producing?.[String(comeback)];
  if (!p) return 'none';
  if (p.locked) return 'locked';
  const errs = checkProduction(s, parts, R);
  if (errs.length) return errs[0]!;
  p.parts = { ...parts };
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
  return { ...p, center: centerId(s), title: planFor(s, comeback)?.title ?? null };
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

/** 멤버별 무대 몫(합 partTotal, 소수): 파트 몫 + 센터 가산을 다시 100으로 맞춤. 질투 · 기대 사건 · 콘서트 세트리스트가 읽을 값. */
export function stageShares(s: GameState, comeback: number, R: Rules): Record<string, number> {
  const p = s.producing?.[String(comeback)];
  if (!p) return {};
  const c = centerId(s);
  const raw: Record<string, number> = {};
  for (const [id, x] of Object.entries(p.parts)) raw[id] = x + (id === c ? PR(R).centerStageBonus : 0);
  const sum = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const out: Record<string, number> = {};
  for (const [id, x] of Object.entries(raw)) out[id] = (x / sum) * PR(R).partTotal;
  return out;
}
