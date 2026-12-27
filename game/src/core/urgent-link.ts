import {prepareUrgent,branches} from './link-memory';
// DEC-227 급한 일을 LINK로: 손패의 급한 카드마다 그 멤버(바깥 반응은 대표)가 먼저 말을 걸고, 답 「yes」가 들어주기.
// DEC-235: 들어주면 일정 칸에 넣지 않고 그날 일정 전에 30분.
// 화면 · 브라우저 API를 쓰지 않는다. 대화 글은 data/urgent-link.json 그대로. 효과는 그 30분을 처리할 때(day.ts runUrgent) 반영하며, 답 자체는 아무 값도 바꾸지 않는다.
// 카드와 대화의 연결은 thread.vars.card(카드 uid) 하나 — 저장 형식은 그대로.
// vars: card = 카드 uid · shut = 잠시 닫기 전 turn(일정에 있거나 같은 사건이 열린 동안).
import DATA from '../../data/urgent-link.json';
import TEXT from '../../data/home-a.json';
import type { ChatThread } from './chat-model';
import { absNow, arrived, ensureChat, linkOpen, paceCasualChat, relativeName, roomTail } from './chat';
import type { Rules } from './config';
import { cardTitle, defaultApproach, HAND_DATA } from './hand';
import type { GameState, HandCard } from './model';
import { durationText } from './offer-card';
import { hashStr } from './rng';
import type { Job } from './studio';
import { forcedApproach } from './tasks';
import { render } from '../text/josa';
import { when } from './story-mark';

type Say = { ask: string[]; yes: { say: string; reply: string[] }; no: { say: string; reply: string[] } };
const SCRIPTS = DATA as unknown as Record<string, Record<string, Say>>;
const T = TEXT.urgent;
const PREFIX = 'urgent:';

export const isUrgentLink = (t: ChatThread) => !!t.tpl?.startsWith(PREFIX);
/** 「지금은 안 넣는」 답 뒤: 방에 yes 하나만 남음. 답할 일 수에는 세지 않는다. */
export const urgentHeld = (t: ChatThread) => t.turn === 1 && isUrgentLink(t);

const member = (s: GameState, id: string) => s.members.find((m) => m.id === id);
const cardOf = (s: GameState, t: ChatThread) => s.hand?.cards.find((c) => c.uid === t.vars.card);
const needOf = (t: ChatThread) => t.tpl.slice(PREFIX.length).split(':')[0]!;
const scriptOf = (t: ChatThread): Say | undefined => SCRIPTS[needOf(t)]?.[t.room === 'ceo' ? 'ceo' : t.members[0]!];

/** 이 카드를 먼저 보낼 수 있는 사람들(바깥 반응은 대표). */
function senders(s: GameState, c: HandCard): string[] {
  const need = c.need ?? '';
  const due = (id: string) => when(s, `URGENT/${need}:${id}`); // 툴에서 날을 옮긴 말은 그때만. 아니면 HOME 카드로
  if (need === 'opinion') return SCRIPTS[need]?.ceo && due('ceo') ? ['ceo'] : [];
  return c.members.filter((id) => !!member(s, id) && !!SCRIPTS[need]?.[id] && s.chat?.closed[id] === undefined && due(id));
}
/** 이 급한 카드를 LINK에서 묻는가. 아니면(LINK 잠김 · 닫힌 방 · 글 없음) HOME 카드에서 바로 넣는다. */
export const linkAsks = (s: GameState, R: Rules, c: HandCard | undefined) =>
  !!c && c.kind === 'urgent' && linkOpen(s, R) && senders(s, c).length > 0;

/** 이번 주 일정(지난 날 제외) 또는 오늘 손패 칸에 이미 들어 있는 카드. */
export function inPlan(s: GameState, uid: string): boolean {
  if (Object.values(s.hand?.slots ?? {}).some((p) => p?.type === 'card' && p.card === uid)) return true;
  const w = s.studio;
  if (!w || w.week !== Math.floor(s.day / 7)) return false;
  const has = (j?: Job) => j?.card === uid;
  if (w.day === s.day && w.jobs.some(has)) return true;
  const today = s.day % 7;
  return [...Object.entries(w.calendar ?? {}), ...Object.entries(w.afternoons ?? {})].some(([d, j]) => Number(d) > today && has(j));
}
/** 같은 멤버 · 같은 이유의 사건이 열려 있으면 사건이 먼저. */
function incidentFirst(s: GameState, c: HandCard): boolean {
  const id = HAND_DATA.urgent.find((u) => u.id === c.need)?.incident;
  return s.incidents.some((i) => i.status === 'open' && i.id === id && (!c.members.length || i.members.some((m) => c.members.includes(m))));
}
const waiting = (s: GameState, c: HandCard) => c.expires >= s.day && !inPlan(s, c.uid) && !incidentFirst(s, c);
export const urgentLive = (s: GameState, t: ChatThread) => {
  const c = cardOf(s, t);
  return !!c && waiting(s, c);
};

