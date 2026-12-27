import { isTraining, trainingDays } from './debut-training';
// 키우기 맛 더하기(DEC-120 ④ 익숙함 · ⑤ 조합 보너스 · ⑥ 주간 요청). 화면 · 브라우저 API를 쓰지 않는다.
// 화면은 아래 순수 함수(familiarity · taskFamiliarity · previewGrowth · comboPreview · weeklyAsks · askResults)만 부른다. 글은 키만 받아 raisingText로 찾음.
//
// ④ 익숙함: (멤버 · 업무)마다 셈 n. 성장이 있는 업무를 칸에서 마칠 때마다 +1(최대 cap).
//    그 업무의 성장(m.grow · 접근 방식 grow 모두)에 배율 mults[min(n, 끝)] = 1 · 0.8 · 0.6 · 0.4. 체력 · 관계 같은 다른 효과는 안 줄임.
//    밤마다: 그날 안 한 업무의 셈 −dayRecovery, 그날 쉬는 업무(rules raising.familiarity.rest)를 했으면 모든 셈 −restExtra 더.
//    같은 업무여도 멤버마다 따로 셈(한 명만 맡는 업무는 그 멤버만, 전원 업무는 전원).
// ⑤ 조합 보너스: 같은 날 오전 → 오후가 정해진 짝이면(오전은 마쳤고 오후 판정이 성공 이상) 오후 결과에 작은 보너스(공개 값만). 난수 없음.
// ⑥ 주간 요청: 달력 월요일 아침에 1~2개, 주 끝에 채웠으면 보상 · 못 채웠으면 작은 벌. 숨김 값 숫자는 화면에 안 보임(글 키만).
// 숨김 값(관계 · 기질 · 화법 · 포텐 · 센스)은 어느 보기에도 내보내지 않는다 — 성장 미리보기도 배율(level · mult)만, 크기는 없음.
import asksJson from '../../data/asks.json';
import raisingJson from '../../data/raising.json';
import { render } from '../text/josa';
import { calOf, weekday } from './calendar';
import { RULES, type Fixture, type Rules } from './config';
import { buildEvent, mergeEffects, type Effects } from './effects';
import { applyEvent } from './events';
import { featureOpen, isFixed4 } from './opening';
import type { GameState, SkillId, TaskOrder } from './model';
import { Rng, hashStr } from './rng';
import { ACT_TASKS, approachOf, previewEffects, taskDef, type TaskDef, type TaskResult } from './tasks';

// ── 규칙 모양(config/rules.json raising) ────────────────────
export interface TaskMatch { tasks: string[]; approaches?: string[] }
export interface ComboPair { id: string; am: TaskMatch; pm: TaskMatch; bonus: Effects }
export interface AskKindDef { id: string; who: ('ceo' | 'member')[]; tasks: string[]; approaches?: string[]; need: [number, number]; requires?: 'debuted' }
export interface RaisingRules {
  familiarity: { mults: number[]; cap: number; dayRecovery: number; restExtra: number; rest: string[]; skip: string[] };
  combo: { pairs: ComboPair[] };
  overwork: { staminaBelow: number; rapport: number; guard: number; tasks: string[] };
  /** DEC-159 지친 멤버(체력 staminaBelow 미만)가 쉬는 업무(familiarity.rest)를 하면 경계심 guard(음수). */
  restCare?: { staminaBelow: number; guard: number };
  asks: {
    newSaveStartDay: number; minPartialDays: number; countWeights: [number, number]; kinds: AskKindDef[];
    reward: Record<'ceo' | 'member', Effects>; penalty: Record<'ceo' | 'member', Effects>;
  };
}
const RR = (R: Rules): RaisingRules => R.raising;

