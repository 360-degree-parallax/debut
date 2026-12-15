import { routineDuo } from './duo';
import { currentPromise } from './fandom-promise';
import { dueReviews } from './wordReview';
import { assignmentAt } from './personal-settlement';
import { points } from './points';
// 공백기 주간 모드(DEC-059 확정: 공백기 = 주 단위). 나머지 규칙은 con-05-offseason-rules §3 · §9~§14 가안.
// 계획(그룹 루틴 · 매니저 행동 칸) → 실행(날짜 순서로 하루씩: 사건 추첨 → 루틴 → 매니저 행동 → 밤) → 주말 묶음.
// 주 전체 효과를 미리 주지 않는다. 관계는 사건(events.ts)으로만, 자연 변동은 advanceDays로 하루씩.
// 화면 · 브라우저 API를 쓰지 않는다.
import offJson from '../../data/offseason.json';
import { calOf, modeOn, nextComeback, weekday, weekStartOf, type Calendar } from './calendar';
import type { Fixture, Rules } from './config';
import { advanceDays } from './day';
import { buildEvent, growthAmount, type Effects } from './effects';
import { applyEvent, type Delta, type GameEvent } from './events';
import { fillText } from './incidents';
import { chance, GRADE_NAME, rollCheck } from './judge';
import { meetsNeed } from './manager';
import {
  SKILLS,
  type ActionBranch, type Channel, type GameState, type Grade, type OffIncident, type ResultCard, type Roll,
  type RoutinePreset, type SkillId, type WeekSection, type WeekSlot, type WeekState,
} from './model';
import { diff, snapshot } from './report';
import { Rng } from './rng';
import { SKILL_LABEL } from './labels';

// ── 데이터 ─────────────────────────────────────────
interface Check { skill: string; apt: string; mod: number }

export interface ActionDef {
  id: string;
  branch: ActionBranch;
  name: string;
  slots: 1 | 2;
  energy: number;
  target: 'none' | 'member' | 'pair' | 'heart';
  desc: string;
  need?: Record<string, number>;
  check?: Check;
  effects?: Effects;
  success?: Effects;
  fail?: Effects;
  xp?: Record<string, number>;
  text: { success: string; fail: string };
}

export interface OffOption {
  id: string;
  label: string;
  need?: Record<string, number>;
  effects?: Effects;
  check?: Check;
  success?: Effects;
  fail?: Effects;
  reply: string | null;
}

export interface OffWhen {
  preset?: RoutinePreset;
  energyMax?: number;
  staminaMax?: number;
  gapMax?: number;
  crackMin?: number;
  afterBranch?: ActionBranch;
  afterAction?: string;
  noComeback?: boolean;
  heart?: boolean;
  contractSeasonDays?: number;
}

export interface OffIncidentDef {
  id: string;
  title: string;
  channel: Channel;
  major: boolean;
  target: 'none' | 'member' | 'pair';
  when: OffWhen;
  p: number;
  hard?: boolean;
  text: string;
  default: { by: 'talk' | 'grit' | 'swing' | 'stubborn'; high: string; low: string } | { fixed: string };
  options: OffOption[];
}

const OFF = offJson as unknown as { actions: ActionDef[]; incidents: OffIncidentDef[] };
export const ACTIONS: ActionDef[] = OFF.actions;
export const OFF_INCIDENTS: OffIncidentDef[] = OFF.incidents;
export const actionDef = (id: string) => ACTIONS.find((a) => a.id === id);
export const offIncidentDef = (id: string) => OFF_INCIDENTS.find((d) => d.id === id);

export const BRANCH_LABEL: Record<ActionBranch, string> = { personal: '개인활동', social: '친목', romance: '연애', company: '회사' };
export const PRESET_LABEL: Record<RoutinePreset, string> = { recover: '회복', balance: '균형', focus: '집중' };

export interface WeekHooks {
  waitForReport?: (s: GameState) => boolean;
  waitForField?: (s:GameState)=>boolean;
  /** 결과 카드(관계 한줄평은 글 층이 채움). */
  card?: (st: GameState, card: Omit<ResultCard, 'relationNotes'>, members: string[]) => void;
  /** 주말 묶음 「관계」 줄(글 층). */
  relationLines?: (st: GameState, w: WeekState) => string[];
}

