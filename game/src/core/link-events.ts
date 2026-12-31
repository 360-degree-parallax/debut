import {delivery} from './link-delivery';
import { queued } from './contact-queue';
import {recentDailyPing} from './link-daily';
// LINK 관계 사건 · 전화 · 개인톡(Codex LINK 대본, data/link-events.json · 틀 'lk:'). 화면 · 브라우저 API를 쓰지 않는다.
// 사건 하나 = 장면(beat) 줄기. 장면은 개인톡 · 단톡 · 전화 중 하나, 매니저의 답(opts)이 있으면 고를 때까지 기다림(없으면 읽기만).
// 앞 장면을 정리한 날 + 간격(rules link.gap)이 되면 다음 장면이 아침(톡) · 밤(전화) 뽑기에서 한 통씩 들어옴. 하루에 이 틀은 perDay통만(전화는 하루 1통 상한 안).
// 조건은 실제 상태에서만(날 · 팀원 · 한 업무 · 고른 답 · 공개 글 …, 아래 test). 조건이 안 맞는 가지는 건너뛰고, 기다려야 하는 조건(req)은 reqGive일 넘게 안 맞으면 그 장면만 건너뜀.
// 숨김 값(라포 · 가드 …)은 조건에 읽지도 글에 내지도 않음. 효과는 작은 묶음(rules link.fx)만. 글은 Codex 것 그대로, 줄 나누기와 표정(mood)만.
import { feedLinkReaction, visibleLines } from './feed';
import {firstCalls,firstQuestion,reveal} from './first-calls';
import linkJson from '../../data/link-events.json';
import openUpJson from '../../data/open-up.json';
import type { Rules } from './config';
import { CHAT, absNow, addResult, applyChatEffects, arrived, choiceEffects, ensureChat, roomTail, type Tpl } from './chat';
import { payTalk, rewardOf, type ChoiceCtx, type RelBy, type RewardMeta } from './talk';
import type { ChatCall, ChatLine, ChatThread } from './chat-model';
import { chatOpen, callOpen } from './chat';
import { hasBlocking } from './incidents';
import type { GameState } from './model';
import { featureOpen } from './opening';
import { Rng, hashStr } from './rng';
import { render } from '../text/josa';
import { applyEvent } from './events';
import { guardRaisedWithin } from './relations';
import { movedAt, open, when as moved } from './story-mark';
import { condOk, type Sent } from './moved-due';

// ── 데이터 타입 ─────────────────────────────────────
/** [누가, 글, 표정?, 형식?]. 누가 = 멤버 id · M(매니저) · N(지문) · 바깥 방 이름(writer · ceo …). */
export type LkLine = [string, string, string?, { kind?: 'photo' | 'deleted'; meta?: string }?];
export interface LkOpt {
  id: string; label: string; fx?: string; if?: string[];
  /** DEC-138 보상 칸(없으면 talk.ts 규칙): 매니저 기술 · 관계 점수 · 멤버가 직접 해 볼 실력 */
  skill?: string; rel?: RelBy; try?: string;
  lines?: LkLine[];
  pulse?: { text: string; lines: string[] };
  /** 다른 방에 따로 들어오는 읽기 전용 줄(단톡 · 다른 사람 방) */
  to?: { room: string; lines: LkLine[] }[];
}
export interface LkBeat {
  id: string;
  ch: 'dm' | 'group' | 'call';
  /** 개인톡 방(멤버 id · 바깥 방) · 전화는 who */
  room?: string;
  who?: string;
  /** 거짓이면 이 장면을 건너뜀 */
  if?: string[];
  /** 거짓이면 참이 될 때까지 기다림(reqGive일 넘으면 건너뜀) */
  req?: string[];
  /** 앞 장면을 정리한 뒤 며칠 · [최소, 최대] */
  delay?: number | [number, number];
  /** 밤에 들어오는 톡 */
  night?: boolean;
  lines: LkLine[];
  opts?: LkOpt[];
  /** 전화를 놓쳤을 때 멤버가 남기는 글 */
  missed?: LkLine[];
  /** 읽지 않고 지나갔을 때 보이는 줄(삭제 표시만 남음) */
  unread?: LkLine[];
  face?: string;
  /** 답을 기다리는 날(기본 rules link.expire) */
  expire?: number;
  /** 효과를 받을 멤버(기본: 방 멤버, 없으면 사건 멤버) */
  fxm?: string[];
}
export interface LkEvent { id: string; title: string; members: string[]; gate: string[]; beats: LkBeat[] }
export const LINK = linkJson as unknown as { status: string; events: LkEvent[] };

