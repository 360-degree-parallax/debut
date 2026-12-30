import { storyPath } from './StoryArt';
import { afterJoint, postLock } from '../core/first-week08';
import { offerCards } from '../core/post';
import { linkAsks, urgentCardsHere, urgentChipAsks, urgentDay, urgentDayName } from '../core/urgent-link';
import { durationText } from '../core/offer-card';
import { taskMinutes } from '../core/tasks';
import {jobName} from '../core/week-grid';
// 홈 A(스케줄 홈) 화면 값 계산. 화면 없음(DOM 없음) — 시험 가능한 순수 함수만. 숨김 값은 읽지 않는다.
// 입력은 실제 게임 상태뿐(시안의 예시 일자 · 금액 · 수치 · 대사는 쓰지 않음). 글은 data/home-a.json(Claude 초안, Codex 몫 표시).
import type { Rules } from '../core/config';
import { clockLabel } from '../core/homeview';
import { HAND_DATA, SLOT_NAME, originOf, cardLeft, cardTitle, previewOrder, type SlotPlan } from '../core/hand';
import { SKILL_LABEL } from '../core/labels';
import { feedOpen, pulseView, reviewMail } from '../core/feed';
import { incidentDef } from '../core/incidents';
import type { GameState, Message } from '../core/model';
import { OC, backdropOf, settleView } from '../core/offer-card';
import { participants, offerList, type Job } from '../core/studio';
import { taskDef } from '../core/tasks';
import { todayGoal } from '../core/today';
import { render } from '../text/josa';
import homeText from '../../data/home-a.json';
import { badgeOf, type Badge } from './badges';
import { rooms } from './link-rooms';
import { PRACTICE_BG, ROOM_ART } from './new-art';

export const HT = homeText;
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl;
const clip = (t: string, n = 40) => { const f = t.trim().split(/(?<=[.!?])\s/)[0] ?? ''; return f.length > n ? `${f.slice(0, n - 1)}…` : f; };
const abs = (s: GameState) => s.day * 1440 + s.minute;
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const nameOf = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? (id === 'system' ? '알림' : id);

/** 소식 시각 글: 오늘이면 HH:MM, 어제면 「어제」, 그 전은 DAY n. */
export function stampOf(s: GameState, at: number): string {
  const d = Math.floor(at / 1440);
  return d === s.day ? hhmm(at % 1440) : d === s.day - 1 ? HT.news.yesterday : `DAY ${d + 1}`;
}

// ── 윗줄: 재화 ───────────────────────────────────────────
export type DDayView = { kind: 'debut'; n: number } | { kind: 'year'; year: number } | { kind: 'goal'; n: number; name: string; done: boolean };
export interface ResView { dday: DDayView; fans: number; balance: number }
export function resView(s: GameState, R: Rules): ResView {
  const c = clockLabel(s, R);
  const cp = s.checkpoint;
  const dday: DDayView = c?.kind === 'debut' ? { kind: 'debut', n: c.n } : c?.kind === 'year' ? { kind: 'year', year: c.year } : { kind: 'goal', n: Math.max(0, cp.day - s.day), name: cp.name, done: cp.done };
  return { dday, fans: Math.round(s.group.fandom), balance: s.company.balance };
}

