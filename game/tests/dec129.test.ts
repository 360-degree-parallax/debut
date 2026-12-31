// DEC-129 ① 돈으로 사는 일: 외부 레슨 · 멤버 케어(병원 동행 · 짧은 휴가 · 회식). 매니저 재량(대표 결재 없음), 값은 rules.json support(가안).
import { bandPoints } from '../src/core/gain-band';
import { describe, expect, it } from 'vitest';
import rulesJson from '../config/rules.json';
import supportJson from '../data/support.json';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { growthAmount } from '../src/core/effects';
import { canAfford, leaveConflict, plannedSpend, programsFor, supportOpen, taskCost } from '../src/core/hand';
import { SAVE_VERSION, SKILLS, type GameState } from '../src/core/model';
import { finishPrologue, newOpeningGame, confirmTeam, togglePick } from '../src/core/opening';
import { familiarity, raisingOf, practiceScale } from '../src/core/raising';
import { deserialize, serialize } from '../src/core/save';
import { Rng } from '../src/core/rng';
import { previewOrder } from '../src/core/hand';
import { PREVIEW_FIELDS, previewTask, resolveTask, taskDef } from '../src/core/tasks';
import { noteBreakdown } from '../src/core/company';
import { act, newStoryGame } from '../src/game';

const S = R.support;
/** 안내를 건너뛴 새 저장(모든 기능 열림) + 오늘 손패 */
function ready(seed = 5): GameState {
  const st = newStoryGame(seed);
  act.nameCompany(st, '시험사');
  expect(act.prologue(st, '시험', 'f', 'nerve')).toBe(true);
  act.t4.next(st);
  act.t4.done(st, false);
  act.t4.nameGroup(st, '온새미');
  act.t4.done(st, false);
  act.skipTips(st);
  act.hand.ensure(st);
  st.hand!.cards = [];
  st.hand!.slots = { am: null, pm: null };
  st.company.balance = 5_000_000;
  return st;
}
const run = (st: GameState) => { expect(act.hand.start(st)).toBe(true); for (let i = 0; i < 20 && st.phase === 'running'; i++) act.finishAll(st); };
const ids = (st: GameState) => st.members.map((m) => m.id);
/** 칸의 결과 카드에서 한 줄(이름 + 값 이름으로 끝나는 줄)의 변화량 */
const change = (st: GameState, slot: 'am' | 'pm', who: string, what: string): number | undefined => {
  const card = st.results.find((r) => r.title.startsWith(slot === 'am' ? '오전' : '오후'));
  return card?.changes.find((c) => c.label === `${st.members.find((m) => m.id === who)!.name} ${what}`)?.by;
};

describe('값', () => {
  it('rules.json support: 값마다 가안 · 출처 DEC-129', () => {
    const raw = (rulesJson as unknown as { support: Record<string, unknown> }).support;
    for (const [k, v] of Object.entries(raw)) {
      if (k.startsWith('_')) continue;
      expect(v, k).toMatchObject({ status: '가안', source: expect.stringContaining('DEC-129') });
    }
    expect(S.lesson.growMult).toBe(1.5);
    expect(S.programs.map((p) => p.id)).toEqual(['lesson', 'clinic', 'leave', 'dinner']);
  });
  it('업무 틀에는 숫자가 없고 불러올 때 규칙 값이 채워짐(돈은 모든 방식에 붙음)', () => {
    for (const t of ['lesson_ext', 'care_leave', 'care_dinner', 'care_clinic']) {
      const d = taskDef(t)!;
      expect(d.paid, t).toBeTruthy();
      for (const a of d.approaches) expect(a.always?.['co.balance'], `${t}.${a.id}`).toBe(-taskCost(t, R));
    }
    expect(taskCost('lesson_ext', R)).toBe(S.lesson.cost);
    expect(taskCost('care_clinic', R)).toBe(S.clinic.cost);
    expect(taskCost('train_solo', R)).toBe(0);
  });
  it('지원 안내와 업무 이름에 빈칸이나 자리글이 없다', () => {
    expect((supportJson as { _todo?: string })._todo).toBeUndefined();
    for (const v of [...Object.values(supportJson.programNote), ...Object.values(supportJson.ui)]) expect(v).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
    for (const t of ['lesson_ext', 'care_leave', 'care_dinner']) {
      const d = taskDef(t) as unknown as { name: string; _todo?: string };
      expect(d.name).toMatch(/^(?!.*\(자리글\))(?=.*\S)/);
      expect(d._todo).toBeUndefined();
    }
  });
});

