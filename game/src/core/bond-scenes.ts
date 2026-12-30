import { earn } from './exchange';
// 관계 장면 B01~B18(data/bond-scenes.json · 원화 public/art/bond 25장). 화면 · 브라우저 API를 쓰지 않는다.
// 밤 정산(life-night.ts lifeNight)에서 하루 한 번 판정해 다음 아침에 한 장면만 띄운다(pendingLife → Life.tsx).
// 조건은 실제 기록에서만 읽는다: 그날 끝낸 업무(processed)에 그 멤버가 있었나 · 관계 단계(DEC-176) · 앞 장면 · 데뷔 여부 · LINK 약속(link-events test).
// 관계 수치는 바꾸지 않는다(DEC-176: 가까워진 건 행동으로 보임). 원화를 본 장면은 LINK 사진첩에 남는다(bond:<컷>).
// B17 · B18은 멤버마다 한 줄기: 약속이 꼬이는 날(start) → 다시 묻는 날(recheck) → 부탁이 사라짐(distance, B17 컷) → 먼저 다가옴(repair, B18 컷).
import json from '../../data/bond-scenes.json';
import { narrationName } from '../text/narration-name';
import { RULES, type Rules } from './config';
import type { GameState } from './model';
import { absNow } from './chat';
import { acquire } from './gallery';
import { test } from './link-events';
import { debutedNow } from './life';
import { stage } from './relations';
import { lastBond } from './stat';
import { movedAt, note, open, when } from './story-mark';

// ── 데이터 ──────────────────────────────────────────
/** [누가, 글, 'cg'] — 누가 = 멤버 id · M(매니저) · N(지문). 'cg'가 붙은 줄부터 그 장면 원화를 띄움. */
export type BLine = [string, string, string?];
interface When { tasks?: string[]; with?: string[]; stage?: number; after?: string[]; debut?: boolean; minDays?: number }
interface Choice { id: string; label: string; lines?: BLine[] }
interface Scene { id: string; member: string; type: string; status: string; title: string; cut?: string; intro?: boolean; note?: string; when: When; lines: BLine[]; choices?: Choice[] }
interface Branch { cut: string; status: string; lines: BLine[] }
interface Step { lines: BLine[] }
interface Chain {
  topic: string; from: string; gate: string[]; tasks: string[]; risky: number[];
  start: Step & { choices: Choice[] };
  recheck: Step & { fix: Choice; slip: Choice };
  distance: Step & { cut: string; next: string; act: Choice; leave: Choice };
  repair: Step & { cut: string; act: string; next: string };
}
interface BondData {
  rules: { firstDay: number; cgGap: number; stepGap: number; retryDays: number; groups: Record<string, string[]> };
  scenes: Scene[];
  order: Scene & { end: BLine[] };
  drink: Scene & { series: string; branches: Record<string, Branch> };
  chains: Record<string, Chain>;
}
export const BOND = json as unknown as BondData;
const B = BOND.rules;
export const CHAIN_MEMBERS = ['T01', 'T02', 'T03', 'T20'] as const;
const chainOf = (m: string): Chain | undefined => (CHAIN_MEMBERS as readonly string[]).includes(m) ? BOND.chains[m] : undefined;

// ── 저장 칸(선택 · 옛 저장은 없음) ───────────────────
export type ChainStep = 'start' | 'recheck' | 'distance' | 'repair';
export interface ChainState { step: ChainStep | 'closed' | 'done'; day: number; picks: Record<string, string> }
/** 지금 띄울 장면. id = B01 … · B16-P · B16 · B17-T01(줄기 · step으로 단계). pick = 고른 답(고른 뒤 반응을 읽는 중). */
export interface BondPending { id: string; member: string; step?: ChainStep; day: number; pick?: string }
export interface BondSceneState {
  /** 본 장면 → 본 날 · 고른 답. B17-xx · B18-xx는 원화가 나온 단계(distance · repair)를 본 날. */
  seen: Record<string, { day: number; pick?: string }>;
  pending: BondPending | null;
  /** 원화가 나온 마지막 날(cgGap) */
  lastCg: number;
  /** B16-P에서 고른 음료와 날 */
  order?: { pick: string; day: number };
  chain: Record<string, ChainState>;
}
export const freshBond = (): BondSceneState => ({ seen: {}, pending: null, lastCg: -99, chain: {} });
export function ensureBond(st: GameState): BondSceneState {
  return (st.bondScenes ??= freshBond());
}

