// 1년 전체 밸런스 시뮬(시험 전용, 측정만 — 규칙 · 값을 바꾸지 않음). 새 저장(fixed4) → 소개 → 데뷔 평가 → 데뷔 뒤 활동기 · 공백기 → 364일.
// 화면과 같은 길(src/game.ts act)로 돌린다. 엔진 난수(st.rng)와 플레이어 흉내 난수(policy)는 따로 → 시드가 같으면 같은 판.
// 전략 6개: random · goal · train · care · balanced(요청 무시) · asks(요청 챙김). 읽는 법은 07-ideation/year-balance-sim-2026-12-12.md.
import { act, F, newStoryGame, R } from '../src/game';
import { fansOf } from '../src/core/activity';
import { PRESSURE_TEXT, debtStage } from '../src/core/pressure';
import { stageNeed } from '../src/core/opening';
import { dormFee, dormLevel, dormMax, fanCost, fanGateOpen, openFanEvent, upgradeDorm, type FanId } from '../src/core/dorm';
import { answerTier, chooseCut, cutOptions, ensureOps, financeOptions, fixedPerMonth, takeFinance } from '../src/core/company';
import { closeMock, forecastBucket, mockOpen } from '../src/core/signpost';
import { pendingActivity, markSeen } from '../src/core/activity';
import { fandomNameDue } from '../src/core/fixed4';
import { placeFixed, programsFor, SLOTS } from '../src/core/hand';
import { isLocked } from '../src/core/activity';
import { teamGrade } from '../src/core/homeview';
import { incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { groupVoteDue, groupVoteOpen } from '../src/core/naming';
import { openReport, GOALS, goalMet } from '../src/core/notebook';
import { openEval, openWeekReport } from '../src/core/opening';
import { askLabel, comboPreview, familiarity, taskFamiliarity, weeklyAsks, type AskView } from '../src/core/raising';
import { liveCall, ringing } from '../src/core/chat';
import { pendingAnnual } from '../src/core/annual';
import { openTasks } from '../src/core/feed';
import { recommendParts } from '../src/core/song';
import feedJson from '../data/feed.json';
import { roleMeetingOpen, roleMeetingDue, PART_AXES } from '../src/core/team';
import { conceptMeetingOpen, conceptMeetingView } from '../src/core/concept';
import { CORE_SKILLS, SKILLS, type GameState, type HandCard, type SlotId } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { previewOrder, slotOrder } from '../src/core/hand';
import { approachOpen, taskDef } from '../src/core/tasks';
import { paidKindCost } from '../src/core/support-state';
import { clientLevel, tierId } from '../src/core/recognition-state';
import { ACTIONS, actionDef, actionLock, offIncidentDef, offOptionOpen, targetCount } from '../src/core/week';

const ENV_MOCK_OFF = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.SIGNPOST_MOCK === 'off';
export type Strat = 'random' | 'goal' | 'train' | 'care' | 'balanced' | 'asks' | 'spam' | 'combo' | 'bfirst' | 'trainad';
export const STRATS: Strat[] = ['random', 'goal', 'train', 'care', 'balanced', 'asks', 'spam', 'combo', 'bfirst', 'trainad'];
export const STRAT_NAME: Record<Strat, string> = {
  random: '무작위(합법 아무거나)', goal: '보이는 목표 욕심', train: '훈련만', care: '휴식 · 돌봄만', balanced: '균형(요청 무시)', asks: '균형 + 요청 챙김', spam: '훈련만(같은 방식 반복)', combo: '균형 + 조합 노림', bfirst: '균형(사건은 늘 첫 선택지)', trainad: '훈련 위주(돈 압박엔 응함, DEC-128)',
};

export const TRAIN = new Set(['train_solo', 'train_joint', 'train_team4', 'train_variety', 'practice_group', 'train_drill']);
export const CARE = new Set(['sched_rest', 'rest_dorm', 'rest_one', 'rest_out', 'care_clinic', 'care_leave', 'care_dinner', 'care_talk', 'rel_meal', 'sched_coord', 'rel_mediate']);
/** DEC-129 돈으로 사는 일(외부 레슨 · 병원 동행 · 짧은 휴가 · 회식) */
export const PAID = new Set(['lesson_ext', 'care_clinic', 'care_leave', 'care_dinner']);
/** DEC-129 시뮬 플레이어: 잔고가 이 값을 넘을 때만 돈으로 사는 일을 고름(완충). 균형 · 무작위 · 요청 · 조합은 BUFFER(고정비 약 11달치 — 앨범 제작비 같은 큰 지출이 와도 안 내려가게), 훈련 위주(돈 압박엔 응함)는 가난한 편이라 BUFFER_ADAPT */
export const BUFFER = 8_000_000;
/** DEC-129 ② 시뮬 플레이어: 제작 예산을 보통으로 올리는 잔고 기준(신생 컴백 보통 제작비(DEC-163 뒤 580만) + 고정비 몇 달치 완충) */
export const BUDGET_COMFORT = 12_000_000;
export const BUFFER_ADAPT = 2_000_000;
/** DEC-129 ④ 시뮬 플레이어: 숙소를 올리는 잔고 기준(올릴 단계 구입비 + 이만큼 남아야 품의를 올림). 균형 · 요청 · 조합만. 환경 변수 NO_DORM=1이면 숙소 · 팬 이벤트를 안 삼(이전 판과 비교용) */
export const DORM_COMFORT = 8_000_000;
/** DEC-129 ④ 시뮬 플레이어: 위 완충은 신생 체급 기준. 체급이 오르면 고정비가 늘어서 모자라니, 큰 지출 뒤에도 고정비 이만큼 달 치는 남겨 둠(체급 · 구조조정 반영) */
export const COMFORT_MONTHS = 8;
/** DEC-129 ④ 시뮬 플레이어: 팬미팅 · 소규모는 구입비 + 이만큼 남을 때만, 멤버 평균 체력이 이 값 이상일 때만 */
export const FAN_COMFORT = 8_000_000;
export const FAN_MIN_STAMINA = 60;
const noDorm = (): boolean => !!(globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.NO_DORM;
/** DEC-129 짧은 휴가 · 병원은 값이 작고 무너짐을 막는 일이라 잔고가 이만큼만 넘으면 삼 */
export const BUFFER_CARE = 1_000_000;
/** DEC-129 시뮬 플레이어의 레슨 예산: 28일에 이만큼까지(월 수입 약 75만 안에서 쓰는 사람 흉내) */
export const LESSONS_PER_MONTH = 4;
/** DEC-129 ③ 인지도 문 뒤 새 카드(작은 광고 · 팬미팅 · 단독 예능 · 큰 광고 · 콘서트 · 해외)도 현장 · 돈 되는 일로 셈 */
export const DOOR_TASKS = ['ad_small', 'fan_meeting', 'variety_solo', 'ad_big', 'concert_door', 'overseas_offer'];
export const FIELD = new Set(['field_escort', 'field_shoot', 'pr_fan', 'pr_monitor', 'pr_statement', 'ext_meeting', 'ext_fee', 'co_report', 'co_ceo', ...DOOR_TASKS]);
export const MONEYISH = new Set(['ext_meeting', 'ext_fee', 'field_shoot', 'co_report', 'co_ceo', ...DOOR_TASKS.filter((t) => t !== 'fan_meeting')]);
export const POP_TASKS = new Set(['field_escort', 'field_shoot', 'ext_meeting']); // 인기가 오르는 업무(tasks.json group.popularity)
export const FANISH = new Set(['pr_fan', 'field_shoot', 'field_escort', 'train_variety', 'fan_meeting', 'concert_door']);

export interface GradeCount { great: number; success: number; fail: number; botch: number; none: number }
const g0 = (): GradeCount => ({ great: 0, success: 0, fail: 0, botch: 0, none: 0 });
export interface MemSnap { core: number; all: Record<string, number>; stamina: number; mental: number; motivation: number; min: { stamina: number; mental: number; motivation: number }; n: number }

export interface YearRun {
  seed: number; strat: Strat;
  lastDay: number; ms: number;
  crash: string | null; softlock: string | null;
  anomalies: string[]; // NaN · 음수 · 범위 밖
  debutDay: number | null;
  evals: { name: string; day: number; pass: boolean; avg: number; target: number; debut: boolean; pop?: number; fan?: number; stageAvg?: number; stageNeed?: { value: number; target: number; pass: boolean } | null; stageFail?: boolean }[];
  atDebut: MemSnap | null; atEnd: MemSnap | null;
  gradeAtDebut: string | null; gradeAtEnd: string | null;
  money: number[]; // 28일마다(0 = 0~27일 끝)
  minBalance: number; minBalanceAll: number; negDays: number; endBalance: number; negEver: boolean;
  loans: number; invest: number; cuts: number; tierUps: number; tier: string;
  tasks: Record<string, GradeCount>; // 업무 id → 등급 수(일 모드 칸 + 공백기 행동은 w: 접두)
  famMax: number; famDaysL3: number; // 익숙함 최대 level · 3단계 이상인 (멤버 · 업무)가 하나라도 있던 날 수
  famLevelCount: number[]; // 칸을 마칠 때 곱해진 배율 level(0~3)별 횟수
  combos: Record<string, number>;
  asks: { made: number; ok: number; miss: number; byKind: Record<string, [number, number]> };
  incidents: Record<string, number>; offIncidents: Record<string, number>;
  days: { total: number; hand: number; week: number; noFree: number; noCards: number; oneKind: number; locked: number };
  statusDays: { lowDays: number; breakdowns: number; under20: number };
  /** DEC-131 목표 미리 알기: 예보 날 수(보인 날 · 칸별) · 모의 평가(한 번 본 날 · 두 기준 · 받은 카드) · 대표 알림 수 */
  sp?: { fcDays: number; up: number; tight: number; down: number; mock: { day: number; avg: boolean; pop: boolean; card: boolean } | null; ceoMsgs: number };
  lowest: { stamina: number; mental: number; motivation: number }; under30: { stamina: number; mental: number; motivation: number };
  follow: { made: number; card: number };
  exits: number; left: number;
  fans: { core: number; light: number };
  group: { popularity: number; fandom: number; opinion: number };
  /** DEC-129 ③ 해 끝 인지도 단계 · 단골 등급(업무별) · 단계가 열린 날 */
  recog: { tier: string; levels: Record<string, number>; doors: Record<string, number> };
  goalsDone: string[];
  press: { limitedDays: number; warned: boolean; bored: number; maxBored: number; paidChosen: number; paidOffered: number };
  /** DEC-129 돈으로 산 것: 쓴 돈 합 · 횟수(업무 id별) */
  support: { spent: number; count: Record<string, number> };
  wins: number; nominee: number; shows: number; awards: number;
  trust: number;
  /** DEC-129 ② 컴백 제작 예산: 올린 단계 · 받은 단계 · 보류 횟수 · 컴백마다 낸 제작비(결산 기록) · 결재 결과 신임 변화 줄 수 */
  budget: { asked: string[]; got: string[]; held: number; production: number[]; plans: { level: string; verdict: string | null; settled: boolean }[] };
  /** DEC-129 ④ 숙소 · 팬 이벤트: 해 끝 단계 · 올린 품의 수 · 결재/보류/반려 · 올린 횟수 · 못 내서 내려간 횟수 · 유지비 낸 횟수 · 이벤트 연 횟수 · 잘됨 · 망함 */
  dorm: { level: number; asked: number; approved: number; held: number; rejected: number; ups: number; drops: number; paid: number; fan: Record<string, number>; fanAsked: number; fanGood: number; fanBad: number; upkeep: number };
  rel: { rapport: number; chemi: number; guard: number }; // 해 끝 멤버 평균 라포 · 케미 · 경계(숨은 값, 보고서용)
  stuckDays: number;
  minEnergy: { day: number; week: number }; // 매니저 기력 가장 낮은 값(하루 모드 · 공백기 주 모드 따로)
  meetingsSkipped: number;
  offered: Record<string, number>; chosen: Record<string, number>; approaches: Record<string, number>; // 카드: '종류:업무' → 손패에 온 횟수 · 고른 횟수 / '업무.방식' → 마친 횟수
  ops: { months: number; plus: number; minus: number; income: Record<string, number>; spend: Record<string, number> };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function snap(st: GameState): MemSnap {
  const ms = st.members;
  const all: Record<string, number> = {};
  for (const k of SKILLS) all[k] = avg(ms.map((m) => m.skills[k]));
  const core = avg(ms.map((m) => avg(CORE_SKILLS.map((k) => m.skills[k]))));
  const mn = (k: 'stamina' | 'mental' | 'motivation') => (ms.length ? Math.min(...ms.map((m) => m.state[k])) : 0);
  return {
    core, all, n: ms.length,
    stamina: avg(ms.map((m) => m.state.stamina)), mental: avg(ms.map((m) => m.state.mental)), motivation: avg(ms.map((m) => m.state.motivation)),
    min: { stamina: mn('stamina'), mental: mn('mental'), motivation: mn('motivation') },
  };
}

function scanNumbers(v: unknown, path: string, out: string[], depth = 0): void {
  if (out.length > 8 || depth > 9) return;
  if (typeof v === 'number') { if (!Number.isFinite(v) && !path.endsWith('chat.arc.next')) out.push(`${path}=${v}`); return; } // arc.next = Infinity는 설계(다음 화 날짜 미정)
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) { for (let i = 0; i < v.length && i < 400; i++) scanNumbers(v[i], `${path}[${i}]`, out, depth + 1); return; }
  for (const [k, x] of Object.entries(v)) scanNumbers(x, `${path}.${k}`, out, depth + 1);
}
function scanRanges(st: GameState, out: string[]): void {
  for (const m of st.members) {
    for (const k of ['stamina', 'mental', 'motivation'] as const) { const x = m.state[k]; if (!(x >= 0 && x <= 100)) out.push(`${m.id}.state.${k}=${x}`); }
    for (const k of SKILLS) { const x = m.skills[k]; if (!(x >= 0 && x <= 100)) out.push(`${m.id}.skills.${k}=${x}`); }
  }
  for (const k of ['popularity', 'fandom', 'opinion'] as const) { const x = st.group[k]; if (!(x >= 0 && x <= 100.0001)) out.push(`group.${k}=${x}`); }
  if (!(st.company.trust >= 0 && st.company.trust <= 100)) out.push(`company.trust=${st.company.trust}`);
  if (!(st.manager.energy >= 0 && st.manager.energy <= 100)) out.push(`manager.energy=${st.manager.energy}`);
  if (!Number.isFinite(st.company.balance)) out.push(`company.balance=${st.company.balance}`);
}

type GrowthPolicy = 'focus' | 'field';
type Ctx = { policy?: GrowthPolicy; st: GameState; strat: Strat; pol: Rng; polInc: Rng; firstOpt: boolean; adapt: boolean; run: YearRun; seenCards: Set<string>; lessonDays: number[]; dormDay: number };

// ── 보조: 칸 고르기 ───────────────────────────────────────
const tiredNow = (st: GameState) => {
  const s = snap(st);
  return s.stamina < 40 || s.min.stamina < 25 || s.min.mental < 22 || s.min.motivation < 20;
};
const weakest = (st: GameState) => [...st.members].sort((a, b) => avg(CORE_SKILLS.map((k) => a.skills[k])) - avg(CORE_SKILLS.map((k) => b.skills[k])))[0]!;
const tiredMember = (st: GameState) => [...st.members].sort((a, b) => a.state.stamina + a.state.mental - (b.state.stamina + b.state.mental))[0]!;

interface Opt { task: string; approach: string | null; kind: 'card' | 'program' | 'practice' | 'rest'; card?: HandCard; prog?: { id: string; arity: number }; urgent?: boolean }

function slotFree(st: GameState, slot: SlotId): boolean { return !isLocked(st, slot) && !(st.hand?.slots[slot]); }

function options(st: GameState, taken: Set<string>): Opt[] {
  const out: Opt[] = [];
  for (const c of st.hand?.cards ?? []) {
    if (taken.has(c.uid)) continue;
    out.push({ task: c.task, approach: c.approach, kind: 'card', card: c, urgent: c.kind === 'urgent' });
  }
  for (const p of programsFor(st, R)) {
    if (!p.ok) continue;
    out.push({ task: p.task, approach: p.approach, kind: p.task === 'practice_group' ? 'practice' : p.task.startsWith('rest_') ? 'rest' : 'program', prog: { id: p.id, arity: p.arity } });
  }
  return out;
}

interface Plan { members: string[]; approach: string | null }
const askApproachesFor = (st: GameState, task: string, who: string | null): string[] | null => {
  for (const a of weeklyAsks(st)) {
    if (a.done >= a.need) continue;
    const k = R.raising.asks.kinds.find((x: { id: string }) => x.id === a.kind);
    if (!k || !k.tasks.includes(task)) continue;
    if (who && a.who !== 'ceo' && a.who !== who) continue;
    return k.approaches ?? [];
  }
  return null;
};
/** 대상 · 방식 고르기. 사람 흉내: 훈련은 덜 익숙하고 약한 축(보이는 점 · 실력), 돌봄은 지친 멤버, 요청 전략은 요청받은 멤버 · 방식. */
function planFor(ctx: Ctx, o: Opt): Plan {
  const st = ctx.st;
  const arity = o.prog?.arity ?? 0;
  const def = taskDef(o.task);
  const ids = st.members.map((m) => m.id);
  const debutedNow = typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
  // DEC-129 레슨: 데뷔 전에는 평가에 드는 본업 3축(보컬 · 댄스 · 래핑)만 삼(보이는 목표 줄)
  const openAppr = def ? def.approaches.filter((a) => approachOpen(st, a, R) && (o.task !== 'lesson_ext' || debutedNow || (CORE_SKILLS as string[]).includes(a.grow ?? ''))) : [];
  if (ctx.strat === 'random') {
    const pool = [...ids];
    const members = arity >= ids.length ? ids : Array.from({ length: arity }, () => pool.splice(ctx.pol.int(0, pool.length - 1), 1)[0]!);
    return { members: o.card ? o.card.members : members, approach: openAppr.length > 1 ? openAppr[ctx.pol.int(0, openAppr.length - 1)]!.id : null };
  }
  if (ctx.policy === 'focus' && !o.card && arity === 1 && TRAIN.has(o.task)) {
    return {members:[ids[0]!],approach:o.task==='train_solo'?'vocal':null};
  }
  if (ctx.strat === 'spam') { // 방식 · 대상을 안 돌림: 기본 방식 + 가장 약한 멤버(들)
    const w = [...st.members].sort((a, b) => avg(CORE_SKILLS.map((k) => a.skills[k])) - avg(CORE_SKILLS.map((k) => b.skills[k]))).map((m) => m.id);
    return { members: o.card ? o.card.members : arity >= ids.length ? ids : w.slice(0, arity), approach: null };
  }
  let candidates: string[][];
  if (o.card) candidates = [o.card.members];
  else if (arity === 0) candidates = [[]];
  else if (arity >= ids.length) candidates = [ids];
  else if (arity === 1) candidates = ids.map((id) => [id]);
  else { candidates = []; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) candidates.push([ids[i]!, ids[j]!]); }
  let best: Plan = { members: candidates[0]!, approach: null };
  let bs = -Infinity;
  for (const mem of candidates) {
    const who = mem.length === 1 ? mem[0]! : null;
    const tm = mem.length ? mem : ids;
    const apprs: ({ id: string; grow?: string } | null)[] = openAppr.length > 1 ? openAppr : [null];
    for (const a of apprs) {
      let sc = 0;
      if (growthy(o.task) && a) {
        const axis = a.grow?.split('@')[0];
        const fm = avg(tm.map((id) => familiarity(st, id, o.task, R, a.id).mult));
        const room = axis && (SKILLS as string[]).includes(axis) ? avg(tm.map((id) => 100 - (st.members.find((m) => m.id === id)!.skills as Record<string, number>)[axis]!)) / 100 : 0.5;
        sc += fm * 10 + room * 6;
      } else if (growthy(o.task)) {
        sc += avg(tm.map((id) => 100 - avg(CORE_SKILLS.map((k) => st.members.find((m) => m.id === id)!.skills[k])))) / 20;
      }
      if (CARE.has(o.task) && who) { const m = st.members.find((x) => x.id === who)!; sc += (200 - m.state.stamina - m.state.mental) / 40; }
      if (ctx.strat === 'asks') {
        const need = askApproachesFor(st, o.task, who);
        if (need && (need.length === 0 || (a && need.includes(a.id)))) sc += 8;
      }
      sc += ctx.pol.next() * 0.01;
      if (sc > bs) { bs = sc; best = { members: mem, approach: a ? a.id : null }; }
    }
  }
  return best;
}

function place(ctx: Ctx, slot: SlotId, o: Opt, taken: Set<string>): boolean {
  const st = ctx.st;
  const plan = planFor(ctx, o);
  let ok = false;
  if (o.kind === 'card' && o.card) { ok = act.hand.place(st, slot, o.card.uid); if (ok) { taken.add(o.card.uid); const k = `${o.card.kind}:${o.card.task}`; ctx.run.chosen[k] = (ctx.run.chosen[k] ?? 0) + 1; if (o.card.title === PRESSURE_TEXT.card.title) ctx.run.press.paidChosen++; } }
  else if (o.kind === 'practice') ok = placeFixed(st, slot, { type: 'practice' });
  else if (o.kind === 'rest') ok = placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null });
  else if (o.prog) { ok = act.hand.program(st, slot, o.prog.id, plan.members); if (ok && o.task === 'lesson_ext') ctx.lessonDays.push(st.day); }
  if (ok && plan.approach) act.hand.approach(st, slot, plan.approach);
  return ok;
}