// ── 저장 칸(GameState.raising, 선택 칸) ─────────────────────
export interface FamEntry { n: number; last: number }
/** who = 'ceo' 또는 멤버 id */
export interface Ask { id: string; who: string; kind: string; need: number; done: number }
export interface AskOutcome { id: string; who: string; kind: string; labelKey: string; ok: boolean; outcomeKey: string }
export interface AsksState {
  /** 이 주의 첫 날(부분 주면 시작한 날) · 끝(포함 안 함, 다음 월요일) */
  start: number; end: number;
  list: Ask[];
  /** 주 중간에 공백기 주간 모드가 끼면 없던 일로 */
  void: boolean;
  /** 지난주 결과(화면이 한 번 보여 주고 markAskResultsSeen) */
  last: AskOutcome[]; seen: boolean;
}
export interface RaisingState {
  fam: Record<string, Record<string, FamEntry>>;
  /** 쉬는 업무를 마친 마지막 날 */
  restDay: number;
  /** 오늘 오전 칸을 마친 업무(조합 보너스용) */
  am: { day: number; task: string; approach: string } | null;
  asks: AsksState | null;
}

export function raisingOf(st: GameState): RaisingState {
  if (!st.raising) st.raising = { fam: {}, restDay: -1, am: null, asks: null };
  return st.raising;
}

// ── ④ 익숙함 ───────────────────────────────────────────────
export interface Familiar { level: number; mult: number }

/** 성장이 있는 업무인가(효과 키에 grow가 있음). */
export function hasGrowth(def: TaskDef): boolean {
  const re = /\.grow(@|$)/;
  const keys = [def.success, def.fail, ...def.approaches.map((a) => a.always)].flatMap((e) => Object.keys(e ?? {}));
  return keys.some((k) => re.test(k));
}
/** 익숙함을 셀 업무: 성장이 있고, 특별 훈련 전용(skip) · 활동기 일정이 아님. */
export function tracked(def: TaskDef | undefined, R: Rules = RULES): def is TaskDef {
  return !!def && hasGrowth(def) && !RR(R).familiarity.skip.includes(def.id) && !ACT_TASKS.some((t) => t.id === def.id);
}

/**
 * 셈 칸 이름. 접근 방식마다 키우는 축이 다른 업무(보컬 · 댄스 · 랩 연습 …)는 축마다 따로 셈(보컬만 계속 = 익숙, 보컬 → 댄스 = 다른 연습).
 * 축이 하나뿐이거나 정해지지 않은 방식은 업무 하나로 셈.
 */
export function famKey(def: TaskDef, approachId: string): string {
  const axes = new Set(def.approaches.map((a) => a.grow ?? ''));
  const g = approachOf(def, approachId)?.grow;
  return axes.size > 1 && g ? `${def.id}:${g}` : def.id;
}
const nOf = (st: GameState, memberId: string, taskId: string, approach?: string | null): number => {
  const tasks = st.raising?.fam[memberId];
  if (!tasks) return 0;
  const def = taskDef(taskId);
  if (approach && def) return tasks[famKey(def, approach)]?.n ?? 0;
  return Math.max(0, ...Object.entries(tasks).filter(([k]) => k === taskId || k.startsWith(`${taskId}:`)).map(([, e]) => e.n)); // 방식을 모르면 가장 익숙한 쪽
};

/**
 * 멤버 · 업무의 익숙함. level 0(처음 · 회복) ~ 끝(mults 길이 − 1), mult = 다음에 마칠 때 성장에 곱해질 배율. 옛 저장 · 안 한 업무는 0 · 1.
 * approach를 주면 그 방식의 축 기준, 안 주면 그 업무에서 가장 익숙한 축.
 */
export function familiarity(st: GameState, memberId: string, taskId: string, R: Rules = RULES, approach?: string | null): Familiar {
  const mults = RR(R).familiarity.mults;
  const n = nOf(st, memberId, taskId, approach);
  const level = Math.min(Math.max(0, n), mults.length - 1);
  return { level, mult: mults[level]! };
}

/**
 * 카드 하나(업무 + 대상)의 익숙함. 대상이 여럿이면 가장 익숙한(= 배율이 낮은) 멤버, 대상이 없으면(전원 업무) 전원 중에서.
 * 성장이 없는 업무(쉬기 · 대화 …)는 null → 화면은 점을 안 그림.
 */
