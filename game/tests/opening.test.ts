// 창업 시작 흐름(DEC-076 · 077): 프롤로그 · 캐스팅 세 길 · 첫 주 기능 열기 · 3달 평가 · 데뷔조 5명 · 저장 v3 → v4.
import { describe, expect, it } from 'vitest';
import { RULES, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, enqueue, queueMinutes } from '../src/core/day';
import { CORE_SKILLS, SKILLS, type GameState } from '../src/core/model';
import {
  candidateView, castRoute, featureOpen, finishPrologue, newOpeningGame, openingNight, passCandidate, pickDebut,
  potentialRange, routeBlock, signCandidate, skipTips,
} from '../src/core/opening';
import { deserialize, serialize } from '../src/core/save';
import { ROSTER, newGame } from '../src/core/setup';

const R = RULES;
const O = R.opening;

function started(seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  return st;
}
/** 큐 없이 하루 넘기기. */
const pass = (st: GameState) => { st.phase = 'night'; endDay(st, R, F); };

/** 길을 열어 두고(건너뛰기) 연습생 n명을 들임. 오디션 · 길거리를 섞어 씀. */
function withTrainees(n: number, seed = 5): GameState {
  const st = started(seed);
  skipTips(st);
  while (st.members.length < n) {
    const route = routeBlock(st, 'audition', R) === null ? 'audition' : 'street';
    const got = castRoute(st, route, R, F);
    for (const c of got) if (st.members.length < n) signCandidate(st, c.member.id, R, F);
    if (!got.length || st.phase === 'night' || routeBlock(st, 'street', R)) pass(st);
    st.company.balance = 10_000_000; // 시험: 돈 때문에 막히지 않게
    st.manager.energy = 100;
  }
  return st;
}

describe('새 판 · 프롤로그', () => {
  it('멤버 0명 · 프롤로그 · 24인을 세 길로 나눔(겹침 없음, 시드마다 다름)', () => {
    const st = newOpeningGame(1, R, F);
    expect(st.members).toHaveLength(0);
    expect(st.opening!.stage).toBe('prologue');
    expect(st.company.debutDay).toBeNull();
    const all = Object.values(st.opening!.pools).flat();
    expect(all).toHaveLength(ROSTER.length);
    expect(new Set(all).size).toBe(ROSTER.length);
    expect(st.opening!.pools.released).toHaveLength(O.routeShares.released);
    expect(newOpeningGame(1, R, F).opening!.pools).toEqual(st.opening!.pools);
    expect(newOpeningGame(2, R, F).opening!.pools).not.toEqual(st.opening!.pools);
  });

  it('이름 · 성별 · 대답 하나가 자질 하나를 올림', () => {
    const st = newOpeningGame(1, R, F);
    const before = st.manager.apt.head!;
    expect(finishPrologue(st, '  서윤  ', 'm', 'head', R)).toBe(true);
    expect(st.manager.name).toBe('서윤');
    expect(st.manager.gender).toBe('m');
    expect(st.manager.apt.head).toBe(before + O.prologueAptBonus);
    expect(st.opening!.stage).toBe('play');
    expect(finishPrologue(st, 'x', 'm', 'head', R)).toBe(false); // 두 번은 안 됨
  });
});

