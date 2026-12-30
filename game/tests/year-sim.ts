// 1년 · 회사 돈 시뮬(시험 전용): 창업 판 → 셀렉 → 데뷔 평가(tests/debut-sim.ts) → 데뷔 뒤 활동 순환을 until 날까지 자동 진행.
// 플레이 방식 셋은 debut-sim과 같음(연습 위주 · 섞기 · 현장 위주). 하루 모드 = 손패(pickSlot). 공백기도 같은 손패 하루(PR #237).
// 회사 제안: 승급은 받음 · 구조조정은 첫 안 · 투자는 받음 · 대출은 없음(DEC-128 뒤).
// 돈 · 팬 · 순위 · 시상 · 멤버 바닥 · 사건 · 돈 사건을 모아 docs/balance-report (지움 — git 기록)와 회사 돈 균형 시험(tests/money-balance.test.ts)에 씀.
import { openTeam } from './open-team-rules';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { recordTaskPerformance } from '../src/core/activity';
import { endDay, finishAll, runUrgent } from '../src/core/day';
import { ensureHand, placeFixed, slotTakenByIncident, startHandDay } from '../src/core/hand';
import { answerTier, chooseCut, cutOptions, financeOptions, takeFinance } from '../src/core/company';
import { fansOf } from '../src/core/activity';
import type { GameState } from '../src/core/model';
import { closeNotebook, openReport } from '../src/core/notebook';
import { closeWeekReport, openWeekReport } from '../src/core/opening';
import { Rng } from '../src/core/rng';
import { weekday } from '../src/core/calendar';
import { answer, pickSlot, simulateDebut, type Style } from './debut-sim';

export interface MonthRow { month: number; day: number; net: number; balance: number; income: Record<string, number>; spend: Record<string, number> }
export interface YearRun {
  seed: number; style: Style; debutDay: number | null; debutPass: boolean; lastDay: number;
  months: MonthRow[]; // 데뷔 뒤 회사 월말(company history)
  balanceByMonth: number[]; // 게임 달(28일)마다 마지막 잔고, 0달 = 0~27일
  firstPlusMonth: number | null; // 데뷔 뒤 몇 번째 달에 첫 회사 월 흑자(1 = 데뷔한 달)
  firstPlusDays: number | null; // 데뷔부터 첫 흑자 월말까지 날 수
  plusMonths: number; minusMonths: number; // 데뷔 뒤 회사 월 손익 + · − 달 수(until까지)
  minBalance: number; maxBalance: number; endBalance: number;
  negDays: number; // 데뷔 뒤 잔고 < 0인 밤 수
  cycles: { cycle: number; comeback: number; bestRank: number | null; nominee: boolean; win: boolean; core: number; light: number; revenue: number; production: number }[];
  firstWinDay: number | null; awards: { day: number; award: string; prize: string | null }[];
  fansAt: { day: number; core: number; light: number }[];
  low: { stamina: number; mental: number; under20: number; breakdowns: number };
  incidents: Record<string, number>; // 사건 id → 열린 횟수
  follow: Record<string, number>; // 결과 후속 기록(P0-3): 무게별 수 · card 대응 카드 · cardDone 한 카드
  money: { loans: number; invest: number; cuts: number; tierUps: string[]; firstBlackDay: number | null; atDebut: number | null };
  tier: string;
  errors: string[];
  /** 결산한 활동마다 발매일 · 판매(records는 8개까지만 남아 그때그때 적음). 판매 분포용(DEC-229) */
  albums?: { day: number; sales: number }[];
}

export function companyAnswers(st: GameState, style: Style, run: YearRun): void {
  const ops = st.ops;
  if (!ops) return;
  if (ops.offer?.kind === 'tier') { const to = ops.offer.to; if (answerTier(st, R, true)) run.money.tierUps.push(`${st.day}:${to}`); }
  if (ops.offer?.kind === 'restructure') { if (chooseCut(st, R, cutOptions(R)[0]!.id)) run.money.cuts++; }
  const fin = financeOptions(st, R);
  if (fin.some((f) => f.id === 'invest') && takeFinance(st, R, 'invest')) run.money.invest++;
}

