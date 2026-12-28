// DEC-131 목표 미리 알기(새 저장 opening.flow 'fixed4'만): ① 예보 줄 ② 대표 · 멤버 알림 ③ 모의 평가 ④ 큰 예산 저금 막대 · 회의 잠금 ⑤ 튜토리얼 홍보 일 ⑥ 인기 26 · 압박 세기 그대로.
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import signpostJson from '../data/signpost.json';
import { bigLocked, budgetView, productionCostAt, savingTarget, submitBudget } from '../src/core/budget';
import { conceptMeetingOpen, decideConcept, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { fixedPerMonth } from '../src/core/company';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { CORE_SKILLS, type GameState } from '../src/core/model';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, openEval, openWeekReport, togglePick } from '../src/core/opening';
import { boredomNight, ensurePressure } from '../src/core/pressure';
import { deserialize, serialize } from '../src/core/save';
import {
  ceoDownCooldown, closeMock, ensureSignpost, forecastBucket, forecastView, mockOpen, mockRecommend, mockView, popGoal, popRate, promoDone, promoPoint, promoReserve,
  savingActive, signpostAfterConcept, signpostNight, SIGNPOST_TEXT,
} from '../src/core/signpost';
import { PART_AXES, centerId, partsOf, type RoleDraft } from '../src/core/team';
import { act, newStoryGame } from '../src/game';

const S = R.signpost;
const O = R.opening;
const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|기질|화법|포텐|말수|근성|기복|고집|성향|실리|명분|인정|신임|성공|확률|%/;
const debutEval = O.checkpoints.find((c) => c.debut)!;
const newSave = (seed = 7): GameState => {
  const st = newStoryGame(seed);
  act.nameCompany(st, '온결엔터');
  expect(act.prologue(st, '한결', 'f', 'nerve')).toBe(true);
  return st;
};
const oldSave = (seed = 7): GameState => {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  return st;
};
const pass = (st: GameState) => { st.phase = 'night'; act.endDay(st); };
const rig = (st: GameState, v: number) => { for (const m of st.members) for (const k of CORE_SKILLS) { m.skills[k] = v; m.potential.ceiling[k] = Math.max(v, m.potential.ceiling[k]); } };
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const skipTo = (st: GameState, day: number, keep?: (s: GameState) => void) => {
  for (let i = 0; st.day < day; i++) {
    expect(i).toBeLessThan(200);
    clearUrgent(st);
    if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st);
    keep?.(st);
    if (st.day < day - 1) while (openEval(st)) act.closeEval(st);
    pass(st);
  }
};
const ceoThreads = (st: GameState, tpl: string) => (st.chat?.threads ?? []).filter((t) => t.tpl === tpl);
/** 데뷔 평가가 목표인 때(인기 기준이 보임): 평가 날 = 오늘 + left, 인기 = pop, 기록은 매일 같은 증가량(rate)로 채움. */
function goalAt(st: GameState, left: number, pop: number, rate: number): void {
  const o = st.opening!;
  o.step = O.checkpoints.length - 1;
  st.checkpoint.day = st.day + left; st.checkpoint.done = false; st.checkpoint.name = debutEval.name;
  st.group.popularity = pop;
  ensureSignpost(st).pop = Array.from({ length: S.forecast.windowDays + 1 }, (_, i) => ({ d: st.day - S.forecast.windowDays + i, v: pop - rate * (S.forecast.windowDays - i) }));
}