// ── 마음 여는 장면(G5, DEC-164) ────────────────────────
// data/open-up.json의 멤버별 장면을 LINK 사건 하나(개인톡 장면 하나 · 답 두 개)로 바꿔 LINK.events 뒤에 붙인다.
// 글에 「(자리글)」이 하나라도 있으면 그 멤버 장면은 만들지 않음 → 플레이어에게 빈 장면이 안 보임(Codex가 글을 채우면 저절로 열림).
export const OPEN_UP_PREFIX = 'openup_';
export const OPEN_UP_PLACEHOLDER = '(자리글)';
interface OpenUpScene { title: string; lines: LkLine[]; good: { label: string; lines: LkLine[] }; bad: { label: string; lines: LkLine[] } }
export type OpenUpData = Record<string, OpenUpScene | string>;
const filled = (lines: LkLine[]) => lines.length > 0 && lines.every((l) => !l[1].includes(OPEN_UP_PLACEHOLDER));
export function openUpEvents(data: OpenUpData): LkEvent[] {
  const out: LkEvent[] = [];
  for (const [id, v] of Object.entries(data)) {
    if (!/^T\d+$/.test(id) || typeof v === 'string') continue;
    if (!filled(v.lines) || !filled(v.good.lines) || !filled(v.bad.lines) || v.good.label.includes(OPEN_UP_PLACEHOLDER) || v.bad.label.includes(OPEN_UP_PLACEHOLDER)) continue;
    out.push({
      id: OPEN_UP_PREFIX + id, title: v.title, members: [id], gate: [`openup:${id}`],
      beats: [{ id: 'talk', ch: 'dm', room: id, lines: v.lines, opts: [{ id: 'good', label: v.good.label, fx: 'n', lines: v.good.lines }, { id: 'bad', label: v.bad.label, fx: 'n', lines: v.bad.lines }] }],
    });
  }
  return out;
}
/** 마음 여는 장면 데이터를 바꿔 끼움(시험에서 가짜 글 주입 · 글이 채워졌을 때). 앞서 붙인 장면은 뺌. */
export function setOpenUp(data: OpenUpData): void {
  LINK.events = [...LINK.events.filter((e) => !e.id.startsWith(OPEN_UP_PREFIX)), ...openUpEvents(data)];
}
setOpenUp(openUpJson as unknown as OpenUpData);

export interface LinkRules {
  firstDay: number;
  perDay: number;
  startGap: number;
  startP: number;
  gap: [number, number];
  expire: number;
  callWait: number;
  reqGive: number;
  fx: Record<string, Record<string, number>>;
  hold: Record<string, boolean>;
}

// ── 저장 칸(선택 · 옛 저장은 없음) ───────────────────
import {earlyAnswer,onPause,scriptId,startQuestion,type QuestionWork} from './call-work';
export interface LkEvState {
  question?:QuestionWork;
  start: number; // 처음 연 날
  i: number; // 다음(또는 지금 기다리는) 장면 번호
  due: number; // 이 날부터 다음 장면이 올 수 있음
  wait: string | null; // 지금 답을 기다리는 대화 id · 전화 id
  picks: Record<string, string>; // 장면 id → 고른 답 id | read | missed | cut | none | skip
  done: boolean;
  reqSince?: number; // 기다리는 조건을 처음 본 날
  callPick?: string;
  facts?: Record<string, string>; // 시작할 때 굳힌 사실(%칭찬% 같은 글 칸)
}
/** praise = 멤버 → 매니저가 「칭찬하기」를 처음 보낸 절대 게임 분(대화는 keepDays 뒤 지워지므로 사실만 따로 남김) */
export interface LinkState { ev: Record<string, LkEvState>; lastStart: number; today: { day: number; n: number; c: number }; praise?: Record<string, number> }
export const freshLink = (): LinkState => ({ ev: {}, lastStart: -99, today: { day: -1, n: 0, c: 0 } });
export function ensureLink(st: GameState): LinkState {
  if (!st.link) st.link = freshLink();
  return st.link;
}

const LR = (R: Rules): LinkRules => R.link;
const evDef = (id: string) => (id.startsWith('phone') ? firstCalls : LINK.events).find((e) => e.id === id);
export const allEvents = () => [...LINK.events,...firstCalls];
const has = (st: GameState, id: string) => st.members.some((m) => m.id === id);
const nameOf = (st: GameState, id: string) => st.members.find((m) => m.id === id)?.name ?? '';

// ── 조건 ───────────────────────────────────────────
const taskCount = (st: GameState, ids: string) => st.processed.filter((p) => ids.split('|').some((t) => p.includes(`:${t}.`))).length;

/** 칭찬하기를 준희가 태건보다 먼저(또는 같이) 받은 기록이 있나. 보낸 문장은 매번 같은 글(CHAT.first.kinds praise)이라 그 글을 그대로 인용함. */
function praiseBoth(st: GameState): boolean {
  const p = st.link?.praise;
  return !!p && p['T20'] !== undefined && p['T02'] !== undefined && p['T20'] <= p['T02'];
}

/** 매니저가 먼저 보낸 톡(chat.ts sendFirst)을 알림: 칭찬하기가 닿았을 때만 처음 한 번 기록. */
export function lkNoteFirst(st: GameState, to: string, kind: string): void {
  if (kind !== 'praise') return;
  const L = ensureLink(st);
  const p = (L.praise ??= {});
  p[to] ??= absNow(st);
}

