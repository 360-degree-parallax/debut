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
import { companyAnswers, playWeek, type YearRun } from './year-sim';
import { startRun } from '../src/core/day';
import { tutIntroMark, tutMarkNamed, tutSetMarker } from '../src/core/tutscene';
import { beginTutorialB } from '../src/core/tutorial-b';
import { startNaming, nameCompany, nameGroup } from '../src/core/naming';
import { firstWeekend, placeJoint } from '../src/core/first-week08';
import { draft, firstJoint, launch } from '../src/core/studio';
import { answerCheckIn, pendingCheckIn } from '../src/core/studio';
import { finishPersonalDay, personalDay, studies } from '../src/core/week-plan';
import {
  EditPlanner, FLAGS, makeTracker, newEdit, newSocial, socialMorning, socialNight,
  type EditLog, type FirstGrade, type MoneyLog, type Snap, type SocialLog,
} from './grade-sim-extra';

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
  // ── 측정 추가(체크포인트 28·83·180·360·540·720·1080·1440·1800 중 닿은 것만) ──
  snaps: Snap[]; // 날마다 balance · popularity · fandom · opinion · tier · mgr(매니저 기술 15) · rel(멤버별 chemi/rapport/guard) · grades(멤버×실력 등급 글자)
  money: MoneyLog; // balanceAt{체크포인트:잔고} · minBalance · minDay · recoverDay(최저 뒤 처음 흑자 잔고가 된 날) · loans · cancelFees
  firstGrade: Record<string, FirstGrade>; // 멤버별 SS/SSS를 처음 넘은 날(ss·sss = 어느 능력이든, sigSS·sigSSS = 포텐 lean 능력)
  gates: Record<string, number | null>; // 인지도 문(low·mid·high·top)이 처음 열린 날
  tierUps: { day: number; to: string }[]; // 회사 승급 날(승급 제안을 받아들인 날)
  contracts: { years: number; list: { member: string; kind: string; from: number; until: number }[]; exits: { member: string; day: number; result: string | null }[]; ended: number }; // 엔진에는 2기 · 재계약 제안 사건이 없음 → 멤버 계약 조건(life.contracts)과 탈퇴 기록만
  social: SocialLog | null; // SIM_SOCIAL=1일 때만
  edit: EditLog | null; // SIM_EDIT=1일 때만: weeks(변경을 굴린 주) · edits · cancels · energy · motivation(멤버 의욕 합 감소) · won · clientLoss · failed
  tutb: boolean; // SIM_TUTB=1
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
  if (FLAGS.tutb && st.day < 7) return firstWeekend(st); // 튜토리얼 B: 첫 주 토 · 일(주말 학습)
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
  const week = st.day % 7 === 0 && rng.next() < 0.8 ? st.members.flatMap((m) => [{ kind: 'mgr' as const, member: m.id, axis: 'rapport' as const, by: cfg.rapport }, ...(cfg.guard ? [{ kind: 'mgr' as const, member: m.id, axis: 'guard' as const, by: cfg.guard }] : [])]) : [];
  if (deltas.length || week.length) applyEvent(st, { id: 'sim-plan:' + day0, day: st.day, minute: 0, kind: 'week_plan', deltas: [...deltas, ...week], contacts: [], memories: [], log: '' } as never, R);
}

/** 튜토리얼 B 주말(첫 주 토 · 일, 데뷔 준비 주간 토 · 일): 멤버 연습 없이 매니저 학습 반나절 둘씩. 5개 학습을 돌아가며. 돌려주는 값 = 처리함. */
function weekend(st: GameState, n: number): boolean {
  const pick = (i: number) => studies[(n * 2 + i) % studies.length]!.label;
  if (firstWeekend(st)) { st.firstWeek08!.personal = [pick(0), pick(1), pick(0), pick(1)]; return true; } // endDay가 반나절마다 경험을 줌
  if (personalDay(st)) {
    const w = draft(st, R), d = st.day % 7;
    w.personal = { ...w.personal, [d + '-am']: pick(0), [d + '-pm']: pick(1) };
    st.studio = w;
    return finishPersonalDay(st, R, st.day);
  }
  return false;
}
/** 튜토리얼 B DAY 1 · 2: 시간표(draft/launch)로 첫 합동 연습. 둘째 날은 오전만, 첫날은 오전 · 오후. 못 잡으면 false(손패로). */
function studioJoint(st: GameState, errors: string[]): boolean {
  const j = firstJoint(st, R);
  if (!j) return false;
  let w = placeJoint(st, draft(st, R), j.job, 'am');
  if (st.day === 0) w = placeJoint(st, w, { ...j.job, approach: 'free' }, 'pm');
  if (!launch(st, w, R, true)) { errors.push(`합동 연습 시작 실패 day${st.day}`); return false; }
  startRun(st);
  return true;
}