describe('열리는 때 · 목록', () => {
  it('기능이 열리기 전(안내 중)에는 줄이 없고, 열린 뒤에 레슨 · 케어 네 줄이 붙음', () => {
    const st = newStoryGame(5);
    act.nameCompany(st, '시험사');
    act.prologue(st, '시험', 'f', 'nerve');
    act.t4.next(st); act.t4.done(st, false); act.t4.nameGroup(st, '온새미'); act.t4.done(st, false);
    act.hand.ensure(st);
    expect(supportOpen(st, R)).toBe(false);
    expect(programsFor(st, R).some((p) => p.task === 'lesson_ext')).toBe(false);
    act.skipTips(st);
    expect(supportOpen(st, R)).toBe(true);
    const ps = programsFor(st, R);
    expect(ps.map((p) => p.task)).toEqual(expect.arrayContaining(['lesson_ext', 'care_clinic', 'care_leave', 'care_dinner']));
    expect(ps.find((p) => p.id === 'lesson')).toMatchObject({ cost: S.lesson.cost, ok: true, why: null, arity: 1 });
  });
  it('병원 동행은 이제 고를 수 있음(예전엔 어떤 카드 틀 · 프로그램에도 없어 한 번도 안 나왔음)', () => {
    const st = ready();
    expect(programsFor(st, R).some((p) => p.task === 'care_clinic')).toBe(true);
    const id = ids(st)[0]!;
    expect(act.hand.program(st, 'am', 'clinic', [id])).toBe(true);
  });
});