describe('첫 주: 날마다 기능 하나', () => {
  it('첫날은 길거리만, 둘째 날 큐 · 오디션, 셋째 날 방식 · 방출, 넷째 날 사건, 다섯째 날 관계', () => {
    const st = started();
    expect(featureOpen(st, 'street', R)).toBe(true);
    expect(featureOpen(st, 'queue', R)).toBe(false);
    expect(routeBlock(st, 'audition', R)).toBe('닫힘');
    pass(st);
    expect(featureOpen(st, 'queue', R) && featureOpen(st, 'audition', R)).toBe(true);
    expect(featureOpen(st, 'approach', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'approach', R) && featureOpen(st, 'released', R)).toBe(true);
    pass(st);
    expect(featureOpen(st, 'incident', R)).toBe(true);
    expect(featureOpen(st, 'social', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'social', R)).toBe(true);
  });

  it('건너뛰기면 첫날부터 다 열림', () => {
    const st = started();
    skipTips(st);
    for (const f of Object.keys(O.unlocks) as (keyof typeof O.unlocks)[]) expect(featureOpen(st, f, R)).toBe(true);
  });

  it('사건 기능이 열리기 전에는 사건이 열리지 않음', () => {
    const s2 = started(9);
    for (const c of castRoute(s2, 'street', R, F)) signCandidate(s2, c.member.id, R, F);
    s2.members[0]!.state.stamina = 5; // 문턱 사건 조건
    for (let d = 0; d < O.unlocks.incident; d++) pass(s2);
    expect(s2.incidents.filter((i) => i.day < O.unlocks.incident)).toHaveLength(0);
  });

  it('구 판(빠른 시작)은 늘 다 열림', () => {
    const st = newGame(1, F.memberIds, R, F);
    expect(featureOpen(st, 'queue', R) && featureOpen(st, 'social', R)).toBe(true);
  });
});

describe('캐스팅 세 길', () => {
  it('길거리: 시간 · 기력 · 돈을 쓰고 1명. 발굴 경험이 오름', () => {
    const st = started();
    const e = st.manager.energy, b = st.company.balance, xp = st.manager.xp.scout ?? 0;
    const got = castRoute(st, 'street', R, F);
    expect(got).toHaveLength(1);
    expect(st.minute).toBe(R.dayStartMinute + O.street.minutes);
    expect(st.manager.energy).toBe(e - O.street.energy);
    expect(st.company.balance).toBe(b - O.street.cost);
    expect(st.manager.xp.scout).toBe(xp + O.street.scoutXp);
    expect(st.opening!.offers).toHaveLength(1);
  });

  it('캐스팅에 쓴 시간만큼 업무 큐 자리가 줄어듦', () => {
    const st = started();
    skipTips(st);
    for (const c of castRoute(st, 'street', R, F)) signCandidate(st, c.member.id, R, F);
    const id = st.members[0]!.id;
    let err = null;
    for (let i = 0; i < 20 && !err; i++) err = enqueue(st, 'train_solo', 'vocal', [id], R);
    expect(err).toBe('시간');
    const used = st.minute - R.dayStartMinute + queueMinutes(st);
    expect(used).toBeLessThanOrEqual(R.workdayMinutes);
    expect(queueMinutes(st)).toBeLessThanOrEqual(R.workdayMinutes - O.street.minutes);
  });

  it('오디션: 하루를 다 쓰고 대관비 · 3~4명 · 바로 밤', () => {
    const st = started();
    pass(st);
    const b = st.company.balance;
    const got = castRoute(st, 'audition', R, F);
    expect(got.length).toBeGreaterThanOrEqual(O.audition.count[0]);
    expect(got.length).toBeLessThanOrEqual(O.audition.count[1]);
    expect(st.company.balance).toBe(b - O.audition.fee);
    expect(st.phase).toBe('night');
    expect(routeBlock(st, 'street', R)).toBe('단계');
  });

  it('방출 연습생: 인맥 기술이 있어야 하고, 실력이 높고, 상처 기억을 갖고 옴', () => {
    const st = started();
    skipTips(st);
    expect(routeBlock(st, 'released', R)).toBe('기술');
    st.manager.xp.network = R.skillLevels[0]!;
    const [c] = castRoute(st, 'released', R, F);
    expect(c).toBeDefined();
    expect(signCandidate(st, c!.member.id, R, F)).toBeNull();
    const mem = st.memories.find((m) => m.owner === c!.member.id);
    expect(mem?.tag).toBe(O.released.memoryTag);
    expect(mem?.targetType).toBe('company');
  });

  it('방출 연습생 실력이 길거리보다 높음(같은 씨앗 평균)', () => {
    const core = (st: GameState) => st.opening!.offers.flatMap((c) => CORE_SKILLS.map((k) => c.member.potential.ceiling[k] - c.member.skills[k]));
    const gap = (route: 'street' | 'released') => {
      const out: number[] = [];
      for (let seed = 1; seed <= 6; seed++) {
        const st = started(seed);
        skipTips(st);
        st.manager.xp.network = 10;
        while (!routeBlock(st, route, R)) castRoute(st, route, R, F);
        out.push(...core(st));
      }
      return out.reduce((a, b) => a + b, 0) / out.length;
    };
    expect(gap('released')).toBeLessThan(gap('street'));
  });

  it('보내면 다른 회사로 · 밤까지 안 정하면 놓침', () => {
    const st = started();
    const [a] = castRoute(st, 'street', R, F);
    expect(passCandidate(st, a!.member.id)).toBe(true);
    const [b] = castRoute(st, 'street', R, F);
    pass(st);
    expect(st.otherCompany!.map((x) => [x.id, x.why])).toEqual([[a!.member.id, '거절'], [b!.member.id, '놓침']]);
    expect(st.opening!.offers).toHaveLength(0);
  });

  it('연습생 정원 8명', () => {
    const st = withTrainees(O.traineeCap);
    expect(st.members).toHaveLength(O.traineeCap);
    expect(routeBlock(st, 'street', R)).toBe('정원');
  });

  it('들어온 연습생은 매니저 · 회사 · 서로 관계가 생김', () => {
    const st = withTrainees(3);
    for (const m of st.members) {
      expect(st.rel.mgr[m.id]).toBeDefined();
      expect(st.rel.loyal[m.id]).toBeDefined();
      expect(st.idol[m.id]).toBeDefined();
    }
    expect(Object.keys(st.rel.pairs)).toHaveLength(3);
  });
});