/** 조건 한 줄: 「이름:값」. 앞에 !를 붙이면 반대. pick:장면=답|답 (다른 사건은 사건/장면=…). */
export function test(st: GameState, R: Rules, c: string, ev?: LkEvState): boolean {
  if (c.startsWith('!')) return !test(st, R, c.slice(1), ev);
  const k = c.slice(0, c.indexOf(':') < 0 ? c.length : c.indexOf(':'));
  const arg = c.indexOf(':') < 0 ? '' : c.slice(c.indexOf(':') + 1);
  const L = st.link;
  switch (k) {
    case 'phonePractice': return !!ev && st.processed.some(row=>{
      const match=/^d(\d+):(practice_group|train_team4)[.:]/.exec(row);
      return !!match&&Number(match[1])>=ev.due;
    });
    case 'day': return st.day >= Number(arg);
    case 'has': return arg.split('+').every((id) => has(st, id));
    case 'done': return !!L?.ev[arg]?.done;
    case 'seen': return !!L?.ev[arg];
    case 'pick': {
      const [path, vals = ''] = arg.split('=');
      const [a, b] = (path ?? '').split('/');
      const es = b ? L?.ev[a!] : ev;
      return !!es && vals.split('|').includes(es.picks[b ?? a!] ?? '');
    }
    case 'changedVerse':
      return !!st.song?.record && !!st.song.keepUsed && st.processed.includes(`song:parts:${st.song.openedDay}:changed`);
    case 'vocals': {
      const weeks = new Map<number, Set<string>>();
      for (const row of st.processed) {
        const match = /^d(\d+):train_solo\.vocal:([^:]+):/.exec(row);
        if (!match || Number(match[1]) > st.day) continue;
        const week = Math.floor(Number(match[1]) / 7);
        const heard = weeks.get(week) ?? new Set<string>();
        for (const id of match[2]!.split('+')) heard.add(id);
        if (arg.split('+').every(id => heard.has(id))) return true;
        weeks.set(week, heard);
      }
      return false;
    }
    case 'task': return taskCount(st, arg) > 0;
    case 'tasks': { const [id, n] = arg.split('>='); return taskCount(st, id!) >= Number(n); }
    case 'sjrole': return st.seungjae?.shootRole === arg;
    case 'song': return arg === 'arranged' ? !!st.song?.arrange : arg === 'take' ? (st.song?.takes?.length ?? 0) > 0 : arg === 'picked' ? !!st.song?.picked : false;
    case 'songcast': return !!st.song?.record?.cast.includes(arg); // 공개된 곡에 실제로 선 사람
    case 'songtake': return !!st.song?.takes?.includes(arg);
    case 'feed': return arg === 'official' ? !!st.feed?.posts.some((p) => p.at <= absNow(st) && p.author === 'official') : arg === 'rival' ? !!st.feed?.rival : false;
    // 화면에 실제로 보이는 댓글만(pulseView와 같은 줄 수). 인자 = 줄의 뜻 id(팀 글 team_search_jaeha 등) 또는 보이는 글귀의 일부(옛 방식).
    case 'feedline': return !!st.feed?.posts.some((p) => visibleLines(p, absNow(st), R).some((l) => l.id === arg || l.text.includes(arg)));
    case 'joint': { const ns = arg.split('+').map((id) => nameOf(st, id)); return st.results.some((r) => ns.every((n) => n && r.title.includes(n))); }
    case 'praise2': return praiseBoth(st);
    case 'rule': return !!LR(R).hold[arg];
    case 'openup': { // G5: 신뢰 · 경계 · 최근 경계 상승 없음 (아직 안 본 장면은 lkDraw가 L.ev로 거름)
      const rel = st.rel.mgr[arg];
      const O = R.openUp;
      return !!rel && rel.rapport >= O.rapport && rel.guard >= O.guardMin && !guardRaisedWithin(rel, st.day, O.quietDays);
    }
    default: return false;
  }
}

// ── 글 ─────────────────────────────────────────────
const fillText = (st: GameState, text: string, ev: LkEvState): string => {
  let t = text;
  for (const [k, v] of Object.entries(ev.facts ?? {})) t = t.split(`%${k}%`).join(v);
  return render(t, { 그룹: st.group.name, 회사: st.company.name }) ?? t.replace(/\{[^}]*\}/g, '');
};

/** 줄 목록 → 말풍선. 팀에 없는 멤버의 줄은 뺌. 줄마다 1분씩. */
function build(st: GameState, ev: LkEvState, lines: LkLine[], at: number): ChatLine[] {
  const out: ChatLine[] = [];
  let i = 0;
  for (const [who, raw, mood, x] of lines) {
    const text = x?.kind === 'deleted' ? CHAT.notes.deleted! : fillText(st, raw, ev);
    const base = { at: at + i, text, ...(mood ? { mood } : {}) };
    if (who === 'N') out.push({ at: at + i, from: 'system', text, kind: 'note' });
    else if (who === 'M') out.push({ ...base, from: 'manager' });
    else if (/^T\d+$/.test(who)) {
      if (!has(st, who)) continue;
      out.push({ ...base, from: who, ...(x?.kind ? { kind: x.kind } : {}), ...(x?.meta ? { meta: x.meta } : {}) });
    } else out.push({ ...base, from: who, ...(x?.kind ? { kind: x.kind } : {}) });
    i++;
  }
  return out;
}

const roomOf = (b: LkBeat): string => (b.ch === 'group' ? 'group' : b.ch === 'call' ? b.who! : b.room!);
const isMemberRoom = (st: GameState, room: string) => st.members.some((m) => m.id === room);
const fxMembers = (st: GameState, e: LkEvent, b: LkBeat): string[] => {
  const room = roomOf(b);
  const base = b.fxm ?? (isMemberRoom(st, room) ? [room] : e.members);
  return base.filter((id) => has(st, id));
};

function visibleOpts(st: GameState, R: Rules, b: LkBeat, es: LkEvState): LkOpt[] {
  return (b.opts ?? []).filter((o) => !o.if || o.if.every((c) => test(st, R, c, es)));
}

// ── 틀(chat.ts tplOf가 tpl 'lk:'에 씀) ──────────────────
const splitTpl = (tpl: string): [string, string] => { const [, e, b] = tpl.split(':') as [string, string, string]; return [e, b]; };
const beatOf = (evId: string, beatId: string): { e: LkEvent; b: LkBeat } | undefined => {
  const e = evDef(evId);
  const b = e?.beats.find((x) => x.id === beatId);
  return e && b ? { e, b } : undefined;
};

