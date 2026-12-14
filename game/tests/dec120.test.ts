// DEC-120 ④ 익숙함 · ⑤ 조합 보너스 · ⑥ 주간 요청(엔진 + 화면용 순수 함수). 화면은 아직 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { calOf, weekday } from '../src/core/calendar';
import { finishAll } from '../src/core/day';
import { applyEvent } from '../src/core/events';
import { ensureHand, placeFixed, previewOrder, slotPlans, slotTakenByIncident, startHandDay } from '../src/core/hand';
import { CORE_SKILLS, type GameState, type SlotId } from '../src/core/model';
import { closeWeekReport, confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import {
  askLabel, askResults, asksNight, comboPreview, familiarNight, familiarity, markAskResultsSeen, previewGrowth,
  raisingText, recordTaskDone, shapeTaskResult, taskFamiliarity, weeklyAsks,
} from '../src/core/raising';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { PREVIEW_FIELDS, previewTask, resolveTask, type TaskResult } from '../src/core/tasks';
import { act, newStoryGame } from '../src/game';
import type { Rules } from '../src/core/config';

const ids = F.memberIds;
const RR = R.raising;
const fresh = (seed = 7) => newGame(seed, ids, R, F);
const [A, B] = ids as [string, string];
let uid = 0;
/** 업무 하나를 엔진 순서대로(판정 → 익숙함 배율 · 조합 → 반영 → 기록). pre = 배율 전 성장 합, post = 배율 뒤 */
function doTask(st: GameState, task: string, approach: string, members: string[], slot?: SlotId) {
  const rng = new Rng(st.rng);
  const res: TaskResult = resolveTask(st, { uid: `t${uid++}`, task, approach, members, ...(slot ? { slot } : {}) }, st.minute, rng, R);
  st.rng = rng.state;
  const growth = (r: TaskResult) => r.event.deltas.filter((d) => d.kind === 'skill').reduce((a, d) => a + (d.kind === 'skill' ? d.by : 0), 0);
  const pre = growth(res);
  shapeTaskResult(st, res, R);
  const post = growth(res);
  applyEvent(st, res.event, R);
  recordTaskDone(st, res, R);
  return { res, pre, post };
}
const night = (st: GameState) => { familiarNight(st, R); st.day += 1; };

describe('④ 익숙함', () => {
  it('값은 규칙 표에 있다(가안 · 출처 DEC-120)', () => {
    expect(RR.familiarity.mults).toEqual([1, 0.9, 0.8, 0.65]); // DEC-126: [1,0.8,0.6,0.4] → 반복 함정 완화
    const raw = (R as unknown as { raising: unknown }).raising;
    expect(raw).toBeTruthy();
  });

  it('같은 업무를 이어서 하면 성장 배율이 1 · 0.9 · 0.8 · 0.65로 줄고(DEC-126) 바닥에서 멈춤', () => {
    const st = fresh();
    const seen: number[] = [];
    for (let i = 0; i < 6; i++) {
      expect(familiarity(st, A, 'train_solo', R, 'vocal').mult).toBe(RR.familiarity.mults[Math.min(i, 3)]);
      const { pre, post } = doTask(st, 'train_solo', 'vocal', [A]);
      if (pre > 0) seen.push(post / pre);
    }
    expect(seen.length).toBeGreaterThanOrEqual(3);
    seen.slice(0, 4).forEach((r, i) => expect(r).toBeCloseTo(RR.familiarity.mults[i]!, 6));
    expect(familiarity(st, A, 'train_solo', R, 'vocal')).toEqual({ level: 3, mult: 0.65 });
  });

  it('멤버마다 · 키우는 축마다 따로 셈(보컬 → 댄스는 다른 연습)', () => {
    const st = fresh();
    doTask(st, 'train_solo', 'vocal', [A]);
    doTask(st, 'train_solo', 'vocal', [A]);
    expect(familiarity(st, A, 'train_solo', R, 'vocal').level).toBe(2);
    expect(familiarity(st, A, 'train_solo', R, 'dance').level).toBe(0);
    expect(familiarity(st, B, 'train_solo', R, 'vocal').level).toBe(0);
    expect(familiarity(st, A, 'train_solo', R).level).toBe(2); // 방식을 모르면 가장 익숙한 축
  });

  it('체력 같은 다른 효과는 안 줄고, 쉬기 · 연습 맡기기는 세지 않음', () => {
    const st = fresh();
    for (let i = 0; i < 4; i++) {
      const rng = new Rng(st.rng);
      const res = resolveTask(st, { uid: `s${uid++}`, task: 'train_solo', approach: 'vocal', members: [A] }, st.minute, rng, R);
      st.rng = rng.state;
      const other = JSON.stringify(res.event.deltas.filter((d) => d.kind !== 'skill' && d.kind !== 'mgr')); // 관계(mgr)는 지친 멤버 연습의 신뢰도 · 경계심(raising.overwork)이 붙을 수 있어 뺌
      shapeTaskResult(st, res, R); // 배율 적용 전후로 성장 말고는 같음
      expect(JSON.stringify(res.event.deltas.filter((d) => d.kind !== 'skill' && d.kind !== 'mgr'))).toBe(other);
      applyEvent(st, res.event, R); recordTaskDone(st, res, R);
    }
    for (let i = 0; i < 4; i++) { doTask(st, 'rest_dorm', 'dorm', []); doTask(st, 'practice_group', 'routine', []); }
    expect(taskFamiliarity(st, 'rest_dorm', [], R)).toBeNull();
    expect(taskFamiliarity(st, 'practice_group', [], R)).toBeNull();
    expect(taskFamiliarity(st, 'care_talk', [A], R)).toBeNull();
    expect(st.raising!.fam[A]!['rest_dorm']).toBeUndefined();
  });

  it('전원 업무는 전원이 함께 익숙해짐 · taskFamiliarity는 가장 익숙한 멤버 기준', () => {
    const st = fresh();
    doTask(st, 'field_shoot', 'tight', []);
    for (const id of ids) expect(familiarity(st, id, 'field_shoot', R).level).toBe(1);
    doTask(st, 'train_solo', 'vocal', [A]);
    doTask(st, 'train_solo', 'vocal', [A]);
    expect(taskFamiliarity(st, 'train_solo', [A, B], R, 'vocal')).toEqual({ level: 2, mult: 0.8 });
    expect(taskFamiliarity(st, 'train_solo', [B], R, 'vocal')).toEqual({ level: 0, mult: 1 });
  });

  it('회복: 안 한 날마다 −1 · 한 날은 그대로 · 쉬는 업무를 한 날은 −1 더 · 0이 되면 지움', () => {
    const st = fresh();
    for (let i = 0; i < 4; i++) doTask(st, 'train_solo', 'vocal', [A]);
    night(st); // 한 날 → 그대로(cap 4)
    expect(st.raising!.fam[A]!['train_solo:vocal']!.n).toBe(4);
    night(st); expect(st.raising!.fam[A]!['train_solo:vocal']!.n).toBe(3);
    doTask(st, 'rest_dorm', 'dorm', []);
    night(st); expect(st.raising!.fam[A]!['train_solo:vocal']!.n).toBe(1); // 안 한 날 −1 + 쉬는 날 −1
    night(st);
    expect(st.raising!.fam[A]).toBeUndefined();
    expect(familiarity(st, A, 'train_solo', R, 'vocal')).toEqual({ level: 0, mult: 1 });
  });

  it('성장이 없는 업무 · 특별 훈련 업무는 미리보기에도 익숙함이 없음 · 성장 미리보기는 배율만(크기 없음)', () => {
    const st = fresh();
    doTask(st, 'train_solo', 'vocal', [A]);
    const p = previewTask(st, { task: 'train_solo', approach: 'vocal', members: [A] }, R)!;
    expect(p.familiar).toEqual({ level: 1, mult: 0.9 });
    expect(Object.keys(p).every((k) => (PREVIEW_FIELDS as string[]).includes(k))).toBe(true);
    expect(previewTask(st, { task: 'care_talk', approach: 'listen', members: [A] }, R)!.familiar).toBeNull();
    expect(previewTask(st, { task: 'train_drill', approach: 'order', members: ids.slice(0, 4) }, R)?.familiar ?? null).toBeNull();
    const g = previewGrowth(st, { task: 'train_solo', approach: 'vocal', members: [A] }, R);
    expect(g).toEqual([{ member: A, skill: 'vocal', level: 1, mult: 0.9 }]);
    expect(previewGrowth(st, { task: 'rest_dorm', approach: 'dorm', members: [] }, R)).toEqual([]);
    expect(previewGrowth(st, { task: 'practice_group', approach: 'routine', members: [] }, R)).toEqual([]);
  });

  it('저장 · 불러오기에 남고 옛 저장(칸 없음)은 빈 값으로 읽음', () => {
    const st = fresh();
    doTask(st, 'train_solo', 'vocal', [A]);
    const back = deserialize(serialize(st));
    expect(familiarity(back, A, 'train_solo', R, 'vocal').level).toBe(1);
    const old = JSON.parse(serialize(st)); delete old.raising;
    const o = deserialize(JSON.stringify(old));
    expect(o.raising).toBeUndefined();
    expect(familiarity(o, A, 'train_solo', R, 'vocal')).toEqual({ level: 0, mult: 1 });
    expect(weeklyAsks(o)).toEqual([]);
    expect(() => familiarNight(o, R)).not.toThrow();
    doTask(o, 'train_solo', 'vocal', [A]);
    expect(familiarity(o, A, 'train_solo', R, 'vocal').level).toBe(1);
  });
});

describe('⑤ 조합 보너스', () => {
  it('정해진 짝만 · 방식을 가리는 짝은 방식까지 맞아야 함 · 순서가 거꾸로면 없음', () => {
    const st = fresh();
    expect(RR.combo.pairs.length).toBeGreaterThanOrEqual(4);
    expect(RR.combo.pairs.length).toBeLessThanOrEqual(6);
    expect(comboPreview(st, { task: 'train_solo', approach: 'vocal' }, { task: 'train_variety', approach: 'camera' }, R)).toMatchObject({ id: 'vocal_stage', labelKey: 'combo.vocal_stage', gains: ['stage'] });
    expect(comboPreview(st, 'train_solo', 'train_variety', R)).toBeNull(); // 방식 모름
    expect(comboPreview(st, { task: 'train_solo', approach: 'dance' }, { task: 'train_variety', approach: 'camera' }, R)).toBeNull();
    expect(comboPreview(st, 'practice_group', 'rest_dorm', R)).toMatchObject({ id: 'practice_rest', gains: ['stamina'] });
    expect(comboPreview(st, 'rest_dorm', 'practice_group', R)).toBeNull();
    expect(comboPreview(st, 'train_variety', 'pr_fan', R)).toMatchObject({ id: 'variety_fan' });
    expect(comboPreview(st, 'care_talk', 'train_solo', R)).toMatchObject({ id: 'talk_practice' });
    expect(comboPreview(st, 'co_report', 'ext_meeting', R)).toMatchObject({ id: 'report_meeting' });
    expect(comboPreview(st, 'co_report', 'co_ceo', R)).toBeNull();
    for (const c of RR.combo.pairs) expect(raisingText(`combo.${c.id}`).length).toBeGreaterThan(1);
  });

  it('오전 → 오후 짝이면 오후 결과에 공개 값 보너스(연습 → 휴식 = 체력 더) · 짝이 아니면 없음', () => {
    const st = fresh();
    const base = doTask(st, 'rest_dorm', 'dorm', [], 'pm').res.event.deltas.filter((d) => d.kind === 'state' && d.stat === 'stamina').reduce((a, d) => a + (d.kind === 'state' ? d.by : 0), 0);
    expect(doTask(st, 'rest_dorm', 'dorm', [], 'pm').res.combo).toBeUndefined();
    doTask(st, 'practice_group', 'routine', [], 'am');
    const r = doTask(st, 'rest_dorm', 'dorm', [], 'pm').res;
    expect(r.combo).toEqual({ id: 'practice_rest', labelKey: 'combo.practice_rest' });
    const sta = r.event.deltas.filter((d) => d.kind === 'state' && d.stat === 'stamina').reduce((a, d) => a + (d.kind === 'state' ? d.by : 0), 0);
    expect(sta - base).toBeCloseTo(RR.combo.pairs.find((c) => c.id === 'practice_rest')!.bonus['m.stamina']! * st.members.length, 6);
    // 한 번 쓰면 사라짐
    expect(doTask(st, 'rest_dorm', 'dorm', [], 'pm').res.combo).toBeUndefined();
    // 어제 오전은 안 침
    doTask(st, 'practice_group', 'routine', [], 'am');
    st.day += 1;
    expect(doTask(st, 'rest_dorm', 'dorm', [], 'pm').res.combo).toBeUndefined();
  });

  it('조합 보너스는 익숙함으로 줄지 않고(성장 배율 뒤에 더함) 판정이 성공 이상일 때만', () => {
    const st = fresh();
    for (let i = 0; i < 4; i++) doTask(st, 'train_variety', 'camera', [A]);
    doTask(st, 'train_solo', 'vocal', [A], 'am');
    const out = doTask(st, 'train_variety', 'camera', [A], 'pm');
    const good = out.res.roll.grade === 'great' || out.res.roll.grade === 'success';
    expect(!!out.res.combo).toBe(good);
    if (good) expect(out.post).toBeGreaterThan(out.pre * 0.4); // 보너스가 더해짐
  });

  it('하루 흐름(startHandDay · finishAll)에서 붙고 칸 계획(slotPlans)이 미리 알려 줌', () => {
    const st = fresh(11);
    ensureHand(st, R);
    placeFixed(st, 'am', { type: 'practice' });
    placeFixed(st, 'pm', { type: 'rest', approach: 'dorm', member: null });
    const plans = slotPlans(st, R);
    expect(plans[0]!.combo).toBeNull();
    expect(plans[1]!.combo).toMatchObject({ id: 'practice_rest' });
    startHandDay(st, R);
    const rs: TaskResult[] = [];
    for (let g = 0; g < 10 && st.phase === 'running'; g++) { rs.push(...finishAll(st, R)); slotTakenByIncident(st, R); }
    const pm = rs.find((r) => r.order.slot === 'pm');
    if (pm) expect(pm.combo?.id).toBe('practice_rest');
    expect(previewOrder(st, { task: 'train_solo', approach: 'vocal', members: [A] }, R, 'am')!.familiar).toEqual({ level: 0, mult: 1 });
  });
});

// ── ⑥ 주간 요청 ──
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
const clearUrgent = (st: GameState) => { for (const i of st.incidents) if (i.status === 'open') i.status = 'done'; if (st.chat) st.chat.call = null; };
const pass = (st: GameState) => { clearUrgent(st); if (st.opening?.weekReport && !st.opening.weekReport.closed) closeWeekReport(st); st.phase = 'night'; act.endDay(st); };
/** 다음 날로 한 번씩 · 보고 싶은 일이 생기면 멈춤 */
const walk = (st: GameState, until: (s: GameState) => boolean, max = 60) => { for (let i = 0; i < max && !until(st); i++) pass(st); };
const wd = (st: GameState, day = st.day) => weekday(day, calOf(st, F));
const asksOf = (st: GameState) => st.raising?.asks;

describe('⑥ 주간 요청', () => {
  it('옛 저장: 다음 월요일 아침에 1~2개 · 같은 판은 같은 요청(결정적)', () => {
    const a = oldSave(), b = oldSave();
    walk(a, (s) => weeklyAsks(s).length > 0);
    walk(b, (s) => weeklyAsks(s).length > 0);
    const w = weeklyAsks(a);
    expect(w.length).toBeGreaterThanOrEqual(1);
    expect(w.length).toBeLessThanOrEqual(2);
    expect(wd(a)).toBe(0);
    expect(a.day).toBe(b.day);
    expect(weeklyAsks(b)).toEqual(w);
    for (const x of w) {
      expect(x.done).toBe(0);
      expect(x.need).toBeGreaterThanOrEqual(1);
      expect(x.who === 'ceo' || ids.includes(x.who) || a.members.some((m) => m.id === x.who)).toBe(true);
      expect(x.labelKey).toBe(`ask.${x.who === 'ceo' ? 'ceo' : 'member'}.${x.kind}`);
      expect(askLabel(a, x).length).toBeGreaterThan(1);
    }
    expect(asksOf(a)!.end).toBe(a.day + 7);
  });

  it('시드마다 다름 · 생성이 게임 난수 상태를 흔들지 않음', () => {
    const sig = (seed: number) => { const s = oldSave(seed); walk(s, (x) => weeklyAsks(x).length > 0); return JSON.stringify(weeklyAsks(s).map((x) => [x.who, x.kind, x.need])); };
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(sig)).size).toBeGreaterThan(1);
    const st = oldSave();
    walk(st, (s) => wd(s) === 3, 30); // 요일은 어느 날이든 — 아래는 생성 전후 난수 비교
    const rng = st.rng;
    const copy = deserialize(serialize(st));
    st.raising = null; copy.raising = null;
    asksNight(st, R, F); asksNight(copy, R, F);
    expect(st.rng).toBe(rng);
    expect(copy.rng).toBe(rng);
  });

  it('새 저장: DAY 8(날 7) 전엔 없고, 첫 요청은 그 뒤 첫 월요일부터 한 주 통째로(사용자 확정)', () => {
    const st = newSave();
    walk(st, (s) => weeklyAsks(s).length > 0 || s.day > 30, 40);
    const a = asksOf(st);
    expect(a).toBeTruthy();
    expect(a!.start).toBeGreaterThanOrEqual(RR.asks.newSaveStartDay);
    expect(a!.end - a!.start).toBe(7);
    expect(wd(st, a!.start)).toBe(0);
    expect(wd(st, a!.end)).toBe(0);
    for (const x of weeklyAsks(st)) expect(x.need).toBeLessThanOrEqual(Math.ceil((a!.end - a!.start) / 2));
  });

  it('진행: 맞는 칸을 마칠 때마다 +1 · 한 명 요청은 그 멤버 칸만 · 승급 없이 need에서 멈춤', () => {
    const st = fresh();
    st.mode = 'active';
    st.raising = { fam: {}, restDay: -1, am: null, asks: { start: 0, end: 7, void: false, seen: true, last: [], list: [
      { id: 'a0', who: A, kind: 'vocal', need: 2, done: 0 }, { id: 'a1', who: 'ceo', kind: 'rest', need: 1, done: 0 },
    ] } };
    doTask(st, 'train_solo', 'dance', [A]); // 방식 다름
    doTask(st, 'train_solo', 'vocal', [B]); // 다른 멤버
    expect(weeklyAsks(st).map((x) => x.done)).toEqual([0, 0]);
    doTask(st, 'train_solo', 'vocal', [A]);
    doTask(st, 'rest_dorm', 'dorm', []);
    expect(weeklyAsks(st).map((x) => x.done)).toEqual([1, 1]);
    doTask(st, 'train_solo', 'vocal', [A]); doTask(st, 'train_solo', 'vocal', [A]); doTask(st, 'rest_out', 'out', []);
    expect(weeklyAsks(st).map((x) => x.done)).toEqual([2, 1]);
  });

  const setup = (list: { who: string; kind: string; need: number; done: number }[]) => {
    const st = oldSave();
    walk(st, (s) => weeklyAsks(s).length > 0);
    const a = asksOf(st)!;
    a.list = list.map((x, i) => ({ id: `t${i}`, ...x }));
    return { st, a };
  };
  const toWeekEnd = (st: GameState, end: number) => { while (st.day < end) pass(st); };

  it('주 끝: 채우면 보상(대표 요청 = 돈 · 신임) · 못 채우면 작은 벌(멤버 요청 = 기분) · 글 키만', () => {
    const { st, a } = setup([{ who: 'ceo', kind: 'rest', need: 1, done: 1 }, { who: 'x', kind: 'vocal', need: 2, done: 0 }]);
    a.list[1]!.who = st.members[0]!.id;
    const end = a.end;
    toWeekEnd(st, end - 1);
    expect(weeklyAsks(st).length).toBe(2);
    expect(askResults(st)).toEqual([]);
    clearUrgent(st); st.phase = 'night'; act.endDay(st);
    expect(st.day).toBe(end);
    const res = askResults(st);
    expect(res.map((x) => [x.kind, x.ok, x.outcomeKey])).toEqual([['rest', true, 'ask.reward.ceo'], ['vocal', false, 'ask.miss.member']]);
    expect(Object.keys(res[0]!).sort()).toEqual(['id', 'kind', 'labelKey', 'ok', 'outcomeKey', 'who']);
    expect(st.processed.some((p) => p.endsWith(':ask:t0'))).toBe(true);
    expect(st.processed.some((p) => p.endsWith(':ask:t1'))).toBe(true);
    expect(raisingText('ask.reward.ceo').length).toBeGreaterThan(1);
    expect(raisingText('ask.miss.member', { 이름: '가온' })).toContain('가온');
    markAskResultsSeen(st);
    expect(askResults(st)).toEqual([]);
    // 같은 날 새 요청(월요일)
    expect(weeklyAsks(st).length).toBeGreaterThanOrEqual(1);
  });

  it('보상 · 벌의 효과가 실제로 반영됨(규칙 표 값)', () => {
    const st = fresh();
    const m = st.members[0]!;
    const before = { bal: st.company.balance, trust: st.company.trust, mot: m.state.motivation, mental: m.state.mental };
    const { settleForTest } = { settleForTest: (ok: boolean, who: string, day = 1) => {
      st.raising = { fam: {}, restDay: -1, am: null, asks: { start: 0, end: 1, void: false, seen: true, last: [], list: [{ id: 'z', who, kind: who === 'ceo' ? 'rest' : 'talk', need: 1, done: ok ? 1 : 0 }] } };
      st.mode = 'active'; st.day = day;
      asksNight(st, R, F);
    } };
    settleForTest(true, 'ceo');
    expect(st.company.balance).toBe(before.bal + RR.asks.reward.ceo['co.balance']! * (R.company.workIncome ?? 1)); // 돈 +는 업무 수입 배율을 따름(events.ts)
    expect(st.company.trust).toBeCloseTo(before.trust + RR.asks.reward.ceo['co.trust']!, 6);
    settleForTest(false, 'ceo', 3);
    expect(st.company.trust).toBeLessThan(before.trust + RR.asks.reward.ceo['co.trust']!);
    settleForTest(true, m.id, 5);
    expect(m.state.mental).toBeGreaterThan(before.mental);
    const mot = m.state.motivation; settleForTest(false, m.id, 9);
    expect(m.state.motivation).toBeLessThan(mot);
    expect(askResults(st).map((x) => x.outcomeKey)).toEqual(['ask.miss.member']);
  });

  it('공백기 주간 모드가 끼면 그 주 요청은 없던 일 · 떠난 멤버 요청은 건너뜀', () => {
    const { st, a } = setup([{ who: 'ceo', kind: 'rest', need: 1, done: 0 }]);
    const bal = st.company.balance;
    st.mode = 'offseason';
    asksNight(st, R, F);
    expect(weeklyAsks(st)).toEqual([]);
    st.mode = 'active';
    a.end = st.day;
    asksNight(st, R, F);
    expect(askResults(st)).toEqual([]);
    expect(st.company.balance).toBe(bal);
    const { st: s2, a: a2 } = setup([{ who: 'gone', kind: 'talk', need: 1, done: 0 }]);
    a2.end = s2.day;
    asksNight(s2, R, F);
    expect(askResults(s2)).toEqual([]);
  });

  it('저장 · 불러오기에 남음 · 요청 데이터는 자리글 + codex 표시', () => {
    const { st } = setup([{ who: 'ceo', kind: 'rest', need: 1, done: 0 }]);
    const back = deserialize(serialize(st));
    expect(weeklyAsks(back)).toEqual(weeklyAsks(st));
    for (const k of RR.asks.kinds) for (const w of k.who) expect(raisingText(`ask.${w}.${k.id}`).length, k.id).toBeGreaterThan(1);
    expect(raisingText('ask.없는.키')).toBe('ask.없는.키');
  });

  it('보기(화면용)에 숨김 값 낱말이 없음', () => {
    const { st } = setup([{ who: 'ceo', kind: 'rest', need: 1, done: 0 }]);
    const s = JSON.stringify([weeklyAsks(st), previewGrowth(st, { task: 'train_solo', approach: 'vocal', members: [st.members[0]!.id] }, R), comboPreview(st, 'practice_group', 'rest_dorm', R)]);
    for (const w of ['rapport', 'guard', 'chemi', 'combi', 'crack', 'loyal', 'temper', 'speech', 'potential', 'sense']) expect(s).not.toContain(w);
  });
});

void CORE_SKILLS; void (null as unknown as Rules);
