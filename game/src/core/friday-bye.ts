// DEC-226 금요일 퇴근길: 무엇을 보일지 고르는 규칙과 저장 상태. 화면 · 브라우저 API를 쓰지 않는다. 난수를 쓰지 않는다(주 · 사람 해시).
// 대사는 그 주에 실제로 남은 기록(업무 영수증 · 실력 변화 · 체력)에 맞는 것만 고른다. 숨김 값은 읽지 않는다.
import { note, open } from './story-mark';
import { weekResults } from './week-result';
import { THEME_TEXT } from './week-theme';
import data from '../../data/friday-bye.json';
import handJson from '../../data/hand.json';
import { SKILLS, type GameState, type SkillId } from './model';
import type { Rules } from './config';
import { TEST_FIXTURE, type Fixture } from './config';
import { dailyFrom, dailyWeek, gainsSince } from './day-flow';
import { participants, type StudioState } from './studio';
import { taskDef, approachOf } from './tasks';
import { actMeta, todaySchedule } from './activity';
import { evalAverage } from './week-preview';
import { points } from './points';
import { hashStr } from './rng';
import { missionEvidence, missionName } from './mission-flow';
import { applyEvent } from './events';
import { appointments } from './fandom-promise';
import { bookedCalendar } from './post-state';
import { anniversary } from './group-level';
import { careerCalendar } from './calendar';
import { jobName } from './week-grid';
import { SKILL_LABEL } from './labels';
import { relNow } from './rel-delta';
import { syncLights } from './first-week-lights';
import { defaultShot, keepShot, weekShots, type AlbumPhoto } from './album';

export interface ByeLine { when: string; face: string; text: string[] }
export interface StayOption { icon: 'stay' | 'car' | 'moon'; label: string; face: string; reply: string[]; rel: 'chemi' | 'rapport' }
export interface StayStory { id: string; face: string; title: string; text: string[]; options: StayOption[] }
export const BYE_DATA = data as unknown as { bye: Record<string, ByeLine[]>; stay: Record<string, StayStory[]> };

export interface FridayByeState {
  week: number;
  day: number;
  /** 지금 보는 장면 번호(byeScenes 순서) */
  at: number;
  /** 장면 1: 인사하는 순서대로. line 없음 = 맞는 대사가 없음 */
  byes: { id: string; line?: ByeLine }[];
  stay?: { id: string; story: string; picked?: number };
  done?: boolean;
  /** 처음 퇴근길을 본 주 · 마지막으로 남은 장면이 나온 주와 그 사람 */
  first: number;
  lastStay?: { week: number; id: string };
  /** 최근에 나온 대사(주 · 키) · 본 남는 장면 id */
  used: { w: number; k: string }[];
  stories: string[];
  /** 1주차: 메모 뒤에 넷의 단체 사진(DEC-237) */
  photo?: boolean;
  /** 2 ~ 4주차: 이번 주에 직접 본 장면(DEC-343)과 지금 고른 것(날). 하나뿐이면 묻지 않고 남긴다 */
  shots?: AlbumPhoto[];
  shot?: number;
}
export type ByeScene = { kind: 'bye'; index: number } | { kind: 'stay' | 'album' | 'lights' | 'memo' | 'photo' };

const weekOf = (day: number) => Math.floor(day / 7);
/** 퇴근길이 나오는 금요일: 하루씩 넘기는 주(DEC-237: 1주차도. 마지막에 단체 사진) */
export const byeFriday = (s: GameState) => dailyFrom(s) && s.day % 7 === 4 && dailyWeek(s);
const seenThisWeek = (s: GameState) => s.fridayBye?.week === weekOf(s.day) && !!s.fridayBye.done;
/** 「퇴근」을 누르면 퇴근길을 시작하는가 */
export const byeDue = (s: GameState) => byeFriday(s) && !seenThisWeek(s);
/** 보는 중(새로고침하면 이 자리부터) */
export const byeActive = (s: GameState) => s.phase === 'night' && s.fridayBye?.day === s.day && !s.fridayBye.done;