/** tpl = 'lk:사건:장면' → 답 버튼. 효과 · 숨길 답은 대화를 만들 때 vars(_eff · _hide)에 넣어 둠(seungjae.ts와 같은 모양). */
export function lkTpl(t: ChatThread): Tpl | undefined {
  const [e, bid] = splitTpl(t.tpl);
  const f = beatOf(e, bid);
  if (!f?.b.opts?.length) return undefined;
  let eff: Record<string, Record<string, number>> = {};
  let hide: string[] = [];
  try { eff = JSON.parse(t.vars['_eff'] ?? '{}'); hide = JSON.parse(t.vars['_hide'] ?? '[]'); } catch { /* 옛 대화: 효과 없음 */ }
  return {
    id: t.tpl, trig: 'slot', topic: 'lk', open: '',
    turns: [{ replies: f.b.opts.filter((o) => !hide.includes(o.id)).map((o) => ({ id: o.id, label: o.label, eff: eff[o.id] ?? {}, tone: 'warm' as const })) }],
  };
}

/** 전화 틀(chat.ts callDefOf) — 받기 · 고르기 화면이 CHAT.calls 모양으로 읽음. */
export function lkCallDef(script: string): { id: string; face: string; lines: never[]; choices: { id: string; label: string; eff?: Record<string, number> }[]; missed: string } | undefined {
  const [e, bid] = splitTpl(script);
  const f = beatOf(e, bid);
  return f ? { id: script, face: f.b.face ?? 'flat', lines: [], choices: (f.b.opts ?? []).map((o) => ({ id: o.id, label: o.label })), missed: '' } : undefined;
}

// ── 장면을 정리하고 다음으로 ──────────────────────────
function delayOf(R: Rules, e: LkEvent, b: LkBeat): number {
  const d = b.delay;
  const [lo, hi] = Array.isArray(d) ? d : typeof d === 'number' ? [d, d] : LR(R).gap;
  return lo + (hashStr(e.id + b.id) % (hi - lo + 1));
}

function settle(st: GameState, R: Rules, e: LkEvent, es: LkEvState, pick: string): void {
  const cur = e.beats[es.i];
  if (cur) es.picks[cur.id] = pick;
  es.i++;
  es.wait = null;
  es.callPick = undefined;
  es.reqSince = undefined;
  const nb = e.beats[es.i];
  if (!nb) es.done = true;
  else es.due = st.day + delayOf(R, e, nb);
}

/** 기다리던 대화 · 전화가 끝났는지 보고 장면을 정리. 안 읽은 채 기한이 지난 대화는 닫음. 여러 곳에서 불러도 같은 결과(멱등). */
export function lkSync(st: GameState, R: Rules): void {
  const L = st.link;
  if (!L) return;
  const ch = ensureChat(st);
  for (const e of allEvents()) {
    const es = L.ev[e.id];
    if (!es || es.done || !es.wait) continue;
    const b = e.beats[es.i];
    if (!b) continue;
    if (es.wait.startsWith('call')) {
      const c = ch.call;
      if (c && c.id === es.wait && (c.status === 'ring' || c.status === 'later' || c.status === 'live')) continue;
      settle(st, R, e, es, es.callPick ?? 'cut'); // 받고 고르기 전에 하루가 지나 끊김
      continue;
    }
    const t = ch.threads.find((x) => x.id === es.wait);
    if (!t) { settle(st, R, e, es, 'none'); continue; }
    if (t.status === 'wait') {
      if (queued(st, 'link:' + t.id)) continue; // 아직 보이지 않은 이야기는 끝내지 않는다. 답을 기다리는 날은 보인 날부터 센다
      const late = st.day - Math.floor(t.at / 1440) >= (b.expire ?? LR(R).expire);
      if (!late) continue;
      if (!t.read && b.unread) t.lines = build(st, es, b.unread, t.at);
      t.status = 'done'; t.turn = -1;
      settle(st, R, e, es, 'none');
      continue;
    }
    settle(st, R, e, es, t.chosen[0] ?? 'read');
  }
}

// ── 답하기 ─────────────────────────────────────────
const nextAt = (st: GameState, t: ChatThread) => Math.max(absNow(st), t.lines.at(-1)?.at ?? 0, roomTail(st, t.room)) + 1;

function addTo(st: GameState, ev: LkEvState, id: string, room: string, lines: LkLine[], at: number, e: LkEvent, b: LkBeat): void {
  const ch = ensureChat(st);
  const made = build(st, ev, lines, Math.max(at, roomTail(st, room) + 1));
  if (!made.length || ch.threads.some((x) => x.id === id)) return;
  ch.threads.push({ id, kind: isMemberRoom(st, room) || room === 'group' ? 'member' : 'outsider', room, tpl: `lk:${e.id}:${b.id}:to`, members: fxMembers(st, e, b).slice(0, 1), at, lines: made, turn: -1, status: 'read', read: false, chosen: [], vars: {} });
}