export function taskFamiliarity(st: GameState, taskId: string, members: string[], R: Rules = RULES, approach?: string | null): Familiar | null {
  const def = taskDef(taskId);
  if (!tracked(def, R)) return null;
  const ids = members.length ? members : st.members.map((m) => m.id);
  let worst: Familiar = { level: 0, mult: 1 };
  for (const id of ids) { const f = familiarity(st, id, taskId, R, approach); if (f.level > worst.level) worst = f; }
  return worst;
}

export interface GrowthPreview { member: string; skill: SkillId | null; level: number; mult: number }
/**
 * 선택 전 성장 미리보기(순수). 어느 멤버의 어느 실력 축이 자랄지 + 익숙함 배율. 오르는 크기는 센스 · 포텐(숨김)에 달려 있어 싣지 않음.
 * skill = null: 가장 약한 축(포텐 기준이라 숨김). 성장이 없는 업무는 빈 목록.
 */
export function previewGrowth(st: GameState, order: Pick<TaskOrder, 'task' | 'approach' | 'members'>, R: Rules = RULES): GrowthPreview[] {
  const def = taskDef(order.task);
  const appr = def && approachOf(def, order.approach);
  if (!def || !appr || !tracked(def, R)) return [];
  const { grows } = previewEffects(st, def, appr, R);
  const ids = order.members.length ? order.members : st.members.map((m) => m.id);
  const axes: (SkillId | null)[] = grows.length ? grows : [null];
  return ids.flatMap((member) => { const f = familiarity(st, member, def.id, R, appr.id); return axes.map((skill) => ({ member, skill, level: f.level, mult: f.mult })); });
}

/** 칸을 마치기 전: 성장 변화에 익숙함 배율을 곱함(체력 · 관계 효과는 그대로). */
function scaleGrowth(st: GameState, res: TaskResult, R: Rules): void {
  if (!tracked(res.def, R)) return;
  for (const d of res.event.deltas) {
    if (d.kind === 'skill' && d.by > 0) d.by *= familiarity(st, d.member, res.def.id, R, res.approach.id).mult;
  }
}

/** 칸을 마친 뒤: 셈 +1 · 쉬는 날 기록. */
function recordFamiliar(st: GameState, res: TaskResult, R: Rules): void {
  const rs = raisingOf(st);
  if (RR(R).familiarity.rest.includes(res.def.id)) rs.restDay = st.day;
  if (!tracked(res.def, R)) return;
  const ids = res.order.members.length ? res.order.members : st.members.map((m) => m.id);
  const cap = RR(R).familiarity.cap;
  for (const id of ids) {
    const e = ((rs.fam[id] ??= {})[famKey(res.def, res.approach.id)] ??= { n: 0, last: -1 });
    e.n = Math.min(cap, e.n + 1);
    e.last = st.day;
  }
}

/** 밤 정산(endDay, 날짜가 넘어가기 전): 그 업무를 안 한 날은 −dayRecovery, 쉬는 업무를 한 날은 모두 −restExtra 더. */
export function familiarNight(st: GameState, R: Rules): void {
  const rs = st.raising;
  if (!rs) return;
  const F = RR(R).familiarity;
  const rested = rs.restDay === st.day;
  for (const [mid, tasks] of Object.entries(rs.fam)) {
    for (const [tid, e] of Object.entries(tasks)) {
      if (e.last !== st.day) e.n -= F.dayRecovery;
      if (rested) e.n -= F.restExtra;
      if (e.n <= 0) delete tasks[tid];
    }
    if (!Object.keys(tasks).length) delete rs.fam[mid];
  }
}

// ── ⑤ 조합 보너스 ──────────────────────────────────────────
export type TaskRef = string | { task: string; approach?: string | null };
export interface ComboView {
  id: string;
  /** 글 키(raisingText) */
  labelKey: string;
  /** 오르는 공개 값 이름(stage · stamina · popularity · motivation · trust …). 크기는 안 보임 */
  gains: string[];
}
const refOf = (r: TaskRef): { task: string; approach: string | null } => (typeof r === 'string' ? { task: r, approach: null } : { task: r.task, approach: r.approach ?? null });
const matches = (m: TaskMatch, r: { task: string; approach: string | null }): boolean =>
  m.tasks.includes(r.task) && (!m.approaches || (r.approach !== null && m.approaches.includes(r.approach)));
