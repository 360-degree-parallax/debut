// 아이돌 유형(DEC-074) 판정 시험. 기준: 08-spec/systems/con-05-idol-types-proposal.md §2 · §3 · §4 · §5
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, type Hooks } from '../src/core/day';
import { applyEvent } from '../src/core/events';
import { evaluateMonth, expectedScore, GROWTH_TYPES, IDOL_TYPES, idolBadge, initIdol, observationLine, type IdolChange } from '../src/core/idol';
import { forceIncident } from '../src/core/incidents';
import { SKILLS, type GameState, type SkillId } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';

const one = F.memberIds.slice(0, 1);

/** 7축 값 순서 = 보컬, 댄스, 래핑, 장악, 예능, 매혹, 소통(기획 §1 · §5와 같음). */
function setSkills(st: GameState, vals: number[], i = 0) {
  const m = st.members[i]!;
  SKILLS.forEach((k, j) => {
    m.skills[k] = vals[j]!;
    m.potential.ceiling[k] = 100;
  });
}

/** 지정한 7축으로 처음 공개 프로필을 만든다. */
function profileOf(vals: number[]) {
  const st = newGame(3, one, R, F);
  setSkills(st, vals);
  initIdol(st, R);
  return st.idol[st.members[0]!.id]!.profile;
}

const all = (v: number) => SKILLS.map(() => v);
const id = (st: GameState) => st.members[0]!.id;
const track = (st: GameState) => st.idol[id(st)]!;
/** k번째 월말(1부터) = 27 + 28(k-1)일. */
const monthEnd = (st: GameState, k: number) => { st.day = 27 + 28 * (k - 1); return evaluateMonth(st, R); };
const setAxis = (st: GameState, k: SkillId, v: number) => { st.members[0]!.skills[k] = v; };

describe('아이돌 유형 데이터', () => {
  it('경쟁력 유형 23종 · id 유일 · 조건 축은 7축만 · 킬링파트장인은 꺼짐', () => {
    expect(IDOL_TYPES).toHaveLength(23);
    expect(new Set(IDOL_TYPES.map((t) => t.id)).size).toBe(23);
    for (const t of IDOL_TYPES) for (const c of t.conds) for (const a of c.axes) expect(SKILLS).toContain(a);
    expect(IDOL_TYPES.find((t) => t.id === 'IDOL-23')!.enabled).toBe(false);
  });
  it('성장 유형: 기록으로 계산되는 7종만 배지, 부정 힌트 3종은 관찰 문구, 나머지는 꺼짐', () => {
    const on = GROWTH_TYPES.filter((g) => g.enabled && g.badge).map((g) => g.name).sort();
    expect(on).toEqual(['각성캐', '떡상주', '반전캐', '노력캐', '실전파', '독기캐', '재발견'].sort());
    const notes = GROWTH_TYPES.filter((g) => g.enabled && !g.badge).map((g) => g.name).sort();
    expect(notes).toEqual(['정체기', '미완성에이스', '저평가주'].sort());
    for (const g of GROWTH_TYPES.filter((x) => x.enabled && !x.badge)) {
      expect(g.line, g.name).toBeTruthy();
      expect(g.line!, g.name).not.toMatch(/\d/);
    }
    // 발굴 · 연습 효율 · 개인 반응 · 트임 기록이 아직 없음 → 꺼짐. 화제의 신예는 이름 미정
    const off = GROWTH_TYPES.filter((g) => !g.enabled).map((g) => g.name).sort();
    expect(off).toEqual(['숨은보석', '재능캐', '대기만성', '입덕 부정기', '포텐 폭발', '화제의 신예'].sort());
    // 켜진 성장 유형은 모두 계산 방식(kind) · 숫자(params)가 있음
    for (const g of GROWTH_TYPES.filter((x) => x.enabled)) {
      expect(g.kind, g.name).toBeTruthy();
      expect(Object.keys(g.params ?? {}).length, g.name).toBeGreaterThan(0);
    }
  });
  it('배지: 아이돌의정석만 top, 정체기는 배지 아님', () => {
    expect(idolBadge('IDOL-05')).toEqual({ name: '아이돌의정석', family: '본업', top: true });
    expect(idolBadge('IDOL-07')!.top).toBe(false);
    expect(idolBadge('GROW-02')).toEqual({ name: '떡상주', family: '성장', top: false });
    expect(idolBadge('GROW-12')).toBeUndefined();
  });
});

