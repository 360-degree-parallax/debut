import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { advance, advanceDays, endDay, enqueue, finishAll, skillAverage, startRun } from '../src/core/day';
import { checkIncidents, chooseIncident, expireIncidents, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { chance, gradeOf } from '../src/core/judge';
import { TASKS, approachOpen, taskChance } from '../src/core/tasks';
import { applyEvent, type GameEvent } from '../src/core/events';
import { addMemory, expireMemories, pruneMemories, usableMemories } from '../src/core/memory';
import { SKILLS, pairKey, type GameState } from '../src/core/model';
import { band3, decayOneDay, hiLo, loyalStep, stage } from '../src/core/relations';
import { clone, deserialize, serialize } from '../src/core/save';
import { ROSTER, newGame, seedToPotential } from '../src/core/setup';
import { Rng } from '../src/core/rng';

const ids = F.memberIds;
const fresh = (seed = 7) => newGame(seed, ids, R, F);

function allAxesInRange(st: GameState): boolean {
  const vals: number[] = [];
  for (const r of Object.values(st.rel.mgr)) vals.push(r.rapport, r.chemi, r.guard);
  for (const r of Object.values(st.rel.pairs)) vals.push(r.combi, r.battle, r.crack);
  vals.push(...Object.values(st.rel.loyal));
  for (const m of st.members) vals.push(...Object.values(m.skills), ...Object.values(m.state));
  return vals.every((v) => v >= 0 && v <= 100 && Number.isFinite(v));
}

/** 급한 사건은 첫 번째 열린 선택지로 답하며 끝까지 진행. */
export function runOut(st: GameState) {
  for (let guard = 0; guard < 50 && st.phase === 'running'; guard++) {
    finishAll(st, R);
    for (const inc of openIncidents(st).filter((i) => i.blocking)) {
      const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
      const rng = new Rng(st.rng);
      chooseIncident(st, inc.uid, opt.id, rng, R);
      st.rng = rng.state;
    }
  }
}

function playDay(st: GameState) {
  const [a, b, c] = ids as [string, string, string];
  enqueue(st, 'sched_coord', 'consult', [a], R);
  enqueue(st, 'train_joint', 'order', [b, c], R);
  enqueue(st, 'rel_mediate', 'apart', [a, b], R);
  startRun(st);
  runOut(st);
  endDay(st, R, F);
}

describe('새 게임', () => {
  it('인원 수는 정해져 있지 않다(1·3·5명)', () => {
    for (const n of [1, 3, 5]) {
      const st = newGame(1, ROSTER.slice(0, n).map((x) => x.id), R, F);
      expect(st.members).toHaveLength(n);
      expect(Object.keys(st.rel.pairs)).toHaveLength((n * (n - 1)) / 2);
    }
  });
  it('관계 시작값은 모두 같다(인물별 개인화 없음, DEC-060)', () => {
    const st = fresh();
    const set = new Set(Object.values(st.rel.mgr).map((r) => `${r.rapport}/${r.chemi}/${r.guard}`));
    expect(set.size).toBe(1);
  });
  it('하트 미정은 null(0이 아님)', () => {
    const st = fresh();
    for (const r of Object.values(st.rel.mgr)) expect(r.heart).toBeNull();
  });
  it('포텐 씨앗 계산이 DEC-065 표와 같다', () => {
    const by = (id: string) => seedToPotential(ROSTER.find((x) => x.id === id)!.seed, R);
    expect(by('T02')).toEqual({ size: '큼', lean: ['vocal', 'dance'] });
    expect(by('T01')).toEqual({ size: '보통', lean: [] });
    expect(by('T03')).toEqual({ size: '큼', lean: ['allure'] }); // 2026-12-14 보컬 씨앗 2 → 3: 매혹 천장이 SS(900) 이상까지 열리게(옛 보통)
    expect(by('T20')).toEqual({ size: '큼', lean: ['rap'] }); // 2026-12-14 래핑 특기: 랩 씨앗 2 → 5 · 보컬 2 → 3(사용자 확정 · 래핑 천장이 SS 이상까지 열리게, 옛 작음 · 올라운더)
    expect(by('T09')).toEqual({ size: '큼', lean: ['rap'] });
    const sizes: Record<string, number> = {};
    for (const s of ROSTER) { const k = seedToPotential(s.seed, R).size; sizes[k] = (sizes[k] ?? 0) + 1; }
    expect(sizes).toEqual({ 보통: 14, 큼: 8, 작음: 2 });
  });
  it('시작 실력은 포텐 아래', () => {
    const st = fresh();
    for (const m of st.members) for (const k of SKILLS) {
      expect(m.skills[k]).toBeLessThanOrEqual(m.potential.ceiling[k]);
    }
  });
});

describe('사건', () => {
  const ev = (st: GameState, id = 'e1'): GameEvent => ({
    id, day: st.day, minute: 600, kind: 'test',
    deltas: [{ kind: 'mgr', member: ids[0]!, axis: 'rapport', by: 5 }],
    contacts: [], memories: [{ owner: ids[0]!, targets: ['manager'], targetType: 'manager', tag: '약속_이행', importance: 2 }],
  });
  it('같은 사건 두 번 → 두 번째 변화 0', () => {
    const st = fresh();
    const before = st.rel.mgr[ids[0]!]!.rapport;
    expect(applyEvent(st, ev(st), R).applied).toBe(true);
    const after1 = clone(st);
    const r2 = applyEvent(st, ev(st), R);
    expect(r2).toEqual({ applied: false, changed: 0 });
    expect(st).toEqual(after1);
    expect(st.rel.mgr[ids[0]!]!.rapport).toBe(before + 5);
    expect(st.memories).toHaveLength(1);
  });
  it('값은 0~100을 넘지 않는다(무작위 사건 1만 번)', () => {
    const st = fresh();
    const rng = new Rng(99);
    const axes = ['rapport', 'chemi', 'guard'] as const;
    const paxes = ['combi', 'battle', 'crack'] as const;
    for (let i = 0; i < 10000; i++) {
      const m = ids[rng.int(0, ids.length - 1)]!;
      const [a, b] = [ids[0]!, ids[1]!];
      applyEvent(st, {
        id: `r${i}`, day: st.day, minute: 0, kind: 'rand', contacts: [], memories: [],
        deltas: [
          { kind: 'mgr', member: m, axis: axes[rng.int(0, 2)]!, by: rng.range(-30, 30) },
          { kind: 'pair', a, b, axis: paxes[rng.int(0, 2)]!, by: rng.range(-30, 30) },
          { kind: 'loyal', member: m, by: rng.range(-30, 30) },
          { kind: 'state', member: m, stat: 'mental', by: rng.range(-30, 30) },
        ],
      }, R);
    }
    expect(allAxesInRange(st)).toBe(true);
  });
});

describe('분류', () => {
  it('고저 히스테리시스: 최초 50, 이후 50/45 (DEC-162)', () => {
    expect(hiLo(50, undefined, R.hiLo)).toBe(true);
    expect(hiLo(49.9, undefined, R.hiLo)).toBe(false);
    expect(hiLo(49.9, false, R.hiLo)).toBe(false); // 이전 낮음 유지
    expect(hiLo(50, false, R.hiLo)).toBe(true);
    expect(hiLo(45, true, R.hiLo)).toBe(true); // 이전 높음 유지
    expect(hiLo(44.99, true, R.hiLo)).toBe(false);
  });
  it('3띠 경계 29.99/30/69.99/70', () => {
    const e = R.guardCrackBands;
    expect([29.99, 30, 69.99, 70].map((v) => band3(v, e))).toEqual(['낮음', '보통', '보통', '높음']);
  });
  it('로열 5단계 · 단계 0~4', () => {
    expect([0, 19.9, 20, 59, 80, 100].map((v) => loyalStep(v, R.loyalBands))).toEqual(['이탈', '이탈', '고민', '유보', '정착', '정착']);
    const rel = { rapport: 100, chemi: 100, guard: 0, heart: null, high: null, lastContact: { rapport: 0, chemi: 0 } };
    expect(stage(rel, R)).toBe(4);
    expect(stage({ ...rel, rapport: 0, chemi: 0, guard: 100 }, R)).toBe(0);
  });
});

describe('자연 변동(DEC-069)', () => {
  it('무접점 기간 안에는 그대로, 지나면 하루씩, 하한에서 멈춤', () => {
    const st = fresh();
    const rel = st.rel.mgr[ids[0]!]!;
    rel.chemi = 31;
    for (let d = 1; d <= 14; d++) decayOneDay(st, d, R);
    expect(rel.chemi).toBe(31);
    for (let d = 15; d <= 100; d++) decayOneDay(st, d, R);
    expect(rel.chemi).toBe(30);
  });
  it('하한 아래 값은 자동으로 오르지 않는다', () => {
    const st = fresh();
    const rel = st.rel.mgr[ids[0]!]!;
    rel.rapport = 20; // 라포 하한 50보다 낮음
    for (let d = 1; d <= 200; d++) decayOneDay(st, d, R);
    expect(rel.rapport).toBe(20);
  });
  it('가드 · 크랙 · 로열은 자연 변동 없음', () => {
    const st = fresh();
    const g = st.rel.mgr[ids[0]!]!.guard;
    const c = st.rel.pairs[pairKey(ids[0]!, ids[1]!)]!.crack;
    const l = st.rel.loyal[ids[0]!];
    for (let d = 1; d <= 365; d++) decayOneDay(st, d, R);
    expect(st.rel.mgr[ids[0]!]!.guard).toBe(g);
    expect(st.rel.pairs[pairKey(ids[0]!, ids[1]!)]!.crack).toBe(c);
    expect(st.rel.loyal[ids[0]!]).toBe(l);
  });
});

describe('기억', () => {
  it('미해결은 만료되지 않고, 해결 뒤 기간이 지나면 만료(기록은 남음)', () => {
    const st = fresh();
    addMemory(st, 'x', 0, { owner: ids[0]!, targets: [ids[1]!], targetType: 'pair', tag: '숙소_마찰', importance: 1, unresolved: true });
    addMemory(st, 'y', 0, { owner: ids[0]!, targets: [ids[1]!], targetType: 'pair', tag: '합동_성공', importance: 1 });
    expireMemories(st, 100, R);
    expect(st.memories.map((m) => m.status)).toEqual(['unresolved', 'expired']);
    expect(usableMemories(st, ids[0]!, ids[1]!).map((m) => m.tag)).toEqual(['숙소_마찰']);
  });
  it('창 밖에서 만료된 기억만 저장에서 덜어냄(미해결 · 활성 · 창 안은 그대로)', () => {
    const st = fresh();
    const w = R.soulmate.windowDays;
    const add = (id: string, day: number, unresolved = false) => addMemory(st, id, day, { owner: ids[0]!, targets: [ids[1]!], targetType: 'pair', tag: '합동_성공', importance: 1, unresolved });
    add('old-expired', 0); add('old-unresolved', 0, true); add('recent-expired', 90); add('fresh-active', 99);
    expireMemories(st, 100, R);
    expect(st.memories.map((m) => [m.eventId, m.status])).toEqual([['old-expired', 'expired'], ['old-unresolved', 'unresolved'], ['recent-expired', 'expired'], ['fresh-active', 'active']]);
    expect(100 - 90).toBeLessThanOrEqual(w); // 시험 전제: recent-expired는 창 안
    expect(pruneMemories(st, 100, R)).toBe(1);
    expect(st.memories.map((m) => m.eventId)).toEqual(['old-unresolved', 'recent-expired', 'fresh-active']);
    expect(pruneMemories(st, 100, R)).toBe(0);
  });
  it('남의 기억은 쓰지 않음(인지 범위)', () => {
    const st = fresh();
    addMemory(st, 'x', 0, { owner: ids[0]!, targets: ['manager'], targetType: 'manager', tag: '비밀_보호', importance: 2 });
    expect(usableMemories(st, ids[1]!, 'manager')).toHaveLength(0);
  });
});

describe('하루 · 저장', () => {
  it('하루 루프가 돌고 업무가 사건으로 남는다', () => {
    const st = fresh();
    playDay(st);
    expect(st.day).toBe(1);
    expect(st.phase).toBe('morning');
    expect(st.processed.filter((p) => p.startsWith('d0:'))).toHaveLength(3);
    expect(st.manager.xp.coord).toBeGreaterThan(F.manager.xp.coord);
    expect(allAxesInRange(st)).toBe(true);
  });
  it('업무 시간 초과 · 인원 틀림은 막는다', () => {
    const st = fresh();
    expect(enqueue(st, 'sched_coord', 'notify', [ids[0]!, ids[1]!], R)).toBe('인원');
    for (let i = 0; i < 4; i++) expect(enqueue(st, 'train_joint', 'order', [ids[0]!, ids[1]!], R)).toBeNull();
    expect(enqueue(st, 'train_joint', 'order', [ids[0]!, ids[1]!], R)).toBe('시간');
  });
  it('저장 → 불러오기 → 같은 입력이면 같은 결과', () => {
    const a = fresh(42);
    playDay(a);
    const b = deserialize(serialize(a));
    playDay(a); playDay(b);
    expect(serialize(b)).toBe(serialize(a));
  });
  it('7일 한 번에 = 하루씩 7번(같은 사건 순서)', () => {
    const base = fresh(3);
    const evs: GameEvent[][] = Array.from({ length: 7 }, (_, i) => [{
      id: `w${i}`, day: base.day + i, minute: 600, kind: 'week',
      deltas: [{ kind: 'pair', a: ids[0]!, b: ids[1]!, axis: 'crack', by: 3 }],
      contacts: [{ kind: 'pair', a: ids[0]!, b: ids[1]!, axis: 'combi' }], memories: [],
    }]);
    const batch = clone(base);
    advanceDays(batch, 7, R, F, evs);
    const seq = clone(base);
    for (let i = 0; i < 7; i++) advanceDays(seq, 1, R, F, [evs[i]!]);
    expect(serialize(seq)).toBe(serialize(batch));
    expect(batch.day).toBe(7);
  });
  it('같은 시드면 같은 판, 다른 시드면 다른 판', () => {
    const a = fresh(5), b = fresh(5), c = fresh(6);
    for (let i = 0; i < 5; i++) { playDay(a); playDay(b); playDay(c); }
    expect(serialize(a)).toBe(serialize(b));
    expect(serialize(a)).not.toBe(serialize(c));
  });
});

describe('판정(DEC-073)', () => {
  it('4단계 경계: 대성공 ≤ 목표×0.2, 성공 ≤ 목표, 대실패는 위쪽 20%', () => {
    expect(gradeOf(60, 12, R)).toBe('great');
    expect(gradeOf(60, 13, R)).toBe('success');
    expect(gradeOf(60, 60, R)).toBe('success');
    expect(gradeOf(60, 61, R)).toBe('fail');
    expect(gradeOf(60, 92, R)).toBe('fail');
    expect(gradeOf(60, 93, R)).toBe('botch');
  });
  it('성공 가능성은 5~95, 기술 단계가 반영되고 기력(폐지) 값은 영향이 없다', () => {
    const st = fresh();
    const lo = chance(st, { skill: 'press', apt: 'talk', mod: 0 }, R);
    st.manager.xp.press = 20;
    const hi = chance(st, { skill: 'press', apt: 'talk', mod: 0 }, R);
    expect(hi - lo).toBe(3 * R.judge.perLevel);
    (st.manager as unknown as Record<string, number>).energy = 10; // 옛 필드가 남아 있어도 판정에 안 쓴다
    expect(chance(st, { skill: 'press', apt: 'talk', mod: 0 }, R)).toBe(hi);
    expect(chance(st, { skill: 'press', apt: 'talk', mod: -500 }, R)).toBe(R.judge.min);
    expect(chance(st, { skill: 'press', apt: 'talk', mod: 500 }, R)).toBe(R.judge.max);
  });
  it('기술이 모자라면 접근 방식이 잠기고 큐에 못 넣는다', () => {
    const st = fresh();
    const backup = TASKS.find((t) => t.id === 'sched_coord')!.approaches.find((a) => a.id === 'backup')!;
    expect(approachOpen(st, backup, R)).toBe(false);
    expect(enqueue(st, 'sched_coord', 'backup', [ids[0]!], R)).toBe('잠김');
    st.manager.xp.coord = 10;
    expect(enqueue(st, 'sched_coord', 'backup', [ids[0]!], R)).toBeNull();
  });
  it('업무 32개(튜토리얼 합동 연습 · 보충 연습 · 데뷔곡 리허설 · DEC-129 외부 레슨 · 짧은 휴가 · 회식 · DEC-178 공개 연습 · PR #238 작업실 포함) · 접근 방식마다 확률이 계산되고 효과 키가 모두 처리된다', () => {
    expect(TASKS.filter((t) => !t.id.startsWith('slot_'))).toHaveLength(32); // 저녁까지 넓힌 새 행동(#525)은 따로
    const st = fresh();
    st.group.popularity = 100; // DEC-129 ③ 인지도 문이 걸린 방식도 열려 있게
    st.manager.xp = Object.fromEntries(Object.keys(st.manager.xp).map((k) => [k, 20]));
    for (const t of TASKS) for (const a of t.approaches) {
      if (t.arity > ids.length) continue; // 네 명 합동 연습(튜토리얼 전용)은 fixed4.test에서 네 명으로 시험
      const members = (ids as string[]).slice(0, t.arity);
      const p = taskChance(st, { task: t.id, approach: a.id, members }, R);
      expect(p).toBeGreaterThanOrEqual(R.judge.min);
      if (t.nocheck) expect(p).toBe(100);
      else expect(p).toBeLessThanOrEqual(R.judge.max);
      const s2 = clone(st);
      expect(enqueue(s2, t.id, a.id, members, R)).toBeNull();
      startRun(s2);
      runOut(s2);
      expect(s2.phase).toBe('night');
      expect(allAxesInRange(s2)).toBe(true);
    }
  });
});

describe('사건 · 연락', () => {
  it('문턱을 넘으면 열리고, 같은 대상은 쿨다운 동안 다시 안 열림', () => {
    const st = fresh();
    st.members[0]!.state.stamina = 10;
    const rng = new Rng(1);
    const a = checkIncidents(st, rng);
    expect(a.map((i) => i.id)).toEqual(['sick']);
    expect(st.inbox.at(-1)!.incident).toBe(a[0]!.uid);
    a[0]!.status = 'done';
    expect(checkIncidents(st, rng).filter((i) => i.id === 'sick')).toHaveLength(0);
  });
  it('급한 사건이 열려 있으면 시계가 멈추고, 답하면 다시 간다', () => {
    const st = fresh();
    enqueue(st, 'sched_coord', 'notify', [ids[0]!], R);
    startRun(st);
    st.members[1]!.state.stamina = 5;
    checkIncidents(st, new Rng(2));
    const m0 = st.minute;
    advance(st, 30, R);
    expect(st.minute).toBe(m0);
    const inc = openIncidents(st)[0]!;
    expect(chooseIncident(st, inc.uid, 'rest', new Rng(3), R)).not.toBeNull();
    advance(st, 30, R);
    expect(st.minute).toBe(m0 + 30);
  });
  it('시한이 지나면 기질대로 멤버가 정한다(근성 높음 → 버팀)', () => {
    for (const [grit, expected] of [[80, 'endure'], [20, 'rest']] as const) {
      const st = fresh();
      st.members[0]!.temper.grit = grit;
      st.members[0]!.state.stamina = 10;
      checkIncidents(st, new Rng(4));
      st.minute += 120;
      const r = expireIncidents(st, new Rng(5), R);
      expect(r[0]!.option.id).toBe(expected);
      expect(r[0]!.incident.status).toBe('expired');
    }
  });
  it('잠긴 선택지는 고를 수 없다', () => {
    const base = fresh(11);
    base.day = 5;
    let inc, st = base;
    // 하루 상한이 있으니 시드마다 새 판에서 연다
    for (let s = 0; s < 400 && !inc; s++) { st = clone(base); inc = checkIncidents(st, new Rng(s)).find((i) => i.id === 'settle_q'); }
    expect(inc).toBeTruthy();
    expect(chooseIncident(st, inc!.uid, 'audit', new Rng(1), R)).toBeNull();
    expect(chooseIncident(st, inc!.uid, 'explain', new Rng(1), R)).not.toBeNull();
  });
});

describe('평가일', () => {
  it('평가일에 한 번 판정하고 결과를 남긴다', () => {
    const st = fresh();
    for (let d = 0; d < F.checkpoint.day; d++) endDay(st, R, F);
    expect(st.checkpoint.done).toBe(true);
    expect(st.checkpoint.result).toContain(String(Math.round(skillAverage(st)*100)));
  });
});
