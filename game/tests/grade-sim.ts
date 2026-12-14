// 등급 개편 시뮬(시험 전용): 고정 4인 새 저장 → 손패 하루 → 데뷔 평가까지. 첫 주 등급 변화 · 성장 태그 · 평가 · 탈퇴 · 데뷔를 셈.
// 엔진 난수와 플레이어 흉내 난수는 따로(debut-sim과 같음). 쓰는 법: GRADE_SIM=시드 수 npx vitest run tests/grade-sim.print.test.ts --silent=false
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll } from '../src/core/day';
import { ensureHand, placeFixed, slotTakenByIncident, startHandDay, SLOTS } from '../src/core/hand';
import { SKILLS, type GameState } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { closeWeekReport, finishPrologue, newOpeningGame, openWeekReport } from '../src/core/opening';
import { introDone, introNext } from '../src/core/fixed4';
import { Rng } from '../src/core/rng';
import { applyEvent } from '../src/core/events';
import { closeExit, exitMoney, exitTalk } from '../src/core/exit';
import { growthTag } from '../src/ui/practice-result';
import { points } from '../src/core/points';
import { answer, pickSlot, type Style } from './debut-sim';
import { companyAnswers, playHandDay, playWeek, type YearRun } from './year-sim';

const PRACTICE = new Set(['practice_group', 'train_team4', 'train_joint', 'train_solo', 'train_variety', 'train_drill']);
export type SimStyle = Style | 'neglect'; // neglect = 연습만 · 쉬는 날 · 돌봄 · 급한 일 카드 없음
export interface GradeRun {
  seed: number; style: SimStyle; firstWin: number | null; ranks: { day: number; cycle: number; week: number; rank: number; win: boolean }[]; leftYear: number; exitOpened: number; start: Record<string, number[]>; // 멤버 → 실력 7개(내부 단위) 시작
  firstWeekUps: { day: number; id: string; skill: string; from: number; to: number }[]; // 점수(표시)가 낡은 등급 경계를 넘은 날(내부 날 0~6)
  tags: [number, number, number]; // 28일까지 연습 결과 능력치 줄의 정체 · 성장 · 급성장 수
  checks: { day: number; pass: boolean; avg: number; target: number; stage?: { value: number; target: number } }[];
  gains: number[]; // 28일 안 연습 성장(표시 점수) 도수: 0~60(60 이상은 60)
  year: Record<string, number[]> | null; // until 날의 실력 7개(내부 단위)
  awards: { day: number; award: string; prizes: string[] }[]; // 연말 시상식 결과(상 종류 포함)
  debutDay: number | null; left: number; end: Record<string, number[]>; errors: string[];
}

/** 「할 얘기 있어요」가 열리면 보통 사람처럼: 휴식으로 대화 → 안 되면 돈(휴식 조건) → 모자라면 보냄. 열린 횟수를 셈. */
function handleExit(st: GameState, run: GradeRun): void {
  const ex = st.life?.exit;
  if (!ex) return;
  if (ex.step === 'talk' && !(ex as { _seen?: boolean })._seen) { run.exitOpened++; (ex as { _seen?: boolean })._seen = true; }
  if (ex.step === 'talk') exitTalk(st, 'rest', R);
  if (st.life?.exit?.step === 'money') { if (exitMoney(st, 'rest', R)) exitMoney(st, 'let', R); }
  if (st.life?.exit?.step === 'done') closeExit(st);
}

/** 음악방송 주간 순위를 날마다 모음(활동 상태는 활동마다 순위 기록을 비우므로). 활동 번호 · 주가 같으면 한 번만. */
function noteRanks(st: GameState, run: GradeRun): void {
  for (const r of st.activity?.ranks ?? []) if (!run.ranks.some((x) => x.cycle === r.cycle && x.week === r.week)) run.ranks.push({ day: r.day, cycle: r.cycle, week: r.week, rank: r.rank, win: r.win });
}