function chanceOf(st: GameState, o: Opt, slot: SlotId, ctx: Ctx): number {
  const members = planFor(ctx, o).members;
  const def = taskDef(o.task);
  const appr = o.approach ?? def?.approaches[0]?.id ?? '';
  const pv = previewOrder(st, { task: o.task, approach: appr, members }, R, slot);
  return pv?.chance ?? 70;
}
// 익숙함 배율(보이는 점): 그 업무가 이미 익숙하면 성장이 줄어드는 만큼 가치를 깎음
function famMult(st: GameState, o: Opt): number {
  const def = taskDef(o.task);
  if (!def) return 1;
  const fam = st.raising?.fam;
  if (!fam) return 1;
  const ids = o.card?.members.length ? o.card.members : st.members.map((m) => m.id);
  const mults = R.raising.familiarity.mults as number[];
  let worst = 1;
  for (const id of ids) {
    const row = fam[id]; if (!row) continue;
    for (const [k, e] of Object.entries(row)) if (k === o.task || k.startsWith(`${o.task}:`)) worst = Math.min(worst, mults[Math.min(e.n, mults.length - 1)]!);
  }
  return worst;
}
const growthy = (task: string) => (TRAIN.has(task) && task !== 'practice_group') || task === 'lesson_ext';

function askBonus(st: GameState, o: Opt): number {
  let b = 0;
  for (const a of weeklyAsks(st)) {
    if (a.done >= a.need) continue;
    const k = R.raising.asks.kinds.find((x: { id: string }) => x.id === a.kind);
    if (!k || !k.tasks.includes(o.task)) continue;
    if (k.approaches && !(o.approach && k.approaches.includes(o.approach))) continue;
    b += 30;
  }
  return b;
}

