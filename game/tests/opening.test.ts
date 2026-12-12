// 창업 시작 흐름(DEC-076 · 077 · 081): 프롤로그 · 데뷔조 셀렉(8명 중 5명 · 질문권 3) · 첫 주 기능 열기 · 7일째 대표 보고 ·
// 보충 캐스팅 세 길 · 3달 평가(통과 여부만) · 저장 v3/v4 → v5.
import { describe, expect, it } from 'vitest';
import { RULES, TEST_FIXTURE as F } from '../src/core/config';
import { endDay, finishAll, queueMinutes, enqueue } from '../src/core/day';
import { ensureHand, placeFixed, startHandDay, slotTakenByIncident } from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents, optionOpen } from '../src/core/incidents';
import { SPEECH_LABEL, TEMPER_LABEL } from '../src/core/labels';
import { CORE_SKILLS, SKILLS, type GameState } from '../src/core/model';
import { SAVE_VERSION } from '../src/core/model';
import {
  SELECT_QUESTIONS, askCandidate, askQuestion, buildWeekReport, candidateView, castRoute, closeWeekReport, confirmTeam, featureOpen,
  finishPrologue, newOpeningGame, openWeekReport, openingNight, passCandidate, perceived, potentialRange, routeBlock,
  selectSkew, selectView, selectViews, signCandidate, skipTips, togglePick, weekReportText,
} from '../src/core/opening';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { ROSTER, newGame, removeMember } from '../src/core/setup';

const R = RULES;
const O = R.opening;
const S = O.select;

