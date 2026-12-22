import {contact} from './link-scenes';
import {activeScript} from './chat';
// 선택지 효과 한 줄(DEC-099 D안 「한 줄 문장」). 화면 · 브라우저 API를 쓰지 않는다. 난수 없음(같은 상태 → 같은 문장).
// 효과 사전(effects)의 키 · 부호 · 크기 띠(rules hint.bands)로 data/hints.json 조각을 골라 문장 하나로 잇는다.
//   앞 문장 = 멤버 · 쌍 · 대표 · 팬 쪽 짐작(「~것 같다」, 조각 maxClauses개까지), 뒤 문장 = 나 · 돈(사실 꼴).
//   판정이 있으면 성공 쪽만 「잘되면 」, 매니저 기술이 필요하면 「· 필요: 협상」(기술 이름만, 단계 숫자 없음).
// 숫자 · 숨김 값 이름(라포 · 가드 · 케미 · 콤비 · 크랙 · 충성 · 기질 · 화법 · 포텐)은 글에 안 나옴. 모르는 키 · 효과 없음 → 빈 글.
import hintsJson from '../../data/hints.json';
import type { Rules } from './config';
import type { Effects } from './effects';
import { mergeEffects, preDebutKey } from './effects';
import { skillHint } from './talk';
import { rewardOf } from './talk';
import { CHAT, arrived, replyReward, callOpen, chatOpen, firstLeft, firstReplyRepeats, firstStreak, isClosed, liveCall, sentFirstToday, choiceEffects, tplOf } from './chat';
import { statusAskReady } from './link-status';
import type { ChatThread } from './chat-model';
import { SKILL_NAME } from './manager';
import type { GameState } from './model';
import { approachOf, taskDef } from './tasks';
import { conceptMeetingOpen } from './concept';
import { lkCallEff, lkReward } from './link-events';
import { groupNameEffects, groupVoteOpen } from './naming';
import { hashStr } from './rng';
import { josa } from '../text/josa';

interface Form { c: string; f: string; who?: string }
interface PieceDef { band: string; who?: string; tail?: boolean; '+'?: Form; '-'?: Form }
interface HintData {
  size: Record<'small' | 'normal' | 'big' | 'fade', string>;
  judged: string; fadeLead: string; need: string;
  subject: Record<'all' | 'others' | 'ceo' | 'me' | 'two' | 'many', string>;
  pieces: Record<string, PieceDef>;
  notes: Record<string, string>;
}
export const HINTS = hintsJson as unknown as HintData;

export interface HintOpts {
  /** 효과를 받는 멤버(m. · opair. · pair.의 대상). */
  members?: string[];
  /** 판정이 있는 선택지(성공 쪽 효과를 넘김) → 「잘되면 」. */
  judged?: boolean;
  /** 필요한 매니저 기술(id → 단계). 이름만 붙임. */
  need?: Record<string, number>;
  /** 먼저 보내기를 연달아 보냄 → 「어제도 보내서 덜 …」. */
  fade?: boolean;
  /** 맨 끝에 붙는 짧은 말(「밤에만」). */
  note?: string;
  /** 대상 멤버가 첫 조각이어도 이름을 씀(누구 얘기인지 화면에 없을 때). */
  name?: boolean;
}

interface Piece { who: string; form: Form; size: 'small' | 'normal' | 'big'; w: number; order: number; tail: boolean }

const MEMBER_SCOPE = new Set(['m', 'all', 'others']);

function sizeOf(abs: number, band: string, R: Rules): { size: Piece['size']; w: number } {
  const b = R.hint.bands[band] ?? { small: 0, big: 1 };
  return { size: abs < b.small ? 'small' : abs >= b.big ? 'big' : 'normal', w: abs / (b.big || 1) };
}

function pieces(eff: Effects, members: string[], R: Rules): Piece[] {
  const out: Piece[] = [];
  let order = 0;
  for (const [k, v] of Object.entries(eff)) {
    order++;
    if (!v || !Number.isFinite(v) || k.includes(':')) continue; // 기억 태그 · 풀기는 숨김
    const [scope0, stat] = k.split('.') as [string, string | undefined];
    const scope = scope0 === 'team' ? 'pair' : scope0; // 4인 합동 연습의 team.* = 쌍 효과와 같은 말
    let key = scope0 === 'team' ? `pair.${stat}` : k;
    let who = '';
    if (MEMBER_SCOPE.has(scope) && stat) {
      key = `member.${stat}`;
      who = scope === 'others' && !members.length ? 'all' : scope;
      if (scope === 'm' && !members.length) continue; // 대상이 없으면 안 일어남
    }
    if ((scope === 'pair' || scope === 'team' || k === 'rival') && members.length < 2) continue;
    if (scope === 'opair' && !members.length) continue;
    const def = HINTS.pieces[key];
    const form = def?.[v > 0 ? '+' : '-'];
    if (!def || !form) continue;
    const { size, w } = sizeOf(Math.abs(v), def.band, R);
    out.push({ who: form.who ?? def.who ?? who, form, size, w, order, tail: !!def.tail });
  }
  return out;
}