export function playHandDay(st: GameState, style: Style, policy: Rng, errors: string[]): void {
  ensureHand(st, R);
  const used = new Set<string>();
  // 공개 모집 판은 debut-sim과 같이 오전과 오후만 편성한다. 저녁 자동 추가 금지.
  for (const slot of ['am','pm'] as const) {
    if (st.hand!.slots[slot]) continue; // 활동기 고정 일정
    pickSlot(st, style, slot, used, policy);
    if (!st.hand!.slots[slot]) placeFixed(st, slot, { type: 'practice' });
  }
  runUrgent(st, R, { onTask: (s, r) => recordTaskPerformance(s, R, r.order.task, r.roll.grade) });
  startHandDay(st, R);
  for (let g = 0; g < 30 && (st.phase as string) === 'running'; g++) { finishAll(st, R, { onTask: (s, r) => recordTaskPerformance(s, R, r.order.task, r.roll.grade) }); slotTakenByIncident(st, R); answer(st, policy, errors, style !== 'field'); }
  answer(st, policy, errors, true);
  if (st.phase !== 'night') st.phase = 'night';
  endDay(st, R, F);
}

/** 판 하나를 until 날까지. */
export const simulateYear = openTeam(runYear);
function runYear(style: Style, seed: number, until = 500): YearRun {
  const d = simulateDebut(style, seed, 140, true);
  const st = d.state!, policy = d.policy!;
  const run: YearRun = {
    seed, style, debutDay: null, debutPass: d.debutPass, lastDay: 0, months: [], balanceByMonth: [], firstPlusMonth: null, firstPlusDays: null,
    plusMonths: 0, minusMonths: 0, minBalance: Infinity, maxBalance: -Infinity, endBalance: 0, negDays: 0, cycles: [], firstWinDay: null, awards: [], fansAt: [],
    low: { stamina: 100, mental: 100, under20: 0, breakdowns: 0 }, incidents: {}, follow: {}, money: { loans: 0, invest: 0, cuts: 0, tierUps: [], firstBlackDay: null, atDebut: null }, tier: '',
    errors: [...d.errors],
  };
  const seen = new Set<string>();
  const sold = new Map<number, { day: number; sales: number }>();
  const countIncidents = () => {
    for (const i of st.incidents) if (!seen.has(i.uid)) { seen.add(i.uid); run.incidents[i.id] = (run.incidents[i.id] ?? 0) + 1; }
  };
  const fuSeen = new Set<string>();
  const countFollow = () => {
    for (const f of st.followups?.list ?? []) {
      if (!fuSeen.has(f.sourceEventId)) { fuSeen.add(f.sourceEventId); run.follow[f.tier] = (run.follow[f.tier] ?? 0) + 1; }
      if (f.card && f.card !== '-' && !fuSeen.has(`c:${f.card}`)) { fuSeen.add(`c:${f.card}`); run.follow.card = (run.follow.card ?? 0) + 1; }
      if (f.resolved && !fuSeen.has(`r:${f.sourceEventId}`)) { fuSeen.add(`r:${f.sourceEventId}`); run.follow.cardDone = (run.follow.cardDone ?? 0) + 1; }
    }
  };
  const monthEnd = (day: number) => { run.balanceByMonth[Math.floor(day / R.idol.monthDays)] = st.company.balance; };
  for (let g = 0; g < until * 2 && st.day < until; g++) {
    const day0 = st.day;
    if (openWeekReport(st)) closeWeekReport(st);
    if (openReport(st)) closeNotebook(st, R);
    companyAnswers(st, style, run);
    answer(st, policy, run.errors, true);
    // PR #237: 데뷔 뒤 공백기 주말 이틀은 매니저 개인 일정(personalDay) — 바깥일 · 팀 업무 없이 하루를 넘긴다
    const debuted = st.company.debutDay;
    if (st.mode === 'offseason' && typeof debuted === 'number' && st.day > debuted && st.calendar && weekday(st.day, st.calendar) >= 5) { st.phase = 'night'; endDay(st, R, F); }
    else playHandDay(st, style, policy, run.errors);
    countIncidents();
    countFollow();
    for (const r of st.activity?.records ?? []) sold.set(r.cycle, { day: r.comeback, sales: r.albumSales });
    for (let dd = day0; dd < st.day; dd++) monthEnd(dd);
    const debut = st.company.debutDay;
    if (typeof debut === 'number' && run.money.atDebut === null && st.day >= debut) run.money.atDebut = st.company.balance;
    if (typeof debut === 'number' && st.day > debut) {
      run.minBalance = Math.min(run.minBalance, st.company.balance);
      run.maxBalance = Math.max(run.maxBalance, st.company.balance);
      if (st.company.balance < 0) run.negDays += st.day - day0;
    }
    for (const m of st.members) {
      run.low.stamina = Math.min(run.low.stamina, m.state.stamina);
      run.low.mental = Math.min(run.low.mental, m.state.mental);
    }
    if (st.members.some((m) => m.state.stamina < 20 || m.state.mental < 20)) run.low.under20 += st.day - day0;
    if (st.ops?.lastBreak !== null && st.ops?.lastBreak !== undefined && st.ops.lastBreak >= day0) run.low.breakdowns++;
    if (run.money.firstBlackDay === null && st.settle && Object.values(st.settle).some((s) => s.black)) run.money.firstBlackDay = st.day;
    if (run.firstWinDay === null) { const w = st.activity?.ranks.find((r) => r.win); if (w) run.firstWinDay = w.day; } // 활동마다 ranks가 비워지므로 그때그때 적음
    const last = st.ops?.history.at(-1);
    if (last && !run.months.some((x) => x.day === last.day)) run.months.push({ month: last.month, day: last.day, net: last.net, balance: st.company.balance, income: { ...last.income }, spend: { ...last.spend } });
    const M = R.idol.monthDays;
    if (st.activity && Math.floor(day0 / M) !== Math.floor(st.day / M)) run.fansAt.push({ day: Math.floor(st.day / M) * M, ...fansOf(st.activity, st, R) });
  }
  const debut = st.company.debutDay;
  run.debutDay = typeof debut === 'number' ? debut : null;
  run.lastDay = st.day;
  run.endBalance = st.company.balance;
  run.tier = st.company.tier;
  run.albums = [...sold.values()];
  // 데뷔 뒤 회사 월말(데뷔한 달 = 1번째). 데뷔 뒤 날이 하나도 없던 달(share 0)은 뺌.
  const post = run.months.filter((m) => run.debutDay !== null && m.day > run.debutDay);
  (run as unknown as { allMonths: MonthRow[] }).allMonths = run.months;
  run.months = post;
  const k = post.findIndex((m) => m.net > 0);
  if (k >= 0) { run.firstPlusMonth = k + 1; run.firstPlusDays = post[k]!.day - run.debutDay!; }
  run.plusMonths = post.filter((m) => m.net > 0).length;
  run.minusMonths = post.filter((m) => m.net <= 0).length;
  const a = st.activity;
  if (a) {
    run.cycles = a.records.map((r) => ({ cycle: r.cycle, comeback: r.comeback, bestRank: r.bestRank, nominee: r.nominee, win: r.win, core: r.fans.core, light: r.fans.light, revenue: r.revenue, production: r.production }));
    run.awards = a.awards.map((x) => ({ day: x.day, award: x.award, prize: x.prize }));
  }
  return run;
}

