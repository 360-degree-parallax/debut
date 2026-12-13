// 팀 역할 · 콘셉트 회의(DEC-095): 데뷔 역할 회의(리더 · 센터 · 파트) · 역할 효과(무대 판정 · 대표 지시 · 질투 씨앗 · 서브 톡) ·
// 곡마다 센터 · 파트 다시 나누기 · 콘셉트 회의(대표가 늘 최종) · 숨은 맞음 → 앨범 · 같은 콘셉트 연달아 · 결산 평 · 숨김 값 누출 · 저장.
import { describe, expect, it } from 'vitest';
import conceptsJson from '../data/concepts.json';
import { ensureActivity, stageChance } from '../src/core/activity';
import {
  closeMeeting, conceptDue, conceptFit, conceptMeetingOpen, conceptMeetingView, decideConcept, membersPick, openConceptMeeting, pickCenter,
  pickTitle, roleMeetingView, teamNight,
} from '../src/core/concept';
import { RULES as R, type Rules } from '../src/core/config';
import { checkIncidents, chooseIncident, fillText, forceIncident, incidentDef } from '../src/core/incidents';
import { groupVoteOpen } from '../src/core/naming';
import { Rng } from '../src/core/rng';
import { profileView } from '../src/core/bonds';
import { pairKey, type GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import {
  CONCEPT_DATA, LIVE_MISS_IDS, PART_AXES, centerId, checkDraft, conceptEffect, conceptReview, ensureTeam, leaderId, liveMissMember, partsOf,
  roleMeetingDue, roleMeetingOpen, roleWords, stageCore, type RoleDraft,
} from '../src/core/team';
import { act, newStoryGame, newTestGame } from '../src/game';

const HIDDEN = /라포|가드|크랙|콤비|배틀|로열|케미|기질|화법|포텐|말수|근성|기복|고집|성향|실리|명분|인정|완성도|맞음|fit|숨김|대중 인지|코어팬/;
const DIGIT = /[0-9]/;
/** 멤버 id(T17 등)는 화면 글이 아님 — 빼고 검사. */
const strip = (j: string) => j.replace(/"id":"[^"]*"/g, '');
const REAL = /BTS|블랙핑크|뉴진스|아이브|에스파|세븐틴|트와이스|엑소|빅뱅|소녀시대|레드벨벳|르세라핌|스트레이 키즈|NCT|SM|YG|JYP|하이브|멜론|엠카|뮤직뱅크|인기가요/;

/** 창업 판: 셀렉까지 → 데뷔(역할 회의가 열리는 아침). comebackIn = 다음 컴백까지 날(준비 6주 안이면 준비 중). */
function debuted(seed = 7, comebackIn: number | null = null): GameState {
  const st = newStoryGame(seed, 'select');
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  expect(act.confirmTeam(st)).toBeNull();
  act.skipTips(st); // 기능을 모두 엶(소식 탭 PULSE · BUZZ 포함)
  st.company.debutDay = st.day;
  st.opening!.stage = 'done';
  st.calendar = { comebacks: [comebackIn === null ? st.day + 200 : st.day + 1 + comebackIn], day0Weekday: 0 };
  st.phase = 'night';
  act.endDay(st);
  return st;
}

/** 실력 순서대로 파트를 정한 판(축마다 가장 잘하는 멤버 = 메인). */
function bestDraft(st: GameState, worst = false): RoleDraft {
  const parts = partsOf(st);
  for (const ax of PART_AXES) {
    const sorted = [...st.members].sort((a, b) => (worst ? a.skills[ax] - b.skills[ax] : b.skills[ax] - a.skills[ax]));
    for (const m of st.members) parts[ax][m.id] = '서브';
    parts[ax][sorted[0]!.id] = '메인';
    parts[ax][sorted[1]!.id] = '리드';
  }
  return { leader: st.members[0]!.id, center: st.members[1]!.id, parts };
}

const withTeam = (f: (t: Rules['team']) => void): Rules => {
  const RR = structuredClone(R) as Rules;
  f(RR.team);
  return RR;
};

describe('데뷔 역할 회의', () => {
  it('데뷔한 다음 아침에 열리고(창업 판만), 정하면 닫힘 · 프로필에 역할', () => {
    const st = debuted(7);
    expect(roleMeetingOpen(st)).toBe(true);
    expect(groupVoteOpen(st)).toBeNull(); // 그룹명 투표는 다음 아침(con-05-debut-album §1-1)
    expect(roleMeetingDue(st)).toBe(false); // 이미 열림
    expect(roleMeetingDue(newTestGame(3))).toBe(false); // 빠른 시작 판은 개발자 도구로만
    const d = bestDraft(st);
    expect(act.team.roles(st, { ...d, leader: null })).toBe('리더를 정해 주세요.');
    const noMain = { ...d, parts: { ...d.parts, rap: Object.fromEntries(st.members.map((m) => [m.id, '서브'])) } } as RoleDraft;
    expect(act.team.roles(st, noMain)).toContain('메인');
    const tooMany = structuredClone(d);
    for (const m of st.members) if (tooMany.parts.vocal[m.id] === '서브') tooMany.parts.vocal[m.id] = '리드';
    expect(checkDraft(st, tooMany, R)).toContain('리드');
    expect(act.team.roles(st, d)).toBeNull();
    expect(roleMeetingOpen(st)).toBe(false);
    expect(leaderId(st)).toBe(d.leader);
    expect(centerId(st)).toBe(d.center);
    expect(roleWords(st, d.leader!)).toContain('리더');
    expect(profileView(st, d.center!)!.roles).toContain('센터');
    const someMain = st.members.find((m) => d.parts.vocal[m.id] === '메인')!;
    expect(profileView(st, someMain.id)!.roles).toContain('메인보컬');
    expect(groupVoteOpen(st)).toBeNull(); // 정한 날엔 투표 안 열림
    // 하루 더 넘기면(2일 아침) 역할 회의는 다시 안 열리고 그룹명 투표가 열림
    st.phase = 'night';
    act.endDay(st);
    expect(roleMeetingOpen(st)).toBe(false);
    expect(groupVoteOpen(st)).not.toBeNull();
  });

  it('선생님 한 줄 평: 축마다 가장 잘하는 멤버 이름 · 숫자 · 숨김 낱말 없음', () => {
    const st = debuted(8);
    const v = roleMeetingView(st);
    expect(v.hints).toHaveLength(5);
    const bestVocal = [...st.members].sort((a, b) => b.skills.vocal - a.skills.vocal)[0]!;
    expect(v.hints[0]).toContain(bestVocal.name);
    const json = strip(JSON.stringify(v));
    expect(json).not.toMatch(DIGIT);
    expect(json).not.toMatch(HIDDEN);
    for (const h of v.hints) expect(h).not.toMatch(/[{}]|undefined/);
  });

  it('센터 질투 씨앗: 화면 감이 더 센 멤버와 크랙이 오름', () => {
    const st = debuted(9);
    const feel = (id: string) => { const m = st.members.find((x) => x.id === id)!; return m.skills.allure + m.skills.stage; };
    const low = [...st.members].sort((a, b) => feel(a.id) - feel(b.id))[0]!;
    const d = { ...bestDraft(st), center: low.id };
    const before = Object.fromEntries(Object.entries(st.rel.pairs).map(([k, p]) => [k, p.crack]));
    act.team.roles(st, d);
    const over = st.members.filter((m) => feel(m.id) > feel(low.id));
    expect(over.length).toBeGreaterThan(0);
    for (const m of over) expect(st.rel.pairs[pairKey(low.id, m.id)]!.crack).toBeGreaterThan(before[pairKey(low.id, m.id)]!);
  });
});

describe('역할 효과', () => {
  it('메인 파트 비중: 잘하는 멤버를 메인으로 두면 무대 판정이 오름(역할이 없으면 예전 계산 그대로)', () => {
    const st = newTestGame(11);
    ensureActivity(st, R);
    const plain = stageChance(st, R);
    const coreMean = st.members.reduce((s, m) => s + (m.skills.vocal + m.skills.dance + m.skills.rap) / 3, 0) / st.members.length;
    expect(stageCore({ ...st, team: undefined } as GameState, R)).toBeCloseTo(coreMean, 6);
    const good = structuredClone(st), bad = structuredClone(st);
    for (const [g, worst] of [[good, false], [bad, true]] as const) {
      ensureTeam(g).meeting = null;
      g.team!.roles = {};
      const d = bestDraft(g, worst);
      for (const m of g.members) g.team!.roles[m.id] = { leader: false, center: false, visual: false, parts: { vocal: d.parts.vocal[m.id], dance: d.parts.dance[m.id], rap: d.parts.rap[m.id] } };
    }
    expect(stageCore(good, R)).toBeGreaterThan(stageCore(bad, R));
    expect(stageChance(good, R)).toBeGreaterThanOrEqual(plain);
    expect(stageChance(bad, R)).toBeLessThanOrEqual(plain);
  });

  it('리더는 대표 지시 사건을 먼저 받음: 멘탈 − · 리더 톡 한 줄(다른 사건은 그대로)', () => {
    const st = debuted(12);
    act.team.roles(st, bestDraft(st));
    const id = leaderId(st)!;
    const m0 = st.members.find((m) => m.id === id)!.state.mental;
    const inc = forceIncident(st, 'ceo_order', [])!;
    expect(st.members.find((m) => m.id === id)!.state.mental).toBeLessThan(m0);
    expect(st.inbox.some((x) => x.id === `${inc.uid}#leader` && x.from === id && x.channel === 'dm')).toBe(true);
    const m1 = st.members.find((m) => m.id === id)!.state.mental;
    forceIncident(st, 'budget_cut', []);
    expect(st.members.find((m) => m.id === id)!.state.mental).toBe(m1);
  });

  it('서브만 맡은 의욕 낮은 멤버: 활동 중 밤에 「분량」 톡(순환마다 한 번)', () => {
    const st = newTestGame(13);
    const a = ensureActivity(st, R)!;
    const d = bestDraft(st);
    const t = ensureTeam(st);
    t.set = true;
    for (const m of st.members) t.roles[m.id] = { leader: m.id === d.leader, center: m.id === d.center, visual: false, parts: { vocal: d.parts.vocal[m.id], dance: d.parts.dance[m.id], rap: d.parts.rap[m.id] } };
    const sub = st.members.find((m) => !t.roles[m.id]!.leader && !t.roles[m.id]!.center && PART_AXES.every((ax) => t.roles[m.id]!.parts[ax] === '서브'));
    if (!sub) return; // 모두 파트가 있는 판(멤버 수가 적음)
    sub.state.motivation = 10;
    a.phase = 'live'; a.comeback = st.day;
    const RR = withTeam((x) => { x.sub.chancePerNight = 1; });
    teamNight(st, RR);
    teamNight(st, RR);
    const th = st.chat!.threads.filter((x) => x.tpl === 'team-sub' && x.room === sub.id);
    expect(th).toHaveLength(1);
    for (const l of th[0]!.lines) expect(l.text).not.toMatch(DIGIT);
  });
});

/** 역할을 정하고 컴백 준비 아침까지(콘셉트 회의가 열림). */
function meetingGame(seed = 21): GameState {
  const st = debuted(seed, 30);
  act.team.roles(st, bestDraft(st));
  st.phase = 'night';
  act.endDay(st);
  return st;
}

describe('콘셉트 회의', () => {
  it('컴백 준비가 시작되면 열림: 카드 3장(서로 다름) · 단톡에 대표 · 프로듀서 · 멤버 의견 · 첫 단계는 센터', () => {
    const st = meetingGame(21);
    const mt = conceptMeetingOpen(st)!;
    expect(mt).not.toBeNull();
    expect(mt.step).toBe('center');
    expect(new Set(mt.cards).size).toBe(R.team.concept.cards);
    expect(mt.cards).toContain(mt.ceoPick);
    const th = st.chat!.threads.find((x) => x.id === mt.thread)!;
    expect(th.room).toBe('group');
    expect(th.lines.filter((l) => st.members.some((m) => m.id === l.from))).toHaveLength(st.members.length);
    for (const l of th.lines) expect(l.text).not.toMatch(/[{}]|undefined/);
    expect(conceptDue(st, R)).toBe(false);
    // 같은 판 = 같은 카드 · 같은 의견
    expect(conceptMeetingOpen(meetingGame(21))).toEqual(mt);
  });

  it('곡마다 센터: 바꾸면 새 센터 의욕 + · 내려온 센터 의욕 −, 파트 다시 나누기는 내려간 멤버 의욕 −', () => {
    const st = meetingGame(22);
    const old = centerId(st)!;
    const nu = st.members.find((m) => m.id !== old)!.id;
    const mot = (id: string) => st.members.find((m) => m.id === id)!.state.motivation;
    const o0 = mot(old), n0 = mot(nu);
    const parts = partsOf(st);
    const vocalMain = st.members.find((m) => parts.vocal[m.id] === '메인')!.id;
    const other = st.members.find((m) => m.id !== vocalMain && m.id !== nu && m.id !== old && parts.vocal[m.id] === '서브')!.id;
    parts.vocal[vocalMain] = '서브';
    parts.vocal[other] = '메인';
    const d0 = mot(vocalMain);
    expect(pickCenter(st, nu, parts, R)).toBeNull();
    expect(centerId(st)).toBe(nu);
    expect(leaderId(st)).not.toBeNull(); // 리더는 그대로
    expect(mot(nu)).toBeGreaterThan(n0);
    expect(mot(old)).toBeLessThan(o0);
    if (vocalMain !== old) expect(mot(vocalMain)).toBeLessThan(d0);
    expect(partsOf(st).vocal[other]).toBe('메인');
    expect(conceptMeetingOpen(st)!.step).toBe('concept');
    expect(conceptMeetingOpen(st)!.lines.length).toBeGreaterThan(0);
  });

  it('대표에 맡기기 → 대표 카드 · 신임 +, 타이틀곡 → 계획(맞음 0~1) · 앨범 완성도에 곱 · 티저 PULSE · 프로듀서 한 줄', () => {
    const st = meetingGame(23);
    const mt = conceptMeetingOpen(st)!;
    pickCenter(st, centerId(st)!, null, R);
    const t0 = st.company.trust;
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(mt.chosen).toBe(mt.ceoPick);
    expect(st.company.trust).toBeGreaterThan(t0);
    const a = st.activity!;
    const album0 = a.album;
    const posts0 = st.feed?.posts.length ?? 0;
    expect(pickTitle(st, 'mass', R)).toBeNull();
    const plan = st.team!.plans.at(-1)!;
    expect(plan.concept).toBe(mt.ceoPick);
    expect(plan.fit).toBeGreaterThanOrEqual(0);
    expect(plan.fit).toBeLessThanOrEqual(1);
    const A = R.team.concept.album;
    expect(a.album).toBeCloseTo(Math.min(100, album0 * (A.min + (A.max - A.min) * plan.fit)), 6);
    expect(st.feed!.posts.length).toBe(posts0 + 1);
    expect(st.feed!.posts.at(-1)!.author).toBe('official');
    expect(mt.step).toBe('done');
    expect(mt.lines.some((l) => l.startsWith('프로듀서:'))).toBe(true);
    closeMeeting(st);
    expect(conceptMeetingOpen(st)).toBeNull();
    st.phase = 'night';
    act.endDay(st);
    expect(conceptMeetingOpen(st)).toBeNull(); // 같은 컴백엔 다시 안 열림
  });

  it('대표가 늘 최종: 대표가 안 받아 주면(확률 0) 민 카드 · 멤버 뜻 모두 대표 카드로', () => {
    const RR = withTeam((x) => { for (const k of Object.keys(x.concept.accept)) x.concept.accept[k] = { push: 0, members: 0 }; x.concept.acceptPerTrust = 0; });
    for (const seed of [31, 32, 33, 34]) {
      for (const how of ['push', 'members'] as const) {
        const st = meetingGame(seed);
        const mt = conceptMeetingOpen(st)!;
        pickCenter(st, centerId(st)!, null, RR);
        const other = mt.cards.find((c) => c !== mt.ceoPick)!;
        expect(decideConcept(st, how, how === 'push' ? other : null, RR)).toBeNull();
        expect(mt.chosen).toBe(mt.ceoPick);
      }
    }
    // 받아 줄 때(확률 1)는 민 카드
    const RY = withTeam((x) => { for (const k of Object.keys(x.concept.accept)) x.concept.accept[k] = { push: 1, members: 1 }; });
    const st = meetingGame(35);
    const mt = conceptMeetingOpen(st)!;
    pickCenter(st, centerId(st)!, null, RY);
    const other = mt.cards.find((c) => c !== mt.ceoPick)!;
    decideConcept(st, 'push', other, RY);
    expect(mt.chosen).toBe(other);
  });

  it('멤버 뜻 전하기: 대표 신임 − · 멤버 라포 +', () => {
    const st = meetingGame(36);
    const mt = conceptMeetingOpen(st)!;
    pickCenter(st, centerId(st)!, null, R);
    const t0 = st.company.trust;
    const r0 = st.members.map((m) => st.rel.mgr[m.id]!.rapport);
    decideConcept(st, 'members', null, R);
    expect(mt.pushed).toBe(membersPick(mt));
    expect(st.company.trust).toBeLessThan(t0);
    st.members.forEach((m, i) => expect(st.rel.mgr[m.id]!.rapport).toBeGreaterThan(r0[i]!));
  });

  it('숨은 맞음: 팀이 잘하는 축의 콘셉트가 더 맞음', () => {
    const st = meetingGame(37);
    for (const m of st.members) { m.skills.dance = 80; m.skills.stage = 80; m.skills.rap = 20; m.skills.allure = 20; }
    expect(conceptFit(st, 'strong_perf', R)).toBeGreaterThan(conceptFit(st, 'dreamy_retro', R));
  });

  it('같은 콘셉트 연달아 = 대중 인지 배율 ↓ · 결산 「이번 콘셉트 평」', () => {
    const st = newTestGame(41);
    const t = ensureTeam(st);
    expect(conceptEffect(st, 100, R)).toEqual({ pub: 1, core: 1, album: 1 });
    t.plans.push({ comeback: 100, day: 60, concept: 'bright_summer', title: 'mass', fit: 0.7, repeat: false, wanted: true, how: 'ceo' });
    t.plans.push({ comeback: 230, day: 190, concept: 'bright_summer', title: 'mass', fit: 0.7, repeat: true, wanted: false, how: 'ceo' });
    const e1 = conceptEffect(st, 100, R), e2 = conceptEffect(st, 230, R);
    expect(e2.pub).toBeCloseTo(e1.pub * R.team.concept.repeatPub, 6);
    expect(e1.album).toBeGreaterThan(1);
    const rv1 = conceptReview(st, 100, R)!, rv2 = conceptReview(st, 230, R)!;
    expect(rv1.name).toBe('밝은 여름');
    expect(rv1.text).toContain(CONCEPT_DATA.review.wanted);
    expect(rv2.text).toContain(CONCEPT_DATA.review.repeat);
    for (const rv of [rv1, rv2]) { expect(rv.text).not.toMatch(DIGIT); expect(rv.text).not.toMatch(HIDDEN); }
  });
});

describe('숨김 값 누출 없음 · 데이터 · 저장', () => {
  it('회의 화면 값(단계마다)에 숫자 · 숨김 낱말이 없음', () => {
    for (const seed of [51, 52, 53]) {
      const st = meetingGame(seed);
      const view = () => strip(JSON.stringify(conceptMeetingView(st)));
      const views = [strip(JSON.stringify(roleMeetingView(st))), view()];
      pickCenter(st, st.members[2]!.id, null, R);
      views.push(view());
      decideConcept(st, 'push', conceptMeetingOpen(st)!.cards[1]!, R);
      views.push(view());
      pickTitle(st, 'fan', R);
      views.push(view());
      for (const v of views) {
        expect(v).not.toMatch(DIGIT);
        expect(v).not.toMatch(HIDDEN);
        expect(v).not.toMatch(/undefined|\{[가-힣]/);
      }
      const keys = Object.keys(conceptMeetingView(st)!).sort();
      expect(keys).toEqual(['axes', 'cards', 'center', 'chat', 'chosen', 'leader', 'lines', 'members', 'membersPick', 'recommendText', 'step', 'titles']);
    }
  });

  it('콘셉트 데이터: 4장 이상 · 카드마다 분위기 · 곡 느낌 · 위험 한 줄 · 실존 이름 없음 · 글에 숨김 낱말 없음', () => {
    const D = conceptsJson as unknown as typeof CONCEPT_DATA & { status: string };
    expect(D.status).toBe('가안');
    expect(D.concepts.length).toBeGreaterThanOrEqual(4);
    expect(D.titles.map((t) => t.name)).toEqual(['대중형', '실력형', '팬형']);
    for (const c of D.concepts) {
      expect(c.mood.length).toBeGreaterThan(0);
      expect(c.song && c.risk).toBeTruthy();
      expect(c.axes.length).toBeGreaterThan(0);
    }
    const text = JSON.stringify({ c: D.concepts.map((c) => [c.name, c.mood, c.song, c.risk]), t: D.titles, r: D.roles, m: D.meeting, v: D.review });
    expect(text).not.toMatch(REAL);
    expect(text).not.toMatch(HIDDEN);
  });

  it('저장 → 불러오기: 역할 · 회의 · 계획 그대로(판 번호 6)', () => {
    const st = meetingGame(61);
    pickCenter(st, centerId(st)!, null, R);
    const back = deserialize(serialize(st));
    expect(back.version).toBe(10);
    expect(back.team).toEqual(st.team);
    decideConcept(back, 'ceo', null, R);
    expect(pickTitle(back, 'skill', R)).toBeNull();
    expect(back.team!.plans).toHaveLength(1);
  });
});

/** 역할을 직접 넣은 판(빠른 시작 판 + 활동 중). mainOf: 축 → 메인 멤버 id(없으면 bestDraft). */
function rolesGame(seed: number, worst: boolean): GameState {
  const st = newTestGame(seed);
  const a = ensureActivity(st, R)!;
  st.company.debutDay = 0;
  a.phase = 'live'; a.comeback = st.day;
  const d = bestDraft(st, worst);
  const t = ensureTeam(st);
  t.set = true; t.setDay = st.day - 1;
  for (const m of st.members) t.roles[m.id] = { leader: m.id === d.leader, center: m.id === d.center, visual: false, parts: { vocal: d.parts.vocal[m.id], dance: d.parts.dance[m.id], rap: d.parts.rap[m.id] } };
  return st;
}
const mainOf = (st: GameState, ax: 'vocal' | 'dance' | 'rap') => st.members.find((m) => st.team!.roles[m.id]!.parts[ax] === '메인')!;

describe('메인의 짐: 라이브 실수(DEC-095)', () => {
  it('메인 실력이 팀보다 gap 이상 낮을 때 · 활동기에만 후보(맞는 팀 · 공백기 · 역할 없음 = 없음)', () => {
    const bad = rolesGame(71, true);
    const v = mainOf(bad, 'vocal');
    const others = bad.members.filter((m) => m.id !== v.id);
    v.skills.vocal = others.reduce((s, m) => s + m.skills.vocal, 0) / others.length - R.team.liveMiss.gap - 1;
    expect(liveMissMember(bad, 'vocal', R)).toBe(v.id);
    const good = rolesGame(71, false);
    for (const ax of PART_AXES) expect(liveMissMember(good, ax, R)).toBeNull();
    const gap = structuredClone(bad); gap.activity!.phase = 'gap';
    expect(liveMissMember(gap, 'vocal', R)).toBeNull();
    const none = structuredClone(bad); none.team = undefined;
    expect(liveMissMember(none, 'vocal', R)).toBeNull();
    // 한 번 열리면 restDays 동안 쉼(세 축 모두)
    forceIncident(bad, LIVE_MISS_IDS.dance, [mainOf(bad, 'dance').id]);
    expect(liveMissMember(bad, 'vocal', R)).toBeNull();
    bad.day += R.team.liveMiss.restDays;
    expect(liveMissMember(bad, 'vocal', R)).toBe(v.id);
  });

  it('1년 시뮬(활동기 4주 × 3번, 하루 검사 3번): 안 맞는 팀은 1~3번, 맞는 팀은 0번', () => {
    const live = (d: number) => [0, 135, 270].some((c) => d >= c && d < c + 28);
    const year = (worst: boolean, seed: number) => {
      const st = rolesGame(seed, worst);
      if (worst) for (const ax of PART_AXES) { const m = mainOf(st, ax); m.skills[ax] = Math.max(0, Math.min(...st.members.filter((x) => x.id !== m.id).map((x) => x.skills[ax])) - R.team.liveMiss.gap - 5); }
      const rng = new Rng(seed);
      let n = 0;
      for (let d = 1; d <= 364; d++) {
        st.day = d;
        st.activity!.phase = live(d) ? 'live' : 'gap';
        for (let k = 0; k < 3; k++) {
          st.minute = 600 + k * 240;
          n += checkIncidents(st, rng, 1, R).filter((i) => i.id.startsWith('live_mistake')).length;
          for (const i of st.incidents) if (i.status === 'open') i.status = 'done';
        }
      }
      return n;
    };
    const bad = [81, 82, 83, 84, 85, 86].map((sd) => year(true, sd));
    for (const n of bad) expect(n).toBeLessThanOrEqual(3);
    expect(bad.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(bad.length); // 판마다 평균 1번 이상
    for (const sd of [81, 82, 83]) expect(year(false, sd)).toBe(0);
  });

  it('「파트를 바꾸자고 한다」: 그 축 메인을 가장 잘하는 멤버와 맞바꿈 · 결과 한 줄 · BUZZ 실수 글', () => {
    const st = debuted(72);
    act.team.roles(st, bestDraft(st, true));
    const v = mainOf(st, 'vocal');
    const best = st.members.filter((m) => m.id !== v.id).reduce((a, b) => (b.skills.vocal > a.skills.vocal ? b : a));
    v.skills.vocal = Math.min(v.skills.vocal, best.skills.vocal - 5);
    const oldRank = st.team!.roles[best.id]!.parts.vocal;
    const mot = v.state.motivation;
    const inc = forceIncident(st, LIVE_MISS_IDS.vocal, [v.id])!;
    expect(inc.blocking).toBe(true);
    const r = act.choose(st, inc.uid, 'swap')!;
    expect(st.team!.roles[best.id]!.parts.vocal).toBe('메인');
    expect(st.team!.roles[v.id]!.parts.vocal).toBe(oldRank);
    expect(v.state.motivation).toBeLessThan(mot);
    expect(r.note).toContain(best.name);
    expect(st.results.at(-1)!.text).toContain(r.note!);
    expect(st.feed!.signals.some((x) => x.kind === 'botch' && x.members[0] === v.id)).toBe(true);
    // 감싸기는 파트 그대로
    const st2 = debuted(72);
    act.team.roles(st2, bestDraft(st2, true));
    const v2 = mainOf(st2, 'vocal');
    const inc2 = forceIncident(st2, LIVE_MISS_IDS.vocal, [v2.id])!;
    expect(act.choose(st2, inc2.uid, 'cover')!.note).toBeUndefined();
    expect(mainOf(st2, 'vocal').id).toBe(v2.id);
  });

  it('사건 글 · 선택지 · 답 · 결과 한 줄에 숫자 · 숨김 낱말 · 실존 이름이 없음', () => {
    const st = debuted(73);
    const [a, b] = st.members;
    const texts: string[] = [];
    for (const id of Object.values(LIVE_MISS_IDS)) {
      const d = incidentDef(id)!;
      expect(d.side).toBe('현장');
      texts.push(fillText(st, d.text, [a!.id]), d.title, ...d.options.map((o) => `${o.label} ${o.reply ?? ''}`));
      expect(d.options.map((o) => o.id).sort()).toEqual(['cover', 'practice', 'swap']);
    }
    texts.push(CONCEPT_DATA.roles.leaderHelp, CONCEPT_DATA.roles.liveSwap);
    for (const t of texts) {
      expect(t).not.toMatch(HIDDEN);
      expect(t).not.toMatch(REAL);
      expect(t.replace(/^라이브 실수: /, '')).not.toMatch(DIGIT);
      expect(t).not.toMatch(/undefined/);
    }
    expect(b).toBeTruthy();
  });
});

describe('리더의 이득: 팀 갈등 해결(DEC-095)', () => {
  /** 단톡이 조용하다(group_silence)를 「둘에게 따로 연락」으로 풂. 성공(크랙이 줄어든) 시드를 찾아 같은 시드로 비교. */
  function solve(seed: number, how: 'leader' | 'none' | 'coldLeader' | 'leaderInPair') {
    const st = debuted(seed);
    const [l, x, y] = st.members as [typeof st.members[0], typeof st.members[0], typeof st.members[0]];
    const d = bestDraft(st);
    d.leader = how === 'leaderInPair' ? x.id : l.id;
    act.team.roles(st, d);
    if (how === 'none') for (const r of Object.values(st.team!.roles)) r.leader = false;
    st.rel.pairs[pairKey(x.id, y.id)]!.crack = 40;
    for (const o of [x, y]) {
      const p = st.rel.pairs[pairKey(l.id, o.id)]!;
      p.combi = how === 'coldLeader' ? 0 : 60; p.crack = how === 'coldLeader' ? 80 : 0;
    }
    const inc = forceIncident(st, 'group_silence', [x.id, y.id])!;
    const r = chooseIncident(st, inc.uid, 'dm', new Rng(seed), R)!;
    return { crack: st.rel.pairs[pairKey(x.id, y.id)]!.crack, r, leader: l.name };
  }
  it('리더가 있고 당사자가 아니면 크랙이 더 줄고 한 줄 힌트(숫자 없음), 관계가 차가우면 · 리더가 당사자면 · 리더가 없으면 없음', () => {
    let seed = 90;
    while (solve(seed, 'none').crack >= 40 && seed < 140) seed++;
    const none = solve(seed, 'none');
    expect(none.crack).toBeLessThan(40);
    const lead = solve(seed, 'leader');
    expect(lead.crack).toBeLessThan(none.crack);
    expect(40 - lead.crack).toBeLessThanOrEqual((40 - none.crack) * (1 + R.team.leaderConflict.crack) + 1e-9);
    expect(lead.r.note).toContain(lead.leader);
    expect(lead.r.note).not.toMatch(DIGIT);
    expect(lead.r.note).not.toMatch(HIDDEN);
    expect(none.r.note).toBeUndefined();
    const cold = solve(seed, 'coldLeader');
    expect(cold.crack).toBeCloseTo(none.crack, 6);
    expect(cold.r.note).toBeUndefined();
    const inPair = solve(seed, 'leaderInPair');
    expect(inPair.r.note).toBeUndefined();
  });
});