function goalBonus(st: GameState, o: Opt): number {
  const debuted = typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;
  if (!debuted) { // 데뷔 평가 = 본업 평균 + (DEC-128) 인기 기준 → 훈련 욕심, 평가 12일 전부터 인기가 모자라면 인기가 오르는 현장 업무도 욕심(보이는 목표 줄을 늦게 챙김)
    const sn = stageNeed(st, R);
    if (sn && !sn.pass && st.checkpoint.day - st.day <= 12 && POP_TASKS.has(o.task)) return 43;
    return TRAIN.has(o.task) ? (growthy(o.task) ? 40 : 15) : 0;
  }
  const next = GOALS.find((g) => g.phase === 'post' && !goalMet(st, g, R));
  if (!next) return TRAIN.has(o.task) ? 20 : 0;
  switch (next.kind) {
    case 'stat': return FANISH.has(o.task) ? 40 : 0;
    case 'plusStreak': case 'black': case 'tier': return MONEYISH.has(o.task) ? 40 : 0;
    case 'noBreakdown': return CARE.has(o.task) ? 40 : 0;
    case 'activity': return TRAIN.has(o.task) ? 25 : FIELD.has(o.task) ? 15 : 0;
    default: return 0;
  }
}

const rich = (st: GameState, ctx?: Ctx) => st.company.balance > (ctx?.adapt ? BUFFER_ADAPT : BUFFER);
/** 가장 지친 멤버가 무너짐 선(company.breakdown)에 가까운가 */
const nearBreak = (st: GameState) => st.members.some((m) => m.state.stamina < R.company.breakdown.stamina + 8 || m.state.mental < R.company.breakdown.mental + 8);
/** DEC-129 돈으로 사는 일을 고를 수 있는 시뮬 플레이어: 균형 · 요청 · 조합 · 무작위 · 훈련 위주(trainad)가 완충 위일 때만. 고집형 훈련 · 돌봄만 · 목표욕심은 안 삼(이전 판과 비교용). */
const lessonBudgetLeft = (ctx: Ctx): boolean => ctx.lessonDays.filter((d) => d > ctx.st.day - 28).length < LESSONS_PER_MONTH;
const canBuy = (ctx: Ctx, o?: Opt): boolean => {
  if (!(ctx.adapt || ctx.strat === 'balanced' || ctx.strat === 'asks' || ctx.strat === 'combo' || ctx.strat === 'random')) return false;
  if (o && (o.task === 'care_leave' || o.task === 'care_clinic') && ctx.strat !== 'random') return ctx.st.company.balance > BUFFER_CARE; // 무작위는 완충을 넘을 때만(아무 데나 안 써서 이전 판과 비교가 되게)
  return rich(ctx.st, ctx) && (!o || o.task !== 'lesson_ext' || lessonBudgetLeft(ctx));
};
/** DEC-129 균형: 잔고가 완충을 넘으면 오전에 외부 레슨을 사고, 지쳤거나 무너짐 선이 가까우면 쉬는 것 대신 짧은 휴가 · 병원을 삼. 회식은 의욕이 낮을 때. */
function paidBalanced(ctx: Ctx, o: Opt, slot: SlotId): number {
  const st = ctx.st;
  if (!PAID.has(o.task) || ctx.strat === 'random' || !canBuy(ctx, o)) return 0;
  if (o.task === 'lesson_ext') return tiredNow(st) || slot === 'pm' ? 0 : 40; // 레슨은 하루 한 번(오전)만
  if (o.task === 'care_leave') return nearBreak(st) ? 70 : tiredNow(st) ? 12 : 0;
  if (o.task === 'care_clinic') return nearBreak(st) ? 40 : 0;
  if (o.task === 'care_dinner') return avg(st.members.map((m) => m.state.motivation)) < 45 ? 30 : 0;
  return 0;
}
/** DEC-129 훈련 위주(돈 압박엔 응함, trainad): 잔고가 넘치면 레슨을 사고(훈련의 연장), 무너짐 선이 가까우면 휴가. 고집형(train)은 안 삼. */
function paidTrain(ctx: Ctx, o: Opt): number {
  const st = ctx.st;
  if (!ctx.adapt || !PAID.has(o.task) || !canBuy(ctx, o)) return 0;
  if (o.task === 'lesson_ext') return 130;
  if (o.task === 'care_leave') return nearBreak(st) ? 150 : 0;
  return 0;
}

