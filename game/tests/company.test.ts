// 회사 운영(manager-company §15-4) · 데뷔 뒤 목표 장부(DEC-050).
import { describe, expect, it } from 'vitest';
import nbJson from '../data/notebook.json';
import {
  answerTier, chooseCut, financeOptions, fixedPerMonth, freshOps, incomeGroup, monthlyIncome, opinionFactor, takeFinance, tierUpCheck,
} from '../src/core/company';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity } from '../src/core/activity';
import { endDay } from '../src/core/day';
import { revenueOf, sumOf } from '../src/core/ledger';
import type { GameState } from '../src/core/model';
import { GOALS, closeNotebook, goalMet, judgeGoals, openReport } from '../src/core/notebook';
import { newGame } from '../src/core/setup';

const C = R.company;
const M = R.idol.monthDays;
const fresh = (seed = 7) => { const st = newGame(seed, F.memberIds, R, F); st.company.debutDay = null; return st; };
const debuted = (seed = 7) => { const st = newGame(seed, F.memberIds, R, F); st.company.debutDay = 0; return st; };
const days = (st: GameState, n: number) => { for (let i = 0; i < n; i++) endDay(st, R, F); };
/** 다음 월말까지 넘기고 노트북을 닫음. */
const month = (st: GameState) => { closeNotebook(st, R); for (let i = 0; i < 60; i++) { endDay(st, R, F); if (openReport(st)) break; } return openReport(st)!; };
const goal = (id: string) => GOALS.find((g) => g.id === id)!;

describe('수입 식(순수)', () => {
  const g = { name: '', popularity: 30, fandom: 20, opinion: 50 };
  it('여론 배율은 mid에서 1, 범위로 잘림', () => {
    expect(opinionFactor(C.opinionFactor.mid, C)).toBe(1);
    expect(opinionFactor(0, C)).toBe(Math.max(C.opinionFactor.min, 1 - C.opinionFactor.mid * C.opinionFactor.perPoint));
    expect(opinionFactor(1000, C)).toBe(C.opinionFactor.max);
  });
  it('인기 · 팬덤이 오르면 수입도 오르고, 굿즈는 팬덤 문턱 아래 0', () => {
    const a = monthlyIncome(g, '신생', C), b = monthlyIncome({ ...g, popularity: 60, fandom: 40 }, '신생', C);
    expect(sumOf(b)).toBeGreaterThan(sumOf(a));
    expect(monthlyIncome({ ...g, fandom: C.income.goods.minFandom! - 1 }, '신생', C).goods).toBe(0);
    expect(a.goods).toBeGreaterThan(0);
  });
  it('여론이 나쁘면 음원 · 행사가 줄고 굿즈는 그대로', () => {
    const good = monthlyIncome({ ...g, opinion: 80 }, '신생', C), bad = monthlyIncome({ ...g, opinion: 20 }, '신생', C);
    expect(bad.music).toBeLessThan(good.music);
    expect(bad.event).toBeLessThan(good.event);
    expect(bad.goods).toBe(good.goods);
  });
  it('코어팬 바닥(손질 2): 인기 · 팬덤이 낮을 때만 올리고, 높은 값은 그대로', () => {
    const F2 = C.coreFloor!;
    const low = incomeGroup({ ...g, popularity: 5, fandom: 5 }, 4000, C);
    expect(low.popularity).toBe(4 * F2.popularity);
    expect(low.fandom).toBe(4 * F2.fandom);
    expect(incomeGroup({ ...g, popularity: 99, fandom: 99 }, 4000, C)).toEqual({ ...g, popularity: 99, fandom: 99 });
    expect(incomeGroup(g, 0, C)).toEqual(g);
    expect(sumOf(monthlyIncome(low, '신생', C))).toBeGreaterThan(sumOf(monthlyIncome({ ...g, popularity: 5, fandom: 5 }, '신생', C)));
  });
  it('체급 배율 · 데뷔한 달 비율(share)', () => {
    const a = monthlyIncome(g, '신생', C), b = monthlyIncome(g, '중소', C), h = monthlyIncome(g, '신생', C, 0.5);
    expect(b.music).toBe(Math.round(a.music * C.tierIncome['중소']!));
    expect(h.music).toBe(Math.round(a.music * 0.5));
  });
  it('보통 그룹(인기 30 · 팬덤 20)이면 신생 고정비 + 활동비와 비슷(±40%)', () => {
    const cost = fixedPerMonth('신생', R) + C.activityPerMonth['신생']!;
    const inc = sumOf(monthlyIncome(g, '신생', C));
    expect(inc / cost).toBeGreaterThan(0.6);
    expect(inc / cost).toBeLessThan(1.4);
  });
  it('모든 체급에 고정비 · 활동비 · 수입 배율이 있다', () => {
    for (const t of C.tiers) {
      expect(fixedPerMonth(t, R)).toBeGreaterThan(0);
      expect(C.activityPerMonth[t]).toBeGreaterThan(0);
      expect(C.tierIncome[t]).toBeGreaterThan(0);
    }
  });
});