export const byeScenes = (b: FridayByeState): ByeScene[] => [
  ...b.byes.map((_, index) => ({ kind: 'bye' as const, index })),
  ...(b.stay ? [{ kind: 'stay' as const }] : []),
  ...((b.shots?.length ?? 0) > 1 ? [{ kind: 'album' as const }] : []),
  { kind: 'lights' }, { kind: 'memo' },
  ...(b.photo ? [{ kind: 'photo' as const }] : []),
];

// ── 이번 주 기록 ──────────────────────────────────────────
const KIND = (handJson as unknown as { kindOf: Record<string, string> }).kindOf;
const REST = new Set(['rest_dorm', 'rest_out', 'rest_one', 'sched_rest', 'care_leave']);
type Receipt = StudioState['receipts'][number];
const receiptsOf = (s: GameState): Receipt[] => (s.studio?.receipts ?? []).filter((r) => weekOf(r.day) === weekOf(s.day));
const joined = (s: GameState, r: Receipt, id: string) => participants(s, { task: r.task, approach: r.approach ?? '', members: r.members }).includes(id);

/** 그 업무가 연습시키는 능력(연습 업무만) */
function trains(r: Receipt): SkillId[] {
  if (KIND[r.task] !== 'training') return [];
  const def = taskDef(r.task);
  if (!def) return [];
  const grow = approachOf(def, r.approach ?? '')?.grow;
  return Object.keys(def.success).flatMap((k) => {
    const [, key] = k.split('.');
    if (key?.startsWith('grow@')) return [key.slice(5) as SkillId];
    if (key !== 'grow') return [];
    return grow && grow !== 'weakest' ? [grow] : SKILLS;
  });
}
const outside = (task: string) => {
  const a = taskDef(task)?.area, m = actMeta(task);
  return a === '현장' || a === '대외' || !!(m && (m.stage || m.showcase || m.prerec || m.fansign || m.variety));
};

/** 이번 주에 오른 능력(표시 점수, 많이 오른 것부터) */
export function weekGrowth(s: GameState, R: Rules, id: string): { skill: SkillId; by: number }[] {
  const from = s.dayFlow?.week === weekOf(s.day) ? s.dayFlow.start.members[id]?.skills : undefined;
  const m = s.members.find((x) => x.id === id);
  if (!from || !m) return [];
  return SKILLS.map((skill) => ({ skill, by: points(m.skills[skill], R) - points(from[skill] ?? m.skills[skill], R) }))
    .filter((x) => x.by > 0).sort((a, b) => b.by - a.by);
}
export const topGain = (s: GameState, R: Rules, id: string) => {
  const g = weekGrowth(s, R, id)[0];
  return g && { label: SKILL_LABEL[g.skill], by: g.by };
};

/** 이번 주에 그 사람에게 실제로 있었던 일(대사의 when). any는 늘 맞음 */
export function weekTags(s: GameState, R: Rules, id: string): string[] {
  const rows = receiptsOf(s);
  const trained = new Set<SkillId>(rows.flatMap((r) => [
    ...(joined(s, r, id) ? trains(r) : []),
    ...(r.parallel[id] === 'vocal' || r.parallel[id] === 'dance' ? [r.parallel[id] as SkillId] : []),
  ]));
  const skill = weekGrowth(s, R, id).find((g) => trained.has(g.skill))?.skill;
  const rested = [...new Set(rows.map((r) => r.day))].some((day) => {
    const mine = rows.filter((r) => r.day === day).map((r) => (joined(s, r, id) ? (REST.has(r.task) ? 'rest' : 'work') : r.parallel[id]));
    return mine.includes('rest') && mine.every((x) => x === 'rest' || x === 'phone');
  });
  const m = s.members.find((x) => x.id === id);
  return [
    ...(skill ? [skill] : []),
    ...(rows.some((r) => joined(s, r, id) && outside(r.task)) ? ['work'] : []),
    ...(m && m.state.stamina < R.studio.lowStamina ? ['tired'] : []),
    ...(rested ? ['rest'] : []),
  ];
}