type Cal = Calendar;

function withRng<T>(st: GameState, f: (rng: Rng) => T): T {
  const rng = new Rng(st.rng);
  const out = f(rng);
  st.rng = rng.state;
  return out;
}

const nameOf = (st: GameState, id: string) => st.members.find((m) => m.id === id)?.name ?? id;
const lastDay = (w: WeekState) => w.days[w.days.length - 1]!;

// ── 칸 수 · 달력 ────────────────────────────────────
/** 주 시작 기력 → 기본 칸(§11-1). 5칸 조건(체급 · 신임 · 스태프)은 아직 없음. */
export function baseSlots(energy: number, R: Rules): number {
  let n = 0;
  for (const [min, slots] of R.offseason.managerSlots.bands) if (energy >= min) n = slots;
  return n;
}

/** 부분 주 = ceil(칸 × 공백기 일수 / 7), 최소 1, 날짜 수를 넘지 않음(§3 · §11-1). */
export function weekBudget(energy: number, offDays: number, R: Rules): number {
  if (offDays <= 0) return 0;
  return Math.min(offDays, Math.max(1, Math.ceil((baseSlots(energy, R) * offDays) / 7)));
}

/** day부터 그 주 일요일까지, 끊기지 않고 이어지는 공백기 날짜. */
export function offDaysFrom(day: number, cal: Cal, R: Rules): number[] {
  const end = weekStartOf(day, cal) + 7;
  const out: number[] = [];
  for (let d = day; d < end && modeOn(d, cal, R) === 'offseason'; d++) out.push(d);
  return out;
}

export function routineKind(w: Pick<WeekState, 'preset'>, day: number, cal: Cal, R: Rules): 'P' | 'R' {
  return R.offseason.routinePresets[w.preset].pattern[weekday(day, cal)] === 'P' ? 'P' : 'R';
}

// ── 계획 ───────────────────────────────────────────
/** 공백기 날이면 새 주를 연다(지난 주 루틴 설정은 이어 씀). 하루 모드면 week = null. */
export function openWeek(st: GameState, R: Rules, F: Fixture): void {
  const prev = st.week;
  if (st.mode !== 'offseason') { st.week = null; return; }
  const days = offDaysFrom(st.day, calOf(st, F), R);
  if (!days.length) { st.week = null; return; }
  st.week = {
    start: weekStartOf(st.day, calOf(st, F)), days,
    budget: weekBudget(st.manager.energy, days.length, R),
    dutyRequired: days.length >= R.offseason.managerSlots.dutyMinDays, dutyExcused: false,
    preset: prev?.preset ?? 'balance',
    mix: { ...(prev?.mix ?? (R.offseason.practiceMix as Record<SkillId, number>)) },
    slots: [], seq: 0, phase: 'plan', drawn: [], incidents: [], pending: null, routine: [], before: null, summary: null,
  };
}

/** 하루 모드에서 공백기로 넘어왔는데 주가 없으면 연다. */
export function ensureWeek(st: GameState, R: Rules, F: Fixture): void {
  if (st.mode === 'offseason' && !st.week) openWeek(st, R, F);
}

export function slotsUsed(w: WeekState): number {
  return w.slots.reduce((a, s) => a + (actionDef(s.action)?.slots ?? 0), 0);
}

/** 잠긴 까닭(없으면 null). 연애는 하트 대상이 정해져야 열림(§11-2). */
export function actionLock(st: GameState, def: ActionDef, R: Rules): string | null {
  if (def.target === 'heart' && !st.members.some((m) => m.heartEligible === true)) return '하트 대상 미정';
  if (!meetsNeed(st, def.need, R)) return '기술 단계 부족';
  return null;
}

export const targetCount = (def: ActionDef) => (def.target === 'pair' ? 2 : def.target === 'none' ? 0 : 1);

/** 화면이 보여 줄 성공 가능성(%). 판정 없는 행동은 null. */
export function actionChance(st: GameState, def: ActionDef, target: string[], R: Rules): number | null {
  return def.check ? chance(st, { ...def.check, members: target }, R) : null;
}