describe('기획 §5 예시', () => {
  it('A: 직캠 강자 대표(초과폭 11 > 카메라 천재 8) · 입덕 요정 보조', () => {
    expect(profileOf([58, 86, 42, 91, 48, 88, 65])).toEqual({ main: 'IDOL-07', sub: 'IDOL-13', growth: null });
  });
  it('B: 황금밸런스 · 보조 없음', () => {
    expect(profileOf([96, 85, 75, 56, 25, 52, 42])).toEqual({ main: 'IDOL-04', sub: null, growth: null });
  });
  it('C: 타고난 스타 대표 · 무대 체질 보조', () => {
    expect(profileOf([40, 65, 35, 95, 30, 98, 50])).toEqual({ main: 'IDOL-14', sub: 'IDOL-06', growth: null });
  });
  it('D: 팬덤 핵심 대표 · 코어 수집가는 축이 겹쳐 보조 아님', () => {
    expect(profileOf([58, 48, 35, 65, 42, 83, 97])).toEqual({ main: 'IDOL-19', sub: null, growth: null });
  });
  it('E: 전체 75 = 아이돌의정석 · 보조 없음', () => {
    expect(profileOf(all(75))).toEqual({ main: 'IDOL-05', sub: null, growth: null });
  });
  it('F: 전체 40 = 성장 중(대표 없음) · 성장 배지 없음', () => {
    expect(profileOf(all(40))).toEqual({ main: null, sub: null, growth: null });
  });
});

describe('월말 판정 · 교체', () => {
  it('신규 유형은 2회 연속 월말 진입해야 확정, 한 번 끊기면 다시 셈', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    setAxis(st, 'vocal', 85);
    monthEnd(st, 1);
    expect(track(st).profile.main).toBeNull();
    setAxis(st, 'vocal', 70);
    monthEnd(st, 2);
    setAxis(st, 'vocal', 85);
    monthEnd(st, 3);
    expect(track(st).profile.main).toBeNull();
    const ch = monthEnd(st, 4);
    expect(track(st).profile.main).toBe('IDOL-01');
    expect(ch).toEqual([{ member: id(st), before: { main: null, sub: null, growth: null }, after: { main: 'IDOL-01', sub: null, growth: null } }]);
  });
  it('유지 중이면 문턱 -5까지 버팀, 2회 연속 미달이면 해제', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [85, 40, 40, 40, 40, 40, 40]);
    initIdol(st, R);
    expect(track(st).profile.main).toBe('IDOL-01');
    setAxis(st, 'vocal', 75); // 80 - 5 = 75 → 유지
    monthEnd(st, 1);
    monthEnd(st, 2);
    expect(track(st).profile.main).toBe('IDOL-01');
    setAxis(st, 'vocal', 74);
    monthEnd(st, 3);
    expect(track(st).profile.main).toBe('IDOL-01'); // 1회 미달은 그대로
    monthEnd(st, 4);
    expect(track(st).profile.main).toBeNull();
  });
  it('평균 문턱도 -5: 무대 천재는 본업 평균 70 · 장악 85까지 유지', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [75, 75, 75, 90, 40, 40, 40]);
    initIdol(st, R);
    expect(track(st).profile.main).toBe('IDOL-08');
    setSkills(st, [70, 70, 70, 85, 40, 40, 40]);
    monthEnd(st, 1);
    monthEnd(st, 2);
    expect(track(st).valid).toContain('IDOL-08');
    setSkills(st, [69, 70, 70, 85, 40, 40, 40]);
    monthEnd(st, 3);
    monthEnd(st, 4);
    expect(track(st).valid).not.toContain('IDOL-08');
  });
  it('같은 priority: 초과폭 차이 5 이상이 2회 연속이어야 대표 교체', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [81, 40, 40, 40, 40, 40, 40]);
    initIdol(st, R);
    expect(track(st).profile.main).toBe('IDOL-01');
    setAxis(st, 'dance', 82);
    monthEnd(st, 1);
    monthEnd(st, 2); // 춤선천재 확정. 차이 1 → 그대로
    expect(track(st).profile).toMatchObject({ main: 'IDOL-01', sub: 'IDOL-02' });
    setAxis(st, 'dance', 90); // 차이 9
    monthEnd(st, 3);
    expect(track(st).profile.main).toBe('IDOL-01');
    expect(track(st).challenge).toEqual({ id: 'IDOL-02', n: 1 });
    monthEnd(st, 4);
    expect(track(st).profile).toMatchObject({ main: 'IDOL-02', sub: 'IDOL-01' });
    expect(track(st).challenge).toBeNull();
  });
  it('같은 priority 도전이 한 번 끊기면 처음부터', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [81, 82, 40, 40, 40, 40, 40]);
    initIdol(st, R); // 초과폭 큰 춤선천재가 처음 대표
    expect(track(st).profile.main).toBe('IDOL-02');
    setSkills(st, [90, 81, 40, 40, 40, 40, 40]);
    monthEnd(st, 1);
    setSkills(st, [84, 81, 40, 40, 40, 40, 40]);
    monthEnd(st, 2);
    expect(track(st).challenge).toBeNull();
    setSkills(st, [90, 81, 40, 40, 40, 40, 40]);
    monthEnd(st, 3);
    expect(track(st).profile.main).toBe('IDOL-02');
  });
  it('더 높은 priority가 확정되면 바로 교체', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [85, 40, 40, 40, 40, 40, 40]);
    initIdol(st, R);
    setAxis(st, 'dance', 75); // 라이브 괴물(priority 2) 진입
    monthEnd(st, 1);
    expect(track(st).profile.main).toBe('IDOL-01');
    monthEnd(st, 2);
    expect(track(st).profile.main).toBe('IDOL-20');
  });
  it('같은 날 두 번 부르면 두 번째는 아무것도 안 함', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    setAxis(st, 'vocal', 85);
    monthEnd(st, 1);
    evaluateMonth(st, R);
    expect(track(st).enter['IDOL-01']).toBe(1);
  });
});