describe('값 · 글', () => {
  it('rules.json signpost: 값마다 가안 · 출처 DEC-131', () => {
    const raw = (rulesJson as unknown as { signpost: Record<string, unknown> }).signpost;
    for (const [k, v] of Object.entries(raw)) if (!k.startsWith('_')) expect(v, k).toMatchObject({ status: '가안', source: expect.stringContaining('DEC-131') });
    expect(S.forecast.tightRatio).toBeLessThan(S.forecast.upRatio);
    expect(S.ceoDown.days).toBe(5);
    expect(S.ceoDown.cooldown).toBe(14);
    expect(rulesJson.signpost.ceoDown.source).toContain('DEC-134');
    expect(S.mock).toMatchObject({ popGoal: 1, skillGoal: 0 });
    expect(S.mock.daysBefore).toBe(10);
  });
  it('⑥ 인기 목표 18(DEC-421: 16 → 18) · 압박 세기는 그대로', () => {
    expect(O.debutStage.popularity).toBe(18);
    expect(R.pressure).toMatchObject({ boredomDays: 5, boredomDrop: 1, boredomEvery: 5, debtDaysWarn: 2, debtDaysLimitTraining: 10, trainFeeMult: 1.5, extendedDebtDays: 14, extendedFeeMult: 2 });
  });
  it('글: 첫 14일 구역(promo)은 검수 끝, 빈칸 없음, 숨김 낱말 · 숫자 · 퍼센트 없음', () => {
    expect((signpostJson as { _todo?: string })._todo).toBeUndefined();
    const texts: string[] = [];
    const walk = (o: unknown, key = ''): void => {
      if (typeof o === 'string') { if (!key.startsWith('_') && key !== 'status') texts.push(o); }
      else if (Array.isArray(o)) o.forEach((x) => walk(x, key));
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, k);
    };
    walk(signpostJson);
    expect(texts.length).toBeGreaterThan(20);
    // 멤버 지루함 톡은 멤버 입에서 나오는 글이라 「(자리글)」 없이도 되지만, 지금은 모두 자리글
    for (const t of texts.filter((x) => x !== '가안')) { expect(t.trim().length).toBeGreaterThan(0); expect(t).not.toMatch(/자리글/); expect(t).not.toMatch(HIDDEN); expect(t).not.toMatch(/[0-9]/); }
  });
});

describe('① 예보 줄', () => {
  it('최근 7일 증가 속도 × 남은 날로 세 칸: 닿을 듯 · 빠듯함 · 이대로면 못 닿음', () => {
    const st = newSave();
    st.day = 60;
    const T = O.debutStage.popularity; // 기준에서 16 모자란 상태로 시험
    goalAt(st, 20, T - 16, 1); // 하루 1 × 20일 = 20 ≥ 모자란 16
    expect(popGoal(st, R)!.target).toBe(T);
    expect(popRate(st, R)).toBeCloseTo(1, 5);
    expect(forecastBucket(st, R)).toBe('up');
    goalAt(st, 20, T - 16, 0.5); // 10 / 16 = 0.625 → 빠듯함
    expect(forecastBucket(st, R)).toBe('tight');
    goalAt(st, 20, T - 16, 0.2); // 4 / 16 = 0.25 → ↓
    expect(forecastBucket(st, R)).toBe('down');
    goalAt(st, 20, T - 16, 0); // 안 오름
    expect(forecastBucket(st, R)).toBe('down');
    goalAt(st, 20, T - 16, -1); // 줄어드는 중에도 ↓(음수로 깎지 않고 0으로 봄)
    expect(forecastBucket(st, R)).toBe('down');
  });
  it('인기가 이미 기준 이상이면 ↑ · 평가가 코앞인데 모자라면 ↓ · 기록이 짧으면 예보 없음', () => {
    const st = newSave();
    st.day = 60;
    goalAt(st, 20, 30, 0);
    expect(forecastBucket(st, R)).toBe('up');
    goalAt(st, 0, 10, 5);
    expect(forecastBucket(st, R)).toBe('down');
    goalAt(st, 20, 10, 1);
    ensureSignpost(st).pop = [{ d: st.day - 1, v: 9 }]; // 하루치뿐
    expect(forecastBucket(st, R)).toBeNull();
    expect(forecastView(st, R)).toBeNull();
  });
  it('화면 값: 화살표 + 글만(숫자 · 퍼센트 없음), 인기 목표가 없으면 null · 옛 저장도 null', () => {
    const st = newSave();
    st.day = 60;
    expect(forecastView(st, R)).toBeNull(); // 첫 월말 평가가 목표 — 인기 줄 자체가 없음
    goalAt(st, 20, 10, 0);
    const v = forecastView(st, R)!;
    expect(v.arrow).toBe('↓');
    expect(JSON.stringify(v)).not.toMatch(/[0-9%]/);
    const old = oldSave();
    expect(forecastBucket(old, R)).toBeNull();
    expect(popGoal(old, R)).toBeNull();
  });
  it('훈련만 하면(밖 일 없이 날만 넘김) 인기 줄이 보이는 때부터 ↓', () => {
    const st = newSave();
    rig(st, 80);
    skipTo(st, O.checkpoints[1]!.day + 8, (s) => { s.group.popularity = 0; });
    expect(st.opening!.step).toBe(O.checkpoints.length - 1);
    expect(popGoal(st, R)).not.toBeNull();
    expect(forecastBucket(st, R)).toBe('down');
    expect(ensureSignpost(st).pop.length).toBeGreaterThan(2);
    expect(ensureSignpost(st).pop.length).toBeLessThanOrEqual(S.forecast.windowDays + 2);
  });
});