describe('월말 회사 흐름', () => {
  it('데뷔 전에는 수입 · 활동비가 없다', () => {
    const st = fresh();
    days(st, M - 1);
    const rep = openReport(st)!;
    expect(rep.book.in['음원']).toBeUndefined();
    expect(rep.book.out['활동비']).toBeUndefined();
    expect(st.ops!.history).toHaveLength(1);
    expect(st.ops!.plus).toBe(0);
  });
  it('데뷔 뒤에는 음원 · 행사 · 활동비가 장부에 적히고 장부 합이 잔고와 맞는다', () => {
    const st = debuted();
    st.group.popularity = 40; st.group.fandom = 30;
    days(st, M - 1);
    const rep = openReport(st)!;
    expect(rep.book.in['음원']).toBeGreaterThan(0);
    expect(rep.book.in['굿즈']).toBeGreaterThan(0);
    expect(rep.book.out['활동비']).toBeGreaterThan(0);
    expect(rep.book.start - sumOf(rep.book.out) + sumOf(rep.book.in)).toBe(rep.book.end);
    expect(rep.sheets![0]!.revenue).toBe(revenueOf(rep.book));
  });
  it('같은 날 두 번 돌려도 한 번만', () => {
    const st = debuted();
    days(st, M - 1);
    const bal = st.company.balance, n = st.ops!.history.length;
    endDay(st, R, F); // 다음 날(월말 아님)
    expect(st.ops!.history.length).toBe(n);
    expect(st.company.balance).toBeLessThan(bal); // 고정비만
  });
  it('인기 많은 팀은 연속 플러스 → 3달 연속 흑자 목표 · 첫 흑자 정산까지 있어야 중소 승급 제안', () => {
    const st = debuted(3);
    st.group = { ...st.group, popularity: 80, fandom: 70, opinion: 70 };
    days(st, M - 1);
    for (let k = 0; k < 3; k++) month(st);
    expect(st.ops!.plus).toBeGreaterThanOrEqual(3);
    expect(st.goals!['plus_3']).toBeDefined();
    // 멤버 정산은 데뷔 앨범 공제로 아직 마이너스 → 승급 조건(첫 흑자) 모자람
    expect(st.goals!['first_black']).toBeUndefined();
    expect(st.ops!.offer).toBeNull();
    for (const t of Object.values(st.settle!)) t.black = true; // 첫 흑자가 났다고 침
    // 잔고 ≥ 고정비 n달치(DEC-159)가 아직 모자람 → 제안 없음
    const need = fixedPerMonth('신생', R) * R.company.tierUp.find((x) => x.to === '중소')!.fixedMonths;
    month(st);
    if (st.company.balance < need) expect(st.ops!.offer).toBeNull();
    st.company.balance = need * 2;
    const rep = month(st);
    expect(st.ops!.offer).toEqual({ kind: 'tier', to: '중소' });
    expect(rep.notes.join(' ')).toContain('이사 가자');
    const fixed = fixedPerMonth('신생', R);
    expect(answerTier(st, R, true)).toContain('중소');
    expect(st.company.tier).toBe('중소');
    expect(fixedPerMonth(st.company.tier, R)).toBeGreaterThan(fixed);
    expect(goalMet(st, goal('tier_2'), R)).toBe(true);
    expect(goalMet(st, goal('tier_3'), R)).toBe(false);
  });
  it('DEC-159 손익 조건은 「최근 n달 합」: 적자 달이 한 번 끼어도 합이 플러스면 넘음', () => {
    const st = debuted(3);
    st.ops = freshOps();
    const rec = (net: number, k: number) => ({ month: k, day: k * 28, income: {}, spend: {}, net, tier: '신생', opinion: 70 });
    st.ops.history = [rec(500, 1), rec(-200, 2), rec(400, 3)];
    st.ops.plus = 1; // 연속으로는 1달뿐
    const goals = new Set(['first_black']);
    st.company.balance = 1e12;
    expect(tierUpCheck(st, st.ops, goals, R).missing.some((m) => m.includes('손익 합'))).toBe(false);
    st.ops.history = [rec(100, 1), rec(-600, 2), rec(400, 3)];
    expect(tierUpCheck(st, st.ops, goals, R).missing.some((m) => m.includes('손익 합'))).toBe(true);
  });
  it('승급 미루기: 신임은 대표 성향대로(돈 쪽 +, 체면 쪽 −) · 체급은 그대로', () => {
    const by: Record<string, number> = {};
    for (const style of ['실리', '명분'] as const) {
      const st = debuted();
      st.company.ceoStyle = style;
      st.ops = { ...freshOps(), offer: { kind: 'tier', to: '중소' } };
      const t0 = st.company.trust;
      answerTier(st, R, false);
      expect(st.company.tier).toBe('신생');
      by[style] = st.company.trust - t0;
    }
    expect(by['실리']).toBeGreaterThan(0);
    expect(by['명분']).toBeLessThan(0);
  });
  it('체급은 안 내려감: 잔고 마이너스 2달 → 구조조정(고정비 줄임) · 4달 → 투자 제안', () => {
    const st = debuted(5);
    st.company.balance = -5_000_000;
    st.group = { ...st.group, popularity: 0, fandom: 0, opinion: 50 };
    days(st, M - 1);
    month(st);
    expect(st.ops!.minus).toBe(2);
    expect(st.ops!.offer).toEqual({ kind: 'restructure' });
    expect(st.company.tier).toBe('신생');
    const before = fixedPerMonth('신생', R, st.ops!.cuts);
    expect(chooseCut(st, R, 'room')).toBe(true);
    expect(fixedPerMonth('신생', R, st.ops!.cuts)).toBeLessThan(before);
    // 밤 고정비도 줄어듦(새 장부 첫날 = 하루치)
    closeNotebook(st, R); endDay(st, R, F);
    const day = R.notebook.fixedCostPerDay['신생']!;
    expect(st.ledger!.out['연습실']).toBe(day['연습실']! * 0.5);
    expect(st.ledger!.out['숙소']).toBe(day['숙소']);
    month(st); month(st);
    expect(st.ops!.minus).toBeGreaterThanOrEqual(4);
    expect(st.ops!.offer).toEqual({ kind: 'invest' });
    expect(st.company.tier).toBe('신생');
    // 투자 받기: 잔고 + · 대표 성향이 돈 쪽으로(숨김)
    const bal = st.company.balance;
    st.company.ceoStyle = '인정';
    expect(financeOptions(st, R).map((o) => o.id)).toContain('invest');
    expect(takeFinance(st, R, 'invest')).toBe(true);
    expect(st.company.balance - bal).toBe(C.finance.invest.amount);
    expect(st.company.ceoStyle).toBe(C.finance.invest.styleTo);
    expect(st.ops!.offer).toBeNull();
    expect(takeFinance(st, R, 'invest')).toBe(false);
  });
  it('대출은 없음(DEC-128 뒤): 잔고가 바닥이어도 돈 구하기 제안이 없고, 옛 저장에 남은 대출은 월말마다 그대로 갚고 끝남', () => {
    const st = debuted();
    st.company.balance = 100_000;
    expect(financeOptions(st, R).map((o) => o.id)).toEqual([]);
    expect((C.finance as Record<string, unknown>).loan).toBeUndefined();
    const old = debuted(); // 옛 저장: 이미 받은 대출이 있음
    old.ops = { ...freshOps(), loan: { perMonth: 250_000, left: 2 } };
    days(old, M - 1);
    const rep = openReport(old)!;
    expect(rep.book.out['대출 상환']).toBe(250_000);
    expect(old.ops!.loan!.left).toBe(1);
    expect(financeOptions(old, R)).toEqual([]);
  });
  it('승급 조건 판정: 모자란 것을 알려 줌', () => {
    const st = debuted();
    const t = tierUpCheck(st, freshOps(), new Set(), R);
    expect(t.to).toBe('중소');
    expect(t.ok).toBe(false);
    expect(t.missing).toContain('first_black');
    const top = debuted(); top.company.tier = '공룡';
    expect(tierUpCheck(top, freshOps(), new Set(), R).to).toBeNull();
  });
});

