// 표승재(T01) 확정 이벤트 연결(data/seungjae-events.json, 호출 위치 = docs/text-handoff/seungjae-event-wiring.md). 화면 · 브라우저 API 없음.
// 전달 = 기존 LINK 채팅 틀(chat.ts): 단톡 방에 장면 줄이 들어오고, 답 버튼(label) → 승재의 즉답(immediate) + 작은 효과. 후속(followup)은 조건이 맞을 때 승재 방에 읽기 전용 한 줄로 한 번만.
// 이벤트마다 저장 한 판에 한 번(st.seungjae.events). 값은 config/rules.json seungjae(가안). 숨김 값(라포 · 가드 …)은 조건에 읽지도 글에 내지도 않음.
// 글 = data/seungjae-events.json(Codex). 글이 비면 「(자리글)」 · _todo: codex 자리로 둠(지금은 모두 채워져 있음).
import sjJson from '../../data/seungjae-events.json';
import type { Rules } from './config';
import { absNow, ensureChat } from './chat';
import type { ChatLine, ChatThread } from './chat-model';
import type { Tpl } from './chat';
import { hasBlocking } from './incidents';
import type { GameState } from './model';
import { isFixed4 } from './opening';
import { open, when } from './story-mark';

export interface SjOption { id: string; label: string; immediate: string; followup: string }
export interface SjEventDef { id: string; title: string; lines: { who: string; text: string }[]; options: SjOption[] }
export const SJ = sjJson as unknown as { memberId: string; events: SjEventDef[] };
export const SHOOT_EVENT = 'seungjae_shoot_role';
export const CENTER_EVENT = 'seungjae_center_take';

export interface SjOptionRule { eff: Record<string, number>; role?: 'produce' | 'cast_candidate' | 'deferred'; extraTake?: boolean }
export type SjFollowRule = { when: 'nextShoot' | 'nextCenterTest' } | { when: 'fact'; fact: string; needs?: string[] };
export interface SeungjaeRules {
  shoot: { task: string; minDay: number; members: string[] };
  options: Record<string, SjOptionRule>;
  follow: Record<string, SjFollowRule>;
  followMinDays: number;
}

/** 이벤트 하나의 기록. option = 고른 답(아직 안 골랐으면 null). followDay = 후속을 보낸 날(없으면 null). */
export interface SjRecord { day: number; thread: string; option: string | null; followDay: number | null; at: { shoots: number; centerTests: number } }
export interface SeungjaeState {
  events: Record<string, SjRecord>;
  /** 촬영 칸을 일정에 놓은 횟수(이벤트 뒤 다음 촬영 후속용) · 센터 테스트 횟수 */
  shoots: number;
  centerTests: number;
  /** 촬영 맡은 방식 기록(공개본 크레딧은 여기서 안 붙임) */
  shootRole: 'produce' | 'cast_candidate' | 'deferred' | null;
  /** 「한 번 더」를 골라 리허설 시간을 더 쓰기로 한 테이크(디버뷔곡 화면이 읽어 감) */
  extraTake: boolean;
  /** 다른 흐름이 알려 주는 사실(castTake · dohaReview …) */
  facts: Record<string, boolean>;
}

const SJ_ID = (_R?: Rules) => SJ.memberId ?? 'T01';
const freshSj = (): SeungjaeState => ({ events: {}, shoots: 0, centerTests: 0, shootRole: null, extraTake: false, facts: {} });
export function ensureSj(st: GameState): SeungjaeState {
  if (!st.seungjae) st.seungjae = freshSj();
  return st.seungjae;
}
export const sjDef = (id: string): SjEventDef | undefined => SJ.events.find((e) => e.id === id);
const has = (st: GameState, id: string) => st.members.some((m) => m.id === id);
const hasAll = (st: GameState, ids: string[]) => ids.every((i) => has(st, i));
const busy = (st: GameState) => hasBlocking(st);
const PLACEHOLDER = '(자리글)';
const usable = (s: string | undefined) => !!s && !s.includes(PLACEHOLDER);