describe('외부 레슨', () => {
  it('성장 = 개인 연습 기준값 × 1.5 · 판정 없이 성공 · 돈이 나감 · 익숙함 벌이 없음', () => {
    const st = ready();
    const id = ids(st)[0]!;
    // 같은 멤버가 같은 축을 이미 여러 번 해서 익숙함이 최대여도 레슨은 배율을 안 받음
    raisingOf(st).fam[id] = { 'train_solo:dance': { n: 4, last: st.day } };
    expect(familiarity(st, id, 'train_solo', R, 'dance').mult).toBeLessThan(1);
    const bal = st.company.balance;
    expect(act.hand.program(st, 'am', 'lesson', [id])).toBe(true);
    expect(act.hand.approach(st, 'am', 'dance')).toBe(true);
    const expected = bandPoints(100 * growthAmount(st, id, 'dance', S.lesson.grow * S.lesson.growMult, R) * practiceScale('lesson_ext', R), 'main', R) / 100; // DEC-408 한 번에 오르는 폭 · DEC-237: 첫 주도 2주차와 같은 연습 배율
    run(st);
    expect(st.company.balance).toBe(bal - S.lesson.cost);
    expect(change(st, 'am', id, '댄스')).toBeCloseTo(expected, 1); // 결과 카드는 소수 한 자리
    // 익숙함 셈에 안 들어감
    expect(raisingOf(st).fam[id]?.['lesson_ext']).toBeUndefined();
    expect(Object.keys(raisingOf(st).fam[id] ?? {}).some((k) => k.startsWith('lesson_ext'))).toBe(false);
    expect(st.results.find((r) => r.title.startsWith('오전'))!.roll).toBeNull(); // 주사위 없음
  });
  it('개인 연습보다 많이 늘고(같은 멤버 · 같은 축 · 처음) 체력은 덜 듦', () => {
    const a = ready(), b = ready();
    const id = ids(a)[0]!;
    const ev = (st: GameState, task: string, approach: string) => resolveTask(st, { uid: 'x', task, approach, members: [id] }, 600, new Rng(1), R);
    const lesson = ev(a, 'lesson_ext', 'vocal');
    // 개인 연습은 판정에서 성공이 나온 판 하나를 골라 비교(성장 기준값은 같음)
    let solo = ev(b, 'train_solo', 'vocal');
    for (let s = 2; solo.roll.grade !== 'success' && s < 60; s++) solo = resolveTask(b, { uid: 'x', task: 'train_solo', approach: 'vocal', members: [id] }, 600, new Rng(s), R);
    const g = (r: typeof lesson) => r.event.deltas.find((d) => d.kind === 'skill')! as { by: number };
    expect(g(lesson).by / g(solo).by).toBeCloseTo(S.lesson.growMult, 5);
    const stam = (r: typeof lesson) => (r.event.deltas.find((d) => d.kind === 'state' && d.stat === 'stamina') as { by: number }).by;
    expect(stam(lesson)).toBeGreaterThan(stam(solo));
  });
  it('축마다 방식이 있고 모든 실력 축(7)이 자람 · 돈은 미리 보기에 잔고 줄로 보임(숨김 값 없음)', () => {
    const st = ready();
    const t = taskDef('lesson_ext')!;
    expect(t.approaches.map((a) => a.grow).sort()).toEqual([...SKILLS].sort());
    const pv = previewTask(st, { task: 'lesson_ext', approach: 'rap', members: [ids(st)[0]!] }, R)!;
    expect(pv.chance).toBeNull();
    expect(pv.grows).toEqual(['rap']);
    expect(pv.effects.find((e) => e.key === 'balance')).toMatchObject({ lo: -S.lesson.cost, hi: -S.lesson.cost, exact: true });
    expect(Object.keys(pv).every((k) => (PREVIEW_FIELDS as string[]).includes(k))).toBe(true);
    expect(pv.familiar).toBeNull(); // 익숙함 점을 안 그림
  });
  it('잔고가 모자라면 못 고름(비활성 + 이유) · 이미 걸린 칸 값도 더해서 셈', () => {
    const st = ready();
    const [a, b] = ids(st);
    st.company.balance = S.lesson.cost - 1;
    const row = programsFor(st, R).find((p) => p.id === 'lesson')!;
    expect(row).toMatchObject({ ok: false, why: 'money' });
    expect(act.hand.program(st, 'am', 'lesson', [a!])).toBe(false);
    expect(st.hand!.slots.am).toBeNull();
    // 한 번은 되지만 두 번은 안 됨
    st.company.balance = S.lesson.cost + 10_000;
    expect(act.hand.program(st, 'am', 'lesson', [a!])).toBe(true);
    expect(plannedSpend(st, R)).toBe(S.lesson.cost);
    expect(canAfford(st, R, 'lesson_ext', 'pm')).toBe(false);
    expect(programsFor(st, R, 'pm').find((p) => p.id === 'lesson')).toMatchObject({ ok: false, why: 'money' });
    expect(act.hand.program(st, 'pm', 'lesson', [b!])).toBe(false);
    // 그 칸을 바꾸는 중이면 자기 값은 빼고 셈
    expect(canAfford(st, R, 'lesson_ext', 'am')).toBe(true);
  });
  it('하루 시작 때 그새 잔고가 줄었으면 연습 맡기기로 바뀜(음수로 안 내려감)', () => {
    const st = ready();
    expect(act.hand.program(st, 'am', 'lesson', [ids(st)[0]!])).toBe(true);
    st.company.balance = S.lesson.cost - 1; // 그 사이 다른 일로 줄어듦
    run(st);
    expect(st.processed.some((p) => p.includes('lesson_ext'))).toBe(false);
    expect(st.processed.filter((p) => p.startsWith('d0:practice_group')).length).toBe(2); // 두 칸 모두 연습 맡기기
  });
});

