import {exam} from './manager-desk'
// 오늘 화면 보기(DEC-100 P0-2 · P0-4): 아침 목표 · 위험 · 멤버 상태 줄, 진행 중 관찰, 결과 변화 고르기, 밤 요약 · 내일 목표.
// 모두 순수 함수(난수 · 상태 변경 없음). 화면 · 브라우저 API를 쓰지 않는다. 보이는 값만 내보냄(관계 숫자 · 기질 · 포텐 없음).
// 글은 data/today.json 자리(새 글은 Codex, DEC-100). 고르는 것은 해시(날 · 칸 · 진행 단계)로 — 새로고침해도 같은 줄.
import todayJson from '../../data/today.json';
import type { HandViewRules, Rules } from './config';
import { slotStageChance } from './activity';
import { points } from './points';
import { SKILL_LABEL, STATE_LABEL } from './labels';
import { SLOT_NAME, urgentNeeds } from './hand';
import { CORE_SKILLS, SKILLS, type Change, type GameState, type Grade, type ResultCard, type SkillId, type SlotId, type TaskOrder } from './model';
import { debutTarget, stageNeed, teamSize, topCoreAverage } from './opening';
import { band3, type Band3 } from './relations';
import { hashStr } from './rng';
import { taskDef } from './tasks';
import { GRADE_NAME } from './judge';
import { render } from '../text/josa';

interface TodayText {
  risk: Record<RiskKind, string[]>;
  run: { obs: Record<string, string[]>; routine: Record<'practice' | 'rest', string[]>; strong: string[] };
  night: { note: Record<'botch' | 'great', string[]>; goal: Record<GoalKind, string[]> };
  brief: { yesterday: string };
  appr: Record<string, string>;
}
export const TODAY_TEXT = todayJson as unknown as TodayText;

const DEF_VIEW: HandViewRules = { risks: 2, topChanges: 3, lowBalance: 1000000, goalSoonDays: 7, gainDays: 7, strongFirst: [] };
const V = (R: Rules): HandViewRules => R.hand.view ?? DEF_VIEW;
const nameOf = (st: GameState, id?: string) => (id ? st.members.find((m) => m.id === id)?.name ?? '' : '');
const pick = (xs: string[] | undefined, salt: string) => (xs?.length ? xs[hashStr(salt) % xs.length]! : '');
const fill = (tpl: string, vars: Record<string, string>) => render(tpl, vars) ?? tpl.replace(/\{[^}]*\}/g, '').trim();

// ── 아침: 목표 · 멤버 상태 줄 · 위험 ───────────────────────
export interface GoalView {
  name: string;
  left: number;
  done: boolean;
  /** 공개 본업 평균(멤버 실력 = 보이는 값)과 기준. 창업 판 평가만(빠른 시작 판은 null) */
  avg: number | null;
  target: number | null;
  /** DEC-128: 데뷔 평가 둘째 기준(공개 값 「인기」와 기준). 새 저장 데뷔 평가만, 아니면 null */
  pop: number | null;
  popTarget: number | null;
  /** 인기 기준이 다음 데뷔 평가 것인가(지금 목표가 월말 평가라 데뷔 평가는 그 뒤) — 화면 이름표를 「데뷔 평가 인기」로 */
  popLater: boolean;
}
export function todayGoal(st: GameState, R: Rules): GoalView {
  const cp = st.checkpoint;
  let avg: number | null = null, target: number | null = null;
  const o = st.opening;
  if (o && o.stage === 'play' && st.members.length) {
    const C = R.opening.checkpoints;
    const def = C[Math.min(o.step, C.length - 1)];
    if (def) {
      // 표시 점수(×pointScale)의 한 자리까지만 남김. 평가 판정 · 주간 요약(weekly-agenda)의 points(평균)와 같은 값이 나옴
      avg = points(o.flow==='fixed4'?exam(st).avg:def.debut ? topCoreAverage(st, teamSize(st, R)) : topCoreAverage(st, st.members.length), R) / R.studio.pointScale;
      target = def.debut ? debutTarget(def.target, o.extensions, R) : def.target;
    }
  }
  const def = o && o.stage === 'play' ? R.opening.checkpoints[Math.min(o.step, R.opening.checkpoints.length - 1)] : undefined;
  // 2026-12-18 플레이 검수: 첫 두 달 화면에 인기 기준이 없어 데뷔 평가에서야 인기가 모자란 걸 알았음 → 데뷔 전이면 월말 평가 때도 다음 데뷔 평가 인기 기준을 같이 보임
  const sn = def && !cp.done && st.company.debutDay == null ? stageNeed(st, R) : null;
  return { name: cp.name, left: cp.day - st.day, done: cp.done, avg, target, pop: sn ? sn.value : null, popTarget: sn ? sn.target : null, popLater: !!sn && !def?.debut };
}

