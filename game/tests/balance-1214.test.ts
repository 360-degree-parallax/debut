// 사용자 2026-12-14 밸런스 4차: 숙소 효과 ×1.5 · 외부 레슨 한도 하나(손패 + 주간표) · 성장 미리보기 · 지친 멤버 연습 관계 비용.
import { bandPoints } from '../src/core/gain-band';
import { describe, expect, it } from 'vitest';
import { act, newStoryGame, R } from '../src/game';
import { ensureHand, lessonsUsed, programsFor, SUPPORT_TEXT } from '../src/core/hand';
import { ensureActivity } from '../src/core/activity';
import { growRange } from '../src/core/homeview';
import { TASKS } from '../src/core/tasks';
import { draft, issue, launch, type Job } from '../src/core/studio';
import type { GameState } from '../src/core/model';
import rulesJson from '../config/rules.json';
import { weekRanking } from '../src/core/activity';
import { endDay } from '../src/core/day';
import { TEST_FIXTURE as F } from '../src/core/config';
import { quickGame } from './activity-sim';

function setup(day = 7, seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.day = day; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  return s;
}
function debuted(day = 20) {
  const s = setup(day);
  s.company.debutDay = 0; s.company.balance = 30_000_000; s.company.trust = 80; s.group.popularity = 45;
  for (const m of s.members) { m.state.stamina = 90; m.state.motivation = 90; m.state.mental = 80; }
  ensureActivity(s, R);
  return s;
}
const lesson = (id: string): Job => ({ task: 'lesson_ext', approach: 'vocal', members: [id] });

describe('숙소 효과 ×1.5(수수료 · 유지비는 그대로)', () => {
  it('단계별 효과 값', () => {
    const L = R.dorm.levels;
    expect(L.map((x) => [x.stamina, x.mental, x.boredomDays, x.motivation, x.chemi])).toEqual([
      [0, 0, 0, 0, 0], [3, 1.5, 3, 0.75, 0.3], [6, 3, 6, 1.5, 0.6], [9, 4.5, 10.5, 2.25, 0.9],
    ]);
    expect(L.map((x) => [x.fee, x.upkeep])).toEqual([[0, 0], [1500000, 150000], [4000000, 350000], [9000000, 700000]]);
  });
});

describe('외부 레슨 주 한도: 손패 길과 주간표 길이 한 셈', () => {
  it('주간표에서 둘을 잡으면 셋째는 같은 이유 글로 막힘', () => {
    const s = debuted();
    const [a, b] = s.members.map((m) => m.id);
    const w = draft(s, R);
    w.jobs = [lesson(a!), lesson(b!)];
    expect(issue(s, w, R)).toBe('');
    w.jobs = [lesson(a!), lesson(b!), lesson(a!)];
    expect(issue(s, w, R)).toBe(SUPPORT_TEXT.ui.lessonLimit);
  });
  it('이번 주 손패 길로 하나 마쳤으면 주간표에서는 하나만 더', () => {
    const s = debuted();
    const w0 = Math.floor(s.day / 7) * 7;
    s.processed.push(`d${w0}:lesson_ext.vocal:T01:q0`);
    expect(lessonsUsed(s, R)).toBe(1);
    const a = s.members[0]!.id;
    const w = draft(s, R);
    w.jobs = [lesson(a)];
    expect(issue(s, w, R)).toBe('');
    w.jobs = [lesson(a), lesson(a)];
    expect(issue(s, w, R)).toBe(SUPPORT_TEXT.ui.lessonLimit);
  });
  it('주간표로 마친 레슨도 손패 길의 줄을 닫음(둘 마치면 limit) · 다음 주에는 다시 열림', () => {
    const s = debuted(15);
    const a = s.members[0]!.id;
    const w = draft(s, R);
    w.jobs = [lesson(a), lesson(a)];
    expect(issue(s, w, R)).toBe('');
    expect(launch(s, w, R)).toBe(true);
    act.start(s);
    for (let n = 0; n < 20 && s.phase === 'running'; n++) { for (const i of s.incidents) i.status = 'done'; if (s.chat) s.chat.call = null; act.finishAll(s); }
    expect(s.processed.filter((p) => /^d\d+:lesson_ext\./.test(p)).length).toBe(2);
    const morning = (day: number) => { s.day = day; s.hand = null; s.studio = undefined; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R); };
    morning(16); // 같은 주(14~20) 다음 날 아침
    expect(lessonsUsed(s, R)).toBe(2);
    expect(programsFor(s, R).find((p) => p.task === 'lesson_ext')).toMatchObject({ ok: false, why: 'limit' }); // 손패 길
    const w2 = draft(s, R);
    w2.jobs = [lesson(a)];
    expect(issue(s, w2, R)).toBe(SUPPORT_TEXT.ui.lessonLimit); // 주간표 길
    morning(21); // 다음 주
    expect(lessonsUsed(s, R)).toBe(0);
    const w3 = draft(s, R);
    w3.jobs = [lesson(a)];
    expect(issue(s, w3, R)).toBe('');
  });
});