// 실제 게임(고정 4인 대본)처럼 데뷔 준비 주간 주말은 멤버 일정 없이 넘김(매니저 개인 일정). NO_WEEKEND_REST=1이면 옛 방식.
const SIM_ENV = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const restDay = (st: GameState) => {
  if (SIM_ENV.NO_WEEKEND_REST || st.day < 7) return false;
  st.firstWeek08 ??= { personal: [] }; // 데뷔 준비 주간 표시(평일 성장 보전 배율이 붙음)
  return st.company.debutDay == null && st.mode === 'active' && st.day % 7 >= 5;
};
// 주간 계획 보상 근사(SIM_PLAN=1): 계획대로 한 날(85%) 그날 늘어난 능력 × weekPlan.growth 추가,
// 주가 넘어갈 때(80%) 모든 멤버 신뢰도 + weekPlan.rapport. 현장 일 성장에도 붙어 실제보다 조금 후함.
const PLAN = !!SIM_ENV.SIM_PLAN;
function planBonus(st: GameState, rng: Rng, before: Record<string, number[]>, day0: number): void {
  if (!PLAN || st.day === day0) return;
  const cfg = R.weekPlan, deltas: { kind: 'skill'; member: string; skill: (typeof SKILLS)[number]; by: number }[] = [];
  if (rng.next() < 0.85) for (const m of st.members) SKILLS.forEach((k, i) => { const d = m.skills[k] - (before[m.id]?.[i] ?? m.skills[k]); if (d > 0) deltas.push({ kind: 'skill', member: m.id, skill: k, by: d * cfg.growth }); });
  const week = st.day % 7 === 0 && rng.next() < 0.8 ? st.members.map((m) => ({ kind: 'mgr' as const, member: m.id, axis: 'rapport' as const, by: cfg.rapport })) : [];
  if (deltas.length || week.length) applyEvent(st, { id: 'sim-plan:' + day0, day: st.day, minute: 0, kind: 'week_plan', deltas: [...deltas, ...week], contacts: [], memories: [], log: '' } as never, R);
}
export function simulateGrade(style: SimStyle, seed: number, maxDay = 140, until = 0): GradeRun {
  const st: GameState = newOpeningGame(seed, R, F, 'fixed4');
  const policy = new Rng((seed * 2654435761) ^ 0x3c3c);
  const sty: Style = style === 'neglect' ? 'field' : style;
  const errors: string[] = [];
  finishPrologue(st, '시험', 'f', 'nerve', R, F);
  introNext(st); introDone(st, false);
  const snap = () => Object.fromEntries(st.members.map((m) => [m.id, SKILLS.map((k) => m.skills[k])]));
  const start = snap();
  const run: GradeRun = { seed, style, start, firstWeekUps: [], tags: [0, 0, 0], checks: [], firstWin: null, ranks: [], leftYear: 0, exitOpened: 0, gains: new Array(61).fill(0), year: null, awards: [], debutDay: null, left: 0, end: {}, errors };
  let prev = snap();
  const planRng = new Rng(seed * 7919 + 17);
  while (st.opening?.stage === 'play' && st.day < maxDay) {
    if (openWeekReport(st)) closeWeekReport(st);
    if (openReport(st)) closeNotebook(st, R);
    handleExit(st, run);
    answer(st, policy, errors, true);
    if (restDay(st)) { st.phase = 'night'; endDay(st, R, F); continue; }
    const planBefore = snap(), planDay0 = st.day;
    ensureHand(st, R);
    const used = new Set<string>();
    for (const slot of ['am', 'pm'] as const) { if (style === 'neglect') placeFixed(st, slot, { type: 'practice' }); else pickSlot(st, style, slot, used, policy); }
    startHandDay(st, R);
    for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) {
      for (const r of finishAll(st, R)) if (st.day < 28 && PRACTICE.has(r.order.task)) for (const d of r.event.deltas) if (d.kind === 'skill' && d.by > 0) { const v = points(d.by, R); run.tags[growthTag(v).index]!++; run.gains[Math.min(60, Math.max(0, v))]!++; }
      slotTakenByIncident(st, R); answer(st, policy, errors, sty !== 'field');
    }
    if (st.phase !== 'night') st.phase = 'night';
    const day = st.day;
    const now = snap();
    if (day < 7) for (const id of Object.keys(now)) SKILLS.forEach((k, i) => { const a = prev[id]![i]!, b = now[id]![i]!; if (b > a) run.firstWeekUps.push({ day, id, skill: k, from: a, to: b }); });
    prev = now;
    endDay(st, R, F);
    planBonus(st, planRng, planBefore, planDay0);
  }
  if (until) {
    const stub = { money: { loans: 0, invest: 0, cuts: 0, tierUps: [] as string[], firstBlackDay: null, atDebut: null } } as unknown as YearRun;
    for (let g = 0; g < until * 2 && st.day < until; g++) {
      const day0 = st.day;
      if (openWeekReport(st)) closeWeekReport(st);
      if (openReport(st)) closeNotebook(st, R);
      handleExit(st, run);
      companyAnswers(st, sty, stub);
      answer(st, policy, errors, true);
      if (st.mode === 'offseason' && st.opening?.stage !== 'play') {
        playWeek(st, sty, () => {});
        if (st.day === day0) { st.week = null; st.phase = 'night'; endDay(st, R, F); }
      } else if (style === 'neglect') {
        if (st.week) st.week = null;
        ensureHand(st, R);
        for (const slot of SLOTS) if (!st.hand!.slots[slot]) placeFixed(st, slot, { type: 'practice' });
        startHandDay(st, R);
        for (let k = 0; k < 30 && (st.phase as string) === 'running'; k++) { finishAll(st, R); slotTakenByIncident(st, R); answer(st, policy, errors, false); }
        answer(st, policy, errors, true);
        if (st.phase !== 'night') st.phase = 'night';
        endDay(st, R, F);
      } else if (restDay(st)) { if (st.week) st.week = null; st.phase = 'night'; endDay(st, R, F);
      } else { if (st.week) st.week = null; const b = snap(), d0 = st.day; playHandDay(st, sty, policy, errors); planBonus(st, planRng, b, d0); }
      noteRanks(st, run);
      if (run.firstWin === null) { const w = run.ranks.find((r) => r.win); if (w) run.firstWin = w.day; }
    }
    run.year = snap();
    run.leftYear = st.life?.left.length ?? 0;
    noteRanks(st, run);
    if (run.firstWin === null) { const w = run.ranks.find((r) => r.win); if (w) run.firstWin = w.day; }
  }
  run.checks = (st.opening?.evals ?? []).map((e) => ({ day: e.day, pass: e.pass, avg: e.avg, target: e.target, ...(e.stage ? { stage: { value: e.stage.value, target: e.stage.target } } : {}) }));
  run.awards = (st.activity?.awards ?? []).map((x) => ({ day: x.day, award: x.award, prizes: [...(x.prizes ?? [])] }));
  run.debutDay = st.company.debutDay ?? null;
  run.left = st.life?.left.length ?? 0;
  run.end = snap();
  return run;
}