function scoreOpt(ctx: Ctx, slot: SlotId, o: Opt): number {
  const st = ctx.st;
  const tired = tiredNow(st);
  const ch = chanceOf(st, o, slot, ctx) / 100;
  const fm = famMult(st, o);
  if (ctx.policy==='focus' && !o.card && TRAIN.has(o.task) && o.prog?.arity===1 && slot==='am') return 120;
  if (ctx.policy==='field' && FIELD.has(o.task)) return 110+ch;
  switch (ctx.strat) {
    case 'spam': return (TRAIN.has(o.task) ? 100 : 0) + (o.task === 'train_solo' ? 30 : growthy(o.task) ? 10 : 0);
    case 'train': return paidTrain(ctx, o) + (ctx.adapt && debtStage(st) === 2 && o.card?.title === PRESSURE_TEXT.card.title ? 140 : 0) + (TRAIN.has(o.task) ? 100 : 0) + (growthy(o.task) ? 20 : 0) * fm + ch * 10 + (o.kind === 'card' ? 2 : 0);
    case 'care': return (CARE.has(o.task) ? 100 : 0) + (o.task === 'care_talk' || o.task.startsWith('rest') || o.task === 'sched_rest' ? 10 : 0) + ch * 5;
    case 'goal': return goalBonus(st, o) * (growthy(o.task) ? fm : 1) + ch * 20 + (o.urgent ? 25 : 0) - (tired && !CARE.has(o.task) ? 30 : 0) + (tired && CARE.has(o.task) ? 35 : 0);
    case 'balanced': case 'asks': case 'combo': {
      let s = ch * 15 + paidBalanced(ctx, o, slot);
      if (o.urgent) s += 60;
      if (tired) s += CARE.has(o.task) ? 70 : -10;
      else if (slot === 'am') s += growthy(o.task) ? 45 * fm : TRAIN.has(o.task) ? 10 : 0;
      else s += o.kind === 'card' && o.card?.kind === 'chance' ? 50 : growthy(o.task) ? 30 * fm : FIELD.has(o.task) ? 20 : 5;
      if (o.card?.kind === 'grow') s += 12;
      if (ctx.strat === 'asks') s += askBonus(st, o);
      if (ctx.strat === 'combo') {
        const am = slot === 'pm' ? slotOrder(st, 'am', R) : null;
        if (am && comboPreview(st, { task: am.task, approach: am.approach }, { task: o.task, approach: planFor(ctx, o).approach ?? o.approach }, R)) s += 45;
        if (slot === 'am' && (o.task === 'train_solo' || o.task === 'care_talk')) s += 12;
      }
      return s;
    }
    default: return 0;
  }
}