/** 화면 윗줄의 「월말 평가 n일」 · 「데뷔 평가 n일」(주간 일정 · TEAM 공통). 실력 줄은 지금 목표 평가, 인기 줄은 데뷔 평가. */
export function evalClock(st: GameState, R: Rules, g: GoalView = todayGoal(st, R)) {
  const debutDef = R.opening.checkpoints.find((c) => c.debut);
  const skillDebut = !g.popLater && !!debutDef && R.opening.checkpoints[st.opening?.step ?? 0]?.debut === true;
  return { skillDebut, skillLeft: Math.max(0, g.left), popLeft: Math.max(0, g.popLater && debutDef ? debutDef.day - st.day : g.left) };
}

export type StateKey = 'stamina' | 'mental' | 'motivation';
export const STATE_KEYS: StateKey[] = ['stamina', 'mental', 'motivation'];
export interface MemberChip { id: string; name: string; bands: Record<StateKey, Band3>; low: boolean }
/** 멤버 상태 줄: 체력 · 멘탈 · 의욕을 띠(낮음 · 보통 · 높음)로만(수첩과 같은 띠). */
export function memberChips(st: GameState, R: Rules): MemberChip[] {
  return st.members.map((m) => {
    const bands = Object.fromEntries(STATE_KEYS.map((k) => [k, band3(m.state[k], R.bandEdges)])) as Record<StateKey, Band3>;
    return { id: m.id, name: m.name, bands, low: STATE_KEYS.some((k) => bands[k] === '낮음') };
  });
}

export type RiskKind = 'stamina' | 'mental' | 'motivation' | 'opinion' | 'balance';
export interface RiskLine { kind: RiskKind; members: string[]; text: string }
/**
 * 가장 급한 위험 1~2줄(rules hand.view.risks). 보이는 지표만: 멤버 체력 · 멘탈 · 의욕(급한 일 선, hand.ts urgentNeeds) · 여론 · 잔고.
 * 관계(경계 · 틈)처럼 숨김 지표에서 나온 급한 일은 여기 안 넣음(손패 카드 이유 글로만).
 */
export function todayRisks(st: GameState, R: Rules): RiskLine[] {
  const v = V(R);
  const cand: { kind: RiskKind; members: string[]; sev: number }[] = [];
  for (const n of urgentNeeds(st, R)) {
    const k = n.tpl.metric as RiskKind;
    if (!['stamina', 'mental', 'motivation', 'opinion'].includes(k)) continue;
    const had = cand.find((c) => c.kind === k);
    if (had) { if (had.members.length < 2) had.members.push(...n.members); continue; }
    cand.push({ kind: k, members: [...n.members], sev: 1 + n.severity });
  }
  if (st.company.balance < v.lowBalance) cand.push({ kind: 'balance', members: [], sev: 1 });
  return cand.sort((a, b) => b.sev - a.sev).slice(0, v.risks).map((c) => ({
    kind: c.kind, members: c.members,
    text: fill(pick(TODAY_TEXT.risk[c.kind], `${st.day}:risk:${c.kind}`), { 이름: c.members.map((id) => nameOf(st, id)).join(' · ') }),
  }));
}

/** 방식의 숨은 영향(관계 · 양심) 한 줄 — 숫자 없음. 없으면 null. */
export const approachNote = (task: string, approach: string): string | null => TODAY_TEXT.appr[`${task}.${approach}`] ?? null;

// ── 진행 중(P0-4) ──────────────────────────────────────
/** 강한 연출: 평가일 · 데뷔 무대(쇼케이스) · 급한 일 카드 · 열린 급한 사건 · 처음 하는 업무(첫 업무 · 첫 방송 · 첫 현장 — 한 번만). 시계 속도는 그대로. */
export function runStrong(st: GameState, order: Pick<TaskOrder, 'task' | 'slot' | 'card'>, R: Rules): boolean {
  if (st.checkpoint.day === st.day && !st.checkpoint.done) return true;
  if (order.slot && st.hand?.played[order.slot]?.kind === 'urgent') return true;
  if (st.incidents.some((i) => i.status === 'open' && i.blocking)) return true;
  const isTask = (id: string) => /^d\d+:[a-z_]+\./.test(id);
  const done = (t: string) => st.log.some((l) => l.eventId.includes(`:${t}.`));
  if (!st.log.some((l) => isTask(l.eventId))) return true; // 첫 업무
  const first = V(R).strongFirst.includes(order.task) || slotStageChance(st, order.task, R) !== null;
  return first && !done(order.task);
}

