// DEC-131 목표 미리 알기(새 저장 opening.flow 'fixed4'만): ① 예보 줄(값 읽기는 signpost-state.ts) ② 대표 알림 · 멤버 지루함 톡(pressure.ts가 섞음) ③ 모의 평가(추천은 주간표 목표 강조, 카드 없음) ④ 큰 예산 저금 막대 · 회의 잠금(budget.ts) ⑤ 튜토리얼 홍보 일(주간표 DAY 5 예약, 가로막기 없음).
// 값은 rules signpost(가안), 글은 data/signpost.json(자리글). 화면 · 브라우저 API 없음. 숨김 값은 안 읽음 — 인기 · 남은 날 · 잔고 · 고정비 · 본업 평균(보이는 값)만.
import { open } from './story-mark';
import type { Rules } from './config';
import { savingTarget } from './budget';
import { ensureOps, fixedPerMonth } from './company';
import { dormFee, dormLevel, dormMax, dormOn, fanBlock, FAN_IDS } from './dorm';
import { brief } from './life';
import type { GameState } from './model';
import { say } from './pressure';
import { todayGoal } from './today';
import { ceoDownCooldown, ensureSignpost, forecastBucket, popGoal, savingActive, signpostOn, SIGNPOST_TEXT } from './signpost-state';

export * from './signpost-state';

const pickBy = (xs: string[], key: number): string => xs[key % Math.max(1, xs.length)] ?? '';

/** 밤마다(날짜가 넘어가기 전, pressure 밤 처리 뒤): 인기 기록 · 예보 ↓ 이어진 날 → 대표 알림 · 모의 평가 열기 · 저금 막대가 찼을 때 대표 말. */
export function signpostNight(st: GameState, R: Rules): void {
  if (!signpostOn(st)) return;
  const S = R.signpost, sp = ensureSignpost(st);
  const next = st.day + 1; // 이 밤이 끝나면 맞는 날. 값은 날이 넘어갈 때와 같으니 「다음 날 아침 값」으로 기록
  // 인기 기록: 다음 날 아침 값(최근 windowDays + 2일만)
  sp.pop = sp.pop.filter((h) => h.d !== next && h.d > next - S.forecast.windowDays - 2);
  sp.pop.push({ d: next, v: st.group.popularity });
  // 예보 ↓가 이어진 날 → 대표 알림(쉬는 날 수 지킴)
  const b = forecastBucket(st, R, next);
  sp.down = b === 'down' ? sp.down + 1 : 0;
  if (sp.down >= S.ceoDown.days && open(st, 'CEO/forecast') && (sp.ceoDay === undefined || next - sp.ceoDay >= ceoDownCooldown(st, R))) {
    sp.ceoDay = next;
    say(st, 'ceo', 'forecast-down', 'ceo', pickBy(SIGNPOST_TEXT.ceo.down, next), [], `fd${next}`);
  }
  // 모의 평가: 데뷔 평가 daysBefore일 전부터(차례마다 한 번). 그날의 값으로 통과 / 모자람만 굳힘
  const g = popGoal(st, R, next);
  if (g && next < g.evalDay && next >= g.evalDay - S.mock.daysBefore && !sp.mock[String(g.cycle)]) {
    const tg = todayGoal(st, R);
    sp.mock[String(g.cycle)] = { day: next, avg: tg.avg !== null && tg.target !== null ? tg.avg >= tg.target : true, pop: g.pop >= g.target };
  }
  spendHintNight(st, R, next);
  // 저금 막대가 처음 찼을 때 대표 말(결재가 확정이 아님을 알림)
  if (savingActive(st) && !sp.bigFull && st.company.balance >= savingTarget(st, R)) {
    sp.bigFull = true;
    say(st, 'ceo', 'saving-full', 'ceo', pickBy(SIGNPOST_TEXT.ceo.barFull, next), [], `sf${next}`);
  }
}

/** DEC-165 A3: 첫 컴백 결산을 마쳤나(records에 한 건 이상). 이보다 이르면 쓸 곳 알림을 안 냄 — 앞쪽 돈 바닥을 더 깊게 하지 않음. */
export const afterFirstComeback = (st: GameState): boolean => (st.activity?.records.length ?? 0) > 0;
/** DEC-165 A3: 지금 살 수 있는 것 줄들(숙소 다음 단계 · 열 수 있는 팬 행사 · 레슨). 비어 있으면 알릴 게 없음. */
export function spendOptions(st: GameState, R: Rules): string[] {
  const T = SIGNPOST_TEXT.spendHint, out: string[] = [];
  if (dormOn(st) && dormLevel(st) < dormMax(R) && st.company.balance >= dormFee(st, dormLevel(st) + 1, R)) out.push(T.dorm);
  if (FAN_IDS.some((id) => fanBlock(st, id, R) === '')) out.push(T.fan);
  out.push(T.lesson);
  return out;
}
/** 밤마다: 잔고가 고정비 fixedMonths달치를 넘은 날 수를 세고, afterDays일 이어지면 다음 날 아침 브리핑에 한 번 알림. */
function spendHintNight(st: GameState, R: Rules, next: number): void {
  const H = R.signpost.spendHint, sp = ensureSignpost(st);
  const rich = afterFirstComeback(st) && st.company.balance > fixedPerMonth(st.company.tier, R, ensureOps(st).cuts) * H.fixedMonths;
  sp.rich = rich ? (sp.rich ?? 0) + 1 : 0;
  if (sp.rich < H.afterDays || (sp.spendDay !== undefined && next - sp.spendDay < H.cooldown)) return;
  sp.spendDay = next;
  brief(st, SIGNPOST_TEXT.spendHint.head);
  for (const l of spendOptions(st, R)) brief(st, l);
}