/** 칸을 날짜 순서대로 배정. 2칸 행동은 이어지는 이틀(§11-1). 자리가 없으면 days = []. */
function schedule(st:GameState,w: WeekState): void {
  let i = 0;
  for (const s of w.slots) {
    const n = actionDef(s.action)?.slots ?? 1;
    // 멤버가 외부에 나가는 날에는 해당 멤버와의 업무만 뒤로 미룬다.
    while (i+n<=w.days.length && w.days.slice(i,i+n).some(d=>{
      const job=assignmentAt(st,d);
      return job && s.target.includes(job.member);
    })) i++;
    s.days = w.days.slice(i, i + n);
    if (s.days.length < n) s.days = [];
    i += n;
  }
}

export type SlotError = '단계' | '없는 행동' | '잠김' | '대상' | '칸 부족' | '이미 넣음';

export function addSlot(st: GameState, action: string, target: string[], R: Rules): SlotError | null {
  const w = st.week;
  if (!w || w.phase !== 'plan') return '단계';
  const def = actionDef(action);
  if (!def) return '없는 행동';
  if (actionLock(st, def, R)) return '잠김';
  const ok = target.length === targetCount(def) && new Set(target).size === target.length
    && target.every((id) => st.members.some((m) => m.id === id && (def.target !== 'heart' || m.heartEligible === true)));
  if (!ok) return '대상';
  if (slotsUsed(w) + def.slots > w.budget) return '칸 부족';
  // 같은 주 같은 행동 · 같은 대상은 한 번(관계 반복 규칙은 관계 엔진 통합 때)
  if (w.slots.some((s) => s.action === action && s.target.join('+') === target.join('+'))) return '이미 넣음';
  w.slots.push({ uid: `s${w.seq++}`, action, target: [...target], days: [], status: 'planned', grade: null });
  schedule(st,w);
  return null;
}

export function removeSlot(st: GameState, uid: string): void {
  const w = st.week;
  if (!w || w.phase !== 'plan') return;
  w.slots = w.slots.filter((s) => s.uid !== uid);
  schedule(st,w);
}

export function setPreset(st: GameState, p: RoutinePreset): void {
  if (st.week?.phase === 'plan') st.week.preset = p;
}

/** 연습 비중 10% 옮기기: +면 가장 큰 다른 축에서 가져오고, -면 가장 작은 다른 축으로 넘김. 합은 늘 100. */
export function shiftMix(st: GameState, skill: SkillId, dir: 1 | -1): void {
  const w = st.week;
  if (!w || w.phase !== 'plan') return;
  const mix = w.mix;
  const others = SKILLS.filter((k) => k !== skill);
  if (dir > 0) {
    if (mix[skill] >= 100) return;
    const from = others.reduce((a, k) => (mix[k] > mix[a] ? k : a), others[0]!);
    if (mix[from] < 10) return;
    mix[from] -= 10; mix[skill] += 10;
  } else {
    if (mix[skill] < 10) return;
    const to = others.reduce((a, k) => (mix[k] < mix[a] ? k : a), others[0]!);
    mix[skill] -= 10; mix[to] += 10;
  }
}

export interface PlanIssue { kind: 'duty' | 'days' | 'energy'; text: string }

/** 실행 전에 보일 경고. duty는 경고 뒤 생략 가능(§11-1), days는 실행 불가. */
export function planIssues(st: GameState, R: Rules): PlanIssue[] {
  const w = st.week;
  if (!w) return [];
  const out: PlanIssue[] = [];
  if (w.dutyRequired && !w.slots.some((s) => actionDef(s.action)?.branch === 'company')) {
    out.push({ kind: 'duty', text: `회사 일이 한 칸도 없다. 그대로 두면 주말에 신임이 깎인다(${R.offseason.managerSlots.dutyPenalty}).` });
  }
  if (w.slots.some((s) => s.days.length === 0)) out.push({ kind: 'days', text: '이번 주에 업무를 배정할 날이 부족해요. 개인 일정을 확인하고 업무를 빼거나 순서를 바꿔 주세요.' });
  const cost = w.slots.reduce((a, s) => a + (actionDef(s.action)?.energy ?? 0), 0);
  if (cost > st.manager.energy) out.push({ kind: 'energy', text: '기력이 모자라 뒤쪽 일정은 못 할 수도 있다.' });
  return out;
}

