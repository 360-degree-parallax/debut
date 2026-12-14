// 등급 개편 시뮬(시험 전용): 고정 4인 새 저장 → 손패 하루 → 데뷔 평가까지. 첫 주 등급 변화 · 성장 태그 · 평가 · 탈퇴 · 데뷔를 셈.
// 엔진 난수와 플레이어 흉내 난수는 따로(debut-sim과 같음). 쓰는 법: GRADE_SIM=시드 수 npx vitest run tests/grade-sim.print.test.ts --silent=false
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll } from '../src/core/day';
import { ensureHand, slotTakenByIncident, startHandDay } from '../src/core/hand';
import { SKILLS, type GameState } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { closeWeekReport, finishPrologue, newOpeningGame, openWeekReport } from '../src/core/opening';
import { introDone, introNext } from '../src/core/fixed4';
import { Rng } from '../src/core/rng';
import { growthTag } from '../src/ui/practice-result';
import { points } from '../src/core/points';
import { answer, pickSlot, type Style } from './debut-sim';
import { companyAnswers, playHandDay, playWeek, type YearRun } from './year-sim';

const PRACTICE = new Set(['practice_group', 'train_team4', 'train_joint', 'train_solo', 'train_variety', 'train_drill']);
export interface GradeRun {
  seed: number; style: Style; start: Record<string, number[]>; // 멤버 → 실력 7개(내부 단위) 시작
  firstWeekUps: { day: number; id: string; skill: string; from: number; to: number }[]; // 점수(표시)가 낡은 등급 경계를 넘은 날(내부 날 0~6)
  tags: [number, number, number]; // 28일까지 연습 결과 능력치 줄의 정체 · 성장 · 급성장 수
  checks: { day: number; pass: boolean; avg: number; target: number }[];
  gains: number[]; // 28일 안 연습 성장(표시 점수) 도수: 0~60(60 이상은 60)
  year: Record<string, number[]> | null; // until 날의 실력 7개(내부 단위)
  debutDay: number | null; left: number; end: Record<string, number[]>; errors: string[];
}

export function simulateGrade(style: Style, seed: number, maxDay = 140, until = 0): GradeRun {
  const st: GameState = newOpeningGame(seed, R, F, 'fixed4');
  const policy = new Rng((seed * 2654435761) ^ 0x3c3c);
  const errors: string[] = [];
  finishPrologue(st, '시험', 'f', 'nerve', R, F);
  introNext(st); introDone(st, false);
  const snap = () => Object.fromEntries(st.members.map((m) => [m.id, SKILLS.map((k) => m.skills[k])]));
  const start = snap();
  const run: GradeRun = { seed, style, start, firstWeekUps: [], tags: [0, 0, 0], checks: [], gains: new Array(61).fill(0), year: null, debutDay: null, left: 0, end: {}, errors };
  let prev = snap();
  while (st.opening?.stage === 'play' && st.day < maxDay) {
    if (openWeekReport(st)) closeWeekReport(st);
    if (openReport(st)) closeNotebook(st, R);
    answer(st, policy, errors, true);
    ensureHand(st, R);
    const used = new Set<string>();
    for (const slot of ['am', 'pm'] as const) pickSlot(st, style, slot, used, policy);
    startHandDay(st, R);
    for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) {
      for (const r of finishAll(st, R)) if (st.day < 28 && PRACTICE.has(r.order.task)) for (const d of r.event.deltas) if (d.kind === 'skill' && d.by > 0) { const v = points(d.by, R); run.tags[growthTag(v).index]!++; run.gains[Math.min(60, Math.max(0, v))]!++; }
      slotTakenByIncident(st, R); answer(st, policy, errors, style !== 'field');
    }
    if (st.phase !== 'night') st.phase = 'night';
    const day = st.day;
    const now = snap();
    if (day < 7) for (const id of Object.keys(now)) SKILLS.forEach((k, i) => { const a = prev[id]![i]!, b = now[id]![i]!; if (b > a) run.firstWeekUps.push({ day, id, skill: k, from: a, to: b }); });
    prev = now;
    endDay(st, R, F);
  }
  if (until) {
    const stub = { money: { loans: 0, invest: 0, cuts: 0, tierUps: [] as string[], firstBlackDay: null, atDebut: null } } as unknown as YearRun;
    for (let g = 0; g < until * 2 && st.day < until; g++) {
      const day0 = st.day;
      if (openWeekReport(st)) closeWeekReport(st);
      if (openReport(st)) closeNotebook(st, R);
      companyAnswers(st, style, stub);
      answer(st, policy, errors, true);
      if (st.mode === 'offseason' && st.opening?.stage !== 'play') {
        playWeek(st, style, () => {});
        if (st.day === day0) { st.week = null; st.phase = 'night'; endDay(st, R, F); }
      } else { if (st.week) st.week = null; playHandDay(st, style, policy, errors); }
    }
    run.year = snap();
  }
  run.checks = (st.opening?.evals ?? []).map((e) => ({ day: e.day, pass: e.pass, avg: e.avg, target: e.target }));
  run.debutDay = st.company.debutDay ?? null;
  run.left = st.life?.left.length ?? 0;
  run.end = snap();
  return run;
}