// ── 틀(chat.ts tplOf가 tpl 'sj:'에 씀) ─────────────────
/** tpl = 'sj:이벤트id' → 답 버튼. 효과 · 숨길 답은 대화를 만들 때 vars(_eff · _hide)에 넣어 둠(followup.ts와 같은 모양). */
export function sjTpl(t: ChatThread): Tpl | undefined {
  if (!t.tpl.startsWith('sj:') || t.tpl.startsWith('sj:fu:')) return undefined;
  const def = sjDef(t.tpl.slice(3));
  if (!def) return undefined;
  let eff: Record<string, Record<string, number>> = {};
  let hide: string[] = [];
  try { eff = JSON.parse(t.vars['_eff'] ?? '{}'); hide = JSON.parse(t.vars['_hide'] ?? '[]'); } catch { /* 옛 대화: 효과 없음 */ }
  return {
    id: t.tpl, trig: 'slot', topic: 'seungjae', open: def.lines[0]?.text ?? '',
    turns: [{ replies: def.options.filter((o) => !hide.includes(o.id) && usable(o.label)).map((o) => ({ id: o.id, label: o.label, say: usable(o.immediate) ? o.immediate : undefined, eff: eff[o.id] ?? {}, tone: 'warm' as const })) }],
  };
}

// ── 대화 만들기 ───────────────────────────────────────
const lineFor = (st: GameState, who: string, text: string, at: number): ChatLine | null => {
  if (!usable(text)) return null;
  if (who === '서술') return { at, from: 'system', text, kind: 'note' };
  const m = st.members.find((x) => x.name === who);
  return m ? { at, from: m.id, text } : null; // 팀에 없는 사람의 줄은 넣지 않음
};

function openEvent(st: GameState, R: Rules, def: SjEventDef, hide: string[]): ChatThread | null {
  const S = ensureSj(st);
  if (S.events[def.id]) return null;
  const ch = ensureChat(st);
  const id = `sj:${def.id}`;
  const at = absNow(st);
  const lines = def.lines.map((l, i) => lineFor(st, l.who, l.text, at + i)).filter((x): x is ChatLine => !!x);
  if (!lines.length) return null;
  const eff = Object.fromEntries(def.options.map((o) => [o.id, R.seungjae.options[o.id]?.eff ?? {}]));
  const t: ChatThread = {
    id, kind: 'member', room: 'group', tpl: id, members: [SJ_ID(R)], at, lines, turn: 0, status: 'wait', read: false, chosen: [],
    vars: { _eff: JSON.stringify(eff), _hide: JSON.stringify(hide) },
  };
  ch.threads.push(t);
  S.events[def.id] = { day: st.day, thread: id, option: null, followDay: null, at: { shoots: S.shoots, centerTests: S.centerTests } };
  return t;
}

// ── 호출 위치 1: 촬영 제안 수락 ────────────────────────
/** 촬영 칸 카드를 일정에 놓은 직후(game.ts) 부름. 조건이 맞으면 이벤트를 한 번 열고, 아니면 다음 촬영 후속만 살핌. 돌려주는 값 = 이번에 이벤트를 열었나. */
export function sjOnShootPlaced(st: GameState, R: Rules): boolean {
  const S = ensureSj(st);
  S.shoots++;
  const C = R.seungjae.shoot;
  const def = sjDef(SHOOT_EVENT);
  let opened = false;
  if (def && !S.events[def.id] && isFixed4(st) && when(st, 'SJ/' + SHOOT_EVENT, st.day >= C.minDay) && open(st, 'SJ/' + SHOOT_EVENT) && hasAll(st, C.members) && !busy(st)) opened = !!openEvent(st, R, def, []);
  sjSync(st, R);
  return opened;
}