describe('후보 카드: 숨김 값은 말로만', () => {
  it('포텐은 말 범위, 기질은 한 줄 — 숫자가 없음', () => {
    const st = started();
    const [c] = castRoute(st, 'street', R, F);
    const v = candidateView(st, c!, R);
    for (const p of v.potential) expect(p.text).not.toMatch(/\d/);
    expect(v.temperHint).not.toMatch(/\d/);
    expect(v.potential.map((p) => p.skill)).toEqual(CORE_SKILLS);
    expect(v.skills.flatMap((g) => g.items.map((x) => x.skill))).toEqual(SKILLS);
    for (const hidden of ['ceiling', 'sense', 'speech', '"temper"', 'win']) expect(JSON.stringify(v)).not.toContain(hidden);
  });

  it('발굴 단계가 오르면 범위가 좁아지고, 늘 참값을 담음', () => {
    for (const v of [55, 64, 70, 78, 86, 95]) {
      for (const win of [0, 0.3, 0.6, 0.99]) {
        let prev = Infinity;
        for (let lv = 0; lv <= 3; lv++) {
          const [lo, hi] = potentialRange(v, win, lv, R);
          expect(hi - lo).toBeLessThanOrEqual(prev);
          prev = hi - lo;
          expect(lo).toBeGreaterThanOrEqual(0);
          expect(hi).toBeLessThanOrEqual(3);
        }
        expect(potentialRange(v, win, 3, R)[0]).toBe(potentialRange(v, win, 3, R)[1]);
      }
    }
  });
});