describe('성장 유형', () => {
  it('떡상주: 창마다 성장 5 이상 · 오른 날 4일 이상이 2회 연속', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).growDays = [1, 2, 3, 4];
    setAxis(st, 'vocal', 46);
    monthEnd(st, 1);
    expect(track(st).profile.growth).toBeNull();
    track(st).growDays.push(30, 31, 32, 33);
    setAxis(st, 'vocal', 52);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-02');
  });
  it('오른 날이 모자라면 떡상주 아님', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).growDays = [1, 2, 3];
    setAxis(st, 'vocal', 46);
    monthEnd(st, 1);
    track(st).growDays.push(30, 31, 32);
    setAxis(st, 'vocal', 52);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBeNull();
  });
  it('각성캐: 직전 창의 2배 이상 성장이면 바로 표시, 다음 월말 미달이면 해제', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).growDays = [1, 2, 3, 4];
    setAxis(st, 'vocal', 42);
    monthEnd(st, 1);
    track(st).growDays.push(30, 31, 32, 33);
    setAxis(st, 'vocal', 48);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-10');
    monthEnd(st, 3);
    expect(track(st).profile.growth).toBeNull();
  });
  it('반전캐: 처음 계열 최고축이 아니던 축이 크게 올라 최고축 가까이', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [60, 40, 40, 40, 40, 40, 40]);
    initIdol(st, R);
    setAxis(st, 'dance', 58);
    monthEnd(st, 1);
    setAxis(st, 'dance', 64);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-11');
  });
  it('정체기는 배지가 아니라 수첩 문구(숫자 없음)', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    st.day = 40;
    track(st).trainDays = Array.from({ length: 14 }, (_, i) => 20 + i);
    const line = observationLine(st, id(st), R);
    expect(line).toBeTruthy();
    expect(line).not.toMatch(/\d/);
    track(st).trainDays = [30, 31];
    expect(observationLine(st, id(st), R)).toBeNull();
  });
});