// ── 오늘의 일정 두 칸 ────────────────────────────────────
export interface SchedSlot {
  entries?:{title:string;time:string;who:string}[];
  slot: 'am' | 'pm' | 'eve'; name: string; time: string; title: string | null; focus: string | null; ids: string[]; who: string; locked: boolean;
  /** 칸의 첫 일정(HOME이 그림과 「오르는 것」을 고를 때) */
  job?: Job;
}
const whoOf = (s: GameState, ids: string[]): string => {
  if (!ids.length) return '';
  if (ids.length > 1 && ids.length >= s.members.length && s.members.every((m) => ids.includes(m.id))) return HT.sched.all;
  return ids.length === 1 ? nameOf(s, ids[0]!) : fill(HT.sched.n, { n: String(ids.length) });
};
const focusOf = (s: GameState, R: Rules, job: { task: string; approach: string; members: string[] }, slot?: 'am' | 'pm' | 'eve'): string | null => {
  const g = previewOrder(s, job, R, slot)?.grows[0];
  return g ? `${SKILL_LABEL[g]} ↑` : null;
};
const emptySlot = (slot: 'am' | 'pm' | 'eve', time: string): SchedSlot => ({ slot, name: SLOT_NAME[slot], time, title: null, focus: null, ids: [], who: '', locked: false });
/** 오전 칸 시작 분 · 오후 칸 시작 분(하루 시작 + 칸 길이). */
const slotStarts = (R: Rules) => ({ eve:R.dayStartMinute+R.hand.slotMinutes.am+R.hand.slotMinutes.pm, am: R.dayStartMinute, pm: R.dayStartMinute + R.hand.slotMinutes.am });

/** 주간표(Studio) 일정 → 오전 · 오후 칸. 시작이 오전 칸 길이 안이면 오전, 아니면 오후(Studio.launch와 같은 규칙). 칸마다 첫 일정만. */
export function slotsFromJobs(s: GameState, R: Rules, jobs: Job[], minutesOf: (j: Job) => number): SchedSlot[] {
  const st = slotStarts(R);
  const out: SchedSlot[] = [emptySlot('am', hhmm(st.am)), emptySlot('pm', hhmm(st.pm)),emptySlot('eve',hhmm(st.eve))];
  let elapsed = 0;
  for (const j of jobs) {
    if(j.half==='eve')elapsed=Math.max(elapsed,R.hand.slotMinutes.am+R.hand.slotMinutes.pm);
    if(j.half==='pm')elapsed=Math.max(elapsed,R.hand.slotMinutes.am);
    const slot: 'am' | 'pm' | 'eve' = elapsed < R.hand.slotMinutes.am ? 'am' : elapsed<R.hand.slotMinutes.am+R.hand.slotMinutes.pm?'pm':'eve';
    const cell = out[slot === 'am' ? 0 : slot==='pm'?1:2]!;
    const ids = participants(s, j);
    const duration=minutesOf(j);
    (cell.entries??=[]).push({title:jobName(j),time:hhmm(s.minute+elapsed)+' – '+hhmm(s.minute+elapsed+duration),who:whoOf(s,ids)||'매니저'});
    if (cell.title === null) {
      Object.assign(cell, { time: hhmm(s.minute + elapsed), title: jobName(j), focus: focusOf(s, R, j, slot), ids, who: whoOf(s, ids), job: j });
    }
    elapsed += duration;
  }
  return out;
}
/** 고정 일정(활동기 음방 · 쇼케이스 · 팬싸 등)의 시각: 일정 글 「09:00 쇼케이스 리허설」의 앞 시각. 없으면 null. */
const fixedTime = (s: GameState, slot: 'am' | 'pm' | 'eve'): string | null => {
  const p = s.hand?.slots[slot];
  return p?.type === 'fixed' ? /^(\d{2}:\d{2})/.exec(p.time)?.[1] ?? null : null;
};
/** 손패 칸(slotPlans) → 오전 · 오후 칸. 고정 일정 칸은 칸 시작 시각 대신 그 일정의 시각(머리 띠 · 활동 줄과 같은 값). */
export function slotsFromPlans(s: GameState, R: Rules, plans: SlotPlan[], titleOf: (p: SlotPlan) => string, idsOf: (p: SlotPlan) => string[]): SchedSlot[] {
  const st = slotStarts(R);
  return plans.map((p) => {
    const time = (p.kind === 'fixed' ? fixedTime(s, p.slot) : null) ?? hhmm(st[p.slot]);
    if (p.kind === 'empty' || !p.order) return emptySlot(p.slot, time);
    const ids = idsOf(p);
    return { slot: p.slot, name: SLOT_NAME[p.slot], time, title: titleOf(p), focus: focusOf(s, R, p.order, p.slot), ids, who: whoOf(s, ids), locked: p.locked };
  });
}
/** 아래 큰 버튼 글: 오전이 있으면 「오전 일정 시작하기」, 없으면 「오늘 일정 시작하기」. */
export const ctaLabel = (slots: SchedSlot[]): string => (slots[0]?.title ? HT.sched.startAm : HT.sched.startDay);