const gainsOf = (b: Effects): string[] => Object.keys(b).map((k) => k.split('.')[1]!.replace(/^grow@/, ''));

function findCombo(am: TaskRef, pm: TaskRef, R: Rules): ComboPair | null {
  const a = refOf(am), p = refOf(pm);
  return RR(R).combo.pairs.find((c) => matches(c.am, a) && matches(c.pm, p)) ?? null;
}
const viewOf = (c: ComboPair): ComboView => ({ id: c.id, labelKey: `combo.${c.id}`, gains: gainsOf(c.bonus) });

/**
 * 오전 · 오후 업무가 정해진 짝이면 그 조합. 순수. 업무 id만 주면 방식을 가리는 짝(보컬 연습 → 카메라 연습)은 안 맞음 → 방식까지 주세요.
 * 실제 보너스는 오후 결과가 성공 이상일 때만 붙음.
 */
export function comboPreview(st: GameState, amTask: TaskRef, pmTask: TaskRef, R: Rules = RULES): ComboView | null {
  void st;
  const c = findCombo(amTask, pmTask, R);
  return c ? viewOf(c) : null;
}

/** 오후 칸 결과에 붙임(day.ts advance에서 부름). 성장 배율 다음에 더하므로 익숙함으로 줄지 않음. */
function applyCombo(st: GameState, res: TaskResult, R: Rules): void {
  const rs = st.raising;
  if (res.order.slot !== 'pm' || !rs?.am || rs.am.day !== st.day) return;
  const good = res.roll.grade === 'great' || res.roll.grade === 'success';
  const c = good ? findCombo(rs.am, { task: res.order.task, approach: res.order.approach }, R) : null;
  rs.am = null;
  if (!c) return;
  const members = res.order.members;
  const eff: Effects = {};
  for (const [k, v] of Object.entries(c.bonus)) eff[members.length ? k : k.replace(/^m\./, 'all.')] = v;
  const ev = buildEvent(st, { id: `${res.event.id}:combo`, day: res.event.day, minute: res.event.minute, kind: res.def.id }, eff, { members, scale: 1 }, R);
  res.event.deltas.push(...ev.deltas);
  res.combo = { id: c.id, labelKey: `combo.${c.id}` };
}

/** 지친 멤버(체력 staminaBelow 미만)에게 연습 업무를 시키면 그 멤버 신뢰도 −1 · 경계심 +1. 쉬어 있으면 없음. 다른 효과와 같은 buildEvent 경로(mgr 변화). */
function applyOverwork(st: GameState, res: TaskResult, R: Rules): void {
  const O = RR(R).overwork;
  if (!O || !O.tasks.includes(res.order.task)) return;
  const ids = res.order.members.length ? res.order.members : st.members.map((m) => m.id);
  const tired = ids.filter((id) => (st.members.find((m) => m.id === id)?.state.stamina ?? 100) < O.staminaBelow);
  for (const id of tired) {
    const ev = buildEvent(st, { id: `${res.event.id}:overwork:${id}`, day: res.event.day, minute: res.event.minute, kind: res.def.id }, { 'm.rapport': O.rapport, 'm.guard': O.guard }, { members: [id], scale: 1 }, R);
    res.event.deltas.push(...ev.deltas);
  }
}