describe('성장 유형: 활동 · 자발 기록', () => {
  const act = (d: number, g: number, x = 1.6) => ({ d, g, x });
  it('기대 점수: 성공 가능성이 높을수록 크고 0~3 안', () => {
    const lo = expectedScore(20, R), mid = expectedScore(50, R), hi = expectedScore(90, R);
    expect(lo).toBeLessThan(mid);
    expect(mid).toBeLessThan(hi);
    for (const v of [lo, mid, hi]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(3); }
  });
  it('노력캐: 연습한 날이 많고 스스로 남은 날이 있으면 2회 연속으로 확정', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).trainDays = Array.from({ length: 13 }, (_, i) => 5 + i);
    track(st).selfDays = [6, 8, 10, 12];
    monthEnd(st, 1);
    expect(track(st).profile.growth).toBeNull();
    track(st).trainDays.push(...Array.from({ length: 13 }, (_, i) => 30 + i));
    track(st).selfDays!.push(31, 33, 35, 37);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-03');
  });
  it('노력캐: 스스로 남은 날이 모자라면 아님', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).trainDays = [...Array.from({ length: 13 }, (_, i) => 5 + i), ...Array.from({ length: 13 }, (_, i) => 30 + i)];
    track(st).selfDays = [6, 31];
    monthEnd(st, 1);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBeNull();
  });
  it('실전파: 활동에서 기대보다 좋은 결과가 두 달 이어짐', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).acts = [act(3, 3), act(5, 3), act(8, 2), act(12, 3)];
    monthEnd(st, 1);
    track(st).acts!.push(act(30, 3), act(33, 3), act(36, 2), act(40, 2));
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-06');
  });
  it('재발견: 직전 창에 대성공 없음 → 최근 창 대성공 셋이면 바로 표시, 다음 달 미달이면 해제', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    monthEnd(st, 1);
    track(st).acts = [act(30, 2), act(32, 1), act(35, 2), act(40, 1), act(58, 3), act(60, 3), act(62, 3)];
    monthEnd(st, 2); // 27~55: 직전 창 없음
    expect(track(st).profile.growth).not.toBe('GROW-13');
    monthEnd(st, 3); // 55~83: 직전 창(27~55)에 대성공 0, 최근 창 대성공 3
    expect(track(st).profile.growth).toBe('GROW-13');
    monthEnd(st, 4);
    expect(track(st).profile.growth).not.toBe('GROW-13');
  });
  it('독기캐: 실패 두 번 뒤 연습을 이어 가 한 축이 오름', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    track(st).acts = [act(2, 1), act(4, 0)];
    track(st).trainDays = [5, 6, 7, 8, 9, 10];
    setAxis(st, 'dance', 44);
    monthEnd(st, 1);
    track(st).acts!.push(act(30, 1), act(31, 1));
    track(st).trainDays.push(32, 33, 34, 35, 36, 37);
    setAxis(st, 'dance', 48);
    monthEnd(st, 2);
    expect(track(st).profile.growth).toBe('GROW-09');
  });
  it('미완성에이스 · 저평가주는 배지가 아니라 수첩 문구(숫자 없음)', () => {
    const st = newGame(3, F.memberIds, R, F);
    for (let i = 0; i < st.members.length; i++) setSkills(st, all(75), i);
    initIdol(st, R);
    st.day = 40;
    const [a, b, c] = st.members.map((m) => m.id) as [string, string, string];
    st.idol[a]!.acts = [act(20, 0, 2), act(22, 1, 2), act(25, 0, 2), act(30, 1, 2)];
    const un = observationLine(st, a, R);
    expect(un).toBe(GROWTH_TYPES.find((g) => g.id === 'GROW-07')!.line);
    st.idol[b]!.acts = [act(20, 2), act(22, 2), act(24, 2)];
    st.idol[c]!.acts = [];
    expect(observationLine(st, c, R)).toBe(GROWTH_TYPES.find((g) => g.id === 'GROW-08')!.line);
    expect(observationLine(st, b, R)).toBeNull();
    expect(st.idol[a]!.profile.growth).toBeNull();
  });
  it('기록 연결: 현장 업무 판정은 활동으로, 연습 업무는 아님, 불 꺼진 연습실은 자발 연습으로', () => {
    const st = newGame(3, one, R, F);
    initIdol(st, R);
    const mid = id(st);
    const base = { day: 5, minute: 600, contacts: [], memories: [], deltas: [], actors: [mid] };
    applyEvent(st, { ...base, id: 'a1', kind: 'field_escort', roll: { target: 60, roll: 5, grade: 'great', skill: 'route' } }, R);
    applyEvent(st, { ...base, id: 'a1', kind: 'field_escort', roll: { target: 60, roll: 5, grade: 'great', skill: 'route' } }, R); // 같은 사건 두 번 = 한 번
    applyEvent(st, { ...base, id: 'a2', kind: 'train_solo', roll: { target: 60, roll: 90, grade: 'fail', skill: 'coach' } }, R);
    expect(track(st).acts).toHaveLength(1);
    expect(track(st).acts![0]!.g).toBe(3);
    expect(forceIncident(st, 'alone_practice', [mid])).toBeTruthy();
    expect(track(st).selfDays).toEqual([st.day]);
  });
});