const median = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)]! : null; };
const man = (v: number | null) => (v === null ? '—' : `${Math.round(v / 10000)}만`);
const MONTH = 28;

/** 방식 하나(판 여럿)의 돈 요약(글). 첫 정산 흑자 = 데뷔부터 첫 멤버 정산서 흑자까지 달(28일). */
export function moneySummary(runs: YearRun[]) {
  const deb = runs.filter((r) => r.debutDay !== null);
  const fp = deb.map((r) => r.firstPlusMonth).filter((x): x is number => x !== null);
  const fb = deb.filter((r) => r.money.firstBlackDay !== null).map((r) => (r.money.firstBlackDay! - r.debutDay!) / MONTH);
  return {
    debuted: deb.length,
    firstPlus: median(fp) ?? '—',
    firstBlack: fb.length ? (Math.round(median(fb)! * 10) / 10).toString() : '—',
    firstBlackMonths: fb, blackRuns: fb.length,
    atDebut: man(median(deb.map((r) => r.money.atDebut ?? 0))),
    minBal: man(median(deb.map((r) => (Number.isFinite(r.minBalance) ? r.minBalance : r.endBalance)))),
    endBal: man(median(runs.map((r) => r.endBalance))), maxEnd: man(Math.max(...runs.map((r) => r.endBalance))),
    loanRuns: runs.filter((r) => r.money.loans).length, investRuns: runs.filter((r) => r.money.invest).length, cutRuns: runs.filter((r) => r.money.cuts).length,
  };
}