/** DEC-159 경계심이 내려가는 길: 지친 멤버(체력 staminaBelow 미만)를 쉬게 하면 그 멤버 경계심 guard(음수). 쉬는 업무 = familiarity.rest. */
function applyRestCare(st: GameState, res: TaskResult, R: Rules): void {
  const C = RR(R).restCare;
  if (!C || !RR(R).familiarity.rest.includes(res.order.task)) return;
  const ids = res.order.members.length ? res.order.members : st.members.map((m) => m.id);
  for (const id of ids.filter((x) => (st.members.find((m) => m.id === x)?.state.stamina ?? 100) < C.staminaBelow)) {
    const ev = buildEvent(st, { id: `${res.event.id}:restcare:${id}`, day: res.event.day, minute: res.event.minute, kind: res.def.id }, { 'm.guard': C.guard }, { members: [id], scale: 1 }, R);
    res.event.deltas.push(...ev.deltas);
  }
}

function recordAm(st: GameState, res: TaskResult): void {
  if (res.order.slot === 'am') raisingOf(st).am = { day: st.day, task: res.order.task, approach: res.order.approach };
}

// ── ⑥ 주간 요청 ────────────────────────────────────────────
export interface AskView { id: string; who: string; kind: string; need: number; done: number; labelKey: string }
const labelKeyOf = (a: Pick<Ask, 'who' | 'kind'>) => `ask.${a.who === 'ceo' ? 'ceo' : 'member'}.${a.kind}`;
const kindOf = (id: string, R: Rules) => RR(R).asks.kinds.find((k) => k.id === id);

/** 이번 주 요청(화면용). 없거나 공백기라 없던 일이면 빈 목록. who = 'ceo' 또는 멤버 id. */
export function weeklyAsks(st: GameState): AskView[] {
  const a = st.raising?.asks;
  if (!a || a.void) return [];
  return a.list.map((x) => ({ id: x.id, who: x.who, kind: x.kind, need: x.need, done: x.done, labelKey: labelKeyOf(x) }));
}
/** 지난주 결과 중 아직 안 보여 준 것(화면이 한 번 보여 주고 markAskResultsSeen). 숫자 없음 — outcomeKey만. */
export function askResults(st: GameState): AskOutcome[] {
  const a = st.raising?.asks;
  return a && !a.seen ? a.last.map((x) => ({ ...x })) : [];
}
export function markAskResultsSeen(st: GameState): void {
  const a = st.raising?.asks;
  if (a) a.seen = true;
}

/** 칸을 마친 업무가 요청에 닿으면 진행 +1. */
function noteAskProgress(st: GameState, res: TaskResult, R: Rules): void {
  const a = st.raising?.asks;
  if (!a || a.void) return;
  for (const x of a.list) {
    const k = kindOf(x.kind, R);
    if (!k || x.done >= x.need || !k.tasks.includes(res.order.task)) continue;
    if (k.approaches && !k.approaches.includes(res.order.approach)) continue;
    if (x.who !== 'ceo' && res.order.members.length && !res.order.members.includes(x.who)) continue; // 한 명을 위한 업무가 다른 멤버 몫이면 안 셈
    x.done += 1;
  }
}

const debuted = (st: GameState) => typeof st.company.debutDay === 'number' && st.day >= st.company.debutDay;

function generate(st: GameState, R: Rules, start: number, end: number): Ask[] {
  const A = RR(R).asks;
  const hasMember = st.members.length > 0;
  const kinds = A.kinds.filter((k) => (!k.requires || debuted(st)) && (k.who.includes('ceo') || (k.who.includes('member') && hasMember)));
  if (!kinds.length) return [];
  // 게임 난수 상태를 씨앗으로(상태를 안 흔듦): 같은 판 · 같은 날이면 같은 요청
  const rng = new Rng(hashStr(`asks:${st.rng}:${start}`));
  const [w1, w2] = A.countWeights;
  const count = Math.min(kinds.length, rng.next() * (w1 + w2) < w1 ? 1 : 2);
  const pool = [...kinds];
  const days = end - start;
  const out: Ask[] = [];
  for (let i = 0; i < count; i++) {
    const k = pool.splice(rng.int(0, pool.length - 1), 1)[0]!;
    const opts = k.who.filter((w) => w === 'ceo' || hasMember);
    const kind = opts[opts.length > 1 ? rng.int(0, opts.length - 1) : 0]!;
    const who = kind === 'ceo' ? 'ceo' : st.members[rng.int(0, st.members.length - 1)]!.id;
    const need = Math.max(1, Math.min(rng.int(k.need[0], k.need[1]), Math.ceil(days / 2)));
    out.push({ id: `a${start}-${i}`, who, kind: k.id, need, done: 0 });
  }
  return out;
}

