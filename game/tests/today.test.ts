// 오늘 화면(DEC-100 P0-2 · P0-4): 선택 전 미리 보기 = 실행 판정 · 미리 보기는 순수 · 보이는 칸만 ·
// 칸 모드 시간 · 아침 목표/위험/멤버 줄 · 진행 중 관찰 · 결과 변화 고르기 · 밤 요약 · 연출과 상관없이 같은 결과.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, endDay, finishAll } from '../src/core/day';
import { ensureHand, placeCard, placeFixed, previewOrder, slotPlans, slotTakenByIncident, startHandDay } from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { confirmTeam, finishPrologue, newOpeningGame, togglePick } from '../src/core/opening';
import { Rng } from '../src/core/rng';
import { serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { PREVIEW_FIELDS, TASKS, approachOpen, previewTask, resolveTask } from '../src/core/tasks';
import {
  memberChips, nightView, rankChanges, recentGain, runStrong, runView, todayGoal, todayRisks, tomorrowGoal, yesterdayLine, TODAY_TEXT,
} from '../src/core/today';
import { act, newTestGame } from '../src/game';

const fresh = (seed = 7) => { const st = newGame(seed, F.memberIds, R, F); ensureHand(st, R); return st; };
const snap = (st: GameState) => JSON.stringify({ ...st, lastReal: null });

function answerBlocking(st: GameState) {
  for (const inc of openIncidents(st).filter((i) => i.blocking)) {
    const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
    const rng = new Rng(st.rng);
    chooseIncident(st, inc.uid, opt.id, rng, R);
    st.rng = rng.state;
  }
}
/** 창업 판 1일째(손패 열림, 방식 고르기는 아직 잠김). */
function openingDay1(seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  st.phase = 'night';
  endDay(st, R, F);
  ensureHand(st, R);
  return st;
}

describe('선택 전 미리 보기 = 실행 판정', () => {
  it('모든 업무 · 열린 방식: previewTask.chance = resolveTask의 roll.target(같은 상태)', () => {
    const st = fresh(3);
    st.manager.energy = 55; // 기력 벌점 구간도 같이
    const ids = st.members.map((m) => m.id);
    let n = 0;
    for (const t of TASKS) for (const a of t.approaches) {
      if (!approachOpen(st, a, R)) continue;
      const members = ids.slice(0, t.arity);
      const p = previewTask(st, { task: t.id, approach: a.id, members }, R)!;
      const res = resolveTask(st, { uid: 'x', task: t.id, approach: a.id, members }, 600, new Rng(1), R);
      expect(p.chance).toBe(t.nocheck ? null : res.roll.target); // DEC-129 돈으로 사는 업무는 판정 없음
      n++;
    }
    expect(n).toBeGreaterThan(30);
  });

  it('게임 층(결과 카드): 오전 칸 미리 보기 가능성 = 결과 카드 주사위 기준', () => {
    const st = newTestGame(21);
    const card = st.hand!.cards.find((c) => c.task !== 'practice_group')!;
    act.hand.place(st, 'am', card.uid);
    act.hand.fixed(st, 'pm', { type: 'practice' });
    const want = slotPlans(st, R)[0]!.preview!.chance;
    act.hand.start(st);
    for (let g = 0; g < 20 && st.phase === 'running'; g++) { act.finishAll(st); for (const inc of openIncidents(st).filter((i) => i.blocking)) act.choose(st, inc.uid, incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!.id); }
    const c = st.results.find((x) => x.slot === 'am' && x.roll);
    if (c) expect(c.roll!.target).toBe(want); // 오전 시작 때 급한 사건이 칸을 쓰면 카드가 없음(그땐 비교 안 함)
  });

  it('방식 해금 전(창업 1일째)에도 기본 방식 가능성을 미리 보여 줌', () => {
    const st = openingDay1();
    expect(st.hand!.cards.length).toBeGreaterThan(0);
    const c = st.hand!.cards.find((x) => x.task !== 'practice_group')!;
    placeCard(st, 'am', c.uid, R);
    const p = slotPlans(st, R)[0]!;
    expect(p.kind).toBe('card');
    expect(p.preview?.check ? typeof p.preview.chance : 'number').toBe('number');
  });

  it('칸 모드 시간 = 칸 시간(방식의 +30분은 쓰지 않음) · 보통 모드는 업무 시간', () => {
    const st = fresh(3);
    const m = [st.members[0]!.id];
    expect(previewTask(st, { task: 'sched_coord', approach: 'consult', members: m }, R)!.minutes).toBe(90);
    expect(previewTask(st, { task: 'sched_coord', approach: 'notify', members: m }, R)!.minutes).toBe(60);
    expect(previewOrder(st, { task: 'sched_coord', approach: 'consult', members: m }, R, 'am')!.minutes).toBe(R.hand.slotMinutes.am);
    expect(previewOrder(st, { task: 'sched_coord', approach: 'notify', members: m }, R, 'pm')!.minutes).toBe(R.hand.slotMinutes.pm);
  });
});

describe('미리 보기는 순수 · 보이는 칸만', () => {
  it('미리 보기 · 오늘 화면 보기를 여러 번 불러도 난수 · 저장이 그대로', () => {
    const st = fresh(5);
    const card = st.hand!.cards[0]!;
    placeCard(st, 'am', card.uid, R);
    const before = snap(st), rng = st.rng, save = serialize({ ...st, lastReal: null });
    for (let i = 0; i < 50; i++) {
      for (const t of TASKS) for (const a of t.approaches) previewTask(st, { task: t.id, approach: a.id, members: st.members.slice(0, t.arity).map((m) => m.id) }, R);
      slotPlans(st, R); todayGoal(st, R); todayRisks(st, R); memberChips(st, R); nightView(st, R); tomorrowGoal(st, R); yesterdayLine(st);
    }
    expect(st.rng).toBe(rng);
    expect(snap(st)).toBe(before);
    expect(serialize({ ...st, lastReal: null })).toBe(save);
  });

  it('미리 보기 칸은 allowlist뿐 · 숨김 값 이름이 없음', () => {
    const st = fresh(5);
    for (const t of TASKS) for (const a of t.approaches) {
      const p = previewTask(st, { task: t.id, approach: a.id, members: st.members.slice(0, t.arity).map((m) => m.id) }, R)!;
      expect(Object.keys(p).every((k) => (PREVIEW_FIELDS as string[]).includes(k))).toBe(true);
      const j = JSON.stringify(p);
      for (const bad of ['rapport', 'chemi', 'guard', 'combi', 'crack', 'loyal', 'conscience', 'potential', 'ceiling', 'temper', 'sense', 'apt']) expect(j).not.toContain(bad);
      for (const e of p.effects) if (e.key === 'mental' || e.key === 'motivation') expect(e.exact).toBe(false); // 기질 몫 → 방향만
    }
  });

  it('합동 연습 「순서」 · 「알아서」: 보이는 효과는 같고 가능성 · 관계 닿음만 다름(지금 데이터 그대로 — 새 차이를 지어내지 않음)', () => {
    const st = fresh(5);
    const m = st.members.slice(0, 2).map((x) => x.id);
    const a = previewTask(st, { task: 'train_joint', approach: 'order', members: m }, R)!;
    const b = previewTask(st, { task: 'train_joint', approach: 'free', members: m }, R)!;
    expect(a.chance! - b.chance!).toBe(10);
    expect(a.effects).toEqual(b.effects);
    expect(a.grows).toEqual(b.grows);
    expect(a.energy).toBe(b.energy);
    expect(a.bond && b.bond).toBe(true);
    expect(TODAY_TEXT.appr['train_joint.order']).toBeTruthy(); // 숨은 영향 한 줄 자리(Codex)
  });

  it('팬 소통 방송: 방식마다 보상 폭이 다름(배율) · 질문 골라 주기는 기력이 더 듦', () => {
    const st = fresh(5);
    const m = [st.members[0]!.id];
    const p = (ap: string) => previewTask(st, { task: 'pr_fan', approach: ap, members: m }, R)!;
    const fd = (ap: string) => p(ap).effects.find((e) => e.key === 'fandom')!;
    expect(fd('live').hi).toBeGreaterThan(fd('letter').hi);
    expect(p('qna').energy).toBe(p('live').energy + 2);
    expect(p('live').grows).toEqual(expect.arrayContaining(['comm', 'allure']));
  });
});

describe('아침 목표 · 위험 · 멤버 줄', () => {
  it('창업 판 목표 = 평가 이름 · D-day · 공개 본업 평균 / 기준', () => {
    const st = openingDay1();
    const g = todayGoal(st, R);
    expect(g.name).toBe(R.opening.checkpoints[0]!.name);
    expect(g.left).toBe(R.opening.checkpoints[0]!.day - st.day);
    expect(g.target).toBe(R.opening.checkpoints[0]!.target);
    expect(g.avg).toBeGreaterThan(0);
  });

  it('위험은 최대 rules 개수 · 보이는 지표만(체력 낮은 멤버가 맨 앞)', () => {
    const st = fresh(5);
    st.members[0]!.state.stamina = incidentDef('sick')!.t!.hard! + 1;
    st.manager.energy = 10;
    const rs = todayRisks(st, R);
    expect(rs.length).toBeLessThanOrEqual(R.hand.view!.risks);
    expect(rs.map((r) => r.kind)).toContain('stamina');
    for (const r of rs) expect(['stamina', 'mental', 'motivation', 'opinion', 'energy', 'balance']).toContain(r.kind);
    expect(memberChips(st, R)[0]!.bands.stamina).toBe('낮음');
  });
});

describe('진행 · 결과 · 밤', () => {
  function dayWith(st: GameState) {
    const card = st.hand!.cards.find((c) => c.task !== 'practice_group')!;
    act.hand.place(st, 'am', card.uid);
    act.hand.fixed(st, 'pm', { type: 'practice' });
    act.hand.start(st);
  }
  it('진행 중 보기: 오전 · 오후 줄 · 관찰 줄(데이터) · 첫 업무는 강한 연출, 다음 날 같은 업무는 빠르게', () => {
    const st = newTestGame(31);
    dayWith(st);
    const v = runView(st, R)!;
    expect(v.timeline.map((t) => t.slot)).toEqual(['am', 'pm']);
    expect(v.timeline[0]!.state).toBe('now');
    expect(v.line.length).toBeGreaterThan(0);
    expect(v.strong).toBe(true); // 이 판 첫 업무
    expect(runView(st, R)!.line).toBe(v.line); // 같은 상태면 같은 줄(난수 아님)
    for (let g = 0; g < 20 && st.phase === 'running'; g++) { act.finishAll(st); for (const inc of openIncidents(st).filter((i) => i.blocking)) act.choose(st, inc.uid, incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!.id); }
    expect(runStrong(st, { task: 'practice_group' }, R)).toBe(false);
  });

  it('밤 요약: 칸 결과 · 내일 목표 하나 · 아침 「어제」 줄에 결과 등급(업무 n건 대신)', () => {
    const st = newTestGame(41);
    dayWith(st);
    for (let g = 0; g < 20 && st.phase === 'running'; g++) { act.finishAll(st); for (const inc of openIncidents(st).filter((i) => i.blocking)) act.choose(st, inc.uid, incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!.id); }
    expect(st.phase).toBe('night');
    const v = nightView(st, R);
    expect(v.rows.length).toBeGreaterThan(0);
    for (const r of v.rows) expect(r.top.length).toBeLessThanOrEqual(R.hand.view!.topChanges - 1);
    expect(v.goal.text.length).toBeGreaterThan(0);
    act.endDay(st);
    expect(st.briefing.some((l) => l.startsWith('어제 — '))).toBe(true);
    expect(st.briefing.some((l) => /업무 \d+건/.test(l))).toBe(false);
  });

  it('결과 변화: 실력이 위 · 실력은 이전 값(from) · 최근 누적은 결과 카드의 합', () => {
    const st = newTestGame(51);
    dayWith(st);
    for (let g = 0; g < 20 && st.phase === 'running'; g++) { act.finishAll(st); for (const inc of openIncidents(st).filter((i) => i.blocking)) act.choose(st, inc.uid, incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!.id); }
    const c = st.results.find((x) => x.slot === 'pm')!; // 연습 맡기기: 모두 실력이 조금씩
    const sk = c.changes.find((x) => x.from !== undefined)!;
    expect(sk).toBeTruthy();
    const { top } = rankChanges(st, c.changes, 3);
    expect(top[0]!.from).not.toBeUndefined();
    const total = st.results.reduce((a, r) => a + r.changes.filter((x) => x.label === sk.label).reduce((b, x) => b + x.by, 0), 0);
    expect(recentGain(st, sk.label, R)).toBeCloseTo(total, 1);
  });

  it('시계를 잘게 돌리든 한 번에 끝내든(연출 건너뛰기 · 탭 바꾸기) 결과 · 난수가 같음', () => {
    const run = (fine: boolean) => {
      const st = fresh(61);
      const card = st.hand!.cards[0]!;
      placeCard(st, 'am', card.uid, R);
      placeFixed(st, 'pm', { type: 'practice' });
      startHandDay(st, R);
      for (let g = 0; g < 2000 && st.phase === 'running'; g++) {
        if (fine) advance(st, 7, R); else finishAll(st, R);
        slotTakenByIncident(st, R); answerBlocking(st);
      }
      return { rng: st.rng, log: st.log.map((l) => l.eventId), skills: st.members.map((m) => m.skills), state: st.members.map((m) => m.state) };
    };
    expect(run(true)).toEqual(run(false));
  });
});