// ── 조건 ───────────────────────────────────────────
const ROW = /^d(\d+):([A-Za-z0-9_]+)\.[^:]*:([^:]*):/;
/** 오늘 끝낸 업무와 함께한 멤버(processed 기록 d{날}:{업무}.{방식}:{멤버+…}:uid). 멤버 칸이 비면 팀 전원. */
export function todayJobs(st: GameState): { task: string; members: string[] }[] {
  const all = st.members.map((m) => m.id);
  const out: { task: string; members: string[] }[] = [];
  for (const row of st.processed) {
    const m = ROW.exec(row);
    if (!m || Number(m[1]) !== st.day) continue;
    out.push({ task: m[2]!, members: m[3] ? m[3].split('+') : all });
  }
  return out;
}
const expand = (tasks: string[]) => new Set(tasks.flatMap((t) => (t.startsWith('@') ? B.groups[t.slice(1)] ?? [] : [t])));
const has = (st: GameState, id: string) => st.members.some((m) => m.id === id);
export const bondStage = (st: GameState, member: string, R: Rules): number => {
  const rel = st.rel.mgr[member];
  return rel ? stage(rel, R) : 0;
};

/** 오늘 member가 tasks 중 하나를 (with 멤버와 함께) 했나 */
function didToday(st: GameState, member: string, tasks: string[] | undefined, withIds: string[] = []): boolean {
  if (!tasks?.length) return true;
  const set = expand(tasks);
  return todayJobs(st).some((j) => set.has(j.task) && j.members.includes(member) && withIds.every((w) => j.members.includes(w)));
}

function whenOk(st: GameState, b: BondSceneState, member: string, w: When, R: Rules): boolean {
  if (!has(st, member) || (w.with ?? []).some((id) => !has(st, id))) return false;
  if (w.debut && !debutedNow(st)) return false;
  if ((w.stage ?? 0) > bondStage(st, member, R)) return false;
  if ((w.after ?? []).some((id) => !b.seen[id])) return false;
  return didToday(st, member, w.tasks, w.with);
}

const cgReady = (st: GameState, b: BondSceneState) => st.day - Math.max(b.lastCg, lastBond(st)) >= B.cgGap;
const seenCount = (b: BondSceneState, member: string) =>
  Object.keys(b.seen).filter((id) => BOND.scenes.find((s) => s.id === id)?.member === member || id.endsWith('-' + member) || ((id === 'B16' || id === 'B16-P') && member === 'T20')).length;

/** 지금 진행 중인 B17 줄기가 있나(한 번에 한 멤버만) */
const activeChain = (b: BondSceneState) => Object.entries(b.chain).find(([, c]) => c.step !== 'closed' && c.step !== 'done');

/** 툴의 이벤트 id. 줄기의 마지막 대목만 다른 이벤트(B18)로 나뉘어 있다. */
const bondEv = (p: Pick<BondPending, 'id' | 'member' | 'step'>) => 'BOND/' + (p.step === 'repair' ? 'B18-' + p.member : p.id);

const due = (st: GameState, ev: string) => when(st, ev, st.day >= B.firstDay) && open(st, ev);

function chainCandidate(st: GameState, b: BondSceneState, R: Rules): BondPending | null {
  const act = activeChain(b);
  const members = act ? [act[0]] : CHAIN_MEMBERS.filter((m) => !b.chain[m]);
  for (const m of members) {
    const def = chainOf(m);
    if (!def || !has(st, m)) continue;
    const c = b.chain[m];
    const step: ChainStep = c ? (c.step as ChainStep) : 'start';
    if (!didToday(st, m, def.tasks) || ((step === 'start' || step === 'repair') && !due(st, bondEv({ id: 'B17-' + m, member: m, step })))) continue;
    if (step === 'start') {
      if (!def.gate.every((g) => test(st, R, g))) continue;
    } else {
      const gap = step === 'distance' && c?.picks['distance'] === 'leave' ? B.retryDays : B.stepGap;
      if (st.day - (c?.day ?? st.day) < gap) continue;
      if ((step === 'distance' || step === 'repair') && !cgReady(st, b)) continue;
    }
    return { id: 'B17-' + m, member: m, step, day: st.day };
  }
  return null;
}