const lineKey = (id: string, l: ByeLine) => `${id}:${hashStr(l.when + l.text.join('\n'))}`;
/** 맞는 when 중 최근 recent주에 안 나온 것 → any. 그 주에 하지 않은 일의 대사는 고르지 않음 */
export function pickLine(s: GameState, R: Rules, id: string, used: FridayByeState['used']): ByeLine | undefined {
  const week = weekOf(s.day), lines = BYE_DATA.bye[id] ?? [], tags = weekTags(s, R, id);
  const fresh = (l: ByeLine) => !used.some((u) => u.k === lineKey(id, l) && week - u.w <= R.fridayBye.recentWeeks);
  const any = lines.filter((l) => l.when === 'any');
  const pool = [lines.filter((l) => tags.includes(l.when) && fresh(l)), any.filter(fresh), any].find((x) => x.length);
  return pool?.[hashStr(`bye:${week}:${id}`) % pool.length];
}

/** 퇴근길을 시작(그 주에 한 번). 고른 것은 저장해 새로고침해도 같음 */
export function startBye(s: GameState, R: Rules): boolean {
  if (!byeDue(s) || s.phase !== 'night') return false;
  const old = s.fridayBye, week = weekOf(s.day);
  if (old?.week === week) return false;
  const team = s.members.map((m) => m.id).filter((id) => BYE_DATA.bye[id]?.length);
  const first = old?.first ?? Math.max(1, week); // 남는 장면은 2주차부터 세던 그대로
  syncLights(s, R);
  const photo = week === 0 && !!s.lights?.lit.length && !s.lights.claimed;
  const stories = [...(old?.stories ?? [])];
  let lastStay = old?.lastStay, stay: FridayByeState['stay'];
  if (week - (lastStay?.week ?? first - 1) >= R.fridayBye.stayEvery) {
    // 지난번 사람 다음부터 돌아가며
    const all = s.members.map((m) => m.id);
    const from = lastStay ? all.indexOf(lastStay.id) + 1 : 0;
    const id = all.map((_, i) => all[(from + i) % all.length]!).find((x) => BYE_DATA.stay[x]?.length);
    if (id) {
      const list = BYE_DATA.stay[id]!;
      const count = (x: string) => stories.filter((y) => y === x).length;
      const story = list.reduce((a, b) => (count(b.id) < count(a.id) ? b : a));
      stay = { id, story: story.id };
      stories.push(story.id);
      lastStay = { week, id };
    }
  }
  const shift = team.length ? week % team.length : 0; // 순서는 주마다 돌림
  const order = [...team.slice(shift), ...team.slice(0, shift)].filter((id) => id !== stay?.id);
  const used = (old?.used ?? []).filter((u) => week - u.w <= R.fridayBye.recentWeeks);
  const byes = order.map((id) => {
    const line = open(s, 'BYE/' + id) ? pickLine(s, R, id, used) : undefined;
    if (line) used.push({ w: week, k: lineKey(id, line) });
    return { id, ...(line ? { line } : {}) };
  });
  const shots = weekShots(s, R);
  if (shots.length === 1) keepShot(s, shots[0]!);
  s.fridayBye = { week, day: s.day, at: 0, byes, first, used, stories: stories.slice(-40), ...(photo ? { photo } : {}), ...(shots.length ? { shots, shot: defaultShot(shots) } : {}), ...(stay ? { stay } : {}), ...(lastStay ? { lastStay } : {}) };
  return true;
}

/** 다음 장면. from = 지금 보고 있던 번호(연타해도 한 칸만) */
export function advanceBye(s: GameState, from: number): void {
  const b = s.fridayBye;
  if (!b || !byeActive(s) || b.at !== from) return;
  const sc = byeScenes(b)[from];
  if (!sc || from >= byeScenes(b).length - 1 || (sc.kind === 'stay' && b.stay?.picked === undefined && stayStory(b))) return;
  if (sc.kind === 'album') keepShot(s, keptShot(b)!); // 고른 사진은 넘어갈 때 한 번 남는다
  b.at = from + 1;
}
/** 지금 고른 사진 */
export const keptShot = (b: FridayByeState): AlbumPhoto | undefined => b.shots?.find((p) => p.day === b.shot);
/** 사진을 바꿔 고름(넘어가기 전까지 몇 번이든) */
export function pickShot(s: GameState, day: number): void {
  const b = s.fridayBye;
  if (b && byeActive(s) && byeScenes(b)[b.at]?.kind === 'album' && b.shots!.some((p) => p.day === day)) b.shot = day;
}
export const stayStory = (b: FridayByeState): StayStory | undefined => b.stay && BYE_DATA.stay[b.stay.id]?.find((x) => x.id === b.stay!.story);