describe('② 대표 · 멤버 알림', () => {
  it('↓가 5일 이어지면 대표 LINK 한 번 · 14일 쉼 · 그 뒤에도 ↓면 다시', () => {
    const st = newSave();
    rig(st, 80);
    skipTo(st, O.checkpoints[1]!.day + 3, (s) => { s.group.popularity = 0; });
    const start = st.day;
    const days: number[] = [];
    for (let i = 0; i < 25 && st.day < debutEval.day - 2; i++) {
      skipTo(st, st.day + 1, (s) => { s.group.popularity = 0; });
      const n = ceoThreads(st, 'forecast-down').length;
      if (n > days.length) days.push(st.day);
    }
    expect(days.length).toBeGreaterThanOrEqual(1);
    expect(days[0]! - start).toBeLessThanOrEqual(S.ceoDown.days + S.forecast.minSpanDays + 2);
    if (days.length > 1) expect(days[1]! - days[0]!).toBeGreaterThanOrEqual(ceoDownCooldown(st, R));
    const t = ceoThreads(st, 'forecast-down')[0]!;
    expect(t.room).toBe('ceo');
    expect(t.lines[0]!.text).toBe(SIGNPOST_TEXT.ceo.down[0]);
  });
  it('DEC-134 ⑤ 쉬는 날수는 데뷔 평가를 연장할 때마다 길어짐: 14 → 21 → 28(상한 28)', () => {
    const st = newSave();
    const at = (n: number) => { st.opening!.extensions = n; return ceoDownCooldown(st, R); };
    expect([0, 1, 2, 3, 6].map(at)).toEqual([14, 21, 28, 28, 28]);
    expect(S.ceoDown).toMatchObject({ cooldown: 14, step: 7, max: 28 });
    expect(rulesJson.signpost.ceoDown).toMatchObject({ status: '가안' });
  });
  it('쉬는 날수 안에서는 다시 안 보내고, 연장하면 같은 간격이어도 더 오래 쉼', () => {
    const st = newSave();
    st.day = 60;
    const down = () => { goalAt(st, 40, 2, 0); st.phase = 'night'; signpostNight(st, R); st.day += 1; }; // 인기 2: 연장 2번 기준(DEC-180 18 − 12 = 6)보다도 낮음
    for (let i = 0; i < S.ceoDown.days; i++) down();
    expect(ceoThreads(st, 'forecast-down')).toHaveLength(1);
    const first = ensureSignpost(st).ceoDay!;
    st.opening!.extensions = 2; // 28일 쉼
    while (st.day < first + 27) down();
    expect(ceoThreads(st, 'forecast-down')).toHaveLength(1); // 14일이 지나도 28일 안에서는 조용
    while (st.day < first + 29) down();
    expect(ceoThreads(st, 'forecast-down')).toHaveLength(2);
  });
  it('날 수가 안 차거나 ↓가 끊기면 안 보냄(카운트 0으로)', () => {
    const st = newSave();
    st.day = 60;
    goalAt(st, 20, 10, 0);
    for (let i = 0; i < S.ceoDown.days - 1; i++) { st.phase = 'night'; signpostNight(st, R); st.day += 1; goalAt(st, 20 - i, 10, 0); }
    expect(ceoThreads(st, 'forecast-down')).toHaveLength(0);
    goalAt(st, 20, 10, 5); // ↑
    signpostNight(st, R);
    expect(ensureSignpost(st).down).toBe(0);
  });
  it('멤버 지루함 톡: ↓인 동안만 「밖에 나가 보고 싶다」 줄이 섞임', () => {
    const outs = new Set(SIGNPOST_TEXT.boredOut);
    const run = (down: boolean) => {
      const st = newSave();
      st.day = 60;
      goalAt(st, 20, down ? 10 : 25, down ? 0 : 5);
      st.mode = 'active';
      let found = 0;
      for (let i = 0; i < 40; i++) {
        for (const m of st.members) { ensurePressure(st).bored[m.id] = R.pressure.boredomDays; delete ensurePressure(st).told[m.id]; }
        for (const m of st.members) st.processed.push(`d${st.day}:train_solo.vocal:${m.id}:x${i}`);
        boredomNight(st, R);
        st.day += 1;
        goalAt(st, 20, down ? 10 : 25, down ? 0 : 5);
      }
      for (const t of ceoThreads(st, 'bored')) if (outs.has(t.lines[0]!.text)) found++;
      return { found, total: ceoThreads(st, 'bored').length };
    };
    const d = run(true), u = run(false);
    expect(d.total).toBeGreaterThan(0);
    expect(d.found).toBeGreaterThan(0);
    expect(d.found).toBeLessThan(d.total); // 섞임 — 전부는 아님
    expect(u.found).toBe(0);
  });
});