function pickHandDay(ctx: Ctx): void {
  const { st } = ctx;
  act.hand.ensure(st);
  const taken = new Set<string>();
  for (const slot of SLOTS) {
    const p = st.hand?.slots[slot];
    if (p?.type === 'card') taken.add(p.card);
  }
  for (const c of st.hand?.cards ?? []) if (!ctx.seenCards.has(c.uid)) { ctx.seenCards.add(c.uid); if (c.title === PRESSURE_TEXT.card.title) ctx.run.press.paidOffered++; const k = `${c.kind}:${c.task}`; ctx.run.offered[k] = (ctx.run.offered[k] ?? 0) + 1; if (c.kind === 'urgent' && c.need) { const kn = `need:${c.need}`; ctx.run.offered[kn] = (ctx.run.offered[kn] ?? 0) + 1; } }
  // 고르기 전 상태 기록(선택 폭)
  const free = SLOTS.filter((s) => slotFree(st, s));
  const cards = (st.hand?.cards ?? []).filter((c) => !taken.has(c.uid));
  ctx.run.days.hand++;
  if (!free.length) ctx.run.days.noFree++;
  if (free.length && !cards.length) ctx.run.days.noCards++;
  const kinds = new Set(options(st, taken).map((o) => o.task));
  if (free.length && kinds.size <= 1) ctx.run.days.oneKind++;
  if (isLocked(st, 'am') || isLocked(st, 'pm')) ctx.run.days.locked++;
  if (ctx.strat === 'random' && ctx.pol.next() < 0.3 && act.hand.reroll(st)) { /* 다시 뽑기 */ }
  for (const slot of SLOTS) {
    if (!slotFree(st, slot)) continue;
    const opts = options(st, taken).filter((o) => !PAID.has(o.task) || canBuy(ctx, o)); // DEC-129 돈으로 사는 일은 사는 전략이 부자일 때만(그 밖에는 목록에 없는 것처럼)
    let best: Opt | undefined;
    if (ctx.strat === 'random') best = opts[ctx.pol.int(0, opts.length - 1)];
    else { let bs = -Infinity; for (const o of opts) { const s = scoreOpt(ctx, slot, o) + ctx.pol.next() * 0.01; if (s > bs) { bs = s; best = o; } } }
    if (!best || !place(ctx, slot, best, taken)) placeFixed(st, slot, { type: 'practice' });
  }
  for (const slot of SLOTS) { // 고른 칸의 익숙함 단계(보이는 점) 세기
    const o = slotOrder(st, slot, R);
    const f = o && !isLocked(st, slot) ? taskFamiliarity(st, o.task, o.members, R, o.approach) : null;
    if (f) ctx.run.famLevelCount[f.level] = (ctx.run.famLevelCount[f.level] ?? 0) + 1;
  }
}

// ── 사건 · 알림 정리 ───────────────────────────────────────
function answerIncidents(ctx: Ctx): void {
  const { st, run } = ctx;
  for (const inc of openIncidents(st)) {
    const opts = incidentDef(inc.id)!.options.filter((o) => optionOpen(st, o, R));
    if (!opts.length) continue;
    // 사건 답: 기본은 모든 전략이 같은 무작위(보기 중 아무거나, 별도 난수). bfirst만 늘 첫 선택지(보통 「덮는다」)
    const o = ctx.firstOpt ? opts[0]! : opts[ctx.polInc.int(0, opts.length - 1)]!;
    const r = act.choose(st, inc.uid, o.id);
    if (!r) run.anomalies.push(`사건 답 실패 ${inc.id}/${o.id}`);
  }
}

/** DEC-129 ④ 균형 · 요청 · 조합 시뮬 플레이어: 잔고가 넉넉하면 숙소를 한 단계 올리는 품의를 올리고, 컨디션이 좋을 때 팬 이벤트를 연다. 보류가 걸린 날은 다시 안 올림. */
function dormAndFans(ctx: Ctx): void {
  const { st, run } = ctx;
  if (noDorm() || !(ctx.strat === 'balanced' || ctx.strat === 'asks' || ctx.strat === 'combo')) return;
  if (!(typeof st.company.debutDay === 'number' && st.day > st.company.debutDay) || st.mode !== 'active') return;
  if (ctx.dormDay === st.day) return; // 하루에 한 번만 봄(정리 반복 안에서 여러 번 불리므로)
  ctx.dormDay = st.day;
  const lv = dormLevel(st);
  const keep = (base: number): number => Math.max(base, COMFORT_MONTHS * fixedPerMonth(st.company.tier, R, ensureOps(st).cuts));
  if (lv < dormMax(R) && st.company.balance > dormFee(st, lv + 1, R) + keep(DORM_COMFORT) && st.day >= (st.dorm?.held[`up${lv + 1}`] ?? 0) && st.day - (st.dorm?.since ?? -99) >= 28) {
    run.dorm.asked++;
    const r = upgradeDorm(st, R);
    if (r.verdict === 'approve') run.dorm.approved++; else if (r.verdict === 'hold') run.dorm.held++; else if (r.verdict === 'reject') run.dorm.rejected++;
  }
  const mean = st.members.reduce((a, m) => a + m.state.stamina, 0) / Math.max(1, st.members.length);
  if (mean >= FAN_MIN_STAMINA) {
    for (const id of ['host_event', 'host_small'] as FanId[]) {
      if (!fanGateOpen(st, id, R) || st.company.balance < fanCost(st, id, R) + keep(FAN_COMFORT)) continue;
      if (id === 'host_small' && (st.fanEv?.count.host_small ?? 0) > 0 && st.day - (st.fanEv?.last.host_small ?? -99) < 21) continue; // 소규모는 3주에 한 번 정도
      run.dorm.fanAsked++;
      const r = openFanEvent(st, id, R);
      if (r.ok) { run.dorm.fan[id] = (run.dorm.fan[id] ?? 0) + 1; break; }
    }
  }
}

function companyAnswers(ctx: Ctx): void {
  const { st, run } = ctx;
  const ops = st.ops;
  if (!ops) return;
  if (ops.offer?.kind === 'tier') { if (answerTier(st, R, true)) run.tierUps++; }
  if (ops.offer?.kind === 'restructure') { if (chooseCut(st, R, cutOptions(R)[0]!.id)) run.cuts++; }
  const fin = financeOptions(st, R);
  if (fin.some((f) => f.id === 'invest') && takeFinance(st, R, 'invest')) run.invest++;
  // DEC-128 뒤: 대출 없음(사용자 2026-12-12)
}