const subj = (st: GameState, who: string, members: string[]): string => {
  const S = HINTS.subject;
  if (who === 'm') {
    if (members.length === 1) return st.members.find((m) => m.id === members[0])?.name ?? S.many;
    return members.length === 2 ? S.two : S.many;
  }
  return (S as Record<string, string>)[who] ?? '';
};

/** 조각을 잇는다. 주어가 바뀌면 「, 주어는 」. 크기 말이 바로 앞과 같으면 한 번만. */
function join(st: GameState, list: Piece[], members: string[], o: { omitFirstM: boolean; fade: boolean }): string {
  let out = '';
  let prevWho: string | null = null;
  let prevAdv: string | null = null;
  list.forEach((p, i) => {
    const last = i === list.length - 1;
    let adv = o.fade ? HINTS.size.fade : HINTS.size[p.size];
    if (adv && adv === prevAdv && p.who === prevWho) adv = '';
    else prevAdv = adv || prevAdv;
    const text = (last ? p.form.f : p.form.c).replace('{adv}', adv);
    const newWho = p.who !== prevWho;
    const omit = !p.who || (i === 0 && p.who === 'm' && o.omitFirstM) || !newWho;
    const s = omit ? '' : subj(st, p.who, members);
    const head = s ? `${s}${josa(s, '은/는')} ` : '';
    out += (i === 0 ? '' : newWho ? ', ' : ' ') + head + text;
    prevWho = p.who;
  });
  return out ? `${out}.` : '';
}

const needWords = (need: Record<string, number> | undefined) =>
  need ? Object.keys(need).map((k) => SKILL_NAME[k] ?? '').filter(Boolean).join(' · ') : '';

/** 효과 사전 → 한 줄. 없으면 ''. */
export function effectHint(st: GameState, eff: Effects | undefined, R: Rules, o: HintOpts = {}): string {
  const members = o.members ?? [];
  const now: Effects = {}; // pre.<키>(데뷔 전에만)는 데뷔 전엔 <키>로, 데뷔 뒤엔 뺌 — 실제 적용(effects.ts)과 같게
  for (const [k0, v] of Object.entries(eff ?? {})) { const k = preDebutKey(st, k0); if (k !== null) now[k] = (now[k] ?? 0) + v; }
  const all = pieces(now, members, R);
  const rank = (a: Piece, b: Piece) => b.w - a.w || a.order - b.order;
  const max = Math.max(1, R.hint.maxClauses);
  // 앞 문장: 큰 것부터 max개 고른 뒤 주어끼리 모이게(대상 멤버 → 멤버들 → 쌍 · 팬 → 대표) 다시 줄 세움
  const whoRank: Record<string, number> = { m: 0, all: 1, others: 1, '': 2, ceo: 3 };
  const main = all.filter((p) => !p.tail).sort(rank).slice(0, max).sort((a, b) => (whoRank[a.who] ?? 2) - (whoRank[b.who] ?? 2) || rank(a, b));
  const tail = all.filter((p) => p.tail).sort(rank).slice(0, max).sort((a, b) => (a.who === 'me' ? 0 : 1) - (b.who === 'me' ? 0 : 1));
  let lead = join(st, main, members, { omitFirstM: !o.name, fade: !!o.fade });
  if (lead && o.fade) lead = HINTS.fadeLead + lead;
  if (lead && o.judged) lead = HINTS.judged + lead;
  const back = join(st, tail, members, { omitFirstM: false, fade: false });
  const parts = [[lead, back].filter(Boolean).join(' ')];
  const nw = needWords(o.need);
  if (nw) parts.push(HINTS.need + nw);
  if (o.note) parts.push(o.note);
  return parts.filter(Boolean).join(' · ');
}

// ── 선택지 종류별 ─────────────────────────────────
interface OptionLike { need?: Record<string, number>; effects?: Effects; check?: unknown; success?: Effects }

/** 사건 · 공백기 사건 선택지. 판정이 있으면 성공 쪽 + 「잘되면」. */
export function optionHint(st: GameState, o: OptionLike, members: string[], R: Rules): string {
  return effectHint(st, o.check ? o.success : o.effects, R, { members, judged: !!o.check, need: o.need });
}