describe('목표 장부 — 데뷔 뒤', () => {
  it('데뷔 전에는 데뷔 뒤 목표가 모두 잠기고 false', () => {
    const st = fresh();
    st.group = { ...st.group, popularity: 99, fandom: 99, opinion: 99 };
    for (const g of GOALS.filter((x) => x.phase === 'post')) expect(goalMet(st, g, R), g.id).toBe(false);
  });
  it('음방 · 1위 후보 · 1위 · 연말 시상은 인기 문턱이 아니라 활동 기록으로(DEC-085) · 팬덤 단계는 문턱', () => {
    const st = debuted();
    st.group = { ...st.group, popularity: 99, fandom: 99, opinion: 99 };
    for (const id of ['music_show', 'first_nominee', 'music_show_win', 'year_award']) expect(goalMet(st, goal(id), R), id).toBe(false);
    const a = ensureActivity(st, R, F)!;
    a.stats.shows = 1;
    expect(goalMet(st, goal('music_show'), R)).toBe(true);
    expect(goalMet(st, goal('first_nominee'), R)).toBe(false);
    a.stats.nominees = 1;
    expect(goalMet(st, goal('first_nominee'), R)).toBe(true);
    expect(goalMet(st, goal('music_show_win'), R)).toBe(false);
    a.stats.wins = 1;
    expect(goalMet(st, goal('music_show_win'), R)).toBe(true);
    a.awards.push({ year: 0, day: 1, award: '한빛 가요제', prize: null, seen: true });
    expect(goalMet(st, goal('year_award'), R)).toBe(false);
    a.awards.push({ year: 0, day: 1, award: 'V 어워즈', prize: '신인상', seen: true });
    expect(goalMet(st, goal('year_award'), R)).toBe(true);
    st.group = { ...st.group, fandom: 45 };
    expect(goalMet(st, goal('fans_2'), R)).toBe(true);
    expect(goalMet(st, goal('fans_3'), R)).toBe(false);
  });
  it('아무도 무너지지 않기: 데뷔 뒤 정한 날 수 · 무너지면 처음부터', () => {
    const st = debuted();
    const need = C.goalNeeds['no_breakdown']!.days!;
    st.day = need - 1;
    expect(goalMet(st, goal('no_breakdown'), R)).toBe(false);
    st.day = need;
    expect(goalMet(st, goal('no_breakdown'), R)).toBe(true);
    st.ops = { ...freshOps(), lastBreak: need - 5 };
    expect(goalMet(st, goal('no_breakdown'), R)).toBe(false);
    // 밤 정산(고정비 뒤)이 무너짐을 기록 — 밤 회복 뒤에도 문턱 아래일 때
    const s2 = debuted();
    s2.members[0]!.state.mental = 0;
    endDay(s2, R, F);
    expect(s2.ops!.lastBreak).toBe(0);
    const s3 = debuted();
    endDay(s3, R, F);
    expect(s3.ops?.lastBreak ?? null).toBeNull();
  });
  it('처음 이룬 날을 한 번만 적고, 목표 글에 숨김 낱말 · 숫자 문턱이 없다', () => {
    const st = debuted();
    st.group.fandom = 50;
    st.day = 10;
    judgeGoals(st, R);
    const at = st.goals!['fans_1'];
    expect(at).toBe(10);
    st.day = 20;
    judgeGoals(st, R);
    expect(st.goals!['fans_1']).toBe(at);
    const labels = (nbJson.goals as { label: string }[]).map((g) => g.label).join(' ');
    for (const w of ['인기', '팬덤 ' + C.goalNeeds['fans_1']!.fandom, '신임', '성향', '실리', '명분']) expect(labels).not.toContain(w);
  });
  it('모든 목표 id가 판정 종류를 갖고, 문턱이 필요한 목표는 rules에 있다', () => {
    for (const g of GOALS) {
      if (g.kind === 'stat' || g.kind === 'plusStreak' || g.kind === 'noBreakdown') expect(C.goalNeeds[g.id], g.id).toBeDefined();
      if (g.kind === 'tier') expect(C.tiers).toContain(g.tier);
    }
    for (const rule of C.tierUp) for (const id of rule.goals) expect(GOALS.some((g) => g.id === id), id).toBe(true);
  });
});