/** 첫 콘셉트 회의가 끝나면(concept.ts pickTitle) 대표가 「다음엔 크게」를 말하고 저금 막대가 생김. 한 번만. */
export function signpostAfterConcept(st: GameState, R: Rules): void {
  if (!signpostOn(st)) return;
  const sp = ensureSignpost(st);
  if (sp.bigTold !== undefined || sp.bigDone) return;
  sp.bigTold = st.day;
  if (st.company.balance >= savingTarget(st, R)) sp.bigFull = true; // 이미 찼으면 「찼네」 말은 따로 안 함
  const [a, ...rest] = SIGNPOST_TEXT.ceo.big;
  say(st, 'ceo', 'saving-told', 'ceo', a ?? '', [], `big${st.day}`, rest);
}

// ── 예보 줄(화면용) ───────────────────────────────────────────
export interface ForecastView { bucket: 'up' | 'tight' | 'down'; arrow: string; text: string; hint: string; label: string }
const ARROW = { up: '↑', tight: '→', down: '↓' } as const;
export function forecastView(st: GameState, R: Rules): ForecastView | null {
  const b = forecastBucket(st, R);
  if (!b) return null;
  const T = SIGNPOST_TEXT.forecast;
  return { bucket: b, arrow: ARROW[b], text: T[b], hint: T.hint, label: T.label };
}

// ── 모의 평가 ─────────────────────────────────────────────────
export interface MockView { who: string; open: string[]; rows: { label: string; pass: boolean; text: string }[]; close: string; day: number }
/** 지금 열려 있는 모의 평가(안 본 것). 없으면 null. */
export function mockOpen(st: GameState, R: Rules): { key: string; avg: boolean; pop: boolean; day: number } | null {
  if (!signpostOn(st) || st.opening?.stage !== 'play') return null;
  const g = popGoal(st, R);
  if (!g) return null;
  const m = st.signpost?.mock[String(g.cycle)];
  return m && m.seen === undefined ? { key: String(g.cycle), avg: m.avg, pop: m.pop, day: m.day } : null;
}
export function mockView(st: GameState, R: Rules): MockView | null {
  const m = mockOpen(st, R);
  if (!m) return null;
  const T = SIGNPOST_TEXT.mock;
  return {
    who: T.who, open: T.open, day: m.day, close: T.close,
    rows: [{ label: T.criteria.avg, pass: m.avg }, { label: T.criteria.pop, pass: m.pop }].map((r) => ({ ...r, text: r.pass ? T.pass : T.short })),
  };
}
/**
 * 모의 평가를 닫음: 본 날을 적음. 한 번만. 돌려주는 값 = 주간표가 강조할 쪽('pop' 인기 · 'skill' 본업, 둘 다 모자라면 인기 먼저) · 통과면 null.
 * 카드를 손패에 넣지 않음(A1) — 강조는 signpost-state.mockRecommend가 읽음.
 */
export function closeMock(st: GameState, R: Rules): 'pop' | 'skill' | null {
  const m = mockOpen(st, R);
  if (!m) return null;
  const rec = st.signpost!.mock[m.key]!;
  rec.seen = st.day;
  if (rec.avg && rec.pop) return null;
  return rec.pop ? 'skill' : 'pop';
}

// ── 튜토리얼 홍보 일: 주간표 예약(studio.ts draft) · 7일째 보고 장면(promoPoint) — 값 읽기는 signpost-state.ts ──

/** 개발자 도구(시험 전용, DEC-131): sp = 인기 기록을 한 달 전부터 평평하게(예보 ↓) · mock = 평가 10일 전으로 · big = 첫 회의 뒤 대표 말 + 막대 · poor = 잔고 50만(크게 잠금 확인) · full = 막대 채우기. */
export function devSignpost(st: GameState, R: Rules, kind: 'down' | 'mock' | 'big' | 'full' | 'poor'): void {
  const sp = ensureSignpost(st), o = st.opening;
  if (kind === 'down' && o) {
    o.step = R.opening.checkpoints.length - 1;
    st.checkpoint.day = st.day + 20; st.checkpoint.done = false; st.checkpoint.name = R.opening.checkpoints[o.step]!.name;
    st.group.popularity = 3;
    sp.pop = Array.from({ length: R.signpost.forecast.windowDays + 1 }, (_, i) => ({ d: st.day - R.signpost.forecast.windowDays + i, v: 3 }));
  } else if (kind === 'mock' && o) {
    o.step = R.opening.checkpoints.length - 1;
    const def = R.opening.checkpoints[o.step]!;
    st.checkpoint.day = st.day + R.signpost.mock.daysBefore; st.checkpoint.name = def.name; st.checkpoint.done = false;
    st.group.popularity = 12;
    sp.mock = {}; sp.mock[String(o.extensions)] = { day: st.day, avg: true, pop: false };
  } else if (kind === 'big') {
    delete sp.bigTold; delete sp.bigDone; delete sp.bigFull;
    signpostAfterConcept(st, R);
  } else if (kind === 'poor') {
    st.company.balance = 500_000;
  } else if (kind === 'full') {
    st.company.balance = savingTarget(st, R);
  }
}