/** 남는 장면에서 고름(한 번만). 호감도 · 신뢰도만 오른다. 돌려주는 값 = 공개 관계 값 전후 */
export function answerStay(s: GameState, R: Rules, choice: number) {
  const b = s.fridayBye, story = b && stayStory(b), opt = story?.options[choice];
  if (!b?.stay || !opt || !byeActive(s) || byeScenes(b)[b.at]?.kind !== 'stay' || b.stay.picked !== undefined) return;
  const id = b.stay.id;
  const before = relNow(s, R).find((x) => x.id === id);
  b.stay.picked = choice;
  note(s, R, 'BYE/stay-' + id, String(choice)); note(s, R, 'BYE/stay-' + id);
  const key = `friday-bye:${b.week}:${id}`;
  applyEvent(s, { id: key, day: s.day, minute: s.minute, kind: 'chat', deltas: [{ kind: 'mgr', member: id, axis: opt.rel, by: R.fridayBye.rel }],
    contacts: [{ kind: 'mgr', member: id, axis: opt.rel }], memories: [] }, R);
  if (s.talk) s.talk.recent[id] = { key, label: opt.label, day: s.day };
  const after = relNow(s, R).find((x) => x.id === id);
  return before && after ? { before, after } : undefined;
}
export function finishBye(s: GameState): void {
  if (s.fridayBye && s.fridayBye.day === s.day) s.fridayBye.done = true;
}

// ── 장면 3 · 한 주 합계 ────────────────────────────────────
export function weekSummary(s: GameState, R: Rules) {
  const flow = s.dayFlow?.week === weekOf(s.day) ? s.dayFlow : undefined;
  const g = flow && gainsSince(s, R, flow.start);
  const w = s.studio;
  const evidence = w && missionEvidence(w), list = weekResults(s), r = list[0], more = list[1];
  return {
    skill: g ? points(evalAverage(s, R), R) - points(evalAverage(s, R) - g.skill, R) : 0,
    popularity: Math.round((g?.popularity ?? 0) * 10) / 10,
    /** 카드로 고른 주(DEC-338): 달성 · 부분 진행 · 미진행과 다음 기회 */
    result: r && more ? { title: r.title + '　' + r.label, more: more.title + '　' + more.label, line: r.state === 'done' && more.state === 'done' ? '' : THEME_TEXT.nextTime }
      : r && { title: r.title + '　' + r.label, more: '', line: [r.line, r.state === 'done' ? '' : THEME_TEXT.nextTime].filter(Boolean).join(' · ') },
    mission: r ? '' : evidence ? missionName(w!) + '　' + evidence : '',
  };
}

// ── 장면 4 · 다음 주 메모 ──────────────────────────────────
interface Plan { day: number; rank: number; title: string; members?: string[] }
export interface Memo { day: string; title: string; rows: { label: string; text: string }[]; art: string; member?: string }
const WEEKDAY = '월화수목금토일';
const dayWord = (d: number) => WEEKDAY[d % 7] + '요일';
export const STAIRS = 'scene/portrait/ilshin-stairs-dusk.webp';
/** 멤버가 크게 나오는 그림(public/activity-cards, 새 멤버 모습으로 그린 것) */
export const STAGE_ART: Record<string, string> = {
  T01: 'activity-cards/C13.webp', T02: 'activity-cards/C04.webp', T03: 'activity-cards/A08.webp', T20: 'activity-cards/A11.webp',
};

