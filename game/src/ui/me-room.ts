// LINK 「나에게」 방(DEC-381)이 읽는 목록: 들은 말 · 본 것 · 돌아갈 곳. 화면 없음(DOM 없음) — 읽기만, 저장을 바꾸지 않는다.
// 문장은 저장(chat.heard)과 관찰 노트(data/notebook-notes.json) 그대로. 안 읽음 · 답장 · 급한 일 집계와는 무관하다.
import notesText from '../../data/me-room.json';
import { CHAT, arrived, invitedGroup, linkOpen, roomName } from '../core/chat';
import type { ChatThread } from '../core/chat-model';
import { calOf, weekday } from '../core/calendar';
import { linkLifeSection } from '../core/link-life';
import { noteDef } from '../core/notes';
import { featureOpen } from '../core/opening';
import { tutScene } from '../core/tutscene';
import type { GameState } from '../core/model';
import { F, R } from '../game';

export const ME = notesText;
export const ME_ROOM = 'me';
export const MANAGER_ART = 'art/manager-id.png';

export type MeLink = { kind: 'chat'; room: string; line: string } | { kind: 'scene'; scene: string };
export interface MeEntry {
  key: string; day: number; kind: 'heard' | 'seen'; text: string;
  /** 이 기록이 얽힌 멤버 id(멤버 탭 거르기) */
  members: string[];
  /** 왼쪽 말풍선의 얼굴(방 id). 본 것은 매니저라 없음 */
  speaker?: { id: string; name: string };
  /** 관찰 노트의 단서 꼬리표 */
  clue?: boolean;
  /** 원래 대화 · 장면을 못 찾으면 없음(누르는 표시 없이 글만) */
  to?: MeLink;
}

type Heard = NonNullable<GameState['chat']>['heard'][number];
const dayOf = (at: number) => Math.floor(at / 1440);

/** 떠난 멤버까지 이름 → id */
const idByName = (s: GameState, name: string): string | undefined =>
  s.members.find((m) => m.name === name)?.id ?? s.alumni?.people.find((p) => p.name === name)?.id;
const memberName = (s: GameState, id: string): string =>
  s.members.find((m) => m.id === id)?.name ?? s.alumni?.people.find((p) => p.id === id)?.name ?? '';

/** 데이터의 「들은 것」 틀이 이 문장을 만들 수 있는지({이름} 자리는 무엇이든) */
const fits = (tpl: string, text: string): boolean =>
  new RegExp('^' + tpl.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{[^}]*\}/g, '.*?') + '$').test(text);

const heardTemplate = (t: ChatThread): string | undefined =>
  CHAT.templates.find((x) => x.id === t.tpl)?.heard?.text ?? CHAT.group.find((x) => x.id === t.tpl)?.heard?.text
  ?? CHAT.junk.find((x) => x.id === t.tpl)?.heard;

/** 들은 말이 나온 대화. 저장 형식을 바꾸지 않으려고 같은 날의 대화에서 찾는다(지워진 대화는 없음). */
export function heardThread(s: GameState, h: Heard): ChatThread | undefined {
  const about = h.about ? idByName(s, h.about) : undefined;
  return (s.chat?.threads ?? []).find((t) => {
    if (dayOf(t.at) !== h.day || !arrived(s, t) || linkLifeSection(t) === 'archived') return false;
    if (t.tpl.startsWith('ma:cross:')) return t.tpl === 'ma:cross:' + about && memberName(s, t.room) === h.from;
    const tpl = heardTemplate(t);
    if (!tpl || !fits(tpl, h.text)) return false;
    if (t.kind === 'junk') return t.lines[0]?.meta === h.from;
    return h.from === 'group' ? t.room === 'group' : roomName(s, t.room) === h.from;
  });
}

/** 지금 열 수 있는 방인가(LINK 잠김 · 단톡 잠김 · 떠난 멤버 방은 못 감) */
export function roomReachable(s: GameState, room: string): boolean {
  if (!linkOpen(s, R)) return false;
  if (room === 'group') return invitedGroup(s) || featureOpen(s, 'social', R);
  if (/^T\d+$/.test(room)) return s.members.some((m) => m.id === room);
  return true;
}

/** 이 관찰을 적은 장면(이미 본 것만). 같은 날 본 것을 먼저 */
export function noteScene(s: GameState, key: string, day: number): string | undefined {
  const hits = (s.book?.seen ?? []).filter((x) => {
    const note = tutScene(x.id)?.book?.note;
    return Array.isArray(note) && note.includes(key);
  });
  return (hits.find((x) => x.day === day) ?? hits[0])?.id;
}

/** 들은 말 + 본 것, 오래된 날부터(대화방처럼 새것이 아래) */
export function meEntries(s: GameState): MeEntry[] {
  const out: MeEntry[] = [];
  (s.chat?.heard ?? []).forEach((h, i) => {
    const t = heardThread(s, h);
    const group = h.from === 'group';
    const from = group ? 'group' : idByName(s, h.from);
    const members = [from, h.about ? idByName(s, h.about) : undefined].filter((x): x is string => !!x && x !== 'group');
    out.push({
      key: 'h' + i, day: h.day, kind: 'heard', text: h.text, members,
      speaker: { id: from ?? t?.room ?? 'junk', name: group ? s.group.name || ME.group : h.from },
      to: t && roomReachable(s, t.room) ? { kind: 'chat', room: t.room, line: t.id + '#0' } : undefined,
    });
  });
  for (const n of s.book?.notes ?? []) {
    const d = noteDef(n.key);
    if (!d) continue; // PULSE 검수 메모 키(review:*)는 여기 기록이 아님
    const scene = noteScene(s, n.key, n.day);
    out.push({ key: 'n' + n.key, day: n.day, kind: 'seen', text: d.text, members: [d.member], clue: !!d.clue,
      to: scene ? { kind: 'scene', scene } : undefined });
  }
  return out.sort((a, b) => a.day - b.day);
}

/** 탭: 'all' 또는 멤버 id */
export const meFilter = (list: MeEntry[], tab: string): MeEntry[] => (tab === 'all' ? list : list.filter((e) => e.members.includes(tab)));

export const meDayLabel = (s: GameState, day: number): string =>
  `${Math.floor(day / 7) + 1}주차 ${'월화수목금토일'[weekday(day, calOf(s, F))]}요일`;

export function meDays(list: MeEntry[]): { day: number; entries: MeEntry[] }[] {
  const out: { day: number; entries: MeEntry[] }[] = [];
  for (const e of list) {
    const last = out[out.length - 1];
    if (last?.day === e.day) last.entries.push(e); else out.push({ day: e.day, entries: [e] });
  }
  return out;
}

export const meCountLabel = (n: number): string => ME.count.replace('{n}', String(n));