describe('③ 모의 평가', () => {
  const upToMock = (pop: number, skill: number) => {
    const st = newSave();
    rig(st, skill);
    const mockDay = debutEval.day - S.mock.daysBefore;
    skipTo(st, mockDay - 1, (s) => { s.group.popularity = pop; });
    expect(mockOpen(st, R)).toBeNull(); // 전날까지는 없음
    skipTo(st, mockDay, (s) => { s.group.popularity = pop; });
    return st;
  };
  it('데뷔 평가 10일 전 아침에 열림 · 인기 모자라면 외부 일정 주 추천(카드 없음) · 한 번만', () => {
    const st = upToMock(2, 80);
    const m = mockOpen(st, R)!;
    expect(st.day).toBe(debutEval.day - S.mock.daysBefore);
    expect(m).toMatchObject({ avg: true, pop: false });
    const v = mockView(st, R)!;
    expect(v.rows.map((r) => r.pass)).toEqual([true, false]);
    expect(v.rows.map((r) => r.text)).toEqual([SIGNPOST_TEXT.mock.pass, SIGNPOST_TEXT.mock.short]); // 통과 / 모자람만
    expect(JSON.stringify(v.rows)).not.toMatch(/[0-9]/);
    act.hand.ensure(st);
    expect(mockRecommend(st, R)).toBeNull(); // 아직 안 봄 → 강조 없음
    const cards = st.hand!.cards.length;
    expect(closeMock(st, R)).toBe('pop');
    expect(st.hand!.cards.length).toBe(cards); // 손패에 카드를 넣지 않음
    expect(mockRecommend(st, R)).toEqual({ goal: S.mock.popGoal, kind: 'pop' });
    expect(mockOpen(st, R)).toBeNull();
    expect(closeMock(st, R)).toBeNull(); // 다시 눌러도 그대로
    expect(mockRecommend(st, R)!.goal).toBe(1);
    skipTo(st, st.day + 3, (s) => { s.group.popularity = 2; });
    expect(mockOpen(st, R)).toBeNull(); // 같은 평가 차례에는 다시 안 열림
    expect(mockRecommend(st, R)).not.toBeNull(); // 평가 날까지 강조 유지
  });
  it('본업이 모자라면 합동 영상 주 추천 · 둘 다 되면 추천 없음 · 둘 다 모자라면 인기 먼저', () => {
    const a = upToMock(60, 10);
    expect(mockOpen(a, R)).toMatchObject({ avg: false, pop: true });
    expect(closeMock(a, R)).toBe('skill');
    expect(mockRecommend(a, R)).toEqual({ goal: S.mock.skillGoal, kind: 'skill' });
    const b = upToMock(60, 80);
    expect(mockOpen(b, R)).toMatchObject({ avg: true, pop: true });
    expect(closeMock(b, R)).toBeNull();
    expect(mockRecommend(b, R)).toBeNull();
    const c = upToMock(0, 10);
    expect(closeMock(c, R)).toBe('pop');
    expect(mockRecommend(c, R)!.goal).toBe(S.mock.popGoal);
  });
  it('연장된 재평가 앞에서도 한 번 더(평가 차례마다)', () => {
    const st = upToMock(2, 80);
    closeMock(st, R);
    st.opening!.extensions = 1;
    st.checkpoint.day = st.day + S.mock.daysBefore + 1;
    signpostNight(st, R); // 다음 날 = 평가 10일 전
    st.day += 1;
    expect(mockOpen(st, R)).not.toBeNull();
  });
  it('옛 저장 · 인기 목표가 없는 때는 안 열림', () => {
    const old = oldSave();
    skipTo(old, 10);
    expect(mockOpen(old, R)).toBeNull();
    const st = newSave();
    skipTo(st, 20);
    expect(mockOpen(st, R)).toBeNull();
  });
});