// ── 대표 사건 한 건 ──────────────────────────────────────
export interface HeroView {
  kind: 'incident' | 'offer' | 'next' | 'goal';
  key: string;
  /** 채널 · 기한(없으면 빈 글) */
  stamp: string;
  /** 대상 · 종류 줄 */
  kicker: string;
  title: string;
  /** 예상 순수입 글(제안만, 없으면 null) — 정산 전 잔액에 더하지 않는 참고 글 */
  net: string | null;
  /** 걸리는 시간 · 오르는 능력(일정에 넣는 카드만) */
  info?: string;
  /** DEC-235 급한 카드(들어주기): 확인 시트의 글. 일정 칸에 넣지 않음 */
  urgent?: string;
  /** public/ 기준 그림 경로(없으면 null) */
  art: string | null;
  /** 눌렀을 때 갈 곳 */
  card?: string; job?: Job; incident?: string; msg?: string; room?: string;
}
const PRACTICE_ART = PRACTICE_BG;
const STAGE_ART = 'art/story/rival_debut.webp';
/** 현장 · 대외 제안(무대 배경)은 홈 A 그림(무대)을 먼저 씀. 그림이 없으면 그대로. */
const stageArt = (bd: string, has: (p: string) => boolean): string => (bd === ROOM_ART.tv && has(STAGE_ART) ? STAGE_ART : bd);
const deadlineText = (s: GameState, at: number): string => {
  const left = at - abs(s);
  if (left <= 0) return '';
  if (left < 120) return fill(HT.hero.deadlineMin, { n: String(left) });
  const d = Math.floor(at / 1440);
  const t = at % 1440;
  return d === s.day ? fill(HT.hero.deadline, { n: String(Math.floor(t / 60)) }) : `DAY ${d + 1} ${hhmm(t)}`;
};
/** 열려 있고 급하지 않은(창이 따로 안 뜨는) 사건 중 마감이 가장 가까운 것. */
export function nextIncident(s: GameState) {
  return s.incidents.filter((i) => i.status === 'open' && !i.blocking).sort((a, b) => a.deadline - b.deadline)[0];
}
/** 그 사건의 연락(메일 · 톡). */
export const incidentMsg = (s: GameState, uid: string): Message | undefined => s.inbox.find((m) => m.incident === uid);

/**
 * 대표 사건: 마감이 가까운 열린 사건 → 들어온 제안(급함 · 마감 순, 이미 일정에 넣은 것은 뺌) → 없으면 다음 일정 → 목표.
 * 진행할 것이 없는 날에도 가짜 알림을 만들지 않는다(실제 일정 · 목표만).
 */