/** 이 답의 보상(관계 점수는 talk.ts 규칙 · 데이터 칸, 효과 묶음 fx n = 관계 없음). */
export function optCtx(e: LkEvent, b: LkBeat, o: LkOpt, R: Rules): ChoiceCtx {
  const eff = R.link.fx[o.fx ?? 'w'] ?? {};
  return { key: `lk:${e.id}:${b.id}:${o.id}`, label: o.label, kind: 'link', topic: e.id, tone: 'warm', eff, noRel: o.fx === 'n', inline: o.skill || o.rel || o.try ? { skill: o.skill, rel: o.rel, try: o.try } : undefined };
}
/** 반응하는 멤버: 답 줄에서 말하는 멤버, 없으면 장면 대상. */
function reacting(st: GameState, e: LkEvent, b: LkBeat, o: LkOpt): string[] {
  const talk = [...new Set((o.lines ?? []).map((l) => l[0]).filter((id) => e.members.includes(id) && has(st, id)))];
  return talk.length ? talk : fxMembers(st, e, b);
}
export function lkReward(st: GameState, t: ChatThread, optId: string, R: Rules): RewardMeta | null {
  const [eid, bid] = splitTpl(t.tpl);
  const f = beatOf(eid, bid);
  const o = f?.b.opts?.find((x) => x.id === optId);
  return f && o ? rewardOf(optCtx(f.e, f.b, o, R), R) : null;
}

function applyFx(st: GameState, R: Rules, e: LkEvent, b: LkBeat, o: LkOpt, t: ChatThread, at: number): void {
  const eff = R.link.fx[o.fx ?? 'w'] ?? {};
  const members = fxMembers(st, e, b);
  const evId = `chat:lk:${e.id}:${b.id}:${o.id}`;
  if (e.id.startsWith(OPEN_UP_PREFIX) && o.id === 'good') { // G5: 잘 받아 줌 = 경계 −12 (그렇지 못함은 변화 없음)
    applyEvent(st, { id: evId + ':open', day: st.day, minute: st.minute, kind: 'chat', deltas: members.map((m) => ({ kind: 'mgr' as const, member: m, axis: 'guard' as const, by: R.openUp.good })), contacts: [], memories: [] }, R);
  }
  if (members.length && Object.keys(eff).length) applyChatEffects(st, evId, members, choiceEffects(eff, R.chat.effectScale), R);
  addResult(t, at, payTalk(st, R, { key: evId, talkId: t.id, label: o.label, meta: rewardOf(optCtx(e, b, o, R), R), targets: reacting(st, e, b, o), split: true }));
}

/** 개인톡 · 단톡 답. chat.ts replyChat이 tpl 'lk:'면 여기로 넘김. */
export function lkReply(st: GameState, t: ChatThread, optId: string, R: Rules): boolean {
  const [eid, bid] = splitTpl(t.tpl);
  const f = beatOf(eid, bid);
  const es = st.link?.ev[eid];
  const o = f?.b.opts?.find((x) => x.id === optId);
  if (!f || !es || !o || t.status !== 'wait' || es.wait !== t.id) return false;
  const at = nextAt(st, t);
  t.chosen.push(optId);
  t.lines.push({ at, from: 'manager', text: o.label });
  t.lines.push(...build(st, es, o.lines ?? [], at + 1));
  (o.to ?? []).forEach((x, i) => addTo(st, es, `${t.id}:to${i}:${optId}`, x.room, x.lines, at + 1, f.e, f.b));
  if (o.pulse) feedLinkReaction(st, R, o.pulse.text, o.pulse.lines);
  applyFx(st, R, f.e, f.b, o, t, at + 2 + (o.lines?.length ?? 0));
  t.turn = -1; t.status = 'done';
  lkSync(st, R);
  return true;
}

// ── 전화 ───────────────────────────────────────────
/** 받기. answerCall이 script가 'lk:'면 여기로 넘김. */
export function lkAnswer(st: GameState, R: Rules): boolean {
  const ch = ensureChat(st);
  const c = ch.call;
  if (!c || (c.status !== 'ring' && c.status !== 'later')) return false;
  const [eid, bid] = splitTpl(c.script);
  const f = beatOf(eid, bid);
  const es = st.link?.ev[eid];
  if (!f || !es) return false;
  const at = Math.max(absNow(st), c.at);
  const vis = visibleOpts(st, R, f.b, es);
  if (!vis.length) { // 고를 답이 하나도 없으면 읽기만(멈춰 서지 않게)
    c.status = 'done'; es.callPick = 'read';
    ch.threads.push({ id: `${c.id}:talk`, kind: 'call', room: c.member, tpl: c.script, members: [c.member], at, lines: [{ at, from: 'system', text: CHAT.notes.callIn!, kind: 'note' }, ...build(st, es, f.b.lines, at + 1), { at: at + 99, from: 'system', text: CHAT.notes.callEnd!, kind: 'note' }], turn: -1, status: 'done', read: true, chosen: [], vars: {} });
    lkSync(st, R);
    return true;
  }
  const eff = Object.fromEntries((f.b.opts ?? []).map((o) => [o.id, R.link.fx[o.fx ?? 'w'] ?? {}]));
  const t: ChatThread = {
    id: `${c.id}:talk`, kind: 'call', room: c.member, tpl: c.script, members: [c.member], at,
    lines: [{ at, from: 'system', text: CHAT.notes.callIn!, kind: 'note' }, ...build(st, es, f.b.lines, at + 1)],
    turn: 0, status: 'wait', read: true, chosen: [], vars: { _hide: JSON.stringify((f.b.opts ?? []).filter((o) => !vis.includes(o)).map((o) => o.id)), _eff: JSON.stringify(eff) },
  };
  ch.threads.push(t);
  c.status = 'live';
  c.thread = t.id;
  return true;
}