/** 채팅 답(threadOptions의 id). 단톡 끼어들기는 분위기가 살면(잘되면) 쪽. 선 긋기 기본 답은 그 답의 효과. */
export function replyHint(st: GameState, t: ChatThread, optId: string, R: Rules): string {
  const scale = R.chat.effectScale;
  if (t.kind === 'group') {
    const g = CHAT.group.find((x) => x.id === t.tpl);
    if (!g || optId !== 'join') return '';
    return effectHint(st, choiceEffects(g.join.good.eff, scale), R, { members: t.members, judged: true });
  }
  const turn = tplOf(t)?.turns?.[t.turn];
  if (!turn) return '';
  const idx = turn.replies.findIndex((r, i) => (r.id ?? `r${i}`) === optId);
  const r = idx >= 0 ? turn.replies[idx] : optId === 'line' ? CHAT.lineDefault[lineIndex(t)] : undefined;
  if (!r) return '';
  const who = t.kind === 'outsider' ? [] : t.members.slice(0, 1);
  const other = t.vars['_other'];
  return effectHint(st, choiceEffects(r.eff, scale), R, { members: other && who.length ? [...who, other] : who });
}
// chat.ts threadOptions와 같은 고르기(선 긋기 답이 데이터에 없을 때 붙는 기본 답)
const lineIndex = (t: ChatThread) => hashStr(t.id + t.turn) % CHAT.lineDefault.length;

/** 걸려 온 전화 안의 답. */
export function callReplyHint(st: GameState, optId: string, R: Rules): string {
  const c = liveCall(st);
  if (c?.script.startsWith('lk:')) return effectHint(st, choiceEffects(lkCallEff(st, optId, R), R.chat.effectScale), R, { members: [c.member] }); // LINK 관계 전화(link-events.ts)
  const def = c && activeScript(c);
  const r = def?.choices.find((x, i) => (x.id ?? `r${i}`) === optId);
  return c && r ? effectHint(st, choiceEffects(r.eff, R.chat.effectScale), R, { members: [c.member] }) : '';
}

/** 먼저 보내기 종류(멤버 방 안). 연달아 보내면 「덜」, 전화는 「밤에만」. */
export function firstHint(st: GameState, to: string, kind: string, R: Rules): string {
  const k = CHAT.first.kinds.find((x) => x.id === kind);
  if (!k) return '';
  const streak = firstStreak(st, to);
  const scale = R.chat.effectScale * Math.pow(R.chat.first.fade, streak);
  return effectHint(st, choiceEffects(k.eff, scale), R, { members: [to], fade: streak > 0, note: kind === 'call' ? HINTS.notes.callNight : undefined });
}
/** 전화 걸기를 지금 누를 수 있나(기능이 열렸고 · 오늘 안 걸었고 · 다른 통화가 없음). */
export function firstCallReady(st: GameState, R: Rules): boolean {
  const c = st.chat?.call;
  return callOpen(st, R) && st.chat?.callDay !== st.day && c?.status !== 'ring' && c?.status !== 'live';
}

/** 멤버 방 안 「먼저 보내기」 선택지(DEC-099). 답할 톡 · 사건이 없고, 남은 횟수가 있고, 방이 닫히지 않았을 때만. 아니면 null. */
export interface FirstChoice { id: string; label: string; hint: string; skill: string; disabled: boolean }
export function firstChoices(st: GameState, room: string, R: Rules): { left: number; kinds: FirstChoice[] } | null {
  if (!chatOpen(st, R) || !st.members.some((m) => m.id === room) || isClosed(st, room)) return null;
  const left = firstLeft(st, R);
  if (left <= 0) return null;
  const waiting = (st.chat?.threads ?? []).some((t) => t.room === room && t.status === 'wait' && t.kind !== 'call' && arrived(st, t));
  const inc = st.incidents.some((i) => i.status === 'open' && st.inbox.some((m) => m.incident === i.uid && m.channel === 'dm' && m.from === room));
  if (waiting || inc) return null;
  const callReady = firstCallReady(st, R);
  return {
    left,
    kinds: CHAT.first.kinds.filter(k=>contact(st,room,k.id)).sort((a, b) => Number(b.id === 'status_ask') - Number(a.id === 'status_ask')) // 상태 보고 묻기는 열렸을 때 맨 위(link-status §C)
      .filter((k) => k.id === 'status_ask' ? statusAskReady(st, room, R) && !sentFirstToday(st, room, k.id) : k.id === 'call' || !sentFirstToday(st, room, k.id) && !firstReplyRepeats(st, room, k.id, R)).map((k) => ({ id: k.id, label: k.label, hint: firstHint(st, room, k.id, R), skill: firstSkill(st, room, k.id, R), disabled: k.id === 'call' && !callReady })),
  };
}