export function simulateGrade(style: SimStyle, seed: number, maxDay = 140, until = 0): GradeRun {
  const st: GameState = newOpeningGame(seed, R, F, 'fixed4');
  const policy = new Rng((seed * 2654435761) ^ 0x3c3c);
  const sty: Style = style === 'neglect' ? 'field' : style;
  const errors: string[] = [];
  if (FLAGS.tutb) startNaming(st, R); // 실제 새 판(newStoryGame)과 같게 이름 칸은 비워 둠
  finishPrologue(st, '시험', 'f', 'nerve', R, F);
  if (FLAGS.tutb) { nameCompany(st, '일신기획', R); tutSetMarker(st); tutIntroMark(st, ['d1.pro-a', 'd1.pro-b']); tutMarkNamed(st); beginTutorialB(st, F); } // 튜토리얼 B: 첫 주 시간표 · 월요일 시작 달력 · 짧은 소개
  introNext(st); introDone(st, false);
  const snap = () => Object.fromEntries(st.members.map((m) => [m.id, SKILLS.map((k) => m.skills[k])]));
  const start = snap();
  const track = makeTracker(st);
  const social = FLAGS.social ? newSocial() : null;
  const socialRng = new Rng(seed * 31337 + 1);
  const edit = FLAGS.edit && style !== 'neglect' ? new EditPlanner(new Rng(seed * 104729 + 5), newEdit()) : null;
  const tutRng = new Rng(seed * 6007 + 3);
  let weekendN = 0;
  const nightEnd = () => { if (social) socialNight(st); endDay(st, R, F); };
  const morningHooks = () => {
    if (social) socialMorning(st, style, socialRng, social, errors);
    if (edit) edit.morning(st);
  };
  const run: GradeRun = { seed, style, start, firstWeekUps: [], tags: [0, 0, 0], checks: [], firstWin: null, ranks: [], leftYear: 0, exitOpened: 0, gains: new Array(61).fill(0), year: null, awards: [], debutDay: null, left: 0, end: {}, errors,
    snaps: track.snaps, money: null as unknown as MoneyLog, firstGrade: track.first, gates: {}, tierUps: [], contracts: { years: R.contractYears, list: [], exits: [], ended: 0 }, social, edit: edit?.log ?? (FLAGS.edit ? newEdit() : null), tutb: FLAGS.tutb };
  let prev = snap();
  const planRng = new Rng(seed * 7919 + 17);
  const finishRun = () => { // 하루 칸이 돌아가는 동안: 급한 일 답 · 첫 합동 연습 확인 질문
    if (FLAGS.tutb) { const pc = pendingCheckIn(st); if (pc) answerCheckIn(st, R, tutRng.next() < 0.5); }
  };
  track.tick();
  while (st.opening?.stage === 'play' && st.day < maxDay) {
    if (openWeekReport(st)) closeWeekReport(st);
    if (openReport(st)) closeNotebook(st, R);
    handleExit(st, run);
    answer(st, policy, errors, true);
    if (restDay(st)) { if (FLAGS.tutb && weekend(st, weekendN++)) { /* 학습 반나절 */ } if (social) socialMorning(st, style, socialRng, social, errors); st.phase = 'night'; nightEnd(); track.tick(); continue; }
    const planBefore = snap(), planDay0 = st.day;
    ensureHand(st, R);
    morningHooks();
    const used = new Set<string>();
    const joint = FLAGS.tutb && st.day < 2 && studioJoint(st, errors);
    if (!joint) {
      for (const slot of ['am', 'pm'] as const) { if (style === 'neglect') placeFixed(st, slot, { type: 'practice' }); else pickSlot(st, style, slot, used, policy); }
      edit?.cancelBooked(st);
      startHandDay(st, R);
    }
    for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) {
      for (const r of finishAll(st, R)) if (st.day < 28 && PRACTICE.has(r.order.task)) for (const d of r.event.deltas) if (d.kind === 'skill' && d.by > 0) { const v = points(d.by, R); run.tags[growthTag(v).index]!++; run.gains[Math.min(60, Math.max(0, v))]!++; }
      slotTakenByIncident(st, R); answer(st, policy, errors, sty !== 'field'); finishRun();
    }
    if (st.phase !== 'night') st.phase = 'night';
    if (FLAGS.tutb && st.day === 0 && !st.naming?.group) nameGroup(st, '온새미', R); // 첫 합동 연습 결과 뒤 작명
    const day = st.day;
    const now = snap();
    if (day < 7) for (const id of Object.keys(now)) SKILLS.forEach((k, i) => { const a = prev[id]![i]!, b = now[id]![i]!; if (b > a) run.firstWeekUps.push({ day, id, skill: k, from: a, to: b }); });
    prev = now;
    nightEnd();
    planBonus(st, planRng, planBefore, planDay0);
    track.tick();
  }
  const stub = { money: { loans: 0, invest: 0, cuts: 0, tierUps: [] as string[], firstBlackDay: null, atDebut: null } } as unknown as YearRun;
  // 하루 손패 하나(year-sim playHandDay와 같은 순서 · 난수 사용, 소셜 · 계획 변경 훅만 더함)
  const playDay = () => {
    ensureHand(st, R);
    morningHooks();
    const used = new Set<string>();
    for (const slot of SLOTS) {
      if (st.hand!.slots[slot]) continue; // 활동기 고정 일정
      pickSlot(st, sty, slot, used, policy);
      if (!st.hand!.slots[slot]) placeFixed(st, slot, { type: 'practice' });
    }
    edit?.cancelBooked(st);
    startHandDay(st, R);
    for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answer(st, policy, errors, sty !== 'field'); }
    answer(st, policy, errors, true);
    if (st.phase !== 'night') st.phase = 'night';
    nightEnd();
  };
  if (until) {
    for (let g = 0; g < until * 2 && st.day < until; g++) {
      const day0 = st.day;
      if (openWeekReport(st)) closeWeekReport(st);
      if (openReport(st)) closeNotebook(st, R);
      handleExit(st, run);
      companyAnswers(st, sty, stub);
      answer(st, policy, errors, true);
      if (st.mode === 'offseason' && st.opening?.stage !== 'play') {
        playWeek(st, sty, () => {});
        if (st.day === day0) { st.week = null; st.phase = 'night'; nightEnd(); }
      } else if (style === 'neglect') {
        if (st.week) st.week = null;
        ensureHand(st, R);
        if (social) socialMorning(st, style, socialRng, social, errors);
        for (const slot of SLOTS) if (!st.hand!.slots[slot]) placeFixed(st, slot, { type: 'practice' });
        startHandDay(st, R);
        for (let k = 0; k < 30 && (st.phase as string) === 'running'; k++) { finishAll(st, R); slotTakenByIncident(st, R); answer(st, policy, errors, false); }
        answer(st, policy, errors, true);
        if (st.phase !== 'night') st.phase = 'night';
        nightEnd();
      } else if (restDay(st)) { if (st.week) st.week = null; if (FLAGS.tutb) weekend(st, weekendN++); if (social) socialMorning(st, style, socialRng, social, errors); st.phase = 'night'; nightEnd();
      } else { if (st.week) st.week = null; const b = snap(), d0 = st.day; playDay(); planBonus(st, planRng, b, d0); }
      noteRanks(st, run);
      if (run.firstWin === null) { const w = run.ranks.find((r) => r.win); if (w) run.firstWin = w.day; }
      track.tick();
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
  run.money = track.money(edit?.log.cancelFees ?? 0);
  run.gates = track.gates();
  run.tierUps = stub.money.tierUps.map((x) => { const [d, ...t] = x.split(':'); return { day: Number(d), to: t.join(':') }; });
  run.contracts = {
    years: R.contractYears,
    list: (st.life?.contracts ?? []).map((c) => ({ member: c.member, kind: c.kind, from: c.from, until: c.until })),
    exits: (st.life?.exits ?? []).map((e) => ({ member: e.member, day: e.day, result: e.result })),
    ended: (st.life?.contracts ?? []).filter((c) => c.until <= st.day).length,
  };
  return run;
}
