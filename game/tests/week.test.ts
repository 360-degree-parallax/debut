import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F, type Fixture, type Rules } from '../src/core/config';
import { modeOn, weekday } from '../src/core/calendar';
import { advanceDays, endDay } from '../src/core/day';
import type { GameState } from '../src/core/model';
import { clone, deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import {
  ACTIONS, OFF_INCIDENTS, actionLock, addSlot, chooseOffIncident, continueWeek, nextWeek, offIncidentDef,
  openWeek, planIssues, setPreset, slotsUsed, startWeek, stepWeekDay, weekBudget,
} from '../src/core/week';

const ids = F.memberIds;
/** 사건 확률 0(hard 사건만 열림) — 결과를 손으로 따지는 시험용. */
const R0: Rules = { ...R, offseason: { ...R.offseason, incidents: { ...R.offseason.incidents, rateScale: 0 } } };
/** 0일째가 월요일 · 컴백 없음 = 처음부터 공백기. */
const FOFF: Fixture = { ...F, calendar: { ...F.calendar, comebacks: [], day0Weekday: 0 } };

function offGame(seed = 7, Rx: Rules = R0, Fx: Fixture = FOFF): GameState {
  const st = newGame(seed, ids, Rx, Fx);
  openWeek(st, Rx, Fx);
  return st;
}
const run = (st: GameState, Rx: Rules = R0, Fx: Fixture = FOFF, force = false) => {
  const e = startWeek(st, Rx, force);
  if (!e) continueWeek(st, Rx, Fx);
  return e;
};
const [A, B] = ids as [string, string, string];
const phaseOf = (st: GameState) => st.week?.phase;
/** 멈춘 중요 사건에 첫 선택지로 답하며 끝까지. */
function answerAll(st: GameState, Rx: Rules, Fx: Fixture = FOFF) {
  for (let g = 0; g < 5 && st.week?.phase === 'paused'; g++) {
    const w = st.week;
    const inc = w.incidents.find((i) => i.uid === w.pending)!;
    expect(chooseOffIncident(st, inc.uid, offIncidentDef(inc.id)!.options[0]!.id, Rx)).toBe(true);
    continueWeek(st, Rx, Fx);
  }
}

describe('달력(DEC-059)', () => {
  it('시험 달력: 컴백 28일 → 0~55일 하루 모드, 56일(목)부터 공백기', () => {
    expect(weekday(0, F.calendar)).toBe(3); // 0일째 = 목
    expect(modeOn(0, F.calendar, R)).toBe('active');
    expect(modeOn(55, F.calendar, R)).toBe('active');
    expect(modeOn(56, F.calendar, R)).toBe('offseason');
    const st = newGame(7, ids, R0, F);
    expect(st.mode).toBe('active');
    for (let i = 0; i < 56; i++) endDay(st, R0, F);
    expect(st.day).toBe(56);
    expect(st.mode).toBe('offseason');
    openWeek(st, R0, F);
    const w = st.week!;
    expect(w.days).toEqual([56, 57, 58, 59]); // 목~일 부분 주(§3)
    expect(w.budget).toBe(weekBudget(4, R0));
    expect(w.dutyRequired).toBe(true); // 4일 이상이면 회사 의무
  });

  it('공백기 날은 밤 회복을 겹쳐 주지 않는다(체력은 루틴이 정함)', () => {
    const st = offGame();
    const before = st.members.map((m) => m.state.stamina);
    advanceDays(st, 1, R0, FOFF);
    expect(st.members.map((m) => m.state.stamina)).toEqual(before);
  });
});

describe('매니저 칸(§11-1)', () => {
  it('기본 4칸 고정(기력 폐지), 부분 주는 ceil(칸 × 일수/7), 최소 1, 날짜 수까지', () => {
    expect(weekBudget(7, R)).toBe(4);
    expect(weekBudget(3, R)).toBe(2); // §14 예시 ceil(4×3/7)
    expect(weekBudget(4, R)).toBe(3);
    expect(weekBudget(1, R)).toBe(1);
    expect(weekBudget(0, R)).toBe(0);
  });

  it('주 시작 때 매니저 개인 값과 상관없이 칸이 같다', () => {
    const st = newGame(7, ids, R0, FOFF);
    (st.manager as unknown as Record<string, number>).energy = 0; // 옛 필드가 남아 있어도 읽지 않음
    openWeek(st, R0, FOFF);
    expect(st.week!.budget).toBe(weekBudget(st.week!.days.length, R0));
  });

  it('연애는 하트 대상이 정해지지 않으면 잠김', () => {
    const st = offGame();
    const date = ACTIONS.find((a) => a.id === 'r_date')!;
    expect(actionLock(st, date, R0)).toBe('하트 대상 미정');
    expect(addSlot(st, 'r_date', [A], R0)).toBe('잠김');
    st.members[0]!.heartEligible = true;
    expect(actionLock(st, date, R0)).toBeNull();
    expect(addSlot(st, 'r_date', [B], R0)).toBe('대상'); // 대상이 아닌 멤버는 못 고름
    expect(addSlot(st, 'r_date', [A], R0)).toBeNull();
  });
});

describe('§14 예시', () => {
  it('① 일반 주 4칸: 대표 보고 · 미디어 교육 · 식사 · 자율 공부 — 로열 · 가드 자동 변화 없음', () => {
    const st = offGame();
    for (const [a, t] of [['c_report', []], ['p_edu_media', []], ['s_meal', [A]], ['p_selfstudy', []]] as const) {
      expect(addSlot(st, a, [...t], R0)).toBeNull();
    }
    expect(slotsUsed(st.week!)).toBe(4);
    expect(addSlot(st, 'p_culture', [], R0)).toBe('칸 부족');
    expect(planIssues(st, R0).some((i) => i.kind === 'duty')).toBe(false);
    const loyal = { ...st.rel.loyal };
    const guard = Object.values(st.rel.mgr).map((r) => r.guard);
    const press = st.manager.xp.press ?? 0;
    expect(run(st)).toBeNull();
    const w = st.week!;
    expect(w.phase).toBe('summary');
    expect(w.slots.every((s) => s.status === 'done')).toBe(true);
    expect(st.rel.loyal).toEqual(loyal);
    // DEC-164 G1: 주가 바뀔 때 신뢰 높음 · 최근 경계 상승 없음 멤버는 경계심이 step(2)만큼 내려감 — 그 밖의 자동 변화는 없음
    Object.values(st.rel.mgr).forEach((r, i) => expect([guard[i], guard[i]! - R0.guardThaw.step]).toContain(r.guard));
    expect(st.manager.xp.press).toBe(press + 2);
    expect(st.day).toBe(7);
    expect(w.summary!.map((x) => x.key)).toEqual(['mood', 'routine', 'contact', 'relation', 'next']);
  });

  it('② 긴 교육(2) + 회사(1) + 친목(1) = 4칸, 긴 교육은 이어지는 이틀 · 결과는 둘째 날 한 번', () => {
    const st = offGame();
    expect(addSlot(st, 'p_edu_long', [], R0)).toBeNull();
    expect(addSlot(st, 'c_report', [], R0)).toBeNull();
    expect(addSlot(st, 's_walk', [B], R0)).toBeNull();
    const w = st.week!;
    expect(slotsUsed(w)).toBe(4);
    expect(w.slots[0]!.days).toEqual([0, 1]);
    expect(w.slots[1]!.days).toEqual([2]);
    const xp = st.manager.xp.negotiate ?? 0;
    run(st);
    expect(st.manager.xp.negotiate).toBe(xp + 5);
    expect(st.processed.filter((p) => p.includes(':p_edu_long:'))).toEqual(['w1:p_edu_long::s0']);
    // 1일짜리 부분 주는 1칸뿐 → 긴 교육을 못 넣음
    const st2 = newGame(7, ids, R0, { ...FOFF, calendar: { ...FOFF.calendar, comebacks: [43] } }); // 1일째부터 준비 → 0일(월)만 공백기
    openWeek(st2, R0, { ...FOFF, calendar: { ...FOFF.calendar, comebacks: [43] } });
    expect(st2.week!.days).toEqual([0]);
    expect(st2.week!.budget).toBe(1);
    expect(addSlot(st2, 'p_edu_long', [], R0)).toBe('칸 부족');
  });

  it('③ 회사 생략(친목 2 · 개인활동 2): 경고 뒤 실행 가능, 주말에 신임 -2', () => {
    const st = offGame();
    addSlot(st, 's_promise', [A], R0);
    addSlot(st, 's_promise', [B], R0);
    addSlot(st, 'p_selfstudy', [], R0);
    addSlot(st, 'p_culture', [], R0);
    expect(planIssues(st, R0).map((i) => i.kind)).toContain('duty');
    expect(run(st)).toBe('회사 의무');
    expect(st.week!.phase).toBe('plan');
    const trust = st.company.trust;
    expect(run(st, R0, FOFF, true)).toBeNull();
    expect(st.company.trust).toBe(trust + R.offseason.managerSlots.dutyPenalty);
    expect(st.week!.summary!.find((x) => x.key === 'routine')!.lines.some((l) => l.includes('신임'))).toBe(true);
  });

  it('④ 월~수 공백기, 목~일 컴백 준비: 2칸 · 회사 의무 없음 · 루틴은 월~수만', () => {
    const Fx: Fixture = { ...FOFF, calendar: { ...FOFF.calendar, comebacks: [45] } }; // 45 - 42 = 3일째(목)부터 준비
    const st = newGame(7, ids, R0, Fx);
    expect(st.mode).toBe('offseason');
    openWeek(st, R0, Fx);
    const w = st.week!;
    expect(w.days).toEqual([0, 1, 2]);
    expect(w.budget).toBe(2);
    expect(w.dutyRequired).toBe(false);
    addSlot(st, 'p_selfstudy', [], R0);
    expect(run(st, R0, Fx)).toBeNull(); // 회사 칸 없어도 경고 없음
    expect(w.routine.map((r) => r.day)).toEqual([0, 1, 2]);
    expect(st.day).toBe(3);
    expect(st.mode).toBe('active');
    expect(w.summary!.find((x) => x.key === 'next')!.lines[0]).toContain('컴백 준비');
    nextWeek(st, R0, Fx);
    expect(st.week).toBeNull();
  });

  it('⑤ 주 중간 중요 사건: 멈췄다 재개해도(저장 · 불러오기 포함) 효과 중복 없음, 취소한 행동은 다시 주지 않음', () => {
    const st = offGame();
    setPreset(st, 'focus'); // 월 · 화 · 수 연습
    for (const m of st.members) m.state.stamina = 40; // 월 연습 -5 → 화요일 아침 35 → 과로 사건(hard · 중요)
    addSlot(st, 'c_report', [], R0); // 월
    addSlot(st, 's_meal', [A], R0); // 화 — 사건 날이라 취소
    addSlot(st, 'p_selfstudy', [], R0); // 수
    const relStart = clone(st);
    expect(run(st)).toBeNull();
    const w = st.week!;
    expect(w.phase).toBe('paused');
    expect(st.day).toBe(1);
    const inc = w.incidents.find((i) => i.uid === w.pending)!;
    expect(inc.id).toBe('OFF-EVT-10');
    expect(w.slots[1]!.status).toBe('cancelled');
    // 멈춘 상태에서 다시 진행해도 아무 일 없음
    const frozen = serialize(st);
    continueWeek(st, R0, FOFF);
    expect(serialize(st)).toBe(frozen);
    // 저장 → 불러오기 쪽과 그대로 쪽이 같은 결과
    const loaded = deserialize(frozen);
    for (const x of [st, loaded]) {
      expect(chooseOffIncident(x, inc.uid, 'stop', R0)).toBe(true);
      expect(chooseOffIncident(x, inc.uid, 'stop', R0)).toBe(false); // 두 번째 답은 무시
      continueWeek(x, R0, FOFF);
    }
    expect(serialize(loaded)).toBe(serialize(st));
    expect(w.phase).toBe('summary');
    expect(w.routine.map((r) => r.day)).toEqual([0, 1, 2, 3, 4, 5, 6]); // 날마다 한 번
    expect(new Set(st.processed).size).toBe(st.processed.length);
    expect(st.processed.some((p) => p.includes(':s_meal:'))).toBe(false);
    expect(w.slots.map((s) => s.status)).toEqual(['done', 'cancelled', 'done']);
    // 관계는 루틴 · 보고 · 과로 대응으로 바뀌지 않음 → 자연 변동만(하루씩 7번)
    advanceDays(relStart, 7, R0, FOFF);
    expect(st.rel).toEqual(relStart.rel);
  });
});

describe('실행', () => {
  it('7일 한 번에 = 하루씩 7번(사건 확률 그대로)', () => {
    const a = offGame(11, R, FOFF);
    addSlot(a, 'c_report', [], R);
    addSlot(a, 's_meal', [A], R);
    addSlot(a, 'p_meetup', [], R);
    const b = clone(a);
    run(a, R, FOFF);
    expect(startWeek(b, R)).toBeNull();
    for (let i = 0; i < 7 && b.week!.phase === 'running'; i++) stepWeekDay(b, R, FOFF);
    // 중요 사건으로 멈추면 같은 답으로 둘 다 이어 감
    for (const x of [a, b]) {
      while (phaseOf(x) === 'paused') {
        const uid = x.week!.pending!;
        const def = offIncidentDef(x.week!.incidents.find((i) => i.uid === uid)!.id)!;
        chooseOffIncident(x, uid, def.options[0]!.id, R);
        if (x === a) continueWeek(x, R, FOFF);
        else for (let i = 0; i < 7 && phaseOf(x) === 'running'; i++) stepWeekDay(x, R, FOFF);
      }
    }
    expect(serialize(b)).toBe(serialize(a));
    expect(a.day).toBe(7);
  });

  it('정규 루틴은 관계를 주지 않는다: 빈 계획 한 주의 관계 = advanceDays 7일', () => {
    const st = offGame();
    const ref = clone(st);
    const skills = st.members.map((m) => ({ ...m.skills }));
    run(st, R0, FOFF, true);
    advanceDays(ref, 7, R0, FOFF);
    expect(st.rel).toEqual(ref.rel);
    expect(st.members.some((m, i) => m.skills.vocal > skills[i]!.vocal)).toBe(true); // 연습은 함
  });

  it('저장 → 불러오기 → 같은 계획이면 같은 결과', () => {
    const st = offGame(5, R, FOFF);
    addSlot(st, 'c_negotiate', [], R);
    addSlot(st, 's_mediate', [A, B], R);
    const copy = deserialize(serialize(st));
    run(st, R, FOFF, true);
    run(copy, R, FOFF, true);
    for (const x of [st, copy]) answerAll(x, R);
    expect(serialize(copy)).toBe(serialize(st));
  });

  it('연습 성장 §10-2 · 데뷔한 시험 팀 첫 주의 4일 연습과 첫해 배율 적용 전 기준을 비교한다', () => {
    for (const [factor, share, want] of [[1, 100, 1.3091], [1, 30, 0.3950], [0.9, 100, 1.1792], [0.9, 30, 0.3556]] as const) {
      const rules = { ...R0, growth: { ...R0.growth, firstCareerYear: factor } };
      const st = offGame(7, rules);
      const m = st.members[0]!;
      m.skills.vocal = 30; m.potential.ceiling.vocal = 90; m.sense = 50;
      m.state.stamina = 100; m.state.motivation = 50; // 의욕 계수 1.0
      const w = st.week!;
      for (const k of Object.keys(w.mix) as (keyof typeof w.mix)[]) w.mix[k] = 0;
      w.mix.vocal = share;
      w.mix.dance = 100 - share;
      run(st, rules, FOFF, true); // 균형: 월 · 화 · 목 · 금 연습 = 4일
      expect(w.routine.filter((r) => r.done[m.id] === 'P')).toHaveLength(4);
      expect(m.skills.vocal - 30).toBeCloseTo(want, 2);
    }
  });

  it('체력 25 미만은 연습 대신 쉼, 주말 멘탈은 휴식일 × 1(최대 +5)', () => {
    const st = offGame();
    const m = st.members[0]!;
    m.state.stamina = 10;
    const mental = m.state.mental;
    run(st, R0, FOFF, true);
    const w = st.week!;
    expect(w.routine[0]!.done[m.id]).toBe('r');
    const rests = w.routine.filter((r) => r.done[m.id] !== 'P').length;
    expect(m.state.mental).toBeCloseTo(Math.min(100, mental + Math.min(5, rests)), 5);
  });

  it('주당 사건 상한(일반 1 · 중요 1)과 같은 대상 28일 재발 금지', () => {
    const Rh: Rules = { ...R, offseason: { ...R.offseason, incidents: { ...R.offseason.incidents, rateScale: 50 } } };
    const st = offGame(3, Rh, FOFF);
    const all: { key: string; day: number }[] = [];
    for (let wk = 0; wk < 6; wk++) {
      run(st, Rh, FOFF, true);
      answerAll(st, Rh);
      const w = st.week!;
      expect(w.incidents.filter((i) => !i.major).length).toBeLessThanOrEqual(1);
      expect(w.incidents.filter((i) => i.major).length).toBeLessThanOrEqual(1);
      for (const i of w.incidents) all.push({ key: `${i.id}:${i.members.join('+')}`, day: i.day });
      nextWeek(st, Rh, FOFF);
    }
    // 같은 사건 · 같은 대상이 28일 안에 두 번 열리지 않음
    expect(all.length).toBeGreaterThan(0);
    for (const x of all) for (const y of all) if (x !== y && x.key === y.key) expect(Math.abs(x.day - y.day)).toBeGreaterThanOrEqual(28);
  });
});

describe('데이터(data/offseason.json)', () => {
  it('공백기 사건 13종(OFF-EVT-05 매니저 번아웃은 기력 폐지로 삭제) · 기본 선택지가 있음 · 네 갈래 행동이 모두 있음', () => {
    expect(OFF_INCIDENTS.map((d) => d.id)).toEqual(Array.from({ length: 14 }, (_, i) => `OFF-EVT-${String(i + 1).padStart(2, '0')}`).filter((id) => id !== 'OFF-EVT-05'));
    for (const d of OFF_INCIDENTS) {
      const opts = d.options.map((o) => o.id);
      if ('fixed' in d.default) expect(opts).toContain(d.default.fixed);
      else { expect(opts).toContain(d.default.high); expect(opts).toContain(d.default.low); }
    }
    expect(new Set(ACTIONS.map((a) => a.branch))).toEqual(new Set(['personal', 'social', 'romance', 'company']));
  });

  it('주말 묶음에 관계 숫자 · 숨김 이름이 없다', () => {
    const st = offGame(9, R, FOFF);
    addSlot(st, 's_meal', [A], R);
    addSlot(st, 'c_report', [], R);
    run(st, R, FOFF);
    answerAll(st, R);
    const text = st.week!.summary!.flatMap((x) => x.lines).join('\n');
    for (const word of ['라포', '케미', '가드', '로열', '크랙', '포텐', '기질', '화법', '센스']) expect(text).not.toContain(word);
  });
});