function housekeeping(ctx: Ctx): void {
  const { st, run, pol, strat } = ctx;
  for (let g = 0; g < 30; g++) {
    let did = false;
    if (openEval(st)) { act.closeEval(st); did = true; }
    if (mockOpen(st, R)) { // DEC-131 모의 평가: 확인하면 모자란 쪽 주간표 목표 강조(A1부터 카드 없음 — 이 시뮬은 강조를 따르지 않음, SIGNPOST_MOCK=off면 안 눌러 이 효과를 뺌 — 효과 비교용)
      const m = mockOpen(st, R)!;
      const sp = (run.sp ??= { fcDays: 0, up: 0, tight: 0, down: 0, mock: null, ceoMsgs: 0 });
      if (ENV_MOCK_OFF) st.signpost!.mock[m.key]!.seen = st.day; else closeMock(st, R);
      sp.mock = { day: m.day, avg: m.avg, pop: m.pop, card: false };
      did = true;
    }
    if (openWeekReport(st)) { act.closeWeekReport(st); did = true; }
    if (openReport(st)) { act.closeNotebook(st); did = true; }
    if (st.raising?.asks && !st.raising.asks.seen) { act.raising.seen(st); did = true; }
    if (liveCall(st)) { act.chat.decline(st); did = true; } else if (ringing(st)) { act.chat.decline(st); did = true; }
    if (st.life?.exit) {
      const ex = st.life.exit;
      if (ex.step === 'talk') { act.life.talk(st, strat === 'random' ? ['rest', 'promise', 'role', 'endure', 'dream'][pol.int(0, 4)]! : 'rest'); did = true; }
      else if (ex.step === 'money') { act.life.money(st, 'let'); did = true; }
      else { act.life.closeExit(st); did = true; }
    }
    const an = pendingAnnual(st);
    if (an) {
      if (an.kind === 'sportsInvite') act.life.sports(st, an.e.key, st.members.slice(0, 2).map((m) => m.id));
      else if (an.kind === 'maskedOffer') act.life.masked(st, an.s.id, [st.members[0]!.id]);
      else if (an.kind === 'maskedLeak') act.life.leak(st, an.s.id, 'ignore');
      else act.life.seen(st, an);
      did = true;
    }
    const pa = pendingActivity(st);
    if (pa) { markSeen(st, pa.kind); did = true; }
    const bestParts = () => {
      const draft: Record<string, Record<string, string>> = {};
      for (const ax of PART_AXES) {
        // 무작위 전략은 메인도 아무나(DEC-126: 모두가 가장 잘하는 멤버를 고르면 「메인의 짐」 라이브 실수는 영영 안 열림)
        const best = strat === 'random' ? st.members[pol.int(0, st.members.length - 1)]! : [...st.members].sort((a, b) => b.skills[ax] - a.skills[ax])[0]!;
        draft[ax] = Object.fromEntries(st.members.map((m) => [m.id, m.id === best.id ? '메인' : '서브']));
      }
      return draft;
    };
    // DEC-125 데뷔곡 제작: 데모 → 편곡 → (역할 회의) → 곡 파트 → 정리 → … → 첫 결산. 예전 시뮬은 이 흐름을 안 풀어 역할 회의가 영영 안 열렸음(→ 라이브 실수 사건 조건 team.set이 늘 거짓).
    const sg = st.song;
    if (sg) {
      let e: string | null = 'x';
      if (sg.stage === 'demo' && sg.cands[0]) e = act.song.demo(st, sg.cands[0]);
      else if (sg.stage === 'arrange') e = act.song.arrange(st, strat === 'random' ? (['original', 'revised'] as const)[pol.int(0, 1)]! : 'original');
      else if (sg.stage === 'parts') e = act.song.parts(st, recommendParts(st));
      else if (sg.stage === 'summary') e = act.song.summary(st) ? null : 'x';
      else if (sg.stage === 'review') e = act.song.keep(st, R.song.keepIds[0]!);
      if (e === null) did = true;
    }
    if (roleMeetingOpen(st)) {
      const ms = st.members;
      const draftParts = bestParts();
      const center = [...ms].sort((a, b) => b.skills.allure + b.skills.stage - (a.skills.allure + a.skills.stage))[0]!;
      const err = act.team.roles(st, { leader: ms[0]!.id, center: center.id, parts: draftParts as never });
      if (err) run.anomalies.push(`역할 회의 ${err}`);
      did = true;
    }
    const cm = conceptMeetingOpen(st);
    if (cm) {
      const v = conceptMeetingView(st);
      let e: string | null = null;
      if (cm.step === 'center') {
        const cid = v?.members.find((m) => m.center)?.id ?? st.members[0]!.id;
        e = act.team.center(st, cid, null);
        // DEC-125 뒤: 데뷔곡 제작이 역할 회의를 대신해 파트가 비어 있을 수 있음 → 축마다 가장 잘하는 멤버를 메인으로 채워 다시
        if (e && e.includes('메인')) e = act.team.center(st, cid, bestParts() as never);
      }
      else if (cm.step === 'budget') {
        // DEC-129 ② 제작 예산: 균형 계열(균형 · 요청 · 조합)은 잔고가 넉넉하면 보통, 그 밖은 기본(돈이 빠듯한 쪽이 기본을 지킴). 보류되면 한 단계 낮춰 다시.
        const comfy = st.company.balance > BUDGET_COMFORT && (strat === 'balanced' || strat === 'asks' || strat === 'combo');
        let want: 'basic' | 'normal' | 'big' = comfy ? 'normal' : 'basic';
        if (strat === 'random') want = (['basic', 'normal', 'big'] as const)[pol.int(0, 2)]!;
        run.budget.asked.push(want);
        e = act.team.budget(st, want);
        if (!e && st.team?.meeting?.step === 'budget') { run.budget.held++; e = act.team.budget(st, want === 'big' ? 'normal' : 'basic'); if (!e && st.team?.meeting?.step === 'budget') e = act.team.budget(st, 'basic'); }
        run.budget.got.push(st.team?.meeting?.budget?.level ?? 'basic');
      }
      else if (cm.step === 'concept') e = act.team.concept(st, strat === 'random' ? (['push', 'members', 'ceo'] as const)[pol.int(0, 2)]! : 'members', v?.cards[0]?.id ?? null);
      else if (cm.step === 'title') e = act.team.title(st, (v?.titles[0]?.id ?? 'ballad') as never);
      else act.team.close(st);
      if (e) { run.anomalies.push(`콘셉트 회의 ${cm.step}: ${e}`); run.meetingsSkipped++; act.team.close(st); if (cm.step !== 'done') st.team!.meeting = null; }
      did = true;
    }
    if (groupVoteOpen(st)) { act.nameGroup(st, 0); did = true; }
    if (fandomNameDue(st, R)) { act.t4.nameFandom(st, '별빛'); did = true; }
    // DEC-126: 멤버 글 검수(SNS 초안). 예전 시뮬은 손대지 않아 늘 자동 「그대로 올림」 → 위험한 글이 여론을 −2씩 깎는 쪽으로 치우쳤음.
    // 눈여겨보는 플레이어 흉내: 위험한 글은 고쳐서, 아닌 글은 그대로. 무작위 전략은 아무거나.
    for (const t of openTasks(st)) {
      if (t.kind !== 'draft') continue;
      const risky = !!(feedJson as { drafts: { risky?: boolean }[] }).drafts[t.item]?.risky;
      const c = strat === 'random' ? (['ok', 'fix', 'block'] as const)[pol.int(0, 2)]! : risky ? 'fix' : 'ok';
      act.feed.review(st, t.uid, c);
      did = true;
    }
    const hasOpen = openIncidents(st).length > 0;
    if (hasOpen) { answerIncidents(ctx); did = true; }
    companyAnswers(ctx);
    dormAndFans(ctx);
    if (!did) break;
  }
  void run;
}

// ── 공백기 주 ─────────────────────────────────────────────
const WEEK_PLAN: Record<Strat, string[]> = {
  random: [],
  goal: ['c_report', 'c_negotiate', 'c_pr_meeting', 'p_edu_coach', 'p_edu_media'],
  train: ['p_edu_coach', 'p_edu_theory', 'p_selfstudy', 'p_edu_long'],
  care: ['p_rest', 's_walk', 's_meal', 'p_edu_health', 'p_edu_mind'],
  balanced: ['c_report', 's_meal', 'p_edu_coach', 'p_rest', 'c_pr_meeting'],
  asks: ['c_report', 's_meal', 'p_edu_coach', 'p_rest', 'c_pr_meeting'],
  spam: ['p_edu_coach', 'p_edu_theory', 'p_selfstudy', 'p_edu_long'],
  combo: ['c_report', 's_meal', 'p_edu_coach', 'p_rest', 'c_pr_meeting'],
  bfirst: ['c_report', 's_meal', 'p_edu_coach', 'p_rest', 'c_pr_meeting'],
  trainad: ['p_edu_coach', 'p_edu_theory', 'p_selfstudy', 'p_edu_long'],
};
function targetsFor(ctx: Ctx, id: string): string[] | null {
  const def = actionDef(id)!;
  const n = targetCount(def);
  const ids = ctx.st.members.map((m) => m.id);
  if (n === 0) return [];
  if (def.target === 'heart') return null;
  if (n > ids.length) return null;
  if (ctx.policy==='focus')return ids.slice(0,n);
  if (ctx.strat === 'random') { const pool = [...ids]; const out: string[] = []; for (let i = 0; i < n; i++) out.push(pool.splice(ctx.pol.int(0, pool.length - 1), 1)[0]!); return out; }
  return [...ctx.st.members].sort((a, b) => a.state.mental - b.state.mental).slice(0, n).map((m) => m.id);
}
const bump = (rec: Record<string, GradeCount>, k: string, grade: string | null) => {
  const c = (rec[k] ??= g0());
  if (grade === 'great' || grade === 'success' || grade === 'fail' || grade === 'botch') c[grade]++; else c.none++;
};

