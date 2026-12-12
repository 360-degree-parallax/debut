// DEC-131 목표 미리 알기(새 저장 opening.flow 'fixed4'만): ① 예보 줄(값 읽기는 signpost-state.ts) ② 대표 알림 · 멤버 지루함 톡(pressure.ts가 섞음) ③ 모의 평가 ④ 큰 예산 저금 막대 · 회의 잠금(budget.ts) ⑤ 튜토리얼 홍보 일.
// 값은 rules signpost(가안), 글은 data/signpost.json(자리글). 화면 · 브라우저 API 없음. 숨김 값은 안 읽음 — 인기 · 남은 날 · 잔고 · 고정비 · 본업 평균(보이는 값)만.
import type { Rules } from './config';
import { savingTarget } from './budget';
import { handActive, handOf } from './hand';
import type { GameState, HandCard } from './model';
import { say } from './pressure';
import { taskDef } from './tasks';
import { todayGoal } from './today';
import { ensureSignpost, forecastBucket, popGoal, savingActive, signpostOn, SIGNPOST_TEXT } from './signpost-state';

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
  if (sp.down >= S.ceoDown.days && (sp.ceoDay === undefined || next - sp.ceoDay >= S.ceoDown.cooldown)) {
    sp.ceoDay = next;
    say(st, 'ceo', 'forecast-down', 'ceo', pickBy(SIGNPOST_TEXT.ceo.down, next), [], `fd${next}`);
  }
  // 모의 평가: 데뷔 평가 daysBefore일 전부터(차례마다 한 번). 그날의 값으로 통과 / 모자람만 굳힘
  const g = popGoal(st, R, next);
  if (g && next < g.evalDay && next >= g.evalDay - S.mock.daysBefore && !sp.mock[String(g.cycle)]) {
    const tg = todayGoal(st, R);
    sp.mock[String(g.cycle)] = { day: next, avg: tg.avg !== null && tg.target !== null ? tg.avg >= tg.target : true, pop: g.pop >= g.target };
  }
  // 저금 막대가 처음 찼을 때 대표 말(결재가 확정이 아님을 알림)
  if (savingActive(st) && !sp.bigFull && st.company.balance >= savingTarget(st, R)) {
    sp.bigFull = true;
    say(st, 'ceo', 'saving-full', 'ceo', pickBy(SIGNPOST_TEXT.ceo.barFull, next), [], `sf${next}`);
  }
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
/** 모의 평가를 닫음: 본 날을 적고, 모자란 쪽 추천 카드 1장을 손패에(인기 먼저). 한 번만. 돌려주는 값 = 받은 카드. */
export function closeMock(st: GameState, R: Rules): HandCard | null {
  const m = mockOpen(st, R);
  if (!m) return null;
  const rec = st.signpost!.mock[m.key]!;
  rec.seen = st.day;
  if (rec.avg && rec.pop) return null;
  if (!handActive(st, R)) return null;
  const S = R.signpost.mock;
  const g = popGoal(st, R);
  const popShort = !rec.pop;
  const task = popShort ? S.popTask : S.skillTask, approach = popShort ? S.popApproach : S.skillApproach;
  const t = taskDef(task);
  if (!t) return null;
  const members = t.arity === 0 ? [] : st.members.slice(0, t.arity).map((x) => x.id);
  if (members.length < t.arity) return null;
  const h = handOf(st);
  const C = SIGNPOST_TEXT.mock.card[popShort ? 'pop' : 'skill'];
  const card: HandCard = {
    uid: `h${st.day}.${h.seq++}`, kind: 'chance', task, approach, members, reason: C.reason, need: null, day: st.day,
    expires: Math.min(st.day + Math.max(1, S.cardDays) - 1, (g?.evalDay ?? st.day + S.cardDays) - 1), title: C.title,
  };
  h.cards.push(card);
  while (h.cards.length > R.hand.draw.max) { // 꽉 차면 오래된 키우기 → 기회 순(추천 카드는 안 밀림)
    const drop = h.cards.find((x) => x.kind === 'grow' && !x.song) ?? h.cards.find((x) => x.kind === 'chance' && !x.song && x !== card);
    if (!drop) break;
    h.cards.splice(h.cards.indexOf(drop), 1);
  }
  rec.card = true;
  return card;
}