describe('멤버 케어', () => {
  it('병원 동행: 진료비가 나가고 체력이 오름', () => {
    const st = ready();
    const m = st.members[0]!;
    m.state.stamina = 30;
    const bal = st.company.balance;
    expect(act.hand.program(st, 'am', 'clinic', [m.id])).toBe(true);
    run(st);
    expect(st.company.balance).toBe(bal - S.clinic.cost);
    expect(change(st, 'am', m.id, '체력')).toBeGreaterThan(0);
  });
  it('짧은 휴가: 체력 · 멘탈이 크게 오르고 휴가비가 나감 · 한 명 빼 주기(돈 안 듦)보다 큼 · 다른 멤버 서운함 없음', () => {
    const st = ready();
    const m = st.members[0]!, o = st.members[1]!;
    m.state.stamina = 20; m.state.mental = 30; o.state.motivation = 60;
    const bal = st.company.balance;
    expect(act.hand.program(st, 'am', 'leave', [m.id])).toBe(true);
    run(st);
    expect(st.company.balance).toBe(bal - S.leave.cost);
    expect(change(st, 'am', m.id, '체력')).toBeCloseTo(S.leave.stamina, 3);
    expect(change(st, 'am', m.id, '멘탈')).toBeGreaterThan(S.leave.mental / 2); // 멘탈은 기질(기복)에 따라 크기가 바뀜
    expect(S.leave.stamina).toBeGreaterThan(taskDef('rest_one')!.success['m.stamina']!);
    expect(change(st, 'am', o.id, '의욕')).toBeUndefined(); // 다른 멤버 서운함 없음
  });
  it('하루 휴가: 온종일을 쓰므로 같은 날 다른 칸은 못 넣음(반대 순서도)', () => {
    const st = ready();
    const [a, b] = ids(st);
    expect(act.hand.program(st, 'am', 'leave', [a!])).toBe(true);
    expect(leaveConflict(st, R, 'pm', 'train_solo', [a!])).toBe(true);
    expect(act.hand.program(st, 'pm', 'solo', [a!])).toBe(false);
    expect(act.hand.program(st, 'pm', 'solo', [b!])).toBe(false); // 휴가는 하루 세 칸을 모두 사용
    // 반대로: 오후에 이미 a가 연습이면 오전 휴가를 못 넣음
    const st2 = ready();
    expect(act.hand.program(st2, 'pm', 'solo', [a!])).toBe(true);
    expect(act.hand.program(st2, 'am', 'leave', [a!])).toBe(false);
    // 카드도 같음
    const st3 = ready();
    expect(act.hand.program(st3, 'am', 'leave', [a!])).toBe(true);
    st3.hand!.cards = [{ uid: 'c1', kind: 'grow', task: 'train_solo', approach: 'vocal', members: [a!], reason: '', need: null, day: st3.day, expires: st3.day + 2 }];
    expect(act.hand.place(st3, 'pm', 'c1')).toBe(false);
  });
  it('회식: 전원 의욕 · 멘탈이 조금 오르고 돈이 나감 · 대상 고르기 없음', () => {
    const st = ready();
    for (const m of st.members) { m.state.motivation = 40; m.state.mental = 40; }
    const bal = st.company.balance;
    const row = programsFor(st, R).find((p) => p.id === 'dinner')!;
    expect(row.arity).toBe(0);
    expect(act.hand.program(st, 'am', 'dinner')).toBe(false); // 회식은 오후 · 저녁
    expect(act.hand.program(st, 'pm', 'dinner')).toBe(true);
    run(st);
    expect(st.company.balance).toBe(bal - S.dinner.cost);
    for (const m of st.members) expect(m.state.motivation).toBeGreaterThan(40);
  });
  it('무너짐 막기: 체력이 선(company.breakdown) 아래인 멤버를 휴가 보내면 그날 밤 무너짐으로 안 셈', () => {
    const mk = (leave: boolean) => {
      const st = ready();
      const m = st.members[0]!;
      m.state.stamina = R.company.breakdown.stamina - 8;
      if (leave) expect(act.hand.program(st, 'am', 'leave', [m.id])).toBe(true);
      else expect(act.hand.program(st, 'am', 'solo', [m.id])).toBe(true);
      run(st);
      noteBreakdown(st, R);
      return st;
    };
    expect(mk(false).ops?.lastBreak).toBe(0 + mk(false).day);
    expect(mk(true).ops?.lastBreak ?? -1).not.toBe(mk(true).day);
  });
});