export function lkCallOptions(st: GameState, R: Rules): { id: string; label: string }[] {
  const c = st.chat?.call;
  if (!c || c.status !== 'live') return [];
  const [eid, bid] = splitTpl(c.script);
  const f = beatOf(eid, bid);
  const es = st.link?.ev[eid];
  if(eid==='phone01'&&es&&!es.picks.open){
    const seen=st.visits?.some(v=>v.done&&v.place==='practice'&&(v.who??v.ids).includes('T01'));
    return firstQuestion.filter(o=>o.id!=='seen'||seen).map(({id,label})=>({id,label}));
  }
  return f && es ? visibleOpts(st, R, f.b, es).map((o) => ({ id: o.id, label: o.label })) : [];
}

/** 전화 답 하나의 효과 묶음(고르기 아래 한 줄 · hint.ts). */
export function lkCallEff(st: GameState, optId: string, R: Rules): Record<string, number> {
  const c = st.chat?.call;
  if (!c) return {};
  const [eid, bid] = splitTpl(c.script);
  const o = beatOf(eid, bid)?.b.opts?.find((x) => x.id === optId);
  return R.link.fx[o?.fx ?? 'w'] ?? {};
}

export function lkChoose(st: GameState, optId: string, R: Rules): boolean {
  const ch = ensureChat(st);
  const c = ch.call;
  if (!c || c.status !== 'live') return false;
  const [eid, bid] = splitTpl(c.script);
  const f = beatOf(eid, bid);
  const es = st.link?.ev[eid];
  const t = ch.threads.find((x) => x.id === c.thread);
  if(eid==='phone01'&&es&&t&&!es.picks.open){
    const choice=firstQuestion.find(o=>o.id===optId);
    if(!choice||!lkCallOptions(st,R).some(o=>o.id===optId))return false;
    es.picks.open=optId;
    const at=(t.lines.at(-1)?.at??absNow(st))+1;
    c.cursor=t.lines.filter(l=>l.kind!=='note'&&l.kind!=='result').length;
    t.lines.push({at,from:'manager',text:choice.label},...build(st,es,[...choice.lines!,...reveal],at+1));
    t.chosen.push(optId);
    return true;
  }
  const early=onPause(c)&&optId===earlyAnswer.id;
  const o:LkOpt|undefined = early ? {...earlyAnswer,fx:'n',lines:[['T03','아, 네. 그럼 내일 뵐게요.']]} :
    lkCallOptions(st, R).find((x) => x.id === optId) && f?.b.opts?.find((x) => x.id === optId);
  if (!f || !es || !t || !o) return false;
  if(c.script===scriptId){
    if(es.question)return false;
    es.question=startQuestion(t.at,optId);
    // 첫 줄은 수신 기록. 먼저 답하면 듣지 않은 문장은 통화 전문에도 남지 않는다.
    if(early)t.lines.splice(1+(c.cursor!+1));
  }
  const at = (t.lines.at(-1)?.at ?? absNow(st)) + 1;
  t.lines.push({ at, from: 'manager', text: o.label });
  const resp = build(st, es, o.lines ?? [], at + 1);
  t.lines.push(...resp);
  t.lines.push({ at: at + 1 + resp.length, from: 'system', text: CHAT.notes.callEnd!, kind: 'note' });
  (o.to ?? []).forEach((x, i) => addTo(st, es, `${t.id}:to${i}:${optId}`, x.room, x.lines, at + 1, f.e, f.b));
  if(early)addTo(st,es,t.id+':page','T03',f.b.missed??[],at+7+resp.length,f.e,f.b);
  t.chosen.push(optId);
  t.turn = -1; t.status = 'done';
  applyFx(st, R, f.e, f.b, o, t, at + 2 + resp.length);
  c.status = 'done';
  es.callPick = optId;
  lkSync(st, R);
  return true;
}

/** 놓친 전화의 멤버 글(missCall이 부재중 알림 줄 만든 뒤 부름). */
export function lkMissed(st: GameState, R: Rules, c: ChatCall, t: ChatThread): void {
  const [eid, bid] = splitTpl(c.script);
  const f = beatOf(eid, bid);
  const es = st.link?.ev[eid];
  if (!f || !es) return;
  t.lines.push(...build(st, es, f.b.missed ?? [], t.at + 10));
  es.callPick = 'missed';
  lkSync(st, R);
}

// ── 뽑기 ───────────────────────────────────────────
/** 새 사건의 문. 툴에서 옮긴 사건은 원고의 날(day:) 대신 옮긴 때를 본다. orig = 원고 밖에서 보던 날 조건 */
const starts = (st: GameState, R: Rules, ev: string, e: LkEvent, orig = true) =>
  moved(st, ev, orig) && open(st, ev) && e.gate.every((c) => (!!movedAt(ev) && /^!?day:/.test(c)) || test(st, R, c));
interface Cand { e: LkEvent; es: LkEvState | null; b: LkBeat; i: number }

/** 장면 i부터 건너뛸 것을 건너뛰고 지금 보낼 장면 하나. 기다려야 하면 'wait', 끝이면 null. */
function nextBeat(st: GameState, R: Rules, e: LkEvent, es: LkEvState): { b: LkBeat; i: number } | 'wait' | null {
  while (es.i < e.beats.length) {
    const b = e.beats[es.i]!;
    if (b.if && !b.if.every((c) => test(st, R, c, es))) { es.picks[b.id] = 'skip'; es.i++; continue; }
    if (b.req && !b.req.every((c) => test(st, R, c, es))) {
      es.reqSince ??= st.day;
      if (st.day - es.reqSince < LR(R).reqGive) return 'wait';
      es.picks[b.id] = 'skip'; es.i++; es.reqSince = undefined; continue;
    }
    es.reqSince = undefined;
    return { b: delivery(e.id,b), i: es.i };
  }
  es.done = true;
  return null;
}