/** 프롤로그까지 마친 판(셀렉 단계). */
function atSelect(seed = 5): GameState {
  const st = newOpeningGame(seed, R, F);
  finishPrologue(st, '한결', 'f', 'nerve', R);
  return st;
}
/** 셀렉까지 마친 판: 앞의 5명을 고름. */
function started(seed = 5): GameState {
  const st = atSelect(seed);
  for (const c of st.opening!.select!.cands.slice(0, O.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  return st;
}
/** 큐 없이 하루 넘기기. */
const pass = (st: GameState) => { st.phase = 'night'; endDay(st, R, F); };

function answerBlocking(st: GameState) {
  for (const inc of openIncidents(st).filter((i) => i.blocking)) {
    const opt = incidentDef(inc.id)!.options.find((o) => optionOpen(st, o, R))!;
    const rng = new Rng(st.rng);
    chooseIncident(st, inc.uid, opt.id, rng, R);
    st.rng = rng.state;
  }
}
/** 손패 하루: 두 칸을 걸고 밤까지 → 다음 날. */
function handDay(st: GameState, am: 'practice' | 'rest' | 'card', pm: 'practice' | 'rest' | 'card' = am) {
  ensureHand(st, R);
  for (const [slot, kind] of [['am', am], ['pm', pm]] as const) {
    if (kind === 'practice') placeFixed(st, slot, { type: 'practice' });
    else if (kind === 'rest') placeFixed(st, slot, { type: 'rest', approach: 'dorm', member: null });
    else {
      const used = new Set(Object.values(st.hand!.slots).flatMap((p) => (p?.type === 'card' ? [p.card] : [])));
      const c = st.hand!.cards.find((x) => !used.has(x.uid));
      st.hand!.slots[slot] = c ? { type: 'card', card: c.uid, approach: null } : { type: 'practice' };
    }
  }
  startHandDay(st, R);
  for (let g = 0; g < 20 && st.phase === 'running'; g++) { finishAll(st, R); slotTakenByIncident(st, R); answerBlocking(st); }
  if (st.phase !== 'night') st.phase = 'night';
  endDay(st, R, F);
}

describe('새 판 · 프롤로그', () => {
  it('멤버 0명 · 셀렉 후보 8명 + 보충 길 16명(겹침 없음, 시드마다 다름)', () => {
    const st = newOpeningGame(1, R, F);
    expect(st.members).toHaveLength(0);
    expect(st.opening!.stage).toBe('prologue');
    expect(st.company.debutDay).toBeNull();
    const cands = st.opening!.select!.cands.map((c) => c.member.id);
    expect(cands).toHaveLength(S.count);
    const all = [...cands, ...Object.values(st.opening!.pools).flat()];
    expect(all).toHaveLength(ROSTER.length);
    expect(new Set(all).size).toBe(ROSTER.length);
    expect(st.opening!.pools.released).toHaveLength(O.routeShares.released);
    expect(newOpeningGame(1, R, F).opening!.select!.cands.map((c) => c.member.id)).toEqual(cands);
    expect(newOpeningGame(2, R, F).opening!.select!.cands.map((c) => c.member.id)).not.toEqual(cands);
  });

  it('이름 · 성별 · 대답 하나가 자질 하나를 올리고, 셀렉으로 넘어감', () => {
    const st = newOpeningGame(1, R, F);
    const before = st.manager.apt.head!;
    expect(finishPrologue(st, '  서윤  ', 'm', 'head', R)).toBe(true);
    expect(st.manager.name).toBe('서윤');
    expect(st.manager.gender).toBe('m');
    expect(st.manager.apt.head).toBe(before + O.prologueAptBonus);
    expect(st.opening!.stage).toBe('select');
    expect(finishPrologue(st, 'x', 'm', 'head', R)).toBe(false); // 두 번은 안 됨
  });
});

describe('데뷔조 셀렉(DEC-081)', () => {
  it('보이는 것은 이름 · 도트 얼굴 · 첫인상 단어 · 면접 답뿐 — 숨김 값이 새지 않음', () => {
    const st = atSelect(3);
    const c = st.opening!.select!.cands[0]!;
    askQuestion(st, c.member.id, 'practice', R);
    askQuestion(st, c.member.id, 'why', R);
    const labels = [...Object.values(TEMPER_LABEL), ...Object.values(SPEECH_LABEL), '포텐', '그릇', '실력'];
    for (const v of selectViews(st, R)) {
      expect(Object.keys(v).sort()).toEqual(['answers', 'face', 'id', 'name', 'picked', 'words']);
      expect(Object.keys(v.face).sort()).toEqual(['colors', 'portrait', 'rows']); // portrait = 그림 경로 훅(DEC-100 P0-1)
      const text = [v.name, ...v.words, ...v.answers.flatMap((a) => [a.label, a.text])].join('\n');
      expect(text).not.toMatch(/\d/); // 숫자 없음(포텐 · 실력 · 기질 값)
      for (const l of labels) expect(text).not.toContain(l);
      const json = JSON.stringify({ ...v, face: null });
      for (const hidden of ['temper', 'speech', 'potential', 'ceiling', 'skills', 'sense', 'tilt', 'member', 'state']) expect(json).not.toContain(hidden);
      expect(v.words.length).toBeGreaterThanOrEqual(S.words[0]);
      expect(v.words.length).toBeLessThanOrEqual(S.words[1]);
      expect(v.face.rows).toHaveLength(12);
      for (const r of v.face.rows) expect(r).toMatch(/^[0-6]{12}$/);
    }
    expect(selectView(st, c, R).answers).toHaveLength(2);
  });

  it('여러 판 · 모든 질문 답에도 숫자 · 기질 · 화법 이름이 없음', () => {
    const labels = [...Object.values(TEMPER_LABEL), ...Object.values(SPEECH_LABEL), '포텐', '그릇'];
    for (let seed = 1; seed <= 30; seed++) {
      const st = atSelect(seed);
      st.opening!.select!.left = 99; // 시험: 모든 질문을 다 물어봄
      for (const c of st.opening!.select!.cands) for (const q of SELECT_QUESTIONS) askQuestion(st, c.member.id, q.id, R);
      const text = selectViews(st, R).flatMap((v) => [...v.words, ...v.answers.map((a) => a.text)]).join('\n');
      expect(text).not.toMatch(/\d|\{|\}/);
      for (const l of labels) expect(text).not.toContain(l);
    }
  });

  it('질문권은 8명 통틀어 3번 · 같은 후보에게 같은 질문은 한 번', () => {
    const st = atSelect(4);
    const [a, b, c, d] = st.opening!.select!.cands.map((x) => x.member.id);
    expect(SELECT_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    expect(SELECT_QUESTIONS.length).toBeLessThanOrEqual(5);
    expect(st.opening!.select!.left).toBe(S.questions);
    expect(askQuestion(st, a!, 'why', R)).toBeNull();
    expect(askQuestion(st, a!, 'why', R)).toBe('이미 물음');
    expect(askQuestion(st, b!, 'hard', R)).toBeNull();
    expect(askQuestion(st, c!, 'free', R)).toBeNull();
    expect(st.opening!.select!.left).toBe(0);
    expect(askQuestion(st, d!, 'role', R)).toBe('질문권');
    expect(askQuestion(st, a!, 'nope', R)).toBe('없는 질문');
    expect(st.opening!.select!.asked).toHaveLength(3);
    for (const x of st.opening!.select!.asked) expect(x.text.length).toBeGreaterThan(4);
  });

  it('면접 답 · 첫인상은 같은 시드면 같고, 발굴 · 눈치가 오르면 덜 어긋남', () => {
    const st = atSelect(6);
    const id = st.opening!.select!.cands[1]!.member.id;
    askQuestion(st, id, 'role', R);
    const again = atSelect(6);
    askQuestion(again, id, 'role', R);
    expect(again.opening!.select!.asked).toEqual(st.opening!.select!.asked);
    const err = (x: GameState) => {
      let sum = 0, n = 0;
      for (const c of x.opening!.select!.cands) for (const t of ['talk', 'grit', 'swing', 'stubborn'] as const) {
        sum += Math.abs(perceived(x, c, t, R) - S.bias[t]! - c.member.temper[t]); n++;
      }
      return sum / n;
    };
    const lo = atSelect(6);
    const hi = atSelect(6);
    hi.manager.xp.scout = 99; hi.manager.xp.observe = 99;
    expect(selectSkew(hi, R)).toBeLessThan(selectSkew(lo, R));
    expect(selectSkew(hi, R)).toBeGreaterThanOrEqual(S.skew.floor);
    expect(err(hi)).toBeLessThan(err(lo));
  });

  it('5명만 고를 수 있고, 확정하면 5명이 들어오고 3명은 떠남', () => {
    const st = atSelect(8);
    const ids = st.opening!.select!.cands.map((c) => c.member.id);
    for (const id of ids.slice(0, 5)) expect(togglePick(st, id, R)).toBe(true);
    expect(togglePick(st, ids[5]!, R)).toBe(false); // 6번째는 안 됨
    expect(togglePick(st, ids[0]!, R)).toBe(true); // 빼기
    expect(confirmTeam(st, R, F).error).toBe('인원');
    togglePick(st, ids[5]!, R);
    const r = confirmTeam(st, R, F);
    expect(r.error).toBeNull();
    expect(r.lines.join(' ')).toContain('3명');
    expect(st.members.map((m) => m.id).sort()).toEqual(ids.slice(1, 6).sort());
    expect(st.otherCompany!.filter((x) => x.why === '셀렉 탈락').map((x) => x.id).sort()).toEqual([ids[0], ids[6], ids[7]].sort());
    expect(st.opening!.stage).toBe('play');
    expect(st.opening!.select).toBeNull();
    expect(Object.keys(st.rel.pairs)).toHaveLength(10);
    for (const m of st.members) expect(st.idol[m.id]).toBeDefined();
    expect(st.opening!.weekStart).toEqual({ day: 0, balance: st.company.balance });
  });

  it('프롤로그 · 셀렉 중에는 날짜가 넘어가지 않고 기능도 안 열림', () => {
    const st = newOpeningGame(1, R, F);
    pass(st);
    expect(st.day).toBe(0);
    finishPrologue(st, 'a', 'f', 'nerve', R);
    pass(st);
    expect(st.day).toBe(0);
    skipTips(st);
    expect(featureOpen(st, 'queue', R)).toBe(false);
  });
});

describe('첫 주: 날마다 기능 하나', () => {
  it('0일 셀렉 → 1일 손패 · 고정 2 → 2일 방식 → 3일 다시 뽑기 · 연락 → 4일 관계 → 5일 보충 캐스팅', () => {
    const st = started();
    expect(featureOpen(st, 'queue', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'queue', R)).toBe(true);
    expect(featureOpen(st, 'approach', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'approach', R)).toBe(true);
    expect(featureOpen(st, 'reroll', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'reroll', R) && featureOpen(st, 'incident', R)).toBe(true);
    expect(featureOpen(st, 'social', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'social', R)).toBe(true);
    expect(featureOpen(st, 'street', R)).toBe(false);
    pass(st);
    expect(featureOpen(st, 'street', R)).toBe(true);
    expect(routeBlock(st, 'street', R)).toBe('빈자리 없음'); // 데뷔조 5명이 다 있음
  });

  it('건너뛰기면 셀렉 뒤 다 열림 · 옛 판(빠른 시작)은 늘 다 열림', () => {
    const st = started();
    skipTips(st);
    for (const f of Object.keys(O.unlocks) as (keyof typeof O.unlocks)[]) expect(featureOpen(st, f, R)).toBe(true);
    const q = newGame(1, F.memberIds, R, F);
    expect(featureOpen(q, 'queue', R) && featureOpen(q, 'reroll', R)).toBe(true);
  });

  it('사건 기능이 열리기 전에는 사건이 열리지 않음', () => {
    const s2 = started(9);
    s2.members[0]!.state.stamina = 5; // 문턱 사건 조건
    for (let d = 0; d < O.unlocks.incident; d++) pass(s2);
    expect(s2.incidents.filter((i) => i.day < O.unlocks.incident)).toHaveLength(0);
  });
});

describe('7일째 대표 첫 주 보고', () => {
  it('7일째 아침에 한 번: 횟수 · 상태 말 · 대표 한 줄 · 신임은 작게', () => {
    // DEC-126: 시드 11 → 12. 성장 · 긴급 카드 값이 바뀌어 시드 11은 5일째에 신임 +2 돌발(대표 요청)이 끼어 5일째 값 비교가 어긋남(동작 변화 아님)
    const st = started(12);
    pass(st); // 0일(첫날) → 1일
    handDay(st, 'practice'); // 1일
    handDay(st, 'rest', 'practice'); // 2일
    handDay(st, 'card', 'practice'); // 3일
    handDay(st, 'card'); // 4일
    expect(openWeekReport(st)).toBeNull();
    const trust5 = st.company.trust; // 카드 일(제안 카드 효과로 신임이 움직일 수 있음)이 끝난 뒤 값 — 연습 · 쉬기만 남음(DEC-101)
    handDay(st, 'practice', 'rest'); // 5일 → 6일 아침 = DAY 7
    expect(st.day).toBe(O.weekReport.day);
    const rep = openWeekReport(st)!;
    expect(rep).not.toBeNull();
    expect(rep.counts.practice + rep.counts.rest + rep.counts.cards).toBeLessThanOrEqual(10);
    expect(rep.counts.rest).toBeGreaterThanOrEqual(2);
    expect(rep.counts.practice).toBeGreaterThanOrEqual(3);
    expect(Math.abs(rep.trustBy)).toBeLessThanOrEqual(O.weekReport.trustMax);
    expect(st.company.trust).toBeCloseTo(trust5 + rep.trustBy, 5);
    const t = weekReportText(st, rep, R);
    expect(t.states).toHaveLength(5);
    for (const x of t.states) expect(x.word).not.toMatch(/\d/);
    expect(t.ceo).not.toMatch(/\d/);
    expect(t.trust).not.toMatch(/\d/);
    expect(JSON.stringify(t)).not.toContain(st.company.ceoStyle); // 대표 성향 이름은 숨김
    expect(buildWeekReport(st, R)).toBeNull(); // 두 번은 안 만듦
    closeWeekReport(st);
    expect(openWeekReport(st)).toBeNull();
    pass(st);
    expect(openWeekReport(st)).toBeNull();
  });

  it('빈 일주일(아무것도 안 함)도 보고는 열림 · 숫자는 0', () => {
    const st = started(12);
    while (st.day < O.weekReport.day) pass(st);
    const rep = openWeekReport(st)!;
    expect(rep.counts).toEqual({ practice: 0, rest: 0, cards: 0 });
  });
});

describe('보충 캐스팅 세 길(빈자리 채우기)', () => {
  /** 셀렉 뒤 기능을 다 열고 멤버를 n명만 남김(빈자리 만들기). */
  function withVacancy(keep: number, seed = 5): GameState {
    const st = started(seed);
    skipTips(st);
    for (const m of st.members.slice(keep)) removeMember(st, m.id);
    return st;
  }

  it('길거리: 시간 · 기력 · 돈을 쓰고 1명. 발굴 경험이 오름', () => {
    const st = withVacancy(4);
    const e = st.manager.energy, b = st.company.balance, xp = st.manager.xp.scout ?? 0;
    const got = castRoute(st, 'street', R, F);
    expect(got).toHaveLength(1);
    expect(st.minute).toBe(R.dayStartMinute + O.street.minutes);
    expect(st.manager.energy).toBe(e - O.street.energy);
    expect(st.company.balance).toBe(b - O.street.cost);
    expect(st.manager.xp.scout).toBe(xp + O.street.scoutXp);
  });

  it('빈자리를 채우면 더는 못 씀(5명까지)', () => {
    const st = withVacancy(4);
    const [c] = castRoute(st, 'street', R, F);
    expect(signCandidate(st, c!.member.id, R, F)).toBeNull();
    expect(st.members).toHaveLength(O.debutTeamSize);
    expect(routeBlock(st, 'street', R)).toBe('빈자리 없음');
  });

  it('캐스팅에 쓴 시간만큼 업무 큐 자리가 줄어듦', () => {
    const st = withVacancy(3);
    for (const c of castRoute(st, 'street', R, F)) signCandidate(st, c.member.id, R, F);
    const id = st.members[0]!.id;
    let err = null;
    for (let i = 0; i < 20 && !err; i++) err = enqueue(st, 'train_solo', 'vocal', [id], R);
    expect(err).toBe('시간');
    expect(queueMinutes(st)).toBeLessThanOrEqual(R.workdayMinutes - O.street.minutes);
  });

  it('오디션: 하루를 다 쓰고 대관비 · 3~4명 · 바로 밤', () => {
    const st = withVacancy(3);
    const b = st.company.balance;
    const got = castRoute(st, 'audition', R, F);
    expect(got.length).toBeGreaterThanOrEqual(O.audition.count[0]);
    expect(got.length).toBeLessThanOrEqual(O.audition.count[1]);
    expect(st.company.balance).toBe(b - O.audition.fee);
    expect(st.phase).toBe('night');
  });

  it('방출 연습생: 인맥 기술이 있어야 하고, 상처 기억을 갖고 옴', () => {
    const st = withVacancy(4);
    expect(routeBlock(st, 'released', R)).toBe('기술');
    st.manager.xp.network = R.skillLevels[0]!;
    const [c] = castRoute(st, 'released', R, F);
    expect(signCandidate(st, c!.member.id, R, F)).toBeNull();
    const mem = st.memories.find((m) => m.owner === c!.member.id);
    expect(mem?.tag).toBe(O.released.memoryTag);
  });

  it('보내면 다른 회사로 · 밤까지 안 정하면 놓침', () => {
    const st = withVacancy(3);
    const [a] = castRoute(st, 'street', R, F);
    expect(passCandidate(st, a!.member.id)).toBe(true);
    const [b] = castRoute(st, 'street', R, F);
    pass(st);
    const others = st.otherCompany!.filter((x) => x.why !== '셀렉 탈락').map((x) => [x.id, x.why]);
    expect(others).toEqual([[a!.member.id, '거절'], [b!.member.id, '놓침']]);
  });

  it('보충 후보 카드도 셀렉과 같은 규칙: 도트 얼굴 · 첫인상 단어 · 면접 답뿐 — 숫자 · 포텐 · 숨김 값 없음', () => {
    const labels = [...Object.values(TEMPER_LABEL), ...Object.values(SPEECH_LABEL), '포텐', '그릇', '실력'];
    for (const seed of [5, 6, 7, 8]) {
      const st = withVacancy(2, seed);
      st.manager.xp.network = R.skillLevels[0]!;
      const got = [...castRoute(st, 'street', R, F), ...castRoute(st, 'released', R, F)];
      expect(got).toHaveLength(2);
      for (const c of got) for (const q of SELECT_QUESTIONS) askCandidate(st, c.member.id, q.id, R);
      for (const c of st.opening!.offers) {
        const v = candidateView(st, c, R);
        expect(Object.keys(v).sort()).toEqual(['answers', 'face', 'hurt', 'id', 'left', 'name', 'route', 'routeHint', 'words']);
        const text = [v.name, v.routeHint, ...v.words, ...v.answers.flatMap((a) => [a.label, a.text])].join('\n');
        expect(text).not.toMatch(/\d|\{|\}/);
        for (const l of labels) expect(text).not.toContain(l);
        const json = JSON.stringify({ ...v, face: null });
        for (const hidden of ['temper', 'speech', 'potential', 'ceiling', 'skills', 'sense', 'tilt', 'member', 'state', 'age', 'win']) expect(json).not.toContain(hidden);
        expect(v.words.length).toBeGreaterThanOrEqual(S.words[0]);
        expect(v.words.length).toBeLessThanOrEqual(S.words[1]);
        expect(v.face.rows).toHaveLength(12);
        expect(v.answers).toHaveLength(O.castQuestions[c.route]);
        expect(v.left).toBe(0);
      }
    }
  });

  it('보충 후보 면접: 길마다 질문 수 · 같은 질문 한 번 · 같은 판이면 같은 얼굴 · 단어 · 답', () => {
    const play = () => {
      const st = withVacancy(2, 9);
      const got = castRoute(st, 'audition', R, F);
      return { st, got };
    };
    const { st, got } = play();
    const a = got[0]!.member.id;
    expect(O.castQuestions.audition).toBeGreaterThanOrEqual(1);
    expect(askCandidate(st, a, 'why', R)).toBeNull();
    expect(askCandidate(st, a, 'why', R)).toBe('이미 물음');
    expect(askCandidate(st, a, 'nope', R)).toBe('없는 질문');
    expect(askCandidate(st, 'nobody', 'why', R)).toBe('없는 후보');
    for (const q of SELECT_QUESTIONS) askCandidate(st, a, q.id, R);
    expect(st.opening!.offers[0]!.asked).toHaveLength(O.castQuestions.audition);
    expect(askCandidate(st, a, SELECT_QUESTIONS.find((q) => !st.opening!.offers[0]!.asked!.some((x) => x.q === q.id))!.id, R)).toBe('질문권');
    const again = play();
    askCandidate(again.st, a, 'why', R);
    const v1 = candidateView(st, st.opening!.offers[0]!, R), v2 = candidateView(again.st, again.st.opening!.offers[0]!, R);
    expect(v2.face).toEqual(v1.face);
    expect(v2.words).toEqual(v1.words);
    expect(v2.answers[0]).toEqual(v1.answers[0]);
    // 저장 · 불러오기 뒤에도 같음(새 칸 asked는 선택 칸이라 저장 판 번호 그대로)
    const back = deserialize(serialize(st));
    expect(candidateView(back, back.opening!.offers[0]!, R)).toEqual(v1);
  });

  it('발굴 단계가 오르면 범위가 좁아지고, 늘 참값을 담음', () => {
    for (const v of [55, 64, 70, 78, 86, 95]) {
      for (const win of [0, 0.3, 0.6, 0.99]) {
        let prev = Infinity;
        for (let lv = 0; lv <= 3; lv++) {
          const [lo, hi] = potentialRange(v, win, lv, R);
          expect(hi - lo).toBeLessThanOrEqual(prev);
          prev = hi - lo;
        }
      }
    }
  });
});

describe('3달 · 데뷔 평가(통과 여부만)', () => {
  it('데뷔 전에는 늘 하루 모드 · 월말 두 번 뒤 데뷔 평가 → 통과하면 바로 데뷔(다시 고르지 않음)', () => {
    const st = started();
    const team = st.members.map((m) => m.id).sort();
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 80;
    const seen: string[] = [];
    while (st.opening!.stage === 'play' && st.day < 120) {
      const name = st.checkpoint.name;
      if (openWeekReport(st)) closeWeekReport(st);
      pass(st);
      if (st.opening!.stage === 'play') expect(st.mode).toBe('active');
      if (st.checkpoint.name !== name || st.checkpoint.done) if (!seen.includes(name)) seen.push(name);
    }
    expect(seen).toEqual(O.checkpoints.map((c) => c.name));
    expect(st.day).toBe(O.checkpoints[2]!.day);
    expect(st.opening!.stage).toBe('done');
    expect(st.company.debutDay).toBe(st.day);
    expect(st.members.map((m) => m.id).sort()).toEqual(team);
    const debut = st.day;
    for (let i = 0; i < 40 && st.mode === 'active'; i++) pass(st);
    expect(st.mode).toBe('offseason');
    expect(st.day).toBe(debut + O.debutComebackOffset + R.offseason.calendar.activeDays);
  });

  it('데뷔 평가 미달이면 한 달 연장 + 신임 −', () => {
    const st = started();
    for (const m of st.members) for (const k of CORE_SKILLS) { m.skills[k] = 10; m.potential.ceiling[k] = 10; }
    while (st.day < O.checkpoints[2]!.day - 1) pass(st);
    const trust = st.company.trust;
    pass(st);
    expect(st.opening!.stage).toBe('play');
    expect(st.opening!.extensions).toBe(1);
    const ceo = st.reports?.at(-1)?.ceo.trustBy ?? 0;
    expect(st.company.trust).toBeCloseTo(trust - O.extension.trustPenalty + ceo, 5);
    expect(st.checkpoint.day).toBe(O.checkpoints[2]!.day + O.extension.days);
  });

  it('데뷔조가 5명보다 적으면(빠진 멤버) 미달 → 연장', () => {
    const st = started();
    removeMember(st, st.members[0]!.id);
    for (const m of st.members) for (const k of CORE_SKILLS) m.skills[k] = 90;
    while (st.day < O.checkpoints[2]!.day - 1) pass(st);
    const lines: string[] = [];
    st.phase = 'night';
    endDay(st, R, F, { onOpening: (_s, l) => lines.push(...l) });
    expect(st.opening!.stage).toBe('play');
    expect(lines.join('\n')).toContain('5명 필요');
  });

  it('openingNight는 같은 날 두 번 불러도 평가가 한 번', () => {
    const st = started();
    while (st.day < O.checkpoints[0]!.day) pass(st);
    const step = st.opening!.step;
    openingNight(st, R, F);
    expect(st.opening!.step).toBe(step);
  });
});

describe('같은 시드 + 같은 행동 = 같은 판 · 저장', () => {
  it('되풀이해도 같음', () => {
    const a = started(21), b = started(21);
    pass(a); pass(b);
    expect(serialize(a)).toBe(serialize(b));
    expect(deserialize(serialize(a))).toEqual(a);
  });

  it('v3 저장(빠른 시작 판)은 v5로 바꿔 이어 씀: 이미 데뷔한 팀', () => {
    const st = newGame(3, F.memberIds, R, F) as unknown as Record<string, any>;
    const v3: Record<string, any> = { ...st, version: 3, company: { ...st.company } };
    delete v3.opening; delete v3.otherCompany; delete v3.calendar; delete v3.company.debutDay;
    const back = deserialize(JSON.stringify(v3));
    expect(back.version).toBe(SAVE_VERSION); // 옛 판은 변환 사슬로 지금 판까지
    expect(back.company.debutDay).toBe(0);
    expect(back.opening).toBeNull();
    endDay(back, R, F);
    expect(back.day).toBe(1);
  });

  it('v4 저장의 끝 데뷔조 고르기(debutPick)는 v5에서 다음 밤 데뷔 평가로 → 상위 5명으로 데뷔', () => {
    // 옛 판 흉내: 셀렉 없이 연습생 7명, 데뷔 평가를 넘고 고르기를 기다리는 중
    const st = newOpeningGame(5, R, F);
    st.opening!.stage = 'play';
    st.opening!.select = null;
    const pool = Object.values(st.opening!.pools).flat().slice(0, 7);
    const helper = newGame(5, pool, R, F);
    for (const m of helper.members) for (const k of CORE_SKILLS) m.skills[k] = 80;
    helper.members[6]!.skills.vocal = 10; helper.members[5]!.skills.dance = 10;
    const v4: Record<string, any> = JSON.parse(serialize({ ...st, members: helper.members, rel: helper.rel, idol: helper.idol }));
    v4.version = 4;
    v4.day = O.checkpoints[2]!.day;
    v4.opening.stage = 'debutPick';
    v4.opening.step = 2;
    delete v4.opening.select; delete v4.opening.weekStart; delete v4.opening.weekReport;
    v4.checkpoint = { day: v4.day, name: '데뷔 평가', done: true, result: '통과' };
    const back = deserialize(JSON.stringify(v4));
    expect(back.version).toBe(SAVE_VERSION); // 옛 판은 변환 사슬로 지금 판까지
    expect(back.opening!.stage).toBe('play');
    expect(back.opening!.select).toBeNull();
    expect(back.checkpoint.done).toBe(false);
    pass(back);
    expect(back.opening!.stage).toBe('done');
    expect(back.members).toHaveLength(O.debutTeamSize);
    const left = back.otherCompany!.filter((x) => x.why === '데뷔조 탈락').map((x) => x.id).sort();
    expect(left).toEqual([helper.members[5]!.id, helper.members[6]!.id].sort());
  });
});