describe('저장 · 옛 저장 · 숨김 값', () => {
  it('저장 판은 6 그대로 · 걸어 둔 레슨 · 연습이 저장 → 불러오기 뒤에도 같은 결과', () => {
    const st = ready();
    const [a, b] = ids(st);
    act.hand.program(st, 'am', 'lesson', [a!]);
    act.hand.approach(st, 'am', 'rap');
    expect(act.hand.program(st, 'pm', 'leave', [b!])).toBe(false);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.hand!.slots.am).toMatchObject({ type: 'program', task: 'lesson_ext', approach: 'rap' });
    const holiday = ready();
    expect(act.hand.program(holiday, 'am', 'leave', [b!])).toBe(true);
    const restored = deserialize(serialize(holiday));
    expect(restored.hand!.slots.am).toMatchObject({ type: 'program', task: 'care_leave' });
    run(restored);
    expect(restored.company.balance).toBe(holiday.company.balance - S.leave.cost);
    const bal = back.company.balance;
    run(back);
    expect(back.company.balance).toBe(bal - S.lesson.cost);
    // 그 판에서 이어도 같은 결과
    run(st);
    expect(st.company.balance).toBe(back.company.balance);
  });
  it('옛 저장(창업 판 아님 · 레슨 칸 없음)은 그대로 열리고, 늘 열려 있어 레슨 · 케어 줄이 바로 보임', () => {
    const st = newOpeningGame(7, R, F);
    finishPrologue(st, '한결', 'f', 'nerve', R);
    for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) togglePick(st, c.member.id, R);
    expect(confirmTeam(st, R, F).error).toBeNull();
    const back = deserialize(serialize(st));
    expect(back.version).toBe(SAVE_VERSION);
    act.skipTips(back);
    act.hand.ensure(back);
    expect(programsFor(back, R).some((p) => p.task === 'lesson_ext')).toBe(true);
    // 옛 판의 손패 · 칸 · 익숙함에는 새 칸이 없음
    expect(JSON.stringify(back.hand)).not.toContain('lesson_ext');
  });
  it('화면에 나가는 글 · 미리 보기에 숨김 값 낱말 · 성공 %가 없음', () => {
    const st = ready();
    const bad = /라포|가드|케미|콤비|크랙|충성|기질|화법|포텐|성공|%/;
    for (const v of [...Object.values(supportJson.programNote), ...Object.values(supportJson.ui)]) expect(v).not.toMatch(bad);
    for (const t of ['lesson_ext', 'care_leave', 'care_dinner']) {
      const d = taskDef(t)!;
      expect(d.name).not.toMatch(bad);
      for (const a of d.approaches) expect(a.label).not.toMatch(bad);
      const o = { task: t, approach: d.approaches[0]!.id, members: ids(st).slice(0, d.arity) };
      const pv = previewOrder(st, o, R, 'am')!;
      expect(pv.chance).toBeNull();
      expect(JSON.stringify(pv)).not.toMatch(/rapport|guard|chemi|combi|crack|loyal|temper|sense|potential/);
    }
  });
});

describe('사용자 2026-12-14 밸런스: 외부 레슨 주 2회 한도', () => {
  it('값 · 이번 주 둘을 마치면 레슨 줄은 이유 limit으로 닫히고 다른 줄은 안 닫힘', () => {
    expect(R.support.lesson.perWeek).toBe(2);
    const st = ready();
    expect(st.phase).toBe('morning');
    const w0 = Math.floor(st.day / 7) * 7;
    const lesson = () => programsFor(st, R, 'am').find((p) => p.task === 'lesson_ext')!;
    expect(lesson().why).toBeNull();
    st.processed.push(`d${w0}:lesson_ext.am`);
    expect(lesson().why).toBeNull(); // 한 번 썼으면 아직 한 번 남음
    st.processed.push(`d${w0}:lesson_ext.pm`);
    expect(lesson().why).toBe('limit');
    expect(lesson().ok).toBe(false);
    expect(programsFor(st, R, 'am').filter((p) => p.task !== 'lesson_ext' && p.why === 'limit')).toEqual([]);
    // 지난 주 기록은 안 셈
    st.processed.length = 0;
    st.processed.push(`d${w0 - 1}:lesson_ext.am`, `d${w0 - 2}:lesson_ext.pm`);
    expect(lesson().why).toBeNull();
  });
});