export type StartError = '단계' | '회사 의무' | '날짜';

/** 계획 확정. 회사 칸이 없으면 force 없이는 막고 경고(§11-1). 실제 진행은 continueWeek. */
export function startWeek(st: GameState, R: Rules, force = false): StartError | null {
  const w = st.week;
  if (!w || w.phase !== 'plan') return '단계';
  const issues = planIssues(st, R);
  if (issues.some((i) => i.kind === 'days')) return '날짜';
  if (!force && issues.some((i) => i.kind === 'duty')) return '회사 의무';
  w.phase = 'running';
  w.before = {
    skills: Object.fromEntries(st.members.map((m) => [m.id, { ...m.skills }])),
    stamina: Object.fromEntries(st.members.map((m) => [m.id, m.state.stamina])),
    mental: Object.fromEntries(st.members.map((m) => [m.id, m.state.mental])),
    trust: st.company.trust,
  };
  return null;
}

// ── 실행 ───────────────────────────────────────────
/** 남은 날을 끝까지(중요 사건에서 멈춤). */
export function continueWeek(st: GameState, R: Rules, F: Fixture, hooks: WeekHooks = {}): void {
  for (let g = 0; g < 8 && st.week?.phase === 'running'; g++) {
    if (hooks.waitForReport?.(st) || hooks.waitForField?.(st)) return;
    stepWeekDay(st, R, F, hooks);
  }
}

/** 하루 처리: 사건 추첨 → (중요 사건이면 멈춤) → 그룹 루틴 → 매니저 행동 → 밤(advanceDays 1일). */
export function stepWeekDay(st: GameState, R: Rules, F: Fixture, hooks: WeekHooks = {}): void {
  const w = st.week;
  if (!w || w.phase !== 'running') return;
  const d = st.day;
  if (!w.days.includes(d)) { finishWeek(st, R, F, hooks); return; }
  if (!w.drawn.includes(d)) {
    w.drawn.push(d);
    const inc = drawIncident(st, R, F, hooks);
    if (inc?.major) {
      // 그날은 하루 모드로 펼침(§3): 그날 끝날 매니저 행동은 취소, 칸은 돌려주지만 다시 넣지 않음(시험판 단순화)
      for (const s of w.slots) if (s.status === 'planned' && s.days.includes(d)) {
        s.status = 'cancelled';
        if (actionDef(s.action)?.branch === 'company') w.dutyExcused = true;
      }
      w.pending = inc.uid;
      w.phase = 'paused';
      return;
    }
  }
  runRoutine(st, d, R, F);
  for (const s of w.slots) if (s.status === 'planned' && s.days[s.days.length - 1] === d) doAction(st, s, R, hooks);
  if(!currentPromise(st)&&!dueReviews(st).length&&!st.incidents.some(i=>i.status==='open'&&i.blocking)){
    const duo=routineDuo(st,R);
    if(duo)applyEvent(st,duo,R);
  }
  advanceDays(st, 1, R, F);
  if (st.day > lastDay(w)) finishWeek(st, R, F, hooks);
}

/** 그룹 루틴 하루(§10-2). 연습 = growthAmount × 비중 × 상태효율, 체력은 날짜별. 관계는 주지 않음. */
function runRoutine(st: GameState, d: number, R: Rules, F: Fixture): void {
  const w = st.week!;
  const O = R.offseason;
  const kind = routineKind(w, d, calOf(st, F), R);
  const done: Record<string, 'P' | 'R' | 'r'> = {};
  const away=assignmentAt(st,d)?.member;
  for (const m of st.members) {
    if (m.id===away) continue;
    const deltas: Delta[] = [];
    if (kind === 'P' && m.state.stamina >= O.practice.minStamina) {
      const P = O.practice;
      // 의욕은 growthAmount가 이미 곱함(growth.motivationFactor) — 여기서는 체력만(두 번 곱하지 않음)
      const eff = Math.min(1, m.state.stamina / P.staminaRef);
      for (const k of SKILLS) {
        const share = (w.mix[k] ?? 0) / 100;
        if (share <= 0) continue;
        const by = growthAmount(st, m.id, k, P.slotsPerDay * share, R) * eff;
        if (by > 0) deltas.push({ kind: 'skill', member: m.id, skill: k, by });
      }
      deltas.push({ kind: 'state', member: m.id, stat: 'stamina', by: P.stamina });
      done[m.id] = 'P';
    } else {
      deltas.push({ kind: 'state', member: m.id, stat: 'stamina', by: O.rest.stamina });
      done[m.id] = kind === 'P' ? 'r' : 'R';
    }
    applyEvent(st, { id: `w${d}:routine:${m.id}`, day: d, minute: st.minute, kind: 'routine', deltas, contacts: [], memories: [] }, R);
  }
  w.routine.push({ day: d, done });
}