// ── 튜토리얼 홍보 일(DAY 5~7) ─────────────────────────────────
const inTut = (st: GameState, R: Rules): boolean => signpostOn(st) && st.opening?.stage === 'play' && R.signpost.tutPromo.days.includes(st.day);
/** 튜토리얼 기간(내부 날 4~6)에 홍보 일을 마쳤나(업무 기록만 봄). 기간이 지나도 그대로 읽힘. */
export function promoDone(st: GameState, R: Rules): boolean {
  const P = R.signpost.tutPromo;
  const ids = P.tasks;
  return st.processed.some((p) => {
    const m = /^d(\d+):([a-z_0-9]+)\./.exec(p);
    return !!m && P.days.includes(Number(m[1])) && ids.includes(m[2]!);
  });
}
/** 아침에 한 번(game.ts handMorning): 기간 첫날 홍보 카드가 손패에 없으면 한 장 보장(이어하기로 다시 불러도 한 번). */
export function ensurePromoCard(st: GameState, R: Rules): boolean {
  const P = R.signpost.tutPromo;
  if (!inTut(st, R) || !handActive(st, R) || !taskDef(P.task)) return false;
  const sp = ensureSignpost(st);
  const h = handOf(st);
  if (h.day !== st.day || sp.promo?.given !== undefined || promoDone(st, R)) return false;
  sp.promo = { ...sp.promo, given: st.day };
  if (h.cards.some((c) => P.tasks.includes(c.task) && c.expires >= st.day)) return false; // 이미 홍보 카드가 있으면 새로 안 줌
  const card: HandCard = {
    uid: `h${st.day}.${h.seq++}`, kind: 'chance', task: P.task, approach: P.approach, members: [], reason: SIGNPOST_TEXT.promo.card.reason, need: null,
    day: st.day, expires: st.day + Math.max(1, P.cardDays) - 1, title: SIGNPOST_TEXT.promo.card.title,
  };
  h.cards.push(card);
  while (h.cards.length > R.hand.draw.max) {
    const drop = h.cards.find((x) => x.kind === 'grow' && !x.song) ?? h.cards.find((x) => x.kind === 'chance' && !x.song && x !== card);
    if (!drop) break;
    h.cards.splice(h.cards.indexOf(drop), 1);
  }
  return true;
}
/** 홈 한 줄 안내(기간 중 · 아직 안 했을 때). 없으면 null. */
export const promoNudge = (st: GameState, R: Rules): string | null => (inTut(st, R) && !promoDone(st, R) ? SIGNPOST_TEXT.promo.nudge : null);
/**
 * 하루 시작 버튼 잠금(화면만): 기간 마지막 날 아침, 홍보 일을 한 번도 안 했고 오늘 칸에도 안 넣었을 때. 엔진의 하루 시작은 안 막음(옛 시험 · 이어하기가 안 갇힘).
 * 오늘 손패에 홍보 카드가 없으면(보장이 안 먹은 판) 잠그지 않음 — 갇히지 않게.
 */
export function promoGate(st: GameState, R: Rules): string | null {
  const P = R.signpost.tutPromo;
  if (!inTut(st, R) || st.day !== P.days[P.days.length - 1] || promoDone(st, R)) return null;
  const h = st.hand;
  if (!h || h.day !== st.day || (st.phase !== 'morning' && st.phase !== 'queue')) return null;
  const isPromoCard = (uid: string) => { const c = h.cards.find((x) => x.uid === uid); return !!c && P.tasks.includes(c.task); };
  const placed = [h.slots.am, h.slots.pm].some((p) => !!p && ((p.type === 'card' && isPromoCard(p.card)) || (p.type === 'program' && P.tasks.includes((p as { task?: string }).task ?? ''))));
  if (placed) return null;
  if (!h.cards.some((c) => P.tasks.includes(c.task) && c.expires >= st.day)) return null;
  return SIGNPOST_TEXT.promo.gate;
}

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