/** 밤 판정: 원화 장면 사이 간격 · 하루 한 장면. 우선순위 = B17 줄기 → B16 음료 → B16-P 주문 → B01~B15(덜 본 멤버 먼저). */
export function bondNight(st: GameState, R: Rules): void {
  // 툴에서 첫날보다 앞으로 옮긴 장면만 그날부터 봄
  const early = st.day < B.firstDay;
  if (!st.members.length || early && ![...BOND.scenes.map((x) => x.id), BOND.drink.id, BOND.order.id, ...CHAIN_MEMBERS.flatMap((m) => ['B17-' + m, 'B18-' + m])].some((id) => movedAt('BOND/' + id))) return;
  const b = ensureBond(st);
  if (b.pending) return;
  const pick = (p: BondPending | null) => { if (p) b.pending = p; return !!p; };
  if (pick(chainCandidate(st, b, R))) return;
  const D = BOND.drink;
  if (b.order && !b.seen[D.id] && due(st, 'BOND/' + D.id) && st.day - b.order.day >= (D.when.minDays ?? 0) && cgReady(st, b) && whenOk(st, b, D.member, { ...D.when }, R)) {
    pick({ id: D.id, member: D.member, day: st.day });
    return;
  }
  const O = BOND.order;
  if (!b.order && !b.seen[O.id] && due(st, 'BOND/' + O.id) && whenOk(st, b, O.member, O.when, R)) {
    pick({ id: O.id, member: O.member, day: st.day });
    return;
  }
  const cg = cgReady(st, b);
  // 원화를 부르지 않는 장면(B15, 편성표대로 원화 보류)은 원화 간격과 상관없이 나올 수 있음
  const ready = BOND.scenes.filter((s) => !b.seen[s.id] && (!s.cut || cg) && due(st, 'BOND/' + s.id) && whenOk(st, b, s.member, s.when, R));
  ready.sort((x, y) => seenCount(b, x.member) - seenCount(b, y.member));
  const s = ready[0];
  if (s) pick({ id: s.id, member: s.member, day: st.day });
}

export const pendingBond = (st: GameState): BondPending | null => st.bondScenes?.pending ?? null;

// ── 화면용 보기 ─────────────────────────────────────
export interface BondView {
  id: string; member: string; title: string; kicker: string;
  /** 고르기 전에 읽는 줄(고른 뒤엔 반응까지 이어 붙임) */
  lines: { line: BLine; cut?: string }[];
  choices: { id: string; label: string }[];
  /** 다 읽고 닫을 수 있음(선택이 없거나 이미 고름) */
  done: boolean;
}

function withCut(lines: BLine[], cut: string | undefined, from = false): { line: BLine; cut?: string }[] {
  let on = from;
  return lines.map((raw) => {
    const line: BLine = [...raw];
    if (line[0] === 'N') line[1] = narrationName(line[1]);
    if (line[2] === 'cg') on = true;
    return on && cut ? { line, cut } : { line };
  });
}

/** pending 장면 하나를 줄 · 선택지로. 없으면 null. */
export function bondView(st: GameState): BondView | null {
  const p = pendingBond(st);
  if (!p) return null;
  const b = ensureBond(st);
  const base = { id: p.id, member: p.member };
  if (p.step) {
    const def = chainOf(p.member)!;
    const kicker = def.topic;
    if (p.step === 'start') {
      const c = def.start.choices.find((x) => x.id === p.pick);
      return { ...base, title: def.topic, kicker, lines: withCut([...def.start.lines, ...(c?.lines ?? [])], undefined), choices: c ? [] : def.start.choices, done: !!c };
    }
    if (p.step === 'recheck') {
      const c = p.pick === 'fix' ? def.recheck.fix : p.pick === 'slip' ? def.recheck.slip : null;
      return { ...base, title: def.topic, kicker, lines: withCut([...def.recheck.lines, ...(c?.lines ?? [])], undefined),
        choices: c ? [] : [{ id: 'fix', label: def.recheck.fix.label }, { id: 'slip', label: def.recheck.slip.label }], done: !!c };
    }
    if (p.step === 'distance') {
      const c = p.pick === 'act' ? def.distance.act : p.pick === 'leave' ? def.distance.leave : null;
      const head = withCut(def.distance.lines, def.distance.cut);
      const lit = head.some((x) => x.cut);
      return { ...base, title: def.topic, kicker, lines: [...head, ...withCut(c?.lines ?? [], def.distance.cut, lit)],
        choices: c ? [] : [{ id: 'act', label: def.distance.act.label }, { id: 'leave', label: def.distance.leave.label }], done: !!c };
    }
    return { ...base, title: def.topic, kicker, lines: withCut(def.repair.lines, def.repair.cut), choices: [], done: true };
  }
  if (p.id === BOND.order.id) {
    const O = BOND.order;
    const c = O.choices?.find((x) => x.id === p.pick);
    return { ...base, title: O.title, kicker: '관계', lines: withCut([...O.lines, ...(c ? [['M', c.label] as BLine, ...O.end] : [])], undefined),
      choices: c ? [] : (O.choices ?? []).map(({ id, label }) => ({ id, label })), done: !!c };
  }
  if (p.id === BOND.drink.id) {
    const D = BOND.drink;
    const br = D.branches[b.order?.pick ?? 'water'] ?? D.branches['water']!;
    return { ...base, title: D.title, kicker: D.series, lines: withCut([...D.lines, ...br.lines], br.cut), choices: [], done: true };
  }
  const s = BOND.scenes.find((x) => x.id === p.id)!;
  const c = s.choices?.find((x) => x.id === p.pick);
  const head = withCut(s.lines, s.cut);
  const lit = head.some((x) => x.cut);
  return { ...base, title: s.title, kicker: '관계', lines: [...head, ...withCut(c?.lines ?? [], s.cut, lit)],
    choices: c || !s.choices?.length ? [] : s.choices.map(({ id, label }) => ({ id, label })), done: !!c || !s.choices?.length };
}