function doAction(st: GameState, s: WeekSlot, R: Rules, hooks: WeekHooks): void {
  const def = actionDef(s.action)!;
  const d = st.day;
  const before = snapshot(st, R);
  const title = def.name + (s.target.length ? ` — ${s.target.map((id) => nameOf(st, id)).join(' · ')}` : '');
  if (st.manager.energy < def.energy) {
    s.status = 'skipped';
    hooks.card?.(st, { id: `w${d}:${s.uid}:skip`, day: d, minute: st.minute, title, approach: BRANCH_LABEL[def.branch], text: '기력이 모자라 하지 못했다.', roll: null, changes: [] }, s.target);
    return;
  }
  let roll: Roll | null = null;
  let eff: Effects = def.effects ?? {};
  let scale = 1;
  if (def.check) {
    roll = withRng(st, (rng) => rollCheck(st, { ...def.check!, members: s.target }, rng, R));
    const good = roll.grade === 'great' || roll.grade === 'success';
    eff = (good ? def.success : def.fail) ?? {};
    scale = R.gradeScale[roll.grade];
  }
  const id = `w${d}:${def.id}:${s.target.join('+')}:${s.uid}`;
  const ev = buildEvent(st, { id, day: d, minute: st.minute, kind: def.id }, eff, { members: s.target, scale }, R);
  ev.deltas.push({ kind: 'manager', key: 'energy', by: -def.energy });
  if (roll) ev.deltas.push({ kind: 'xp', skill: def.check!.skill, by: roll.grade === 'great' ? 2 : 1 });
  for (const [k, by] of Object.entries(def.xp ?? {})) ev.deltas.push({ kind: 'xp', skill: k, by });
  applyEvent(st, ev, R);
  s.status = 'done';
  s.grade = roll?.grade ?? null;
  const good = !roll || roll.grade === 'great' || roll.grade === 'success';
  const text = fillText(st, good ? def.text.success : def.text.fail, s.target);
  hooks.card?.(st, { id, day: d, minute: st.minute, title, approach: BRANCH_LABEL[def.branch], text, roll, changes: diff(before, snapshot(st, R), R) }, s.target);
}

// ── 공백기 사건(§13) ────────────────────────────────
const keyOf = (id: string, members: string[]) => `${id}:${[...members].sort().join('+')}`;

function candidates(st: GameState, def: OffIncidentDef, R: Rules, F: Fixture): string[][] {
  const w = st.week!;
  const c = def.when;
  if (c.preset && w.preset !== c.preset) return [];
  if (c.energyMax !== undefined && st.manager.energy > c.energyMax) return [];
  if (c.noComeback && nextComeback(st.day, calOf(st, F)) !== null) return [];
  if (c.afterBranch && !w.slots.some((s) => s.status === 'done' && actionDef(s.action)?.branch === c.afterBranch)) return [];
  if (c.afterAction && !w.slots.some((s) => s.status === 'done' && s.action === c.afterAction)) return [];
  if (c.contractSeasonDays !== undefined && st.day < R.contractYears * 365 - c.contractSeasonDays) return [];
  if (def.target === 'none') return [[]];
  if (def.target === 'pair') {
    return Object.values(st.rel.pairs).filter((p) => c.crackMin === undefined || p.crack >= c.crackMin).map((p) => [p.a, p.b]);
  }
  return st.members.filter((m) => {
    if (c.heart && m.heartEligible !== true) return false;
    if (c.staminaMax !== undefined && m.state.stamina > c.staminaMax) return false;
    if (c.gapMax !== undefined) {
      const main = SKILLS.filter((k) => (w.mix[k] ?? 0) >= 30);
      if (!main.some((k) => m.potential.ceiling[k] - m.skills[k] <= c.gapMax!)) return false;
    }
    return true;
  }).map((m) => [m.id]);
}

