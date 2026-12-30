import { earn } from './exchange';
// DEC-129 ② 컴백 제작 예산(기본 · 보통 · 크게) + 대표 결재(품의). 화면 · 브라우저 API를 쓰지 않는다.
// 흐름(DEC-218): 콘셉트 회의 ① 센터 → ② 콘셉트 → ②' 제작 예산 → ③ 타이틀. 기본은 결재 없이(지금의 자동 제작비 그대로), 보통 · 크게는 대표가 결재 · 보류 · 반려.
// 판정은 눈에 보이는 것(잔고 · 제작비 · 신임 · 고정비 몇 달치)과 숨은 대표 성향으로. 성향은 반려 · 보류 말투로만 드러남. 신임은 숫자로 안 보임.
// 반려 → 한 단계 낮춰 바로 다시 판정(크게 → 보통 → 기본). 보류 → 그 단계는 잠기고 낮은 단계를 다시 고름. 값은 rules.json budget(가안).
import type { ActivityState, CycleRecord } from './activity';
import { RULES } from './config';
import type { Rules } from './config';
import { fixedPerMonth, ensureOps } from './company';
import { applyEvent, type Delta } from './events';
import { won } from './ledger';
import { clamp, type GameState } from './model';
import { ceoStyleOf } from './notebook';
import { dormUpkeep } from './dorm-state';
import { planFor } from './team';
import { ensureSignpost, signpostOn, SIGNPOST_TEXT } from './signpost-state';
import { render } from '../text/josa';
import {
  BUDGET_LEVELS, BUDGET_TEXT, budgetOn, levelRule, lowerLevel, needsApproval,
  type BudgetLevel, type BudgetStyle, type BudgetVerdict,
} from './budget-state';

export * from './budget-state';

const fillT = (t: string, v: Record<string, string>) => render(t, v) ?? t.replace(/\{[^}]*\}/g, '').trim();

/** 이번 컴백 앨범의 제작비(원). 기본 = activity.ts가 쇼케이스 날 자동으로 내는 값 그대로. */
export function productionCostAt(st: GameState, level: BudgetLevel, R: Rules): number {
  const S = R.activity.settle;
  const first = (st.activity?.records.length ?? 0) === 0;
  return Math.round((S.productionByTier[st.company.tier] ?? 0) * (first ? S.debutProduction ?? 1 : 1) * levelRule(level, R).costMult);
}

/** 결재 때 reportDays일 안에 한 보고서 작성(co_report) · 대표 면담(co_ceo)이 있나(업무 기록만 봄). */
export function recentSupport(st: GameState, R: Rules): { report: boolean; ceo: boolean } {
  const D = R.budget.support.reportDays;
  const seen = { report: false, ceo: false };
  for (const p of st.processed) {
    const m = /^d(\d+):(co_report|co_ceo)\./.exec(p);
    if (!m || st.day - Number(m[1]) > D) continue;
    if (m[2] === 'co_report') seen.report = true; else seen.ceo = true;
  }
  return seen;
}

export interface Verdict { verdict: BudgetVerdict; why: 'money' | 'months' | 'trust'; score: number }

/** 공용 결재 입력: cost = 이번에 나가는 돈, bias = 이 안에 대한 대표 취향 점수(성향 · 규모 취향을 부르는 쪽이 더해 줌), extraFixed = 이 일로 매달 늘어나는 고정비. */
export interface ApproveInput { cost: number; bias: number; extraFixed?: number; /** 판정에 쓸 신임(없으면 지금 값) */ trust?: number }

/**
 * 공용 대표 결재(품의) 판정(숨김 점수 포함, 화면으로 내보내지 않음). 제작 예산 · 숙소 · 팬 이벤트가 같이 씀(DEC-129 ② ④).
 * 점수 = 성향별 가중 × (남는 달 수 · 신임) + bias + 최근 보고서 · 면담 보너스. 잔고가 cost도 못 채우면 늘 반려.
 */
export function ceoApprove(st: GameState, inp: ApproveInput, R: Rules): Verdict {
  const B = R.budget, A = B.approve;
  const style = ceoStyleOf(st) as BudgetStyle;
  const W = B.style[style] ?? B.style['실리'];
  const left = st.company.balance - inp.cost;
  const fixed = Math.max(1, fixedPerMonth(st.company.tier, R, ensureOps(st).cuts) + dormUpkeep(st, R) + (inp.extraFixed ?? 0));
  const monthsT = clamp((left / fixed - A.monthsMid) / A.monthsSpan, -1, 1);
  const trustT = clamp(((inp.trust ?? st.company.trust) - A.trustMid) / A.trustSpan, -1, 1);
  const sup = recentSupport(st, R);
  const score = W.months * monthsT + W.trust * trustT + inp.bias
    + (sup.report ? B.support.report : 0) + (sup.ceo ? B.support.ceo : 0);
  const verdict: BudgetVerdict = left < 0 ? 'reject' : score >= A.approveBar ? 'approve' : score >= A.holdBar ? 'hold' : 'reject';
  const why = left < 0 ? 'money' : W.months * monthsT <= W.trust * trustT ? 'months' : 'trust';
  return { verdict, why, score };
}