/** 손패와 LINK를 맞춤: 새 급한 카드는 한 번만 말 걸기 · 카드가 끝나면 닫기 · 다른 곳에서 넣었거나 사건이 열린 동안은 잠시 닫기. 벌점 없음. */
export function syncUrgentLink(s: GameState, R: Rules): void {
  const cards = s.hand?.cards ?? [];
  if (!s.chat && !cards.some((c) => c.kind === 'urgent')) return;
  if (!linkOpen(s, R)) return;
  const ch = ensureChat(s);
  for (const t of ch.threads) {
    if (!isUrgentLink(t)) continue;
    const c = cardOf(s, t);
    if (!c || c.expires < s.day) {
      if (t.status === 'wait') { t.status = 'ignored'; t.turn = -1; }
      delete t.vars.shut;
    } else if (!waiting(s, c)) {
      if (t.status === 'wait') { t.vars.shut = String(t.turn); t.status = 'done'; t.turn = -1; }
    } else if (t.vars.shut !== undefined) {
      t.status = 'wait'; t.turn = Number(t.vars.shut);
      delete t.vars.shut;
    }
  }
  for (const c of cards) {
    if (!linkAsks(s, R, c) || !waiting(s, c) || ch.threads.some((t) => t.vars.card === c.uid)) continue;
    const who = senders(s, c);
    const from = who[hashStr(PREFIX + c.uid + ':' + s.rng) % who.length]!;
    const other = c.members.find((id) => id !== from);
    const members = from === 'ceo' ? [] : [from, ...c.members.filter((id) => id !== from)];
    const vars: Record<string, string> = { card: c.uid, 이름: member(s, from)?.name ?? '' };
    if (other && from !== 'ceo') vars.상대 = relativeName(s, from, other);
    const at = Math.max(absNow(s), roomTail(s, from) + 1);
    const script = SCRIPTS[c.need!]![from]!;
    ch.threads.push({
      id: `c${s.day}.${ch.seq++}:${PREFIX}${c.need}:${c.uid}`, kind: from === 'ceo' ? 'outsider' : 'member', room: from,
      tpl: `${PREFIX}${c.need}`, members, at, lines: script.ask.map((x, i) => ({ at: at + i, from, text: fill(s, x, vars) })),
      turn: 0, status: 'wait', read: false, chosen: [], vars,
    });
    prepareUrgent(s,ch.threads.at(-1)!);
  }
}
const fill = (s: GameState, text: string, vars: Record<string, string>) =>
  render(text, { 그룹: s.group.name, 회사: s.company.name, ...vars }) ?? text.replace(/\{[^}]*\}/g, '');

export function urgentOptions(s: GameState, t: ChatThread): { id: string; label: string; line: boolean }[] {
  const script = scriptOf(t);
  if (!script || !urgentLive(s, t)) return [];
  const yes = { id: 'yes', label: fill(s, script.yes.say, t.vars), line: false };
  return t.turn === 0 ? [yes, { id: 'no', label: fill(s, script.no.say, t.vars), line: false }] : [yes];
}

/** HOME 「답할 일」 칩: 아직 답하지 않은 급한 톡(방마다 하나). */
export function urgentAsks(s: GameState): ChatThread[] {
  const rows = (s.chat?.threads ?? []).filter((t) => isUrgentLink(t) && t.status === 'wait' && t.turn === 0 && arrived(s, t) && urgentLive(s, t));
  return rows.filter((t, i) => rows.findIndex((x) => x.room === t.room) === i);
}

/** HOME · 하루 화면의 「답할 일」 칩: 급한 순서(카드 기한 → 온 순서)로 두 개까지. 칩에 없는 방은 얼굴 알림이 맡음. */
export const URGENT_CHIPS = 2;
export function urgentChipAsks(s: GameState): ChatThread[] {
  const due = (t: ChatThread) => s.hand?.cards.find((c) => c.uid === t.vars?.card)?.expires ?? Infinity;
  return [...urgentAsks(s)].sort((a, b) => due(a) - due(b) || a.at - b.at).slice(0, URGENT_CHIPS);
}

// ── 들어주기(DEC-235) ──────────────────────────────────────────
export type Accepted = { day: number } | { error: string };
const DAY_NAME = '월화수목금';

/** 오늘 일정을 이미 시작했나(진행 중 · 밤 · 첫 주에 오전을 마친 날 포함). */
const dayStarted = (s: GameState) =>
  s.phase === 'running' || s.phase === 'night' || s.studio?.started === s.day || s.results.some((c) => c.day === s.day && !!c.slot);
/** 30분이 붙는 날: 아직 시작 전인 평일이면 오늘, 아니면 다음 평일. */
export function urgentDay(s: GameState): number {
  if (s.day % 7 < 5 && !dayStarted(s)) return s.day;
  let d = s.day + 1;
  while (d % 7 >= 5) d++;
  return d;
}
/** 「오늘」 · 「화요일」 */
export const urgentDayName = (s: GameState, day: number) => (day === s.day ? T.today : DAY_NAME[day % 7] + '요일');