const stampAt = (st: GameState, rng: Rng, night: boolean, R: Rules) => night ? st.day * 1440 + Math.max(st.minute, R.chat.call.nightFrom) + rng.int(0, 60) : absNow(st) + rng.int(5, 60);

function closedFor(st: GameState, b: LkBeat): boolean {
  const room = roomOf(b);
  return isMemberRoom(st, room) && st.chat?.closed[room] !== undefined;
}

export function send(st: GameState, R: Rules, rng: Rng, c: Cand): void {
  const ch = ensureChat(st);
  const L = ensureLink(st);
  const { e, b } = c;
  let es = c.es;
  if (!es) {
    es = L.ev[e.id] = { start: st.day, i: c.i, due: st.day, wait: null, picks: {}, done: false };
    for (let k = 0; k < c.i; k++) es.picks[e.beats[k]!.id] = 'skip'; // 처음부터 건너뛴 장면
    if (e.gate.includes('praise2')) { const k = CHAT.first.kinds.find((x) => x.id === 'praise'); if (k) es.facts = { 칭찬: k.text }; }
    if(!e.id.startsWith('phone')) L.lastStart = st.day;
  }
  const td = L.today.day === st.day ? L.today : { day: st.day, n: 0, c: 0 };
  L.today = { day: st.day, n: td.n + (b.ch === 'call' ? 0 : 1), c: td.c + (b.ch === 'call' ? 1 : 0) };
  const night = b.ch === 'call' || !!b.night;
  const at = stampAt(st, rng, night, R);
  const room = roomOf(b);
  if (b.ch === 'call') {
    ch.callDay = st.day;
    ch.call = { id: `call${st.day}:${b.who}:lk${e.id}`, member: b.who!, script: `lk:${e.id}:${b.id}`, at, status: 'ring', urgent: false, thread: null };
    es.wait = ch.call.id;
    return;
  }
  const vis = visibleOpts(st, R, b, es);
  const eff = Object.fromEntries((b.opts ?? []).map((o) => [o.id, R.link.fx[o.fx ?? 'w'] ?? {}]));
  const t: ChatThread = {
    id: `lk:${e.id}:${b.id}`, kind: isMemberRoom(st, room) || room === 'group' ? 'member' : 'outsider', room, tpl: `lk:${e.id}:${b.id}`, members: fxMembers(st, e, b).slice(0, 1), at,
    lines: build(st, es, b.lines, at), turn: vis.length ? 0 : -1, status: vis.length ? 'wait' : 'read', read: false, chosen: [],
    vars: { _hide: JSON.stringify((b.opts ?? []).filter((o) => !vis.includes(o)).map((o) => o.id)), _eff: JSON.stringify(eff) },
  };
  ch.threads.push(t);
  if (vis.length) es.wait = t.id;
  else settle(st, R, e, es, 'read');
}

/** 아침(톡) · 밤(전화 · 밤 톡) 뽑기 뒤에 한 번. 하루 톡 perDay통 + 전화 1통(일반 전화와 합쳐 하루 1통, chat.ts callDay). 앞 장면의 이어짐이 새 사건보다 먼저. */
export function lkDraw(st: GameState, R: Rules, when: 'morning' | 'night'): void {
  if (!R.link || !chatOpen(st, R)) return;
  const early = st.day < LR(R).firstDay; // 옮긴 것이 있으면 첫날 전에도 본다
  if (early && !LINK.events.some((e) => movedAt('LINK/' + e.id)) && !firstCalls.some((e) => movedAt('CALL/' + e.id))) return;
  const L = ensureLink(st);
  lkSync(st, R);
  const ch = ensureChat(st);
  const td = L.today.day === st.day ? L.today : { day: st.day, n: 0, c: 0 };
  const msgOk = td.n < LR(R).perDay;
  if (!msgOk && td.c >= 1) return;
  const fits = (b: LkBeat) => when === 'night' ? b.ch === 'call' || !!b.night : b.ch !== 'call' && !b.night;
  const callOk = !(ch.callDay === st.day || !callOpen(st, R) || hasBlocking(st) || (ch.call && ['ring', 'live', 'later'].includes(ch.call.status)));
  const groupOk = featureOpen(st, 'social', R) && st.members.length >= 2;
  // 같은 방의 선연락 뒤에 숨겨진 채 답장 기한이 지나지 않도록 발송 전부터 기다린다.
  const busyRooms=new Set(ch.threads.filter(t=>recentDailyPing(t,absNow(st))).map(t=>t.room));
  const ok = (b: LkBeat) => fits(b) && (b.ch==='call'||!busyRooms.has(roomOf(b))) && !closedFor(st, b) && (b.ch === 'call' ? callOk && td.c < 1 : msgOk) && (b.ch !== 'group' || groupOk);
  const order=allEvents();
  const rank = (e: LkEvent) => order.indexOf(e);
  // 1) 이미 시작한 사건의 다음 장면
  const due: Cand[] = [];
  for (const e of allEvents()) {
    const es = L.ev[e.id];
    if (!es || es.done || es.wait || es.due > st.day) continue;
    const n = nextBeat(st, R, e, es);
    if (n === 'wait' || !n) continue;
    // 전화를 오래 못 걸었으면 놓친 것으로 치고 멤버 글만 남김
    if (n.b.ch === 'call' && n.b.missed?.length && st.day - es.due >= LR(R).callWait && when === 'morning') { dueMissed(st, R, e, es, n.b); continue; }
    if (ok(n.b)) due.push({ e, es, b: n.b, i: n.i });
  }
  if (due.length) { due.sort((a, b) => rank(a.e) - rank(b.e)); return withRng(st, (rng) => send(st, R, rng, due[0]!)); }
  // 승재의 참고 영상은 5~7주차에 한 번. 이틀 뒤의 전화와 같은 사건으로 보존한다.
  const ref=firstCalls[0]!;
  if(when==='morning'&&st.firstWeek08?.free&&freeEpisodeLeft(st)&&!L.ev[ref.id]&&has(st,'T01')&&starts(st,R,'CALL/'+ref.id,ref,!early)&&ok(ref.beats[0]!)&&L.lastStart!==st.day&&
     taskCount(st,'train_team4|practice_group|train_solo')>=2){
    return withRng(st,rng=>send(st,R,rng,{e:ref,b:ref.beats[0]!,es:null,i:0}));
  }
  // 2) 새 사건
  if (L.lastStart + LR(R).startGap > st.day) return;
  const fresh: Cand[] = [];
  for (const e of LINK.events) {
    if (L.ev[e.id] || !starts(st, R, 'LINK/' + e.id, e, !early) || !e.members.every((id) => has(st, id))) continue;
    const probe: LkEvState = { start: st.day, i: 0, due: st.day, wait: null, picks: {}, done: false };
    const n = nextBeat(st, R, e, probe);
    if (n === 'wait' || !n) continue;
    if (ok(n.b)) fresh.push({ e, es: null, b: n.b, i: n.i });
  }
  if (!fresh.length) return;
  withRng(st, (rng) => {
    if (rng.next() >= LR(R).startP) return;
    send(st, R, rng, fresh[0]!);
  });
}