/** 그날 사건 하나까지. 주당 일반 1 · 중요 1, 같은 대상 28일 재발 금지. hard는 확률 없이. */
function drawIncident(st: GameState, R: Rules, F: Fixture, hooks: WeekHooks): OffIncident | null {
  const w = st.week!;
  const I = R.offseason.incidents;
  const nMajor = w.incidents.filter((i) => i.major).length;
  const nNormal = w.incidents.length - nMajor;
  return withRng(st, (rng) => {
    for (const def of OFF_INCIDENTS) {
      if (def.major ? nMajor >= I.perWeek.major : nNormal >= I.perWeek.normal) continue;
      const list = candidates(st, def, R, F).filter((ms) => (st.cooldown[keyOf(def.id, ms)] ?? -1) <= st.day);
      if (!list.length) continue;
      let members: string[];
      if (def.hard) members = list[0]!;
      else {
        if (rng.next() >= def.p * I.rateScale) continue;
        members = list[rng.int(0, list.length - 1)]!;
      }
      const k = keyOf(def.id, members);
      const inc: OffIncident = { uid: `o${st.day}:${k}`, id: def.id, members, day: st.day, major: def.major, status: 'open', chosen: null };
      w.incidents.push(inc);
      st.cooldown[k] = st.day + I.sameTargetDays;
      const from = def.channel === 'dm' && members[0] ? members[0] : 'system';
      st.inbox.push({ id: `${inc.uid}#msg`, day: st.day, minute: st.minute, channel: def.channel, from, to: 'manager', text: fillText(st, def.text, members), read: def.major ? false : true });
      if (!def.major) settleOff(st, inc, defaultOption(st, def, members), rng, R, true, hooks);
      return inc;
    }
    return null;
  });
}

function defaultOption(st: GameState, def: OffIncidentDef, members: string[]): string {
  if ('fixed' in def.default) return def.default.fixed;
  const m = st.members.find((x) => x.id === members[0]);
  return m && m.temper[def.default.by] >= 50 ? def.default.high : def.default.low;
}

export const offOptionOpen = (st: GameState, o: OffOption, R: Rules) => meetsNeed(st, o.need, R);

function settleOff(st: GameState, inc: OffIncident, optId: string, rng: Rng, R: Rules, auto: boolean, hooks: WeekHooks): boolean {
  const def = offIncidentDef(inc.id);
  const opt = def?.options.find((o) => o.id === optId);
  if (!def || !opt || inc.status !== 'open') return false;
  const before = snapshot(st, R);
  let roll: Roll | null = null;
  let eff: Effects = opt.effects ?? {};
  let scale = 1;
  if (opt.check) {
    if (auto) eff = opt.fail ?? {}; // 혼자 처리되면 판정 없이 실패 쪽(활동기 사건과 같음)
    else {
      roll = rollCheck(st, { ...opt.check, members: inc.members }, rng, R);
      const good = roll.grade === 'great' || roll.grade === 'success';
      eff = (good ? opt.success : opt.fail) ?? {};
      scale = R.gradeScale[roll.grade];
    }
  }
  const ev: GameEvent = buildEvent(st, { id: `${inc.uid}>${opt.id}`, day: st.day, minute: st.minute, kind: inc.id }, eff, { members: inc.members, scale }, R);
  if (roll) ev.deltas.push({ kind: 'xp', skill: opt.check!.skill, by: roll.grade === 'great' ? 2 : 1 });
  applyEvent(st, ev, R);
  inc.status = auto ? 'auto' : 'done';
  inc.chosen = opt.id;
  const who = inc.members[0];
  if (opt.reply && who && !auto) {
    st.inbox.push({ id: `${inc.uid}#reply`, day: st.day, minute: st.minute + 1, channel: def.channel === 'group' ? 'group' : 'dm', from: who, to: 'manager', text: opt.reply, read: false });
  }
  const title = def.title + (inc.members.length ? ` — ${inc.members.map((id) => nameOf(st, id)).join(' · ')}` : '');
  hooks.card?.(st, {
    id: ev.id, day: st.day, minute: st.minute, title, approach: auto ? '주간 처리' : opt.label,
    text: auto ? `이번 주 안에 정리됐다: ${opt.label}.` : `「${opt.label}」${roll ? ` — ${GRADE_NAME[roll.grade]}` : ''}`,
    roll, changes: diff(before, snapshot(st, R), R),
  }, inc.members);
  return true;
}

