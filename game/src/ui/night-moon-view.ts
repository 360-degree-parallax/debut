// HOME 밤 「차오르는 달」(DEC-378)의 계산: 달 모양 · 네 사람 줄 · 팀 한 줄 · 「내일로 가기 전에」 한 목록.
// 화면 · DOM 없음. 읽기만 한다(난수 · 저장 변경 없음). 숨김 값은 읽지 않는다.
import { RULES } from '../core/config';
import { crowdGain } from '../core/crowd';
import TEXT from '../../data/home-night.json';
import type { Rules } from '../core/config';
import { arrived, roomName } from '../core/chat';
import type { ChatThread } from '../core/chat-model';
import { dayContacts, gainsSince, tiredMembers } from '../core/day-flow';
import { endDayItems } from '../core/end-day';
import { incidentDef, openIncidents } from '../core/incidents';
import { LINK } from '../core/link-events';
import { missionEvidence, missionName } from '../core/mission-flow';
import { CARD_TEXT, gainsOn } from '../core/morning-card';
import { REL_LABEL } from '../core/labels';
import type { GameState, SlotId } from '../core/model';
import { actionableOffers } from '../core/night-rhythm';
import { displayChange, points } from '../core/points';
import { AIM_TEXT, teaserAsk } from '../core/album-aim';
import { participants, type Job, type StudioState } from '../core/studio';
import { isUrgentLink } from '../core/urgent-link';
import { dayJobs, jobName } from '../core/week-grid';
import { evalAverage } from '../core/week-preview';
import { dueReviews } from '../core/wordReview';
import { cracked } from '../core/life/bond';
import { location } from '../core/life/outing';
import { render } from '../text/josa';
import { growToday } from './day-grow';
import { showOf } from './day-arc-view';

export const NIGHT_TEXT = TEXT;
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^}]+)\}/g, (_, k: string) => String(v[k] ?? ''));
export const nightText = fill;