describe('성장 미리보기(homeview.growRange)가 실제 성장 계수(fieldFactor · top)를 따름', () => {
  const task = TASKS.find((t) => t.id === 'field_shoot')!;
  const approach = task.approaches[0]!.id;
  it('현장 업무의 매혹은 fieldFactor를 씀(연습 계수 0.3이 아님)', () => {
    const a = growRange('field_shoot', approach, R)!;
    const slow = { ...R, growth: { ...R.growth, fieldFactor: {} } } as typeof R;
    const b = growRange('field_shoot', approach, slow)!;
    expect(a[1]).toBeGreaterThan(b[1]);
  });
  it('기준 실력이 top.from 이상이면 둔화가 걸림(기준 거리에서 가장 높은 실력이 문턱 이상일 때)', () => {
    const hi = growRange('train_solo', TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, R)!;
    const low = { ...R, growth: { ...R.growth, top: { from: 60, factor: 0.5 } } } as typeof R;
    const slowed = growRange('train_solo', TASKS.find((t) => t.id === 'train_solo')!.approaches[0]!.id, low)!;
    expect(slowed[1]).toBeLessThan(hi[1]);
    // DEC-408: 폭을 옮기기 전 값이 절반이 됨 → 범위 안의 자리도 그만큼 내려감
    const B = R.growth.band!, raw = -B.mainScale * Math.log(1 - (hi[1] - B.main[0]) / (B.main[1] - B.main[0]));
    expect(Math.abs(slowed[1] - bandPoints(raw * 0.5, 'main', R))).toBeLessThanOrEqual(1); // 둘 다 정수로 반올림한 값
  });
});