function settle(st: GameState, R: Rules, a: AsksState): void {
  const A = RR(R).asks;
  const last: AskOutcome[] = [];
  if (!a.void) {
    for (const x of a.list) {
      const isCeo = x.who === 'ceo';
      if (!isCeo && !st.members.some((m) => m.id === x.who)) continue; // 떠난 멤버의 요청은 없던 일
      const ok = x.done >= x.need;
      const eff = (ok ? A.reward : A.penalty)[isCeo ? 'ceo' : 'member'];
      const ev = buildEvent(st, { id: `d${st.day}:ask:${x.id}`, day: st.day, minute: st.minute, kind: 'ask' }, mergeEffects(eff), { members: isCeo ? [] : [x.who], scale: 1 }, R);
      applyEvent(st, ev, R);
      last.push({ id: x.id, who: x.who, kind: x.kind, labelKey: labelKeyOf(x), ok, outcomeKey: `ask.${ok ? 'reward' : 'miss'}.${isCeo ? 'ceo' : 'member'}` });
    }
  }
  a.last = last;
  a.seen = last.length === 0;
  a.list = [];
  a.void = false;
}

/**
 * 밤 정산(endDay, 날짜가 넘어간 뒤): 주가 끝났으면 정산 → 월요일(새 저장은 DAY 8 이후 첫 주)에 새 요청.
 * 새 저장(opening 흐름 fixed4)은 newSaveStartDay 전엔 시작 안 함 · 옛 저장은 다음 월요일부터.
 */
export function asksNight(st: GameState, R: Rules, F: Fixture): void {
  const A = RR(R).asks;
  let a = st.raising?.asks ?? null;
  if (a && a.list.length && st.day >= a.end) settle(st, R, a);
  a = st.raising?.asks ?? null;
  if (a && a.list.length) return; // 아직 이번 주
  if (!st.members.length || !featureOpen(st, 'queue', R)) return;
  const fixed = isFixed4(st);
  if (fixed && st.day < A.newSaveStartDay) return;
  const wd = weekday(st.day, calOf(st, F));
  const remain = 7 - wd;
  const partial = wd !== 0 && fixed && !a && remain >= A.minPartialDays; // 새 저장 첫 요청만 주 중간에 시작
  if (wd !== 0 && !partial) return;
  const end = st.day + remain;
  const list = generate(st, R, st.day, end);
  if (!list.length) return;
  const rs = raisingOf(st);
  rs.asks = { start: st.day, end, list, void: false, last: a?.last ?? [], seen: a?.seen ?? true };
}

// ── 글 ─────────────────────────────────────────────────────
type TextNode = { text?: string } & Record<string, unknown>;
/**
 * 글 키 → 글. 키: ask.<ceo|member>.<종류> · ask.<reward|miss>.<ceo|member> · ask.head · combo.<id> · familiar.<1~3> · familiar.head · ui.<이름>(카드 판 작은 글).
 * vars는 {이름} {n}. 없는 키 · 빠진 칸이면 키 그대로(화면이 비어 보이지 않게).
 */