export interface TimelineItem { slot: SlotId; name: string; state: 'done' | 'now' | 'next'; grade: Grade | null }
export interface RunView {
  slot: SlotId | null;
  task: string;
  name: string;
  area: string;
  approach: string;
  members: string[];
  routine: boolean;
  strong: boolean;
  /** 진행 0~1 */
  progress: number;
  line: string;
  timeline: TimelineItem[];
}
/** 지금 칸 보기. 관찰 줄은 진행 단계(3단)마다 바뀜(해시, 난수 아님). */
export function runView(st: GameState, R: Rules): RunView | null {
  const r = st.running;
  if (st.phase !== 'running' || !r) return null;
  const o = r.order;
  const def = taskDef(o.task);
  const progress = Math.max(0, Math.min(1, (st.minute - r.startedAt) / Math.max(1, r.endsAt - r.startedAt)));
  const step = Math.min(2, Math.floor(progress * 3));
  const routine = !!def?.nocheck;
  const strong = runStrong(st, o, R);
  const vars = { 이름: o.members.map((id) => nameOf(st, id)).join(' · '), 업무: def?.name ?? o.task };
  const salt = `${st.day}:${o.uid}:${step}`;
  const T = TODAY_TEXT.run;
  const pool = strong && step === 0 ? T.strong
    : routine ? T.routine[o.task.startsWith('rest') ? 'rest' : 'practice']
    : T.obs[def?.area ?? ''] ?? T.obs._default;
  const today = st.results.filter((c) => c.day === st.day && c.slot);
  const timeline: TimelineItem[] = (['am', 'pm'] as SlotId[]).map((slot) => {
    const c = today.find((x) => x.slot === slot);
    if (c) return { slot, name: c.title.replace(/^[^·]+· /, ''), state: 'done', grade: c.roll?.grade ?? null };
    if (o.slot === slot) return { slot, name: def?.name ?? o.task, state: 'now', grade: null };
    const q = st.queue.find((x) => x.slot === slot);
    return { slot, name: q ? taskDef(q.task)?.name ?? q.task : '—', state: 'next', grade: null };
  });
  return {
    slot: o.slot ?? null, task: o.task, name: def?.name ?? o.task, area: def?.area ?? '', approach: def?.approaches.find((a) => a.id === o.approach)?.label ?? '',
    members: [...o.members], routine, strong, progress, line: fill(pick(pool, salt), vars), timeline,
  };
}

// ── 결과 변화 고르기 · 실력 누적 ────────────────────────
/** 변화 칩을 중요한 순서로: 멤버 실력 → 멤버 상태 → 그룹 · 회사 → 매니저. 위 n개와 나머지. */
export function rankChanges(st: GameState, changes: Change[], n: number): { top: Change[]; rest: Change[] } {
  const skillWords = Object.values(SKILL_LABEL) as string[];
  const stateWords = Object.values(STATE_LABEL) as string[];
  const memberPart = (c: Change) => { const m = st.members.find((x) => c.label.startsWith(x.name + ' ')); return m ? c.label.slice(m.name.length + 1) : null; };
  const rank = (c: Change) => {
    const p = memberPart(c);
    if (p && skillWords.includes(p)) return 0;
    if (p && stateWords.includes(p)) return 1;
    if (/^(.+ 경험|.+ 단계)$/.test(c.label)) return /단계$/.test(c.label) ? 1.5 : 3;
    return 2;
  };
  const scale = (c: Change) => (c.unit === '원' ? Math.abs(c.by) / 100000 : Math.abs(c.by));
  const sorted = changes.map((c, i) => ({ c, i })).sort((a, b) => rank(a.c) - rank(b.c) || scale(b.c) - scale(a.c) || a.i - b.i).map((x) => x.c);
  return { top: sorted.slice(0, n), rest: sorted.slice(n) };
}

/** 실력 누적을 보는 날 수(rules hand.view.gainDays). */
export const gainDays = (R: Rules) => V(R).gainDays;

/** 같은 변화 이름(「이름 보컬」)이 최근 gainDays일 동안 결과 카드에 쌓인 합. 소수 성장이 반올림으로 사라지지 않게(보이는 실력만). */
export function recentGain(st: GameState, label: string, R: Rules): number {
  const from = st.day - V(R).gainDays + 1;
  const sum = st.results.filter((c) => c.day >= from).reduce((a, c) => a + c.changes.filter((x) => x.label === label).reduce((b, x) => b + x.by, 0), 0);
  return Math.round(sum * R.studio.pointScale) / R.studio.pointScale;
}