// ── 달 ──────────────────────────────────────────────────
/** 월~금에 달이 찬 만큼(1 = 보름달). */
export const MOON_FILL = [0.22, 0.42, 0.62, 0.82, 1];
/** 오늘이 몇 번째 밤인지(0 = 월). 달 모양은 요일만 뜻한다. */
export const moonDay = (day: number): number => Math.min(4, Math.max(0, day % 7));
/** 중심 (0,0) · 반지름 r인 달의 밝은 부분(오른쪽부터 f만큼). */
export function moonPath(f: number, r: number): string {
  const k = (1 - 2 * Math.max(0, Math.min(1, f))) * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${+Math.abs(k).toFixed(2)} ${r} 0 0 ${k < 0 ? 1 : 0} 0 ${-r}Z`;
}

// ── 네 사람 ─────────────────────────────────────────────
export interface NightMember { id: string; name: string; what: string; value: number; /** 막대 0~1 */ bar: number; tired: boolean; /** 지금 근황. 있으면 일정 대신 보임(운영 창 재기획 HOME B안) */ now?: NightNow }
export interface NightNow { text: string; tone: 'ask' | 'rift' | 'plain' }
const given = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name.slice(1) ?? '';
const RESTING = /^(rest_|sched_rest|care_leave)/;
const jobsToday = (s: GameState, w: StudioState): Job[] => w.actual?.[s.day % 7] ?? dayJobs(w, s.day % 7);
/** 그날 회사가 잡은 일정 이름(음악방송 · 녹음 …). */
export function companyNames(s: GameState): string[] {
  const names = (['am', 'pm'] as SlotId[]).map((slot) => {
    const h = s.hand?.day === s.day ? s.hand.slots[slot] : null;
    return showOf(s, slot)?.name ?? s.activity?.sched[s.day]?.[slot]?.label ?? (h?.type === 'fixed' ? h.label : '');
  });
  return [...new Set(names.filter(Boolean))];
}
/** 답을 기다리는 말 → 잡아 둔 약속 → 깊은 갈등 → 지금 있는 곳. 오른 실력이 보이는 날은 있는 곳 대신 일정을 둔다. */
export function memberNow(s: GameState, R: Rules, id: string, grew: boolean): NightNow | undefined {
  if (s.opening?.flow !== 'fixed4' || s.phase !== 'night') return undefined;
  const wait = s.chat?.threads.find((t) => t.room === id && t.status === 'wait' && /^(meet|ask|story|memo|care):/.test(t.life ?? '') && arrived(s, t));
  if (wait) return { text: wait.life!.startsWith('meet:') ? TEXT.nowMeet : TEXT.nowAsk, tone: 'ask' };
  const due = s.teamOps?.numbers['due' + id], left = due === undefined ? -1 : due - s.day;
  if (left >= 0) return { text: left > 1 ? fill(TEXT.nowDue, { n: left }) : left ? TEXT.nowDue1 : TEXT.nowDue0, tone: 'plain' };
  const rift = cracked(s, R).find((p) => p.a === id || p.b === id);
  if (rift) return { text: render(TEXT.nowRift, { 이름: given(s, rift.a === id ? rift.b : rift.a) }) ?? '', tone: 'rift' };
  if (grew) return undefined;
  const at = location(s, id);
  return { text: at === '숙소' ? TEXT.nowHome : fill(TEXT.nowAt, { name: at }), tone: 'plain' };
}
export function memberRows(s: GameState, R: Rules, w: StudioState): NightMember[] {
  const grows = growToday(s), tired = new Set(tiredMembers(s, R).map((m) => m.id));
  const jobs = jobsToday(s, w).flatMap((j) => [j, ...(j.alongside ?? [])]);
  const company = companyNames(s);
  const rows = s.members.map((m) => {
    const g = grows.get(m.id) ?? [];
    const value = Math.round(g.reduce((n, x) => n + x.value, 0) * 10) / 10;
    let what = g.length > 2 ? fill(TEXT.others, { 종목: g[0]!.label, n: g.length - 1 }) : g.map((x) => x.label).join('·');
    if (!g.length) {
      const mine = jobs.filter((j) => (j.members.length ? j.members : participants(s, j)).includes(m.id));
      const busy = mine.find((j) => !RESTING.test(j.task));
      const off = mine.length > 0 && !busy; // 휴식 · 휴가
      // 회사 일정이 있는 날은 짠 연습 대신 그 일정
      what = off ? TEXT.rest : company.length ? company.join(' · ') : busy ? jobName(busy) : TEXT.rest;
    }
    return { id: m.id, name: given(s, m.id), what, value, bar: 0, tired: tired.has(m.id), now: memberNow(s, R, m.id, value > 0) };
  });
  const top = Math.max(0, ...rows.map((r) => r.value));
  return rows.map((r) => ({ ...r, bar: top ? r.value / top : 0 }));
}

// ── 팀 한 줄 ────────────────────────────────────────────
const round = (n: number) => Math.round(n * 10) / 10;
/** 오늘까지 오른 인기를 보이는 점수로(DEC-411) */
const popUp = (s: GameState, by: number) => crowdGain(s.group.popularity - by, by, 'popularity', RULES);
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(round(n)).toLocaleString('ko-KR');
export interface NightTeam { parts: { text: string; visit?: boolean }[]; /** 첫 주 금요일의 이번 주 목표 근거 */ mission: string }
/** 팀 전체가 오른 것과 매니저가 다녀간 곳. week = 첫 주 금요일(퇴근길 없는 한 주 정리). */
export function teamLine(s: GameState, R: Rules, w: StudioState, week: boolean): NightTeam {
  const parts: NightTeam['parts'] = [];
  const flow = s.dayFlow?.day === s.day ? s.dayFlow : undefined;
  for (const name of companyNames(s)) parts.push({ text: name });
  if (week) {
    const g = flow && gainsSince(s, R, flow.start);
    if (g) {
      const now = evalAverage(s, R);
      parts.push({ text: `${TEXT.weekSkill} ${signed(points(now, R) - points(now - g.skill, R)) || '0'}` },
        { text: `인기 ${signed(popUp(s, g.popularity)) || '0'}` });
    }
  } else {
    const label = '팬덤';
    const fandom = s.results.filter((c) => c.day === s.day && (c.work || c.slot)).reduce((n, c) => n + c.changes.reduce((k, ch) =>
      k + (ch.by > 0 && ch.label.endsWith(label) && !s.members.some((m) => ch.label.startsWith(m.name + ' ')) ? displayChange(ch, R) : 0), 0), 0);
    if (round(fandom)) parts.push({ text: `${label} ${signed(fandom)}` });
    const g = flow && gainsSince(s, R, flow.before);
    if (g && popUp(s, g.popularity)) parts.push({ text: `인기 ${signed(popUp(s, g.popularity))}` });
  }
  for (const v of gainsOn(s, s.day)) parts.push({ visit: true,
    text: `${v.who.map((id) => given(s, id)).join(' · ')} ${v.rel === 'sync' ? CARD_TEXT.sync : REL_LABEL[v.rel]} +${v.rel === 'sync' ? R.morningCard.sync : R.morningCard.by}` });
  return { parts, mission: week && missionEvidence(w) ? `${missionName(w)}　${missionEvidence(w)}` : '' };
}

// ── 내일로 가기 전에 ────────────────────────────────────
export type NightAct =
  | { type: 'talk'; room: string } | { type: 'review'; uid: string } | { type: 'incident'; uid: string }
  | { type: 'chip'; key: string } | { type: 'firstLink'; room: string } | { type: 'todo'; key: string }
  | { type: 'eve' } | { type: 'extra' } | { type: 'teaser'; comeback: number } | { type: 'rank' };
export type NightFace = { member: string } | { who: string } | { icon: 'mail' | 'review' | 'note' };
export interface NightItem {
  key: string; label: string; face: NightFace; act: NightAct;
  /** 기한 글. 실제 규칙으로 알 수 있는 것만, 모르면 빈 글 */
  due: '' | 'today' | 'later';
  /** data-chip */
  chip?: string; room?: string; aria?: string;
  /** 처리해야 다음 날로 감 */
  must?: boolean;
  order: number;
}
export interface NightInput {
  /** 앞에 선 사람이 지금 급한 톡을 묻는 방(목록에서 뺌) */
  asking?: string;
  chips: { key: string; kind?: string; label: string; room?: string; dueToday?: boolean }[];
  /** 저녁 반응 한 줄. asks = 오늘 밤 답을 기다림, answered = 이미 답함 */
  eve?: { label: string; who?: string; room?: string; asks: boolean; answered: boolean };
  extra?: { title: string; resume: boolean; asks: boolean };
  rank?: string;
  link?: { room: string; label: string };
  todo: { key: string; text: string }[];
  /** 지금 다음 날 단추를 막고 있음 */
  blocked: boolean;
}

/** 그 방에 답을 기다리는 대화의 기한. 오늘 지나면 사라짐 = today, 남음 = later, 알 수 없음 = ''. */
export function talkDue(s: GameState, R: Rules, room: string): NightItem['due'] {
  const one = (t: ChatThread): NightItem['due'] => {
    if (isUrgentLink(t)) return (s.hand?.cards.find((c) => c.uid === t.vars?.card)?.expires ?? s.day) <= s.day ? 'today' : 'later';
    if (t.tpl.startsWith('scene:')) return 'today';
    if (t.tpl.startsWith('tut:')) return 'later';
    if (t.tpl.startsWith('lk:')) {
      const [, ev, beat] = t.tpl.split(':');
      const b = LINK.events.find((e) => e.id === ev)?.beats.find((x) => x.id === beat);
      return b ? (s.day + 1 - Math.floor(t.at / 1440) >= (b.expire ?? R.link.expire) ? 'today' : 'later') : '';
    }
    // 읽씹 처리에서 빠지는 연락(chat.ts settleOverdue)은 언제까지인지 말하지 않음
    if (t.kind === 'life' || /^(sj|ma|rt):/.test(t.tpl) || t.life) return '';
    return 'today';
  };
  const all = (s.chat?.threads ?? []).filter((t) => t.room === room && t.status === 'wait' && t.kind !== 'group' && t.kind !== 'call' && arrived(s, t)).map(one);
  return all.includes('today') ? 'today' : all.includes('later') ? 'later' : '';
}

const DUE_ORDER = { today: 20, later: 30, '': 40 } as const;
/** 답할 톡 · 검수 · 답할 일 · 제안 · 순위 · 저녁 이야기 · 못 본 연락을 급한 순서의 한 목록으로. */
export function nightItems(s: GameState, R: Rules, p: NightInput): NightItem[] {
  const out: NightItem[] = [];
  const rooms = new Set<string>(p.asking ? [p.asking] : []);
  const face = (id: string): NightFace => (s.members.some((m) => m.id === id) ? { member: id } : { who: id });
  const who = (room: string) => (s.members.some((m) => m.id === room) ? given(s, room) : room === 'ceo' ? TEXT.ceo : roomName(s, room));
  const add = (x: Omit<NightItem, 'order'>, order: number = DUE_ORDER[x.due]) => out.push({ ...x, order });

  // 막힌 단추의 까닭이 되는 아침 할 일
  for (const t of p.todo) add({ key: t.key, label: t.text, face: { icon: 'note' }, act: { type: 'todo', key: t.key }, due: p.blocked ? 'today' : '' }, p.blocked ? 0 : 41);
  for (const t of dueReviews(s)) {
    const name = given(s, t.member) || '멤버';
    add({ key: 'a' + t.uid, label: fill(TEXT.review, { 이름: name }), face: s.members.some((m) => m.id === t.member) ? { member: t.member } : { icon: 'review' },
      act: { type: 'review', uid: t.uid }, due: 'today', must: true }, 10);
  }
  if (p.eve?.asks) {
    add({ key: 'eve', label: p.eve.label, face: p.eve.who ? face(p.eve.who) : { icon: 'note' }, act: { type: 'eve' }, due: 'today', chip: 'eve', room: p.eve.room }, 24);
    if (p.eve.room) rooms.add(p.eve.room);
  }
  const talks = new Map(p.chips.filter((c) => c.kind === 'talk' && c.room).map((c) => [c.room!, c.label]));
  // 답을 기다리는 방(end-day.ts와 같은 목록): 방 하나에 한 줄
  for (const i of endDayItems(s, true)) {
    const room = i.target;
    if (i.kind !== 'link' || !room || rooms.has(room)) continue;
    rooms.add(room);
    const due = talkDue(s, R, room), urgent = talks.has(room), first = p.link?.room === room;
    add({ key: i.key, room, label: first ? p.link!.label : fill(TEXT.reply, { 이름: who(room) }), face: face(room),
      act: first ? { type: 'firstLink', room } : { type: 'talk', room }, due,
      ...(urgent ? { chip: 'talk', aria: talks.get(room)! } : {}) }, urgent && due === 'today' ? 19 : DUE_ORDER[due]);
  }
  // end-day 목록에 없는 급한 톡
  for (const [room, label] of talks) {
    if (rooms.has(room)) continue;
    rooms.add(room);
    const due = talkDue(s, R, room) || 'later';
    add({ key: 'talk:' + room, room, label: fill(TEXT.reply, { 이름: who(room) }), face: face(room), act: { type: 'talk', room }, due, chip: 'talk', aria: label }, due === 'today' ? 19 : DUE_ORDER[due]);
  }
  if (p.link && !rooms.has(p.link.room)) {
    rooms.add(p.link.room);
    add({ key: 'link', room: p.link.room, label: p.link.label, face: face(p.link.room), act: { type: 'firstLink', room: p.link.room }, due: 'later' });
  }
  for (const i of openIncidents(s).filter((x) => !x.blocking)) {
    const member = i.members.find((id) => s.members.some((m) => m.id === id));
    add({ key: i.uid, label: incidentDef(i.id)?.title ?? '', face: member ? { member } : { icon: 'note' }, act: { type: 'incident', uid: i.uid }, due: 'today' }, 21);
  }
  for (const c of p.chips) {
    if (c.kind === 'post') {
      const offers = actionableOffers(s), now = offers.filter((x) => x.expires === s.day).length;
      add({ key: c.key, label: fill(TEXT.offer, { n: now || offers.length }), face: { icon: 'mail' }, act: { type: 'chip', key: c.key },
        due: now || c.dueToday ? 'today' : 'later', chip: 'post' });
    } else if (c.kind === 'card') {
      const card = s.hand?.cards.find((x) => 'card:' + x.uid === c.key);
      const member = card?.members.find((id) => s.members.some((m) => m.id === id));
      add({ key: c.key, label: c.label, face: member ? { member } : { icon: 'note' }, act: { type: 'chip', key: c.key },
        due: !card || card.expires <= s.day ? 'today' : 'later', chip: 'card' });
    }
  }
  if (p.extra) add({ key: 'extra', label: p.extra.resume ? fill(TEXT.resume, { 제목: p.extra.title }) : p.extra.title, face: { icon: 'note' },
    act: { type: 'extra' }, due: p.extra.asks ? 'today' : '' }, p.extra.asks ? 25 : 45);
  const comeback = teaserAsk(s);
  if (comeback !== null) {
    // 내일 밤에도 물을 수 있는지로 기한을 앎(읽기만)
    add({ key: 'scene', label: AIM_TEXT.teaser.title, face: { icon: 'note' }, act: { type: 'teaser', comeback }, due: teaserAsk({ ...s, day: s.day + 1 }) === null ? 'today' : 'later' });
  }
  if (p.rank) add({ key: 'rank', label: p.rank, face: { icon: 'note' }, act: { type: 'rank' }, due: '' }, 42);
  if (p.eve && !p.eve.asks && !p.eve.answered) add({ key: 'eve', label: p.eve.label, face: p.eve.who ? face(p.eve.who) : { icon: 'note' }, act: { type: 'eve' }, due: '', chip: 'eve' }, 44);
  for (const c of dayContacts(s)) {
    if (c.read || rooms.has(c.room)) continue;
    rooms.add(c.room);
    add({ key: 'seen:' + c.room, room: c.room, label: fill(c.old ? TEXT.missed : TEXT.unseen, { 이름: who(c.room) }), face: face(c.room), act: { type: 'talk', room: c.room }, due: '' }, 50);
  }
  return out.sort((a, b) => a.order - b.order);
}

/** 세 줄까지. 네 개부터는 두 줄 + 「그 밖 n」(rest = n)이고, page마다 다음 묶음. */
export function pageItems<T>(items: T[], page: number): { rows: T[]; rest: number } {
  if (items.length <= 3) return { rows: items, rest: 0 };
  const pages = Math.ceil(items.length / 2), at = (page % pages) * 2;
  return { rows: items.slice(at, at + 2), rest: items.length - 2 };
}

/** 말풍선이 없을 때도 쓰는 짧은 이름. */
export const shortName = (s: GameState, id: string) => (id === 'ceo' ? TEXT.ceo : given(s, id));
/** 날짜 줄: 「화요일 밤」. */
export const nightDay = (day: number) => fill(TEXT.night, { 날: '월화수목금토일'[day % 7]! });