export function raisingText(key: string, vars: Record<string, string> = {}): string {
  const [head, a, b] = key.split('.');
  let node: unknown;
  if (head === 'ask') {
    const T = asksJson as unknown as { head: TextNode; labels: Record<string, Record<string, TextNode>>; outcome: Record<string, Record<string, TextNode>> };
    node = a === 'head' ? T.head : a === 'reward' || a === 'miss' ? T.outcome[a]?.[b!] : T.labels[a!]?.[b!];
  } else {
    const T = raisingJson as unknown as { familiarHead: TextNode; familiar: Record<string, TextNode>; combo: Record<string, TextNode>; ui: Record<string, TextNode> };
    node = head === 'ui' ? T.ui[a!] : head === 'combo' ? T.combo[a!] : a === 'head' ? T.familiarHead : T.familiar[a!];
  }
  const tpl = (node as TextNode | undefined)?.text;
  if (!tpl) return key;
  return render(tpl, vars) ?? tpl.replace(/\{[^}]*\}/g, '').trim();
}
/** 요청 한 줄(멤버 이름 · 횟수를 채움). */
export function askLabel(st: GameState, a: Pick<AskView, 'who' | 'need' | 'labelKey'>): string {
  const name = a.who === 'ceo' ? '' : st.members.find((m) => m.id === a.who)?.name ?? '';
  return raisingText(a.labelKey, { 이름: name, n: String(a.need) });
}

// ── 엔진 연결(day.ts) ──────────────────────────────────────
/** 칸이 끝나 결과가 정해진 뒤 · 변화를 반영하기 전에: 익숙함 배율 → 조합 보너스. */
export function shapeTaskResult(st: GameState, res: TaskResult, R: Rules): void {
  scalePractice(st, res, R);
  scaleGrowth(st, res, R);
  applyCombo(st, res, R);
  applyOverwork(st, res, R);
  applyRestCare(st, res, R);
}
/**
 * 연습 성장 배율(DEC-215, rules member.practiceGrowth): 연습 업무의 실력 증가에 mult, 보충 연습에는 drillMult를 한 번 더. 화면의 예상 값(week-preview)도 shapeTaskResult를 지나 같은 값이 됨. 첫 주도 같음(DEC-237).
 */
export function practiceScale(taskId: string, R: Rules): number {
  const P = R.growth.practice;
  if (!P || !P.tasks.includes(taskId)) return 1;
  return P.mult * (P.drillTasks.includes(taskId) ? P.drillMult : 1);
}
/** DEC-215: 팬 소통 업무의 매혹 증가 배율(rules member.contentGrowth). */
export function contentScale(taskId: string, skill: string, R: Rules): number {
  const C = R.growth.content;
  if (!C || !C.tasks.includes(taskId) || !C.skills.includes(skill)) return 1;
  return C.mult;
}
/** 본업 연습과 약점 보완에 적용한다. 한 번에 오르는 점수 범위는 그대로다. */
export function trainingScale(st: GameState | undefined, task: string, approach: string, R: Rules): number {
  if (st?.opening?.flow !== 'fixed4' || st.company.debutDay != null ||
      st.day > R.opening.checkpoints[2]!.day) return 1;
  if (task === 'train_team4' && st.day < 2) return 1; // 첫 이틀의 안내 연습 유지
  if (!isTraining(task, approach)) return 1;
  if (st.day > R.opening.checkpoints[1]!.day && trainingDays(st, R) < R.opening.debutTraining.days) return 1;
  return R.growth.earlyTraining ?? 1;
}

function scalePractice(st: GameState, res: TaskResult, R: Rules): void {
  const success = res.roll.grade === 'success' || res.roll.grade === 'great';
  const bonus = success ? trainingScale(st, res.def.id, res.approach.id, R) : 1;
  const mult = practiceScale(res.def.id, R) * bonus;
  // 한 칸의 대표 일정에만 slot이 붙는다. 함께 진행한 개별 연습마다 인기를 중복 지급하지 않는다.
  if (bonus > 1 && res.order.slot && st.day > R.opening.checkpoints[1]!.day &&
      st.group.popularity < R.opening.debutStage.popularity) {
    res.event.deltas.push({ kind: 'group', key: 'popularity', by: R.opening.debutTraining.popularity });
  }
  for (const d of res.event.deltas) if (d.kind === 'skill' && d.by > 0) d.by *= mult * contentScale(res.def.id, d.skill, R);
}

/** 변화를 반영한 뒤: 익숙함 셈 · 오전 기록 · 요청 진행. */
export function recordTaskDone(st: GameState, res: TaskResult, R: Rules): void {
  recordFamiliar(st, res, R);
  recordAm(st, res);
  noteAskProgress(st, res, R);
}