/** 제작 예산 결재 판정(ceoApprove 위). 기본은 늘 결재. */
export function budgetVerdict(st: GameState, level: BudgetLevel, R: Rules): Verdict {
  if (!needsApproval(level)) return { verdict: 'approve', why: 'money', score: 1 };
  const W = R.budget.style[ceoStyleOf(st) as BudgetStyle] ?? R.budget.style['실리'];
  return ceoApprove(st, { cost: productionCostAt(st, level, R), bias: level === 'normal' ? W.normal : W.big, trust: st.team?.meeting?.trustBefore }, R);
}

const ceoLine = (st: GameState, verdict: BudgetVerdict, why: Verdict['why'], level: BudgetLevel): string => {
  const style = ceoStyleOf(st) as BudgetStyle;
  const head = BUDGET_TEXT.ceo[verdict][style] ?? BUDGET_TEXT.ceo[verdict]['실리'];
  const T = verdict === 'approve' ? head : `${head} ${BUDGET_TEXT.reason[why]}`;
  return fillT(T, { 단계: BUDGET_TEXT.levels[level].name });
};

/** 회의 한 단계 건너뜀: 예산을 안 정한 채 콘셉트로 넘어가면 기본(막힘 없음 · 시뮬 · 옛 흐름). */
export function settleBasic(st: GameState): void {
  const mt = st.team?.meeting;
  if (!mt || mt.step !== 'budget') return;
  mt.budget = { asked: 'basic', level: 'basic', verdict: null, day: st.day };
  delete mt.budgetHeld;
  mt.step = mt.chosen ? 'title' : 'concept';
}

/** 단계 하나를 올림(기본은 바로). 결재 → 그 단계 · 반려 → 낮춰 바로 다시 판정 · 보류 → 그 단계 잠그고 다시 고르기. 막히면 글을 돌려줌. */
export function submitBudget(st: GameState, level: BudgetLevel, R: Rules): string | null {
  const mt = st.team?.meeting;
  if (!mt || mt.step !== 'budget') return '지금은 제작 예산을 정할 때가 아니다.';
  if (!BUDGET_LEVELS.includes(level)) return '예산 단계를 골라 주세요.';
  if (mt.budgetHeld?.asked === level) return BUDGET_TEXT.ui.hold;
  if (level === 'basic') {
    mt.lines.push(BUDGET_TEXT.basic);
    mt.budget = { asked: 'basic', level: 'basic', verdict: null, day: st.day };
    delete mt.budgetHeld;
    mt.step = mt.chosen ? 'title' : 'concept';
    return null;
  }
  earn(st,'ceo','work');
  let cur = level as BudgetLevel;
  let v = budgetVerdict(st, cur, R);
  const first = v;
  while (v.verdict === 'reject' && cur !== 'basic') {
    mt.lines.push(`대표: ${ceoLine(st, 'reject', v.why, cur)}`);
    cur = lowerLevel(cur);
    mt.lines.push(cur === 'basic' ? BUDGET_TEXT.fall.basic : BUDGET_TEXT.fall.normal);
    if (cur === 'basic') break;
    v = budgetVerdict(st, cur, R);
  }
  if (cur !== 'basic' && v.verdict === 'hold') {
    const line = ceoLine(st, 'hold', v.why, cur);
    mt.budgetHeld = { asked: cur, line };
    return null; // 보류: 단계는 그대로 'budget'(그 단계는 잠김)
  }
  if (cur !== 'basic') mt.lines.push(`대표: ${ceoLine(st, 'approve', v.why, cur)}`);
  if (cur === 'big' && signpostOn(st)) ensureSignpost(st).bigDone = true; // DEC-131: 크게가 결재되면 저금 막대를 숨김
  mt.budget = { asked: level, level: cur, verdict: cur === 'basic' ? first.verdict : 'approve', day: st.day };
  delete mt.budgetHeld;
  if (levelRule(cur, R).extraCard && mt.extra && !mt.cards.includes(mt.extra)) mt.cards.push(mt.extra); // 크게: 카드 한 장 더
  mt.step = mt.chosen ? 'title' : 'concept';
  return null;
}