/** 이 장면에서 나온 원화(없으면 null). B16은 고른 음료에 따라. */
export function bondCutOf(id: string, order?: string, step?: ChainStep): string | null {
  if (id.startsWith('B17-')) {
    const def = chainOf(id.slice(4));
    return step === 'repair' ? def?.repair.cut ?? null : step === 'distance' ? def?.distance.cut ?? null : null;
  }
  if (id.startsWith('B18-')) return chainOf(id.slice(4))?.repair.cut ?? null;
  if (id === BOND.drink.id) return (BOND.drink.branches[order ?? 'water'] ?? BOND.drink.branches['water']!).cut;
  return BOND.scenes.find((s) => s.id === id)?.cut ?? null;
}

// ── 답 · 닫기 ───────────────────────────────────────
/** 선택지를 고름(반응 줄을 읽는 단계로). 잘못된 답이면 false. */
export function bondPick(st: GameState, choice: string): boolean {
  const v = bondView(st);
  const p = st.bondScenes?.pending;
  if (!v || !p || v.done || !v.choices.some((c) => c.id === choice)) return false;
  p.pick = choice;
  note(st, RULES, bondEv(p), choice, p.step);
  return true;
}

/** 다 읽은 장면을 닫음: 본 기록 · 줄기 단계 · 사진첩. 아직 고를 게 남았으면 false. */
export function bondClose(st: GameState): boolean {
  const v = bondView(st);
  const b = st.bondScenes;
  const p = b?.pending;
  if (!v || !b || !p || !v.done) return false;
  const at = absNow(st);
  let cut: string | null = null;
  if (p.step) {
    const m = p.member;
    const def = chainOf(m)!;
    const c = (b.chain[m] ??= { step: 'start', day: st.day, picks: {} });
    if (p.pick) c.picks[p.step] = p.pick;
    c.day = st.day;
    if (p.step === 'start') {
      const i = def.start.choices.findIndex((x) => x.id === p.pick);
      c.step = def.risky.includes(i) ? 'recheck' : 'closed';
    } else if (p.step === 'recheck') c.step = p.pick === 'slip' ? 'distance' : 'closed';
    else if (p.step === 'distance') {
      cut = def.distance.cut;
      b.seen['B17-' + m] ??= { day: st.day, pick: p.pick };
      c.step = p.pick === 'act' ? 'repair' : 'distance';
    } else {
      cut = def.repair.cut;
      b.seen['B18-' + m] = { day: st.day };
      c.step = 'done';
    }
  } else {
    b.seen[p.id] = { day: st.day, ...(p.pick ? { pick: p.pick } : {}) };
    if (p.id === BOND.order.id && p.pick) b.order = { pick: p.pick, day: st.day };
    else cut = bondCutOf(p.id, b.order?.pick);
  }
  if (cut) {
    b.lastCg = st.day;
    acquire(st, 'bond:' + cut, at);
  }
  // 줄기는 그 이벤트가 끝나는 대목에서만 「다 봤다」
  if (!p.step || ['closed', 'repair', 'done'].includes(b.chain[p.member]!.step)) note(st, RULES, bondEv(p));
  earn(st,p.member,'story');
  b.pending = null;
  return true;
}

/** 사진첩 복원용: 본 기록에서 원화 id와 날을 뽑음(최초 시점 유지는 gallery.acquire가 함). */
export function bondShots(st: GameState): { cut: string; day: number }[] {
  const b = st.bondScenes;
  if (!b) return [];
  return Object.entries(b.seen).flatMap(([id, e]) => {
    const cut = id.startsWith('B17-') ? chainOf(id.slice(4))?.distance.cut : bondCutOf(id, b.order?.pick);
    return cut ? [{ cut, day: e.day }] : [];
  });
}
