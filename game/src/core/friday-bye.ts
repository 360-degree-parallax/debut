// DEC-226 금요일 퇴근길: 무엇을 보일지 고르는 규칙과 저장 상태. 화면 · 브라우저 API를 쓰지 않는다. 난수를 쓰지 않는다(주 · 사람 해시).
// 대사는 그 주에 실제로 남은 기록(업무 영수증 · 실력 변화 · 체력)에 맞는 것만 고른다. 숨김 값은 읽지 않는다.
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
import { activityArt } from './activity-art';
import { jobName } from './week-grid';
import { SKILL_LABEL } from './labels';
import { relNow } from './rel-delta';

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
}
export type ByeScene = { kind: 'bye'; index: number } | { kind: 'stay' | 'lights' | 'memo' };

const weekOf = (day: number) => Math.floor(day / 7);
/** 퇴근길이 나오는 금요일: 2주차부터 · 하루씩 넘기는 주(첫 주 금요일은 단체 사진, DEC-214) */
export const byeFriday = (s: GameState) => dailyFrom(s.day) && s.day % 7 === 4 && dailyWeek(s);
const seenThisWeek = (s: GameState) => s.fridayBye?.week === weekOf(s.day) && !!s.fridayBye.done;
/** 「퇴근」을 누르면 퇴근길을 시작하는가 */
export const byeDue = (s: GameState) => byeFriday(s) && !seenThisWeek(s);
/** 보는 중(새로고침하면 이 자리부터) */
export const byeActive = (s: GameState) => s.phase === 'night' && s.fridayBye?.day === s.day && !s.fridayBye.done;

export const byeScenes = (b: FridayByeState): ByeScene[] => [
  ...b.byes.map((_, index) => ({ kind: 'bye' as const, index })),
  ...(b.stay ? [{ kind: 'stay' as const }] : []),
  { kind: 'lights' }, { kind: 'memo' },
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
  const first = old?.first ?? week;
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
    const line = pickLine(s, R, id, used);
    if (line) used.push({ w: week, k: lineKey(id, line) });
    return { id, ...(line ? { line } : {}) };
  });
  s.fridayBye = { week, day: s.day, at: 0, byes, first, used, stories: stories.slice(-40), ...(stay ? { stay } : {}), ...(lastStay ? { lastStay } : {}) };
  return true;
}

/** 다음 장면. from = 지금 보고 있던 번호(연타해도 한 칸만) */
export function advanceBye(s: GameState, from: number): void {
  const b = s.fridayBye;
  if (!b || !byeActive(s) || b.at !== from) return;
  const sc = byeScenes(b)[from];
  if (!sc || sc.kind === 'memo' || (sc.kind === 'stay' && b.stay?.picked === undefined && stayStory(b))) return;
  b.at = from + 1;
}
export const stayStory = (b: FridayByeState): StayStory | undefined => b.stay && BYE_DATA.stay[b.stay.id]?.find((x) => x.id === b.stay!.story);

/** 남는 장면에서 고름(한 번만). 호감도 · 신뢰도만 오른다. 돌려주는 값 = 공개 관계 값 전후 */
export function answerStay(s: GameState, R: Rules, choice: number) {
  const b = s.fridayBye, story = b && stayStory(b), opt = story?.options[choice];
  if (!b?.stay || !opt || !byeActive(s) || byeScenes(b)[b.at]?.kind !== 'stay' || b.stay.picked !== undefined) return;
  const id = b.stay.id;
  const before = relNow(s, R).find((x) => x.id === id);
  b.stay.picked = choice;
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
  const evidence = w && missionEvidence(w);
  return {
    skill: g ? points(evalAverage(s, R), R) - points(evalAverage(s, R) - g.skill, R) : 0,
    popularity: Math.round((g?.popularity ?? 0) * 10) / 10,
    mission: evidence ? missionName(w!) + '　' + evidence : '',
  };
}

// ── 장면 4 · 다음 주 메모 ──────────────────────────────────
interface Plan { day: number; rank: number; title: string; art?: string }
export interface Memo { day: string; title: string; rows: { label: string; text: string }[]; art: string }
const WEEKDAY = '월화수목금토일';
const dayWord = (d: number) => WEEKDAY[d % 7] + '요일';
const STAGE = 'scene/portrait/monthly-stage.webp';
export const STAIRS = 'scene/portrait/ilshin-stairs-dusk.webp';