describe('3달 · 데뷔 평가 · 데뷔조 5명', () => {
  it('데뷔 전에는 늘 하루 모드 · 월말 두 번 뒤 데뷔 평가', () => {
    const st = withTrainees(6);
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 80; // 평가 통과용
    const seen: string[] = [];
    while (st.opening!.stage === 'play' && st.day < 120) {
      const name = st.checkpoint.name;
      pass(st);
      expect(st.mode).toBe('active');
      if (st.checkpoint.name !== name || st.checkpoint.done) if (!seen.includes(name)) seen.push(name);
    }
    expect(seen).toEqual(O.checkpoints.map((c) => c.name));
    expect(st.day).toBe(O.checkpoints[2]!.day);
    expect(st.opening!.stage).toBe('debutPick');
  });

  it('데뷔조 5명을 고르면 나머지는 떠나고, 데뷔일 · 달력이 정해짐', () => {
    const st = withTrainees(7);
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 80;
    while (st.opening!.stage === 'play') pass(st);
    const ids = st.members.slice(0, 5).map((m) => m.id);
    expect(pickDebut(st, ids.slice(0, 4), R, F)).toBe('인원');
    expect(pickDebut(st, ids, R, F)).toBeNull();
    expect(st.members.map((m) => m.id)).toEqual(ids);
    expect(st.company.debutDay).toBe(st.day);
    expect(st.otherCompany!.filter((x) => x.why === '데뷔조 탈락')).toHaveLength(2);
    expect(Object.keys(st.rel.pairs)).toHaveLength(10);
    expect(Object.keys(st.rel.mgr).sort()).toEqual([...ids].sort());
    // 데뷔 = 첫 활동기: 활동이 끝나면 공백기
    const debut = st.day;
    for (let i = 0; i < 40 && st.mode === 'active'; i++) pass(st);
    expect(st.mode).toBe('offseason');
    expect(st.day).toBe(debut + O.debutComebackOffset + R.offseason.calendar.activeDays);
  });

  it('데뷔 평가 미달이면 한 달 연장 + 신임 −', () => {
    const st = withTrainees(5);
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 10;
    for (const m of st.members) for (const k of CORE_SKILLS) m.potential.ceiling[k] = 10;
    while (st.day < O.checkpoints[2]!.day - 1) pass(st);
    const trust = st.company.trust;
    pass(st);
    expect(st.opening!.stage).toBe('play');
    expect(st.opening!.extensions).toBe(1);
    // 데뷔 평가 날 = 3달째 월말 → 대표 보고 신임 변화도 같은 날 붙음(월말 노트북)
    const ceo = st.reports?.at(-1)?.ceo.trustBy ?? 0;
    expect(st.company.trust).toBeCloseTo(trust - O.extension.trustPenalty + ceo, 5);
    expect(st.checkpoint.day).toBe(O.checkpoints[2]!.day + O.extension.days);
    expect(st.checkpoint.done).toBe(false);
  });

  it('연습생이 5명보다 적으면 평가 미달 → 연장(더 구해야 함)', () => {
    const st = withTrainees(3);
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 90;
    while (st.day < O.checkpoints[2]!.day - 1) pass(st);
    const lines: string[] = [];
    st.phase = 'night';
    endDay(st, R, F, { onOpening: (_s, l) => lines.push(...l) });
    expect(st.opening!.stage).toBe('play');
    expect(lines.join('\n')).toContain('5명 필요');
    expect(st.opening!.extensions).toBe(1);
  });

  it('openingNight는 같은 날 두 번 불러도 평가가 한 번', () => {
    const st = withTrainees(5);
    while (st.day < O.checkpoints[0]!.day) pass(st);
    const step = st.opening!.step;
    openingNight(st, R, F);
    expect(st.opening!.step).toBe(step);
  });
});

describe('같은 시드 + 같은 행동 = 같은 판 · 저장', () => {
  it('되풀이해도 같음', () => {
    const a = withTrainees(4, 21), b = withTrainees(4, 21);
    expect(serialize(a)).toBe(serialize(b));
    expect(deserialize(serialize(a))).toEqual(a);
  });

  it('v3 저장(빠른 시작 판)은 v4로 바꿔 이어 씀: 이미 데뷔한 팀', () => {
    const st = newGame(3, F.memberIds, R, F) as unknown as Record<string, any>;
    const v3: Record<string, any> = { ...st, version: 3, company: { ...st.company } };
    delete v3.opening; delete v3.otherCompany; delete v3.calendar; delete v3.company.debutDay;
    const back = deserialize(JSON.stringify(v3));
    expect(back.version).toBe(4);
    expect(back.company.debutDay).toBe(0);
    expect(back.opening).toBeNull();
    endDay(back, R, F); // 이어서 돌아감
    expect(back.day).toBe(1);
  });
});

describe('막힘', () => {
  it('프롤로그 · 데뷔조 고르기 중에는 날짜가 넘어가지 않음', () => {
    const st = newOpeningGame(1, R, F);
    pass(st);
    expect(st.day).toBe(0);
  });
});