/** 멈춘 중요 사건에 답함. 그다음 continueWeek로 남은 날을 이어 감(그날 루틴부터, 추첨은 다시 안 함). */
export function chooseOffIncident(st: GameState, uid: string, optId: string, R: Rules, hooks: WeekHooks = {}): boolean {
  const w = st.week;
  const inc = w?.incidents.find((i) => i.uid === uid);
  const opt = inc && offIncidentDef(inc.id)?.options.find((o) => o.id === optId);
  if (!w || !inc || !opt || w.phase !== 'paused' || w.pending !== uid || !offOptionOpen(st, opt, R)) return false;
  const ok = withRng(st, (rng) => settleOff(st, inc, optId, rng, R, false, hooks));
  if (!ok) return false;
  for (const m of st.inbox) if (m.id === `${uid}#msg`) m.read = true;
  w.pending = null;
  w.phase = 'running';
  return true;
}

// ── 주말 ───────────────────────────────────────────
function finishWeek(st: GameState, R: Rules, F: Fixture, hooks: WeekHooks): void {
  const w = st.week!;
  if (w.summary) { w.phase = 'summary'; return; }
  const O = R.offseason;
  const endDay = lastDay(w);
  // 멘탈: 주말에 한 번, 휴식일 × 1, 최대 +5(§10-2)
  for (const m of st.members) {
    const rests = w.routine.filter((r) => r.done[m.id] === 'R' || r.done[m.id] === 'r').length;
    const by = Math.min(O.rest.mentalWeekCap, rests * O.rest.mentalPerDay);
    if (by > 0) applyEvent(st, { id: `w${w.start}:mental:${m.id}`, day: endDay, minute: st.minute, kind: 'week_mental', deltas: [{ kind: 'state', member: m.id, stat: 'mental', by }], contacts: [], memories: [] }, R);
  }
  // 회사 의무(§11-1): 경고 뒤 생략했으면 신임 -2. 사건 대응으로 취소된 회사 일정은 충족
  const companyDone = w.slots.some((s) => s.status === 'done' && actionDef(s.action)?.branch === 'company');
  const dutyMissed = w.dutyRequired && !companyDone && !w.dutyExcused;
  if (dutyMissed) {
    applyEvent(st, { id: `w${w.start}:duty`, day: endDay, minute: st.minute, kind: 'week_duty', deltas: [{ kind: 'company', key: 'trust', by: O.managerSlots.dutyPenalty }], contacts: [], memories: [] }, R);
  }
  w.summary = weekSummary(st, w, dutyMissed, R, F);
  const rel = hooks.relationLines?.(st, w) ?? [];
  const relSec = w.summary.find((x) => x.key === 'relation');
  if (relSec) relSec.lines = rel.length ? rel : ['눈에 띄게 달라진 사이는 없다.'];
  w.phase = 'summary';
}


const signed = (v: number) => `${v >= 0 ? '+' : ''}${v}`;