describe('④ 큰 예산 저금 막대 · 회의 잠금', () => {
  const draft = (st: GameState): RoleDraft => {
    const parts = partsOf(st);
    for (const ax of PART_AXES) { const sorted = [...st.members].sort((a, b) => b.skills[ax] - a.skills[ax]); for (const m of st.members) parts[ax][m.id] = '서브'; parts[ax][sorted[0]!.id] = '메인'; parts[ax][sorted[1]!.id] = '리드'; }
    return { leader: st.members[0]!.id, center: st.members[1]!.id, parts };
  };
  function budgetGame(seed = 7): GameState {
    const st = newStoryGame(seed, 'select');
    act.nameCompany(st, '온결엔터');
    act.prologue(st, '한결', 'f', 'nerve');
    for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
    act.confirmTeam(st);
    act.skipTips(st);
    st.company.debutDay = st.day;
    st.opening!.stage = 'done';
    st.calendar = { comebacks: [st.day + 22], day0Weekday: 0 };
    st.phase = 'night';
    act.endDay(st);
    act.team.roles(st, draft(st));
    st.team!.meeting = null;
    st.opening!.flow = 'fixed4';
    openConceptMeeting(st, R, st.activity!.comeback!);
    expect(pickCenter(st, centerId(st)!, null, R)).toBeNull();
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(conceptMeetingOpen(st)!.step).toBe('budget');
    delete conceptMeetingOpen(st)!.trustBefore;
    return st;
  }
  it('목표 = 크게 제작비 + 고정비 1달(신생 약 1400만 · 돈만)', () => {
    const st = budgetGame();
    const t = savingTarget(st, R);
    expect(t).toBe(productionCostAt(st, 'big', R) + Math.round(fixedPerMonth(st.company.tier, R, st.ops?.cuts ?? {}) * S.saving.fixedMonths));
    expect(t).toBeGreaterThan(productionCostAt(st, 'big', R));
  });
  it('회의 예산 단계: 잔고가 모자라면 크게가 잠기고 이유 한 줄 · 넉넉하면 풀림 · 옛 저장은 안 잠김', () => {
    const st = budgetGame();
    st.company.balance = savingTarget(st, R) - 1;
    const lv = budgetView(st, R)!.levels;
    const big = lv.find((l) => l.id === 'big')!;
    expect(big.locked).toBe(true);
    expect(big.lockWhy).toBe(SIGNPOST_TEXT.saving.lockReason);
    expect(lv.filter((l) => l.id !== 'big').every((l) => !l.locked && l.lockWhy === null)).toBe(true);
    expect(bigLocked(st, R)).toBe(true);
    st.company.balance = savingTarget(st, R);
    expect(budgetView(st, R)!.levels.find((l) => l.id === 'big')!.locked).toBe(false);
    delete conceptMeetingOpen(st)!.budgetOn; // 제작 예산 단계가 없는 옛 회의
    st.company.balance = 0;
    expect(bigLocked(st, R)).toBe(false);
  });
  it('첫 콘셉트 회의가 끝나면 대표가 「다음엔 크게」 한 번 · 저금 상태가 켜짐(홈 막대 없음) · 크게 결재 뒤 꺼짐', () => {
    const st = budgetGame();
    expect(savingActive(st)).toBe(false);
    signpostAfterConcept(st, R);
    signpostAfterConcept(st, R); // 두 번 불러도 한 번
    const told = ceoThreads(st, 'saving-told');
    expect(told).toHaveLength(1);
    expect(told[0]!.lines.map((l) => l.text)).toEqual(SIGNPOST_TEXT.ceo.big); // 둘째 줄 = 막대가 차도 결재는 확정이 아님
    expect(savingActive(st)).toBe(true);
    // 크게를 결재받으면 막대가 사라짐
    st.company.balance = 500_000_000;
    st.company.trust = 100;
    expect(submitBudget(st, 'big', R)).toBeNull();
    if (conceptMeetingOpen(st)?.budget?.level === 'big') expect(savingActive(st)).toBe(false);
  });
  it('막대가 처음 차면 대표가 한 번 더 — 차도 결재는 확정이 아니라는 말', () => {
    const st = budgetGame();
    st.company.balance = savingTarget(st, R) - 1; // DEC-164로 목표가 작아져 시작 잔고가 이미 넘을 수 있음 — 회의 전에 목표 아래로
    signpostAfterConcept(st, R);
    st.phase = 'night'; signpostNight(st, R);
    expect(ceoThreads(st, 'saving-full')).toHaveLength(0);
    st.company.balance = savingTarget(st, R);
    signpostNight(st, R);
    signpostNight(st, R);
    expect(ceoThreads(st, 'saving-full')).toHaveLength(1);
  });
  it('진짜 회의 끝(타이틀 정하기)에서 대표 말이 나가고, 보통 · 기본 결재로는 막대가 안 사라짐', () => {
    const st = budgetGame();
    expect(act.team.budget(st, 'basic')).toBeNull();
    expect(ceoThreads(st, 'saving-told')).toHaveLength(0);
    expect(pickTitle(st, 'mass', R)).toBeNull();
    expect(ceoThreads(st, 'saving-told')).toHaveLength(1);
    expect(st.signpost!.bigTold).toBe(st.day);
    expect(savingActive(st)).toBe(true);
  });
  it('옛 회의(옛 저장)에서는 대표 말 · 막대 없음', () => {
    const st = budgetGame();
    st.opening!.flow = undefined;
    signpostAfterConcept(st, R);
    expect(ceoThreads(st, 'saving-told')).toHaveLength(0);
    expect(st.signpost).toBeUndefined();
  });
});