describe('지친 멤버에게 연습을 시키면 신뢰도 −1 · 경계심 +1', () => {
  const run = (s: GameState) => { expect(act.hand.start(s)).toBe(true); for (let i = 0; i < 20 && s.phase === 'running'; i++) act.finishAll(s); };
  const rel = (s: GameState, id: string) => ({ ...s.rel.mgr[id]! });
  it('값은 rules.json raising.overwork(가안)', () => {
    const o = (R.raising as unknown as { overwork: { staminaBelow: number; rapport: number; guard: number } }).overwork;
    expect(o).toMatchObject({ staminaBelow: 30, rapport: -1, guard: 1 });
  });
  it('체력 30 미만 멤버만 영향 · 쉬어 있으면 없음', () => {
    const s = debuted();
    s.hand!.cards = [];
    const [tired, fine] = s.members.map((m) => m.id) as [string, string];
    for (const m of s.members) m.state.stamina = 90;
    s.members.find((m) => m.id === tired)!.state.stamina = 20;
    s.members.find((m) => m.id === fine)!.state.stamina = 40; // 문턱 위
    const before = { t: rel(s, tired), f: rel(s, fine) };
    act.hand.fixed(s, 'am', { type: 'practice' });
    // 오후는 체력이 넉넉한 셋째 멤버 혼자 쉼: 지친 멤버까지 쉬면 restCare(경계심 −2)가 따로 붙음(전에는 점심 사건으로 오후가 돌지 않았음)
    act.hand.fixed(s, 'pm', { type: 'rest', approach: 'one', member: s.members[2]!.id });
    run(s);
    const after = { t: rel(s, tired), f: rel(s, fine) };
    expect(after.t.rapport - before.t.rapport).toBeCloseTo(-1, 5);
    expect(after.t.guard - before.t.guard).toBeCloseTo(1, 5);
    expect(after.f.rapport).toBeCloseTo(before.f.rapport, 5);
    expect(after.f.guard).toBeCloseTo(before.f.guard, 5);
  });
  it('연습이 아닌 일(쉬기)에서는 관계 비용이 없음 — 지친 멤버 쉬기는 경계심이 내려감(DEC-159 restCare)', () => {
    const s = debuted();
    s.hand!.cards = [];
    const id = s.members[0]!.id;
    s.members[0]!.state.stamina = 10;
    const before = rel(s, id);
    act.hand.fixed(s, 'am', { type: 'rest', approach: 'dorm', member: null });
    act.hand.fixed(s, 'pm', { type: 'rest', approach: 'dorm', member: null });
    run(s);
    const after = rel(s, id);
    expect(after.rapport).toBeCloseTo(before.rapport, 5);
    expect(after.guard).toBeLessThan(before.guard);
  });
});

describe('성장 값(매력 현장 · 900점 위 둔화) — 가안 · 사용자 2026-12-14 밸런스 결정', () => {
  it('fieldFactor.allure 2.2 · top 그대로(from 90 · 0.7) · 출처 · 상태', () => {
    expect(R.growth.fieldFactor!.allure).toBe(2.2);
    expect(R.growth.top).toEqual({ from: 90, factor: 0.7 });
    const g = (rulesJson as unknown as { member: { growth: { status: string; source: string } } }).member.growth;
    expect(g.status).toBe('가안');
    expect(g.source).toContain('사용자 2026-12-14 밸런스 결정');
  });
});

describe('신인 가산 · 음원 가중(데뷔 활동에서도 1위가 가능하게)', () => {
  it('값', () => {
    expect(R.activity.ranking.music).toBe(1.5);
    expect(R.activity.ranking.rookie).toEqual({ cycles: 1, boost: 1.37 });
    const k = (rulesJson as unknown as { activity: { ranking: { status: string; source: string } } }).activity.ranking;
    expect(k.status).toBe('가안');
    expect(k.source).toContain('사용자 2026-12-14 밸런스 결정');
  });
  it('활동 번호가 cycles 이하일 때만 우리 점수에 boost를 곱함(경쟁 팀 점수는 그대로)', () => {
    const st = quickGame(7);
    const C0 = F.calendar.comebacks[0]!;
    for (let i = 0; i < C0 + 5; i++) endDay(st, R, F);
    const a = st.activity!;
    const none = { ...R, activity: { ...R.activity, ranking: { ...R.activity.ranking, rookie: { cycles: 1, boost: 1 } } } } as typeof R;
    const us = (r: ReturnType<typeof weekRanking>) => r.list.find((e) => e.us)!.score;
    const rivals = (r: ReturnType<typeof weekRanking>) => r.list.filter((e) => !e.us).map((e) => e.score);
    expect(a.cycle).toBe(1);
    const x = weekRanking(st, a, 0, R), y = weekRanking(st, a, 0, none);
    expect(us(x) / us(y)).toBeCloseTo(1.37, 8);
    expect(rivals(x)).toEqual(rivals(y));
    a.cycle = 2; // 두 번째 활동부터는 가산 없음
    expect(us(weekRanking(st, a, 0, R)) / us(weekRanking(st, a, 0, none))).toBeCloseTo(1, 8);
  });
});