export function homeHero(s: GameState, R: Rules, booked: string[], slots: SchedSlot[], has: (path: string) => boolean = () => false, withOffers = true): HeroView {
  const inc = nextIncident(s);
  const def = inc ? incidentDef(inc.id) : undefined;
  if (inc && def) {
    const m = incidentMsg(s, inc.uid);
    const ch = m?.channel === 'dm' || m?.channel === 'group' ? 'dm' : 'mail';
    const ids = inc.members.filter((id) => s.members.some((x) => x.id === id));
    return {
      kind: 'incident', key: `inc:${inc.uid}`, stamp: [HT.hero.channel[ch], deadlineText(s, inc.deadline)].filter(Boolean).join(' · '),
      kicker: ids.length ? whoOf(s, ids) : (def.side ?? ''), title: def.title, net: null, art: PRACTICE_ART,
      incident: inc.uid, msg: m?.id, room: ch === 'dm' ? (m?.channel === 'group' ? 'group' : m?.from) : undefined,
    };
  }
  // 급한 일은 LINK가 열려 있으면 그 방에서, 바깥 제안은 POST에서(DEC-227). 여기에는 남는 카드만. LINK가 잠긴 때의 급한 일은 POST 잠금과 상관없이 올림.
  const half = durationText(R.hand.urgentMinutes);
  const urgent = withOffers ? urgentCardsHere(s, R)[0] : undefined;
  if (urgent) {
    const task = taskDef(urgent.task);
    return {
      kind: 'offer', key: `offer:${urgent.uid}`, stamp: fill(HT.hero.stampOffer, { 출처: HAND_DATA.origin[originOf(urgent)], 마감: cardLeft(s, urgent) }),
      kicker: [task?.area, whoOf(s, urgent.members)].filter(Boolean).join(' · '), title: cardTitle(urgent), net: null,
      art: stageArt(backdropOf(urgent.task, has), has), card: urgent.uid, job: { task: urgent.task, approach: urgent.approach ?? '', members: [...urgent.members], card: urgent.uid },
      info: fill(HT.urgent.line, { time: half, 업무: HT.urgent.listen }),
      urgent: fill(HT.urgent.listenBody, { 날: urgentDayName(s, urgentDay(s)), time: half }),
    };
  }
  const posted = new Set(offerCards(s).map((c) => c.uid));
  const offer = !withOffers ? undefined : offerList(s, R).find((o) => {
    const c = s.hand?.cards.find((x) => x.uid === o.job.card);
    if (booked.includes(o.job.card ?? '') || posted.has(o.job.card ?? '') || linkAsks(s, R, c)) return false;
    return !postLock(s);
  });
  if (offer) {
    const card = s.hand?.cards.find((c) => c.uid === offer.job.card);
    const ids = participants(s, offer.job);
    const view = settleView(s, offer.job, R);
    const origin = card ? HAND_DATA.origin[originOf(card)] : HAND_DATA.origin.offer;
    const left = card ? cardLeft(s, card) : OC.ui.today;
    const job = afterJoint(s,offer.job);
    const grows = previewOrder(s, job, R)?.grows ?? [];
    return {
      kind: 'offer', key: `offer:${offer.job.card}`, stamp: fill(HT.hero.stampOffer, { 출처: origin, 마감: left }),
      kicker: [taskDef(offer.job.task)?.area, whoOf(s, ids)].filter(Boolean).join(' · '), title: offer.title,
      net: view.st.kind === 'unknown' || view.st.kind === 'none' ? null : view.line.text, art: stageArt(backdropOf(offer.job.task, has), has),
      card: offer.job.card, job,
      info: [durationText(taskMinutes(job)), ...grows.map((g) => `${SKILL_LABEL[g]} ↑`)].join(' · '),
    };
  }
  const first = slots.find((x) => x.title);
  if (first) return { kind: 'next', key: `next:${first.slot}`, stamp: HT.hero.next, kicker: `${first.name} ${first.time}${first.who ? ` · ${first.who}` : ''}`, title: first.title!, net: null, art: PRACTICE_ART };
  const g = todayGoal(s, R);
  return { kind: 'goal', key: 'goal', stamp: HT.hero.goal, kicker: g.done ? '' : fill(HAND_DATA.home.placeGoal, { 평가: g.name, n: String(Math.max(0, g.left)) }), title: g.name, net: null, art: !g.done && s.opening?.stage === 'play' && s.opening.step === 0 ? storyPath('home') : PRACTICE_ART };
}