// ── 호출 위치 2: 센터 테스트에서 승재 테이크가 찍힌 직후 ──
/**
 * 첫 곡 센터 테스트 화면(아직 없음 — 데뷔곡 제작 흐름)이 승재의 테이크가 찍힌 직후 부름. 촬영 제안과 무관하게 한 번 열림.
 * canRetake = 새 테이크를 찍을 남은 리허설 시간이 있나(없으면 「한 번 더」 버튼을 숨김). 기본 false(보수적).
 * 도하(T03)가 팀에 없으면 「한 번 더」도 숨김(후속이 도하를 부르므로).
 */
export function sjOnCenterTake(st: GameState, R: Rules, opts: { canRetake?: boolean } = {}): boolean {
  const S = ensureSj(st);
  S.centerTests++;
  const def = sjDef(CENTER_EVENT);
  let opened = false;
  if (def && !S.events[def.id] && open(st, 'SJ/' + CENTER_EVENT) && has(st, SJ_ID(R)) && !busy(st)) {
    const hide = opts.canRetake && has(st, 'T03') ? [] : ['one_more'];
    opened = !!openEvent(st, R, def, hide);
  }
  sjSync(st, R);
  return opened;
}

/** 다른 흐름이 알려 주는 사실(castTake: 출연이 확정되고 찍힌 테이크가 있음 · dohaReview: 도하가 테이크를 볼 수 있음). */
export function sjNote(st: GameState, R: Rules, fact: string): void {
  ensureSj(st).facts[fact] = true;
  sjSync(st, R);
}

// ── 답 기록 · 후속 ────────────────────────────────────
function followReady(st: GameState, R: Rules, S: SeungjaeState, rec: SjRecord, rule: SjFollowRule): boolean {
  if (st.day < rec.day + R.seungjae.followMinDays) return false;
  if (rule.when === 'nextShoot') return S.shoots > rec.at.shoots;
  if (rule.when === 'nextCenterTest') return S.centerTests > rec.at.centerTests;
  if (rule.when !== 'fact') return false;
  return !!S.facts[rule.fact] && hasAll(st, rule.needs ?? []);
}

function sendFollow(st: GameState, R: Rules, def: SjEventDef, rec: SjRecord, text: string): void {
  const ch = ensureChat(st);
  const from = SJ_ID(R);
  if (!has(st, from) || !usable(text)) { rec.followDay = st.day; return; } // 못 보내는 후속은 닫아 둠(나중에 어긋나게 나오지 않음)
  const at = absNow(st);
  const id = `sj:fu:${def.id}`;
  if (!ch.threads.some((t) => t.id === id)) {
    ch.threads.push({ id, kind: 'member', room: from, tpl: id, members: [from], at, lines: [{ at, from, text }], turn: -1, status: 'read', read: false, chosen: [], vars: {} });
  }
  rec.followDay = st.day;
}

/**
 * 고른 답을 기록에 옮기고(역할 · 한 번 더), 때가 된 후속을 한 번만 보냄. 여러 곳에서 불러도 같은 결과(멱등).
 */
export function sjSync(st: GameState, R: Rules): void {
  const S = st.seungjae;
  if (!S) return;
  for (const def of SJ.events) {
    const rec = S.events[def.id];
    if (!rec) continue;
    if (rec.option === null) {
      const t = st.chat?.threads.find((x) => x.id === rec.thread);
      const pick = t?.chosen[0];
      if (!pick) continue;
      rec.option = pick;
      const o = R.seungjae.options[pick];
      if (o?.role) S.shootRole = o.role;
      if (o?.extraTake) S.extraTake = true;
      continue; // 후속은 다음 호출부터(같은 날 즉답 직후엔 안 보냄)
    }
    if (rec.followDay !== null) continue;
    const rule = R.seungjae.follow[rec.option];
    if (!rule) continue;
    const text = def.options.find((o) => o.id === rec.option)?.followup ?? '';
    if (!text) { rec.followDay = st.day; continue; } // defer처럼 후속 글이 없는 답은 닫음
    if (followReady(st, R, S, rec, rule)) sendFollow(st, R, def, rec, text);
  }
}