/** 하루 업무 카드 · 방식. 판정 없는 고정 메뉴는 「잘되면」 없이. */
export function taskHint(st: GameState, task: string, approach: string | null, members: string[], R: Rules): string {
  const t = taskDef(task);
  if (!t) return '';
  const a = (approach && approachOf(t, approach)) || t.approaches[0];
  const sc = a?.scale ?? 1;
  const succ: Effects = Object.fromEntries(Object.entries(t.success).map(([k, v]) => [k, v * sc]));
  let grow: Effects = {};
  if (a?.grow && a.grow !== 'weakest' && succ['m.grow']) { grow = { [`m.grow@${a.grow}`]: succ['m.grow'] }; delete succ['m.grow']; }
  const eff = mergeEffects(succ, grow, a?.always);
  return effectHint(st, eff, R, { members, judged: !t.nocheck, need: a?.need });
}

/** 콘셉트 회의: push = 카드 밀기 · members = 멤버 뜻 전하기 · ceo = 대표에 맡기기. */
export function conceptHint(st: GameState, how: 'push' | 'members' | 'ceo', card: string | null, R: Rules): string {
  const mt = conceptMeetingOpen(st);
  if (!mt) return '';
  const C = R.team.concept;
  if (how === 'ceo') return effectHint(st, { 'co.trust': C.trust.ceo }, R);
  if (how === 'members') return effectHint(st, { 'all.rapport': C.rapport.members, 'co.trust': C.trust.members }, R);
  if (!card || card === mt.ceoPick) return '';
  const wanted = st.members.filter((m) => mt.wants[m.id] === card).map((m) => m.id);
  return effectHint(st, { ...(wanted.length ? { 'm.rapport': C.rapport.pushWanted } : {}), 'co.trust': C.trust.push }, R, { members: wanted, name: true });
}

/** 그룹명 투표 후보 i. */
export function groupNameHint(st: GameState, cand: number, R: Rules): string {
  const v = groupVoteOpen(st);
  if (!v) return '';
  const { eff, members } = groupNameEffects(v, cand, R);
  return effectHint(st, eff, R, { members, name: true });
}

/** 복면 예능 비밀 유지(입단속 · 모른 척 · 먼저 흘리기). */
export function leakHint(st: GameState, choice: string, member: string | null, R: Rules): string {
  const K = R.life.masked.leak;
  if (choice === 'hush') return member ? effectHint(st, { 'm.guard': K.hush.guard }, R, { members: [member], name: true }) : '';
  if (choice === 'tease') return effectHint(st, { 'group.popularity': K.tease.popularity, 'co.trust': K.tease.trust }, R);
  return '';
}

// ── 답 앞의 기술 이름(DEC-138): 관계 증감은 답 뒤에 공개, 답 앞에는 기술 이름만 작게. 한도를 다 쓴 날 · 이미 지급한 대화는 빈 글 ──
export function replySkill(st: GameState, t: ChatThread, optId: string, R: Rules): string {
  return skillHint(st, R, replyReward(st, t, optId, R), t.id);
}
export function callSkill(st: GameState, optId: string, R: Rules): string {
  const c = liveCall(st);
  if (!c) return '';
  const th = st.chat?.threads.find((x) => x.id === c.thread);
  if (c.script.startsWith('lk:')) return th ? skillHint(st, R, lkReward(st, th, optId, R), th.id) : '';
  const def = activeScript(c);
  const r = def?.choices.find((x, i) => (x.id ?? `r${i}`) === optId);
  if (!def || !r) return '';
  return skillHint(st, R, rewardOf({ key: `call:${def.id}:${optId}`, label: r.label, kind: 'call', topic: def.id, tone: r.tone, eff: r.eff, inline: r.skill || r.rel || r.try ? { skill: r.skill, rel: r.rel, try: r.try } : undefined }, R), c.id);
}
export function firstSkill(st: GameState, to: string, kind: string, R: Rules): string {
  const k = CHAT.first.kinds.find((x) => x.id === kind);
  if (!k || firstStreak(st, to) > 0) return '';
  return skillHint(st, R, rewardOf({ key: `first:${kind}`, label: k.label, kind: 'first', topic: kind, eff: k.eff }, R), `first:${to}:${st.day}:${kind}`);
}