// ── 도착한 소식 ──────────────────────────────────────────
export type NewsKind = 'link' | 'pulse' | 'mail' | 'todo' | 'brief';
export interface NewsItem {
  key: string; kind: NewsKind; label: string; who: string; preview: string; at: number; stamp: string; badge: Badge;
  /** 사람 얼굴(멤버 id) — 없으면 종류 글자 */
  face?: string;
  room?: string; post?: string; msg?: string; todo?: string;
}
export interface TodoLite { key: string; text: string }
/** 답할 일이 걸린 메일(사건 연락이 열려 있음). */
const needsAnswer = (s: GameState, m: Message): boolean => !!m.incident && s.incidents.some((i) => i.uid === m.incident && i.status === 'open');

/**
 * 홈 소식: 오늘 아침 할 일(창을 여는 줄) → 새 LINK · 메일 · PULSE를 최근 순. 대표 사건과 같은 항목은 중복으로 올리지 않는다(hero.msg · hero.room).
 * 읽음 · 답장 상태는 건드리지 않는다.
 */
export function homeNews(s: GameState, R: Rules, hero: Pick<HeroView, 'msg' | 'room'>, todo: TodoLite[], limit = 3): NewsItem[] {
  const list: NewsItem[] = [];
  for (const t of todo) list.push({ key: `todo:${t.key}`, kind: 'todo', label: HT.news.todo, who: HT.news.todo, preview: t.text, at: Number.MAX_SAFE_INTEGER, stamp: '', badge: { kind: 'action', n: 1 }, todo: t.key });
  const chipRooms = new Set(urgentChipAsks(s).map((t) => t.room)); // 「답할 일」 칩이 대신함
  const linkRooms = rooms(s).filter((r) => r.kind !== 'junk' && (r.unread > 0 || r.badge?.kind === 'action') && r.id !== hero.room && !chipRooms.has(r.id) && r.last >= 0);
  for (const r of linkRooms) {
    list.push({ key: `link:${r.id}`, kind: 'link', label: 'LINK', who: r.name, preview: clip(r.preview), at: r.last, stamp: stampOf(s, r.last), badge: r.badge ?? badgeOf(0, r.unread), face: r.kind === 'member' ? r.id : undefined, room: r.id });
  }
  const locked = postLock(s);
  for (const m of s.inbox) {
    if (locked && m.channel !== 'news') continue;
    if (m.channel === 'dm' || m.channel === 'group' || m.id === hero.msg) continue;
    const review = reviewMail(s,m);
    const need = review?.open || needsAnswer(s, m);
    if (review?.open) {
      const held = s.feed?.tasks.find(t => t.uid === review.uid)?.heldReview;
      list.push({ key:'mail:'+m.id, kind:'mail', label:'PULSE', who:review.member,
        preview:(held ? '보류 중 · ' : '')+'게시물 검수', at:review.deadlineDay <= s.day ? Number.MAX_SAFE_INTEGER - 1 : m.day*1440+m.minute,
        stamp:review.deadlineDay <= s.day ? '오늘 마감' : 'DAY '+(review.deadlineDay+1), badge:{kind:'action',n:1}, face:m.from, msg:m.id });
      continue;
    }
    if (m.read && !need) continue;
    const at = m.day * 1440 + m.minute;
    list.push({ key: `mail:${m.id}`, kind: 'mail', label: m.channel === 'news' ? '기사' : 'MAIL', who: nameOf(s, m.from), preview: clip(m.text), at, stamp: stampOf(s, at), badge: need ? { kind: 'action', n: 1 } : { kind: 'dot' }, face: s.members.some((x) => x.id === m.from) ? m.from : undefined, msg: m.id });
  }
  for (const p of feedOpen(s, R) ? pulseView(s, R, 12) : []) {
    if (!p.unread || p.scheduled) continue;
    list.push({ key: `pulse:${p.id}`, kind: 'pulse', label: 'PULSE', who: p.author, preview: clip(p.text), at: p.at, stamp: p.when, badge: { kind: 'dot' }, post: p.id });
  }
  list.sort((a, b) => b.at - a.at);
  return list.slice(0, limit);
}