/** 다음 주 월~일에 이미 정해진 일정만. 정해지지 않은 것은 만들지 않음 */
export function nextWeekPlans(s: GameState, R: Rules, has: (p: string) => boolean, F: Fixture = TEST_FIXTURE): Plan[] {
  const week = weekOf(s.day) + 1, from = week * 7, within = (d: number) => d >= from && d < from + 7;
  const out: Plan[] = [];
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? '';
  const art = (task: string, approach?: string) => activityArt(task, approach, has) ?? undefined;
  const cp = s.checkpoint;
  if (s.company.debutDay == null && !cp.done && within(cp.day)) out.push({ day: cp.day, rank: 0, title: cp.name, art: STAGE });
  if (s.company.debutDay != null) {
    for (const d of new Set(s.calendar?.comebacks)) if (within(d)) out.push({ day: d, rank: 0, title: '컴백', art: STAGE });
    const a = anniversary(s, R);
    if (a != null && within(a) && !s.groupLevel?.graduation) out.push({ day: a, rank: 0, title: '데뷔 2주년', art: STAGE });
  }
  const show = s.concert?.plan;
  if (show && within(show.day)) out.push({ day: show.day, rank: 0, title: show.kind === 'concert' ? '콘서트' : '팬미팅', art: STAGE });
  if (s.activity) {
    const copy = structuredClone(s); // 활동 일정을 짜는 함수가 상태를 채우므로 복사본에서
    for (let d = from; d < from + 7; d++) {
      copy.day = d;
      const sc = todaySchedule(copy, R, F);
      for (const it of [sc.am, sc.pm]) if (it) {
        const meta = actMeta(it.task);
        out.push({ day: d, rank: meta?.showcase ? 0 : meta?.stage || meta?.prerec ? 1 : 2, title: it.label, art: art(it.task, it.approach) });
      }
    }
  }
  for (const [d, job] of Object.entries(bookedCalendar(s, week))) {
    const title = s.post?.cases[job.card]?.title || jobName(job);
    out.push({ day: from + Number(d), rank: 3, title, art: art(job.task, job.approach) });
  }
  for (const p of appointments(s)) if (!p.closed && within(p.day)) out.push({ day: p.day, rank: 4, title: name(p.id) + ' · 약속' });
  for (const p of s.life?.promises ?? []) if (p.status === 'open' && within(p.due) && name(p.member)) out.push({ day: p.due, rank: 4, title: name(p.member) + ' · 약속 기한' });
  return out.sort((a, b) => a.day - b.day || a.rank - b.rank);
}

export function nextWeekMemo(s: GameState, R: Rules, has: (p: string) => boolean): Memo {
  const plans = nextWeekPlans(s, R, has);
  const big = [...plans].sort((a, b) => a.rank - b.rank || a.day - b.day)[0];
  const rows = plans.filter((p) => p !== big).slice(0, 2).map((p) => ({ label: dayWord(p.day), text: p.title }));
  // 확정된 날짜(다음 주보다 뒤)
  const later: { label: string; left: number }[] = [];
  const cp = s.checkpoint;
  const nextStart = (weekOf(s.day) + 1) * 7;
  if (s.company.debutDay == null && !cp.done && cp.day >= nextStart + 7) later.push({ label: cp.name, left: cp.day - s.day });
  if (s.company.debutDay != null) {
    const d = (s.calendar?.comebacks ?? []).filter((x) => x >= nextStart + 7).sort((a, b) => a - b)[0];
    if (d !== undefined) later.push({ label: '컴백', left: d - s.day });
  }
  if (!big) {
    const first = later.shift();
    return { day: first ? first.label : '다음 주', title: first ? `${first.left}일 남음` : '아직 정해진 일정 없음', rows: later.map((x) => ({ label: x.label, text: `${x.left}일 남음` })), art: STAIRS };
  }
  for (const x of later) if (rows.length < 2) rows.push({ label: x.label, text: `${x.left}일 남음` });
  return { day: dayWord(big.day), title: big.title, rows, art: big.art && has(big.art) ? big.art : STAIRS };
}