/** 옮긴 사건 · 전화를 오늘 꼭 보낸다(하루 몫 · 간격 · 확률 · 순서는 건너뜀) */
export function lkForce(st: GameState, R: Rules, ev: string): Sent {
  const id = ev.slice(ev.indexOf('/') + 1), e = allEvents().find((x) => x.id === id);
  if (!e) return false;
  const L = ensureLink(st);
  if (L.ev[id]) return 'sent';
  if (!e.members.every((m) => has(st, m)) || !condOk(st, ev) || !e.gate.every((c) => /^!?day:/.test(c) || test(st, R, c))) return false;
  const n = nextBeat(st, R, e, { start: st.day, i: 0, due: st.day, wait: null, picks: {}, done: false });
  if (n === 'wait' || !n) return false;
  const b = n.b, room = roomOf(b), ch = ensureChat(st);
  if (closedFor(st, b) || b.ch === 'group' && !(featureOpen(st, 'social', R) && st.members.length >= 2)) return false;
  if (b.ch === 'call') {
    if (!callOpen(st, R)) return false;
    if (st.phase !== 'night' || hasBlocking(st) || ch.call && ['ring', 'live', 'later'].includes(ch.call.status)) return 'wait';
  } else {
    if (b.night && st.phase !== 'night') return 'wait';
    if (e.id.startsWith('phone') && ch.call && ['ring','live','later'].includes(ch.call.status)) return 'wait';
    if (ch.threads.some(t => t.room === room && (t.status === 'wait' || recentDailyPing(t, absNow(st))))) return 'wait';
  }
  withRng(st, (rng) => send(st, R, rng, { e, es: null, b, i: n.i }));
  return 'sent';
}

function dueMissed(st: GameState, R: Rules, e: LkEvent, es: LkEvState, b: LkBeat): void {
  const ch = ensureChat(st);
  const room = b.who!;
  const at = absNow(st) + 5;
  ch.threads.push({
    id: `lk:${e.id}:${b.id}:late`, kind: 'member', room, tpl: `lk:${e.id}:${b.id}:late`, members: [room], at,
    lines: build(st, es, b.missed ?? [], at), turn: -1, status: 'read', read: false, chosen: [], vars: {},
  });
  settle(st, R, e, es, 'missed');
}

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

export { arrived };

// 해당 기간 중 조건이 맞는 첫날 밤에 건다. 먼저 편성된 관계 전화는 그대로 두고 첫 팀은 같은 원고를 재생하지 않는다.
// 구버전에서 이미 접한 편도 무료분 두 자리 안에 센다.
function freeEpisodeLeft(st:GameState){
  return st.day>=56||firstCalls.filter(e=>st.link?.ev[e.id]).length<2;
}
export function drawFirstCall(st:GameState,R:Rules,rng:Rng,blocked:Set<string>){
  const L=ensureLink(st);
  if(!freeEpisodeLeft(st))return false;
  const valid=firstCalls.filter(e=>{
    const b=e.beats[0]!;
    return b.ch==='call'&&!L.ev[e.id]&&has(st,b.who!)&&!blocked.has(b.who!)&&
      !closedFor(st,b)&&starts(st,R,'CALL/'+e.id,e);
  });
  const e=valid[0]; // 각 기간에는 한 편만 열림
  if(!e)return false;
  const b=delivery(e.id,e.beats[0]!);
  if (b.ch==='dm') {
    const chat=ensureChat(st);
    if (L.today.day===st.day && L.today.n>=LR(R).perDay) return false;
    if (chat.threads.some(t=>t.room===b.room && (t.status==='wait'||recentDailyPing(t,absNow(st))))) return false;
  }
  send(st,R,rng,{e,b,es:null,i:0});
  return true;
}