/** 멤버 실력 7축과 최근 누적(멤버 상세 · 결과 카드). */
export function memberSkills(st: GameState, id: string, R: Rules): { skill: SkillId; label: string; v: number; gain: number }[] {
  const m = st.members.find((x) => x.id === id);
  if (!m) return [];
  return SKILLS.map((k) => ({ skill: k, label: SKILL_LABEL[k], v: m.skills[k], gain: recentGain(st, `${m.name} ${SKILL_LABEL[k]}`, R) }));
}

// ── 밤 요약 · 내일 목표 ─────────────────────────────────
export interface NightRow { id: string; slot: SlotId | null; title: string; grade: Grade | null; top: Change[]; more: number }
export type GoalKind = 'rest' | 'checkpoint' | 'urgent' | 'grow';
export interface NightView { rows: NightRow[]; note: string | null; goal: { kind: GoalKind; text: string } }

const slotCards = (st: GameState): ResultCard[] => st.results.filter((c) => c.day === st.day && c.slot).sort((a, b) => (a.slot === 'am' ? -1 : 1) - (b.slot === 'am' ? -1 : 1));

export function nightView(st: GameState, R: Rules): NightView {
  const n = Math.max(1, V(R).topChanges - 1); // 밤은 칸마다 2개
  const cards = slotCards(st);
  const rows: NightRow[] = cards.map((c) => {
    const { top, rest } = rankChanges(st, c.changes, n);
    return { id: c.id, slot: c.slot ?? null, title: c.title.replace(/^[^·]+· /, ''), grade: c.roll?.grade ?? null, top, more: rest.length };
  });
  // 반응 · 위험 · 기회 한 줄: 대실패 → 위험, 관계 한줄평이 바뀌었으면 그 줄(이미 있는 글), 대성공 → 기회
  let note: string | null = null;
  const who = (c: ResultCard) => st.members.filter((m) => c.title.includes(m.name)).map((m) => m.name).join(' · ');
  const botch = cards.find((c) => c.roll?.grade === 'botch');
  const rel = cards.find((c) => c.relationNotes.length);
  const great = cards.find((c) => c.roll?.grade === 'great');
  if (botch) note = fill(pick(TODAY_TEXT.night.note.botch, `${st.day}:botch`), { 이름: who(botch), 업무: botch.title.replace(/^[^·]+· /, '').split(' — ')[0]! });
  else if (rel) note = rel.relationNotes[0]!;
  else if (great) note = fill(pick(TODAY_TEXT.night.note.great, `${st.day}:great`), { 이름: who(great), 업무: great.title.replace(/^[^·]+· /, '').split(' — ')[0]! });
  return { rows, note, goal: tomorrowGoal(st, R) };
}

/** 내일 한 가지 목표: 지친 멤버 쉬게 → 평가 임박 → 급한 일 → 가장 약한 본업 키우기(보이는 실력). */
export function tomorrowGoal(st: GameState, R: Rules): { kind: GoalKind; text: string } {
  const G = TODAY_TEXT.night.goal;
  const say = (kind: GoalKind, vars: Record<string, string>) => ({ kind, text: fill(pick(G[kind], `${st.day}:goal:${kind}`), vars) });
  const tired = st.members.find((m) => band3(m.state.stamina, R.bandEdges) === '낮음');
  if (tired) return say('rest', { 이름: tired.name });
  const cp = st.checkpoint, left = cp.day - st.day;
  if (!cp.done && left <= V(R).goalSoonDays) return say('checkpoint', { 평가: cp.name, 남은: String(left) });
  const urgent = st.hand?.cards.find((c) => c.kind === 'urgent');
  if (urgent) return say('urgent', { 업무: taskDef(urgent.task)?.name ?? urgent.task });
  let best: { name: string; k: SkillId; v: number } | null = null;
  for (const m of st.members) for (const k of CORE_SKILLS) if (!best || m.skills[k] < best.v) best = { name: m.name, k, v: m.skills[k] };
  return say('grow', { 이름: best?.name ?? '', 축: best ? SKILL_LABEL[best.k] : '' });
}

/** 아침 「어제」 한 줄: 칸마다 업무 · 결과 등급(옛 「어제 업무 n건」 대신). 칸 결과가 없으면 null. endDay 전에 부름. */
export function yesterdayLine(st: GameState): string | null {
  const cards = slotCards(st);
  if (!cards.length) return null;
  const parts = cards.map((c) => `${SLOT_NAME[c.slot!]} ${c.title.replace(/^[^·]+· /, '').split(' — ')[0]}${c.roll ? ` ${GRADE_NAME[c.roll.grade]}` : ''}`);
  return fill(TODAY_TEXT.brief.yesterday, { 결과: parts.join(' · ') });
}