/** DEC-131 큰 예산 저금 목표(원) = 크게 제작비 + 고정비 한 달치 × rules signpost.saving.fixedMonths. 돈 금액만(숨김 값 없음). */
export function savingTarget(st: GameState, R: Rules): number {
  const S = R.signpost.saving;
  return productionCostAt(st, S.bigLevel, R) + Math.round(fixedPerMonth(st.company.tier, R, ensureOps(st).cuts) * S.fixedMonths);
}
/** DEC-131: 잔고가 크게에 모자라 회의에서 잠글 때. 제작 예산 단계가 열린 회의(새 저장 · 시험 도구)만 — 단계가 없는 옛 회의는 해당 없음. */
export const bigLocked = (st: GameState, R: Rules): boolean => !!st.team?.meeting?.budgetOn && st.company.balance < savingTarget(st, R);

// ── 결산: 결재받은 큰 지출의 결과 → 대표 신임 ───────────────
/** settleCycle이 부름. 보통 · 크게로 결재받은 컴백만, 한 번. 무대 성공 비율 · 1위 후보로 잘됨 / 망함 / 그저 그럼. */
export function budgetResult(st: GameState, a: ActivityState, rec: CycleRecord, R: Rules): void {
  const p = planFor(st, a.comeback);
  const b = p?.budget;
  if (!b || b.settled || b.level === 'basic' || b.verdict !== 'approve') return;
  b.settled = true;
  const X = R.budget.result;
  const n = a.stages.length;
  const ok = a.stages.filter((s) => s.grade === 'great' || s.grade === 'success').length;
  const ratio = n ? ok / n : 0;
  const good = rec.nominee || rec.win || (n > 0 && ratio >= X.goodRatio);
  const bad = !good && n > 0 && ratio < X.badRatio;
  const lvl = b.level as 'normal' | 'big';
  const by = good ? X.trustGood[lvl] : bad ? X.trustBad[lvl] : 0;
  const deltas: Delta[] = by ? [{ kind: 'company', key: 'trust', by }] : [];
  if (deltas.length) applyEvent(st, { id: `budget:result:${a.comeback}`, day: st.day, minute: st.minute, kind: 'budget', deltas, contacts: [], memories: [] }, R);
  if (good || bad) st.briefing.push(BUDGET_TEXT.result[good ? 'good' : 'bad']);
}

// ── 화면용(숨김 값 · 결재 확률 · 신임 없음) ─────────────────
export interface BudgetView {
  head: string; intro: string; reportHint: string; sendLabel: string;
  levels: { id: BudgetLevel; name: string; what: string; cost: string; costLabel: string; approval: boolean; held: boolean; affordable: boolean; locked: boolean; lockWhy: string | null }[];
  held: string | null;
  lines: string[];
}
export function budgetView(st: GameState, R: Rules = RULES): BudgetView | null {
  const mt = st.team?.meeting;
  if (!mt || mt.step !== 'budget') return null;
  const T = BUDGET_TEXT;
  return {
    head: T.ui.head, intro: T.ui.intro, reportHint: T.ui.reportHint, sendLabel: T.ui.send,
    levels: BUDGET_LEVELS.map((id) => ({
      id, name: T.levels[id].name, what: T.levels[id].what, cost: won(productionCostAt(st, id, R)), costLabel: T.ui.costLine,
      approval: needsApproval(id), held: mt.budgetHeld?.asked === id, affordable: st.company.balance >= productionCostAt(st, id, R),
      locked: id === 'big' && bigLocked(st, R), lockWhy: id === 'big' && bigLocked(st, R) ? SIGNPOST_TEXT.saving.lockReason : null, // DEC-131 잠금(이유 한 줄)
    })),
    held: mt.budgetHeld?.line ?? null,
    lines: mt.lines.filter((l) => l.startsWith('대표:') || l === T.fall.normal || l === T.fall.basic),
  };
}

/** 회의를 열 때 한 번: 새 저장이면 예산 단계를 켜고 크게 예산이 열 카드를 정해 둠(시드, 난수 안 씀). pool = 해시 순서로 늘어놓은 콘셉트 id. */
export function initBudgetMeeting(st: GameState, mt: { budgetOn?: boolean; extra?: string; cards: string[] }, pool: string[], force = false): void {
  if (!force && !budgetOn(st)) return; // force = 개발자 도구(옛 판 시험)
  const extra = pool.find((id) => !mt.cards.includes(id));
  if (!extra) return;
  mt.budgetOn = true;
  mt.extra = extra;
}