function playWeek(ctx: Ctx): boolean {
  const { st, strat, pol, run } = ctx;
  if (!st.week) return false;
  if (st.week.phase === 'plan') {
    const tired = tiredNow(st);
    const preset = strat === 'random' ? (['recover', 'balance', 'focus'] as const)[pol.int(0, 2)]! : strat === 'train' || strat === 'spam' || strat === 'goal' ? (tired && strat === 'goal' ? 'recover' : 'focus') : strat === 'care' ? 'recover' : tired ? 'recover' : 'balance';
    act.weekPreset(st, preset);
    bump(run.tasks, `w:preset_${preset}`, null);
    const list = ctx.policy==='field'?WEEK_PLAN.goal:ctx.policy==='focus'?WEEK_PLAN.train:strat === 'random' ? ACTIONS.map((a) => a.id).sort(() => pol.next() - 0.5) : WEEK_PLAN[strat];
    for (const id of list) {
      const def = actionDef(id);
      if (!def || actionLock(st, def, R)) continue;
      const t = targetsFor(ctx, id);
      if (t) act.weekAdd(st, id, t);
    }
    const e = act.weekRun(st, true);
    if (e) { run.anomalies.push(`주 시작 실패 ${e}`); return false; }
  }
  for (let g = 0; g < 12 && st.week?.phase === 'paused'; g++) {
    const inc = st.week.incidents.find((i) => i.uid === st.week!.pending);
    if (!inc) { run.anomalies.push('주 사건 pending 없음'); return false; }
    const def = offIncidentDef(inc.id);
    if (!def) { run.anomalies.push(`없는 주 사건 ${inc.id}`); return false; }
    run.offIncidents[inc.id] = (run.offIncidents[inc.id] ?? 0) + 1;
    const opts = def.options.filter((o) => offOptionOpen(st, o, R));
    const o = (ctx.firstOpt ? opts[0] : opts[ctx.polInc.int(0, Math.max(0, opts.length - 1))]) ?? def.options[0]!;
    if (!act.weekChoose(st, inc.uid, o.id)) { run.anomalies.push(`주 사건 답 실패 ${inc.id}/${o.id}`); return false; }
  }
  if (st.week?.phase === 'summary') {
    for (const s of st.week.slots) if (s.status === 'done') bump(run.tasks, `w:${s.action}`, s.grade);
    // 가벼운 공백기 사건은 멈추지 않고 자동 처리돼 위 paused 루프엔 안 걸림 → 주 요약에서 따로 셈(major는 위에서 이미 셈)
    for (const i of st.week.incidents) if (!i.major) run.offIncidents[i.id] = (run.offIncidents[i.id] ?? 0) + 1;
    run.days.week += st.week.days.length;
    act.weekNext(st);
  }
  return true;
}

// ── 판 하나 ───────────────────────────────────────────────
const freshRun = (seed: number, strat: Strat): YearRun => ({
  seed, strat, lastDay: 0, ms: 0, crash: null, softlock: null, anomalies: [], debutDay: null, evals: [], atDebut: null, atEnd: null, gradeAtDebut: null, gradeAtEnd: null,
  money: [], minBalance: Infinity, minBalanceAll: Infinity, negDays: 0, endBalance: 0, negEver: false, loans: 0, invest: 0, cuts: 0, tierUps: 0, tier: '',
  tasks: {}, famMax: 0, famDaysL3: 0, famLevelCount: [0, 0, 0, 0], combos: {},
  asks: { made: 0, ok: 0, miss: 0, byKind: {} },
  incidents: {}, offIncidents: {},
  days: { total: 0, hand: 0, week: 0, noFree: 0, noCards: 0, oneKind: 0, locked: 0 },
  statusDays: { lowDays: 0, breakdowns: 0, under20: 0 }, lowest: { stamina: 100, mental: 100, motivation: 100 }, under30: { stamina: 0, mental: 0, motivation: 0 }, follow: { made: 0, card: 0 }, exits: 0, left: 0,
  fans: { core: 0, light: 0 }, group: { popularity: 0, fandom: 0, opinion: 0 }, recog: { tier: 'low', levels: {}, doors: {} }, goalsDone: [], support: { spent: 0, count: {} }, press: { limitedDays: 0, warned: false, bored: 0, maxBored: 0, paidChosen: 0, paidOffered: 0 }, wins: 0, nominee: 0, shows: 0, awards: 0, trust: 0, budget: { asked: [], got: [], held: 0, production: [], plans: [] }, dorm: { level: 0, asked: 0, approved: 0, held: 0, rejected: 0, ups: 0, drops: 0, paid: 0, fan: {}, fanAsked: 0, fanGood: 0, fanBad: 0, upkeep: 0 }, rel: { rapport: 0, chemi: 0, guard: 0 }, stuckDays: 0, minEnergy: { day: 100, week: 100 }, meetingsSkipped: 0, offered: {}, chosen: {}, approaches: {}, ops: { months: 0, plus: 0, minus: 0, income: {}, spend: {} },
});