describe('⑤ 튜토리얼 홍보 일(A1: 주간표 예약)', () => {
  const P = S.tutPromo;
  it('규칙에 카드 · 잠금 값이 없고, 글 자리는 예약 이름표 · 대표 한 줄', () => {
    expect(P).not.toHaveProperty('cardDays');
    expect(SIGNPOST_TEXT.promo).toHaveProperty('ceoPoint');
    expect(SIGNPOST_TEXT.promo).toHaveProperty('reserve');
    expect(SIGNPOST_TEXT.promo).not.toHaveProperty('gate');
    expect(SIGNPOST_TEXT.promo).not.toHaveProperty('card');
  });
  it('새 저장만 예약이 있고, 옛 저장 · 시험 판은 없음', () => {
    const st = newSave();
    expect(promoReserve(st, R)).toEqual({ day: P.days[0], task: P.task, approach: P.approach });
    expect(promoReserve(oldSave(), R)).toBeNull();
  });
  it('홍보 일을 마쳤나는 업무 기록만 봄', () => {
    const st = newSave();
    expect(promoDone(st, R)).toBe(false);
    st.processed.push(`d${P.days[0]}:${P.task}.${P.approach}::q`);
    expect(promoDone(st, R)).toBe(true);
  });
  it('7일째 보고 날: 홍보 일을 안 했으면 대표가 한 줄 짚고, 했으면 말 없음 · 옛 저장도 없음', () => {
    const st = newSave();
    skipTo(st, P.days[P.days.length - 1]!);
    act.hand.ensure(st);
    expect(openWeekReport(st)).not.toBeNull();
    expect(promoPoint(st, R)).toBe(SIGNPOST_TEXT.promo.ceoPoint);
    st.processed.push(`d${P.days[0]}:${P.task}.${P.approach}::q`);
    expect(promoPoint(st, R)).toBeNull();
    const old = oldSave();
    skipTo(old, P.days[P.days.length - 1]!);
    expect(promoPoint(old, R)).toBeNull();
  });
  it('하루 시작을 막는 것이 없음 — 안 해도 DAY 7을 시작할 수 있음', () => {
    const st = newSave();
    skipTo(st, P.days[P.days.length - 1]!);
    act.hand.ensure(st);
    expect(act.hand.start(st)).toBe(true);
  });
});