describe('기록 · 연결', () => {
  it('실력이 오른 날 · 연습 업무를 한 날을 기록(중복 없이)', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    const mid = id(st);
    const ev = (n: number, kind: string, by: number) => ({
      id: `t${n}`, day: 5, minute: 600, kind,
      deltas: [{ kind: 'skill' as const, member: mid, skill: 'vocal' as const, by }, { kind: 'state' as const, member: mid, stat: 'stamina' as const, by: -5 }],
      contacts: [], memories: [],
    });
    applyEvent(st, ev(1, 'train_solo', 1), R);
    applyEvent(st, ev(2, 'train_solo', 1), R);
    applyEvent(st, ev(3, 'rel_meal', -1), R);
    expect(track(st).growDays).toEqual([5]);
    expect(track(st).trainDays).toEqual([5]);
  });
  it('endDay가 월말(27일째)에 판정하고 onIdol로 알림', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, all(40));
    initIdol(st, R);
    setAxis(st, 'vocal', 85);
    const got: IdolChange[][] = [];
    const hooks: Hooks = { onIdol: (_s, ch) => got.push(ch) };
    for (let i = 0; i < 27 + 28; i++) { st.phase = 'night'; endDay(st, R, F, hooks); }
    expect(st.day).toBe(55);
    expect(track(st).snaps.map((s) => s.day)).toEqual([0, 27, 55]);
    expect(track(st).profile.main).toBe('IDOL-01');
    expect(got).toHaveLength(1);
  });
  it('숨김 값(포텐 · 센스 · 기질 · 화법)은 결과에 영향 없음', () => {
    const run = (tweak: boolean) => {
      const st = newGame(3, one, R, F);
      setSkills(st, [58, 86, 42, 91, 48, 88, 65]);
      const m = st.members[0]!;
      if (tweak) {
        m.sense = 99;
        m.potential.size = '작음';
        for (const k of Object.keys(m.temper) as (keyof typeof m.temper)[]) m.temper[k] = 3;
        for (const k of Object.keys(m.speech) as (keyof typeof m.speech)[]) m.speech[k] = 97;
      }
      initIdol(st, R);
      setAxis(st, 'comm', 92);
      monthEnd(st, 1);
      monthEnd(st, 2);
      return st.idol[m.id];
    };
    expect(run(true)).toEqual(run(false));
  });
  it('저장 → 불러오기 뒤에도 같은 결과', () => {
    const st = newGame(3, one, R, F);
    setSkills(st, [81, 40, 40, 40, 40, 40, 40]);
    initIdol(st, R);
    setAxis(st, 'dance', 90);
    monthEnd(st, 1);
    monthEnd(st, 2); // 춤선천재 확정 · 교체 도전 1회째
    expect(track(st).challenge).toEqual({ id: 'IDOL-02', n: 1 });
    const loaded = deserialize(serialize(st));
    expect(loaded.idol).toEqual(st.idol);
    monthEnd(st, 3);
    monthEnd(loaded, 3);
    expect(loaded.idol).toEqual(st.idol);
    expect(track(st).profile.main).toBe('IDOL-02');
  });
});