export function simulateYear(label: Strat, seed: number, until = 364, study?: {observe:(s: GameState)=>boolean; policy?:GrowthPolicy; sameStart:boolean}): YearRun {
  const t0 = Date.now();
  const run = freshRun(seed, label);
  const strat: Strat = label === 'bfirst' ? 'balanced' : label === 'trainad' ? 'train' : label;
  const pol = new Rng((seed * 2654435761) ^ 0x7b7b ^ (STRATS.indexOf(study?.sameStart?'balanced':strat) * 977));
  let st: GameState;
  try {
    st = newStoryGame(seed);
    act.nameCompany(st, '시험사');
    if (!act.prologue(st, '시험', 'f', 'nerve')) { run.crash = '프롤로그 실패'; return run; }
    act.t4.next(st);
    act.t4.done(st, false);
    act.t4.nameGroup(st, '온새미');
    act.t4.done(st, false);
  } catch (e) { run.crash = `시작 ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`; run.ms = Date.now() - t0; return run; }
  const ctx: Ctx = { st, strat, pol, polInc: new Rng((seed * 40503) ^ 0x1d1d), firstOpt: label === 'bfirst', adapt: label === 'trainad', run, seenCards: new Set(), lessonDays: [], dormDay: -1 };
  const seenInc = new Set<string>();
  const seenAsk = new Set<string>();
  const seenFu = new Set<string>();
  let stuck = 0;
  let evalSeen = 0;
  let prevBreak: number | null = null;
  let lastCeoDay: number | undefined;
  try {
    for (let guard = 0; guard < until * 4 && st.day < until; guard++) {
      if(study){
        if(study.observe(st))break;
        const preparing=study.sameStart&&st.company.debutDay==null;
        ctx.strat=preparing?'balanced':strat;
        ctx.policy=preparing?undefined:study.policy;
      }
      const day0 = st.day;
      housekeeping(ctx);
      if (st.mode === 'offseason' && st.opening?.stage !== 'play') {
        act.hand.ensure(st);
        if (!st.week) act.weekNext(st); // ensureWeek는 endDay 안에서 열림
        const wk = st.week;
        if (!wk) { /* 주 없음 → 하루로 */ }
        else {
          if (!playWeek(ctx)) { run.softlock = `주 진행 실패 day ${st.day}`; break; }
        }
      }
      if (st.day === day0) {
        // 하루 모드(또는 주 진행이 날을 못 넘김)
        if (st.week) st.week = null;
        pickHandDay(ctx);
        run.days.total++;
        act.hand.start(st);
        for (let g = 0; g < 40 && (st.phase as string) === 'running'; g++) {
          const rs = act.finishAll(st);
          for (const r of rs) {
            const grade = r.def.nocheck ? null : r.roll.grade;
            bump(run.tasks, r.def.id, grade);
            run.approaches[`${r.def.id}.${r.approach.id}`] = (run.approaches[`${r.def.id}.${r.approach.id}`] ?? 0) + 1;
            if (r.combo) run.combos[r.combo.id] = (run.combos[r.combo.id] ?? 0) + 1;
            if (r.def.paid) { run.support.spent += paidKindCost(r.def.paid, R); run.support.count[r.def.id] = (run.support.count[r.def.id] ?? 0) + 1; }
          }
          housekeeping(ctx);
        }
        housekeeping(ctx);
        if ((st.phase as string) === 'running') { run.softlock = `하루가 안 끝남 day ${st.day}`; break; }
        if (st.phase !== 'night') st.phase = 'night';
        act.endDay(st);
      }
      // ── 하루 끝 기록 ──
      run.days.total += st.mode === 'offseason' && st.day > day0 ? st.day - day0 : 0;
      for (const i of st.incidents) if (!seenInc.has(i.uid)) { seenInc.add(i.uid); run.incidents[i.id] = (run.incidents[i.id] ?? 0) + 1; }
      const a = st.raising?.asks;
      if (a) {
        for (const x of a.list) if (!seenAsk.has(`m:${x.id}`)) { seenAsk.add(`m:${x.id}`); run.asks.made++; }
        for (const x of a.last) if (!seenAsk.has(`o:${x.id}`)) {
          seenAsk.add(`o:${x.id}`);
          if (x.ok) run.asks.ok++; else run.asks.miss++;
          const b = (run.asks.byKind[x.kind] ??= [0, 0]);
          b[x.ok ? 0 : 1]++;
        }
      }
      for (const f of st.followups?.list ?? []) if (!seenFu.has(f.sourceEventId)) { seenFu.add(f.sourceEventId); run.follow.made++; if (f.card && f.card !== '-') run.follow.card++; }
      let top = 0;
      for (const row of Object.values(st.raising?.fam ?? {})) for (const e of Object.values(row)) top = Math.max(top, Math.min(e.n, (R.raising.familiarity.mults as number[]).length - 1));
      run.famMax = Math.max(run.famMax, top);
      if (top >= 3) run.famDaysL3 += st.day - day0;
      { const b = forecastBucket(st, R); const cd = st.signpost?.ceoDay; if (cd !== undefined && cd !== lastCeoDay) { lastCeoDay = cd; (run.sp ??= { fcDays: 0, up: 0, tight: 0, down: 0, mock: null, ceoMsgs: 0 }).ceoMsgs++; }
      if (b) { const sp = (run.sp ??= { fcDays: 0, up: 0, tight: 0, down: 0, mock: null, ceoMsgs: 0 }); const n = Math.max(1, st.day - day0); sp.fcDays += n; sp[b === 'tight' ? 'tight' : b] += n; } }
      const s0 = snap(st);
      { const me = st.mode === 'offseason' ? 'week' : 'day'; run.minEnergy[me] = Math.min(run.minEnergy[me], st.manager.energy); }
      for (const k of ['stamina', 'mental', 'motivation'] as const) { run.lowest[k] = Math.min(run.lowest[k], s0.min[k]); if (s0.min[k] < 30) run.under30[k] += st.day - day0; }
      if (s0.min.stamina < 20 || s0.min.mental < 20) run.statusDays.under20 += st.day - day0;
      if (s0.stamina < 40 || s0.mental < 30) run.statusDays.lowDays += st.day - day0;
      // 평가 · 데뷔
      const ev = st.opening?.evals ?? [];
      for (; evalSeen < ev.length; evalSeen++) { const e = ev[evalSeen]!; run.evals.push({ name: e.name, day: e.day, pass: e.pass, avg: e.avg, target: e.target, debut: e.debut, pop: st.group.popularity, fan: st.group.fandom, stageAvg: avg(st.members.map((m) => (m.skills.stage + m.skills.variety) / 2)), stageNeed: e.stage ?? null, stageFail: !!e.stage && !e.stage.pass }); }
      if (run.debutDay === null && typeof st.company.debutDay === 'number') {
        run.debutDay = st.company.debutDay;
        run.atDebut = snap(st);
        run.gradeAtDebut = teamGrade(st, R)?.letter ?? null;
      }
      for (let k = Math.floor(day0 / R.idol.monthDays) + 1; k * R.idol.monthDays <= st.day; k++) run.money[k - 1] = st.company.balance; // 28일마다 잔고(0 = 첫 달 끝)
      if (typeof st.company.debutDay === 'number' && st.day > st.company.debutDay) {
        run.minBalance = Math.min(run.minBalance, st.company.balance);
        if (st.company.balance < 0) run.negDays += st.day - day0;
      }
      run.minBalanceAll = Math.min(run.minBalanceAll, st.company.balance);
      if (st.company.balance < 0) run.negEver = true;
      if (st.pressure?.warned) run.press.warned = true;
      if (st.pressure?.limited) run.press.limitedDays += st.day - day0;
      for (const v of Object.values(st.pressure?.bored ?? {})) run.press.maxBored = Math.max(run.press.maxBored, v);
      const lb = st.ops?.lastBreak ?? null;
      if (lb !== null && lb !== prevBreak) { run.statusDays.breakdowns++; prevBreak = lb; }
      // 이상값 검사(매일 범위, 주마다 전체 NaN)
      if (run.anomalies.length < 12) {
        scanRanges(st, run.anomalies);
        if (st.day % 7 === 0) scanNumbers(st, 'st', run.anomalies);
      }
      if (st.day === day0) { stuck++; run.stuckDays++; if (stuck >= 4) { run.softlock = `날이 안 넘어감 day ${st.day} phase ${st.phase} mode ${st.mode} week ${st.week?.phase ?? '-'}`; break; } } else stuck = 0;
    }
  } catch (e) {
    run.crash = `day ${st.day}: ${(e as Error).stack?.split('\n').slice(0, 5).join(' | ')}`;
  }
  // ── 끝 요약 ──
  run.lastDay = st.day;
  run.endBalance = st.company.balance;
  run.tier = st.company.tier;
  run.atEnd = snap(st);
  { const rs = st.members.map((m) => st.rel.mgr[m.id]).filter((x): x is NonNullable<typeof x> => !!x); const mean = (k: 'rapport' | 'chemi' | 'guard') => (rs.length ? rs.reduce((a, r) => a + r[k], 0) / rs.length : 0); run.rel = { rapport: mean('rapport'), chemi: mean('chemi'), guard: mean('guard') }; }
  try { run.gradeAtEnd = teamGrade(st, R)?.letter ?? null; } catch { run.gradeAtEnd = null; }
  if (!Number.isFinite(run.minBalance)) run.minBalance = run.endBalance;
  if (!Number.isFinite(run.minBalanceAll)) run.minBalanceAll = run.endBalance;
  const act_ = st.activity;
  if (st.team) run.budget.plans = st.team.plans.map((p) => ({ level: p.budget?.level ?? 'basic', verdict: p.budget?.verdict ?? null, settled: !!p.budget?.settled }));
  if (act_) run.budget.production = act_.records.map((r) => r.production);
  if (act_) { run.wins = act_.stats.wins; run.nominee = act_.stats.nominees; run.shows = act_.stats.shows; run.awards = act_.awards.filter((x) => x.prize !== null).length; try { run.fans = fansOf(act_, st, R); } catch { /* 데뷔 전 */ } }
  run.group = { ...st.group };
  run.recog = { tier: tierId(st, R), levels: Object.fromEntries(Object.keys(st.recog?.clients ?? {}).map((k) => [k, clientLevel(st, R, k)])), doors: { ...(st.recog?.doors ?? {}) } };
  run.trust = st.company.trust;
  run.dorm.level = dormLevel(st); run.dorm.ups = st.dorm?.ups ?? 0; run.dorm.drops = st.dorm?.drops ?? 0; run.dorm.paid = st.dorm?.paid ?? 0; run.dorm.fanGood = st.fanEv?.good ?? 0; run.dorm.fanBad = st.fanEv?.bad ?? 0;
  run.goalsDone = Object.keys(st.goals ?? {});
  run.press.bored = st.chat?.threads.filter((t) => t.tpl === 'bored').length ?? 0;
  for (const h of st.ops?.history ?? []) {
    run.ops.months++; if (h.net > 0) run.ops.plus++; else run.ops.minus++;
    for (const [k, v] of Object.entries(h.income)) run.ops.income[k] = (run.ops.income[k] ?? 0) + v;
    for (const [k, v] of Object.entries(h.spend)) run.ops.spend[k] = (run.ops.spend[k] ?? 0) + v;
  }
  run.exits = st.life?.exits.length ?? 0;
  run.left = st.life?.left.length ?? 0;
  run.loans += st.ops?.loan ? 0 : 0;
  run.ms = Date.now() - t0;
  void roleMeetingDue; void groupVoteDue; void askLabel; void act_;
  return run;
}

export type { AskView };