/** 다음 주 월~일에 이미 정해진 일정만. 정해지지 않은 것은 만들지 않음 */
export function nextWeekPlans(s: GameState, R: Rules, F: Fixture = TEST_FIXTURE): Plan[] {
  const week = weekOf(s.day) + 1, from = week * 7, within = (d: number) => d >= from && d < from + 7;
  const out: Plan[] = [];
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? '';
  const cp = s.checkpoint;
  if (s.company.debutDay == null && !cp.done && within(cp.day)) out.push({ day: cp.day, rank: 0, title: cp.name });
  if (s.company.debutDay != null) {
    for (const d of new Set(s.calendar?.comebacks)) if (within(d)) out.push({ day: d, rank: 0, title: '컴백' });
    const a = anniversary(s, R);
    if (a != null && within(a) && !s.groupLevel?.graduation) out.push({ day: a, rank: 0, title: '데뷔 2주년' });
  }
  const show = s.concert?.plan;
  if (show && within(show.day)) out.push({ day: show.day, rank: 0, title: show.kind === 'concert' ? '콘서트' : '팬미팅' });
  if (s.activity) {
    const copy = structuredClone(s); // 활동 일정을 짜는 함수가 상태를 채우므로 복사본에서
    for (let d = from; d < from + 7; d++) {
      copy.day = d;
      const sc = todaySchedule(copy, R, F);
      for (const it of [sc.am, sc.pm]) if (it) {
        const meta = actMeta(it.task);
        out.push({ day: d, rank: meta?.showcase ? 0 : meta?.stage || meta?.prerec ? 1 : 2, title: it.label, members: it.members });
      }
    }
  }
  for (const [d, job] of Object.entries(bookedCalendar(s, week))) {
    const title = s.post?.cases[job.card]?.title || jobName(job);
    out.push({ day: from + Number(d), rank: 3, title, members: job.members });
  }
  for (const p of appointments(s)) if (!p.closed && within(p.day)) out.push({ day: p.day, rank: 4, title: name(p.id) + ' · 약속', members: [p.id] });
  for (const p of s.life?.promises ?? []) if (p.status === 'open' && within(p.due) && name(p.member)) out.push({ day: p.due, rank: 4, title: name(p.member) + ' · 약속 기한', members: [p.member] });
  return out.sort((a, b) => a.day - b.day || a.rank - b.rank);
}

/** 메모 옆에 크게 나올 사람: 일정에 한 명이 정해져 있으면 그 사람, 아니면 이번 주 가장 많이 큰 사람(같으면 주마다 돌림) */
function starOf(s: GameState, R: Rules, plan?: Plan): string | undefined {
  if (plan?.members?.length === 1 && STAGE_ART[plan.members[0]!]) return plan.members[0];
  const ids = s.members.map((m) => m.id).filter((id) => STAGE_ART[id]);
  const shift = ids.length ? weekOf(s.day) % ids.length : 0;
  const grown = (id: string) => weekGrowth(s, R, id).reduce((n, g) => n + g.by, 0);
  return [...ids.slice(shift), ...ids.slice(0, shift)].sort((a, b) => grown(b) - grown(a))[0];
}

export function nextWeekMemo(s: GameState, R: Rules): Memo {
  const plans = nextWeekPlans(s, R);
  const big = [...plans].sort((a, b) => a.rank - b.rank || a.day - b.day)[0];
  const rows = plans.filter((p) => p !== big).slice(0, 2).map((p) => ({ label: dayWord(p.day), text: p.title }));
  // 빈 줄은 확정된 날짜로: 평가 · 컴백 → 데뷔. 큰 글에 이미 있는 날짜는 되풀이하지 않음
  const dates: { day: number; label: string; text: string }[] = [];
  const add = (day: number, label: string, text: string) => {
    if (day > s.day && day !== big?.day && !dates.some((x) => x.day === day)) dates.push({ day, label, text });
  };
  const left = (d: number) => `${d - s.day}일 남음`;
  const cp = s.checkpoint;
  if (s.company.debutDay == null) {
    if (!cp.done) add(cp.day, cp.name, left(cp.day));
    const n = s.opening ? careerCalendar(s, R).daysToDebut : null;
    if (n) add(s.day + n, '데뷔까지', `${n}일`);
  } else {
    const d = (s.calendar?.comebacks ?? []).filter((x) => x > s.day).sort((a, b) => a - b)[0];
    if (d !== undefined) add(d, '컴백', left(d));
  }
  let head = big ? { day: dayWord(big.day), title: big.title } : undefined;
  if (!head) {
    const first = dates.shift();
    head = first ? { day: first.label, title: first.text } : { day: '다음 주', title: '아직 정해진 일정 없음' };
  }
  for (const x of dates) if (rows.length < 2) rows.push({ label: x.label, text: x.text });
  const member = starOf(s, R, big);
  return { ...head, rows, art: member ? STAGE_ART[member]! : STAIRS, ...(member ? { member } : {}) };
}