/**
 * 급한 카드를 들어준다. 일정 칸 · 주간표는 그대로 두고 카드만 손패에서 빼 「일정 전 30분」으로 적어 둠(day.ts runUrgent가 처리).
 * 기한 안에 들어주면 30분이 기한 뒤의 날이어도 받은 것. 하루 시간 한도 · 칸 검사는 거치지 않음.
 */
export function acceptUrgent(s: GameState, R: Rules, uid: string): Accepted {
  const card = s.hand?.cards.find((c) => c.uid === uid);
  if (!card || card.kind !== 'urgent' || card.expires < s.day || inPlan(s, uid)) return { error: T.noDay };
  const approach = forcedApproach(s, card.task) ?? defaultApproach(s, card.task, card.approach, R);
  if (!approach) return { error: T.noDay };
  const day = urgentDay(s);
  const booked = (s.urgentBooked ?? []).filter((b) => !b.done || b.day >= s.day);
  s.urgentBooked = [...booked, { card: structuredClone(card), approach, day }];
  s.hand!.cards = s.hand!.cards.filter((c) => c.uid !== uid);
  for (const t of s.chat?.threads ?? []) if (isUrgentLink(t) && t.vars.card === uid && t.status === 'wait') { t.status = 'done'; t.turn = -1; }
  return { day };
}

/** 하루 화면의 작은 한 줄: 오늘 일정 전에 보는(본) 일들, 없으면 다음에 볼 날(「화요일 일정 전 …」). 그것도 없으면 ''. */
export function urgentTodayLine(s: GameState, R: Rules): string {
  const all = s.urgentBooked ?? [];
  let rows = all.filter((b) => b.day === s.day);
  const next = all.filter((b) => !b.done && b.day > s.day);
  const later = !rows.length && next.length > 0;
  if (later) rows = next;
  if (!rows.length) return '';
  const card = rows[0]!.card;
  const what = (T.what as Record<string, string>)[card.task];
  const who = card.members.map((id) => s.members.find((m) => m.id === id)?.name.slice(1)).filter(Boolean).join(' · ');
  const title = what ? (who && card.members.length < s.members.length ? who + ' ' : '') + what : cardTitle(card);
  const line = T.line.replace('{time}', durationText(R.hand.urgentMinutes))
    .replace('{업무}', rows.length > 1 ? T.more.replace('{제목}', title).replace('{n}', String(rows.length - 1)) : title);
  return later ? urgentDayName(s, rows[0]!.day) + ' ' + line : line;
}
/** LINK 없이 들어주는 급한 카드(닫힌 방 · LINK 전 · 후속 대응): 하루 화면의 「들어주기」 칩. */
export const urgentCardsHere = (s: GameState, R: Rules): HandCard[] =>
  (s.hand?.cards ?? []).filter((c) => c.kind === 'urgent' && c.expires >= s.day && !inPlan(s, c.uid) && !linkAsks(s, R, c));
/** 주간표에서 들어줄 수 있는 급한 카드 전부(LINK에서 묻는 것 포함). */
export const urgentCardsAll = (s: GameState): HandCard[] =>
  (s.hand?.cards ?? []).filter((c) => c.kind === 'urgent' && c.expires >= s.day && !inPlan(s, c.uid));

/** 방에서 답하기. yes: 들어주고(일정 전 30분) 작은 한 줄 · 못 넣으면 까닭 한 줄만 남기고 카드는 그대로. no: 멤버 답, 뒤에 yes 하나를 남김. */
export function replyUrgent(s: GameState, t: ChatThread, optId: string, R: Rules): boolean {
  const script = scriptOf(t);
  if (!script || !urgentOptions(s, t).some((o) => o.id === optId)) return false;
  const yes = optId === 'yes';
  t.read = true;
  let note = '';
  if (yes) {
    const r = acceptUrgent(s, R, t.vars.card!);
    if ('error' in r) {
      if (t.lines.at(-1)?.text !== r.error) t.lines.push({ at: Math.max(absNow(s), t.lines.at(-1)!.at), from: 'system', text: r.error, kind: 'note' });
      return false;
    }
    note = fill(s, T.done, { 날: urgentDayName(s, r.day), time: durationText(R.hand.urgentMinutes) });
  }
  const row=t.vars.page&&branches(t).find(r=>r[0]===optId);
  if(t.vars.page==='feet'&&!yes)t.vars.promise='1';
  if(row)t.vars.page=yes?'':'late';
  const part = row?{say:row[1],reply:row[2].split('|')}:yes ? script.yes : script.no;
  const at = Math.max(absNow(s), t.lines.at(-1)?.at ?? 0, roomTail(s, t.room)) + 1;
  t.chosen.push(optId);
  t.lines.push({ at, from: 'manager', text: fill(s, part.say, t.vars) });
  part.reply.forEach((x, i) => t.lines.push({ at: at + 1 + i, from: x.startsWith('>')?'manager':t.room, text: fill(s, x.replace(/^>/,''), t.vars) }));
  if (yes) {
    t.lines.push({ at: at + 1 + part.reply.length, from: 'system', text: note, kind: 'note' });
    t.status = 'done'; t.turn = -1;
  } else t.turn = 1;
  paceCasualChat(s);
  return true;
}