/** 주말 묶음(§12): 0 분위기 · 1 그룹 루틴 · 2 연락 · 4 관계(글 층) · 5 다음 주. SNS · 기사(3)는 기능 전이라 뺌. */
function weekSummary(st: GameState, w: WeekState, dutyMissed: boolean, R: Rules, F: Fixture): WeekSection[] {
  const P = w.routine.reduce((a, r) => a + (Object.values(r.done).some((x) => x === 'P') ? 1 : 0), 0);
  const major = w.incidents.find((i) => i.major);
  const mood = major ? '중간에 큰일이 하나 있었던 한 주.'
    : w.preset === 'focus' ? '연습실 불이 늦게까지 켜져 있던 한 주.'
    : w.preset === 'recover' ? '모두 숨을 고른 조용한 한 주.' : '연습과 휴식이 고르게 섞인 한 주.';
  const routine: string[] = [`${PRESET_LABEL[w.preset]} 루틴 — 연습 ${P}일 · 휴식 ${w.routine.length - P}일`];
  for (const day of w.days) {
    const job=assignmentAt(st,day);
    if (job && st.processed.includes('personal:work:'+day)) routine.push(`DAY ${day+1} · ${job.name} · ${job.title} 완료`);
  }
  for (const m of st.members) {
    const b = w.before;
    const ups = SKILLS.map((k) => ({ k, by: m.skills[k] - (b?.skills[m.id]?.[k] ?? m.skills[k]) }))
      .filter((x) => x.by >= 0.05).sort((a, c) => c.by - a.by).slice(0, 3);
    const subs = w.routine.filter((r) => r.done[m.id] === 'r').length;
    const parts = [ups.length ? ups.map((x) => `${SKILL_LABEL[x.k]} ${signed(points(x.by, R))}`).join(' · ') : '실력 변화 없음'];
    if (b) parts.push(`체력 ${Math.round(b.stamina[m.id] ?? 0)} → ${Math.round(m.state.stamina)}`);
    if (subs) parts.push(`체력이 낮아 연습 대신 쉼 ${subs}일`);
    routine.push(`${m.name}: ${parts.join(' · ')}`);
  }
  for (const s of w.slots) {
    const def = actionDef(s.action)!;
    const who = s.target.length ? ` (${s.target.map((id) => nameOf(st, id)).join(' · ')})` : '';
    const res = s.status === 'done' ? (s.grade ? GRADE_NAME[s.grade as Grade] : '마침')
      : s.status === 'cancelled' ? '사건 때문에 취소' : s.status === 'skipped' ? '기력이 모자라 못 함' : '못 함';
    routine.push(`매니저 · ${BRANCH_LABEL[def.branch]} — ${def.name}${who}: ${res}`);
  }
  if (dutyMissed) routine.push(`회사 일을 한 번도 하지 않아 신임이 깎였다(${R.offseason.managerSlots.dutyPenalty}).`);
  const contacts = w.incidents.map((i) => {
    const def = offIncidentDef(i.id)!;
    const opt = def.options.find((o) => o.id === i.chosen);
    const who = i.members.length ? ` — ${i.members.map((id) => nameOf(st, id)).join(' · ')}` : '';
    return `${def.title}${who}: ${opt?.label ?? '답 없음'}${i.status === 'auto' ? ' (주간 처리)' : ''}`;
  });
  const next: string[] = [];
  if (modeOn(st.day, calOf(st, F), R) === 'active') next.push('이제부터 컴백 준비 — 하루 단위로 돌아간다.');
  else {
    const days = offDaysFrom(st.day, calOf(st, F), R);
    next.push(`다음 주 공백기 ${days.length}일 · 매니저 칸 ${weekBudget(st.manager.energy, days.length, R)}개(기력 기준)`);
  }
  const cb = nextComeback(st.day, calOf(st, F));
  if (cb !== null) next.push(`컴백까지 ${cb - st.day}일.`);
  else next.push('다음 컴백 날짜는 아직 없다.');
  const cp = st.checkpoint;
  if (cp.done && cp.result && cp.day > w.start && cp.day <= st.day) next.unshift(`${cp.name}: ${cp.result}`);
  return [
    { key: 'mood', title: '이번 주', lines: [mood] },
    { key: 'routine', title: '그룹 루틴 · 매니저 일정', lines: routine },
    { key: 'contact', title: '연락 · 사건', lines: contacts.length ? contacts : ['따로 처리할 연락은 없었다.'] },
    { key: 'relation', title: '매니저 수첩', lines: [] },
    { key: 'next', title: '다음 주', lines: next },
  ];
}

/** 주말 묶음을 본 뒤: 공백기면 새 주, 하루 모드면 week = null. */
export function nextWeek(st: GameState, R: Rules, F: Fixture): void {
  if (st.week && st.week.phase !== 'summary') return;
  openWeek(st, R, F);
}
