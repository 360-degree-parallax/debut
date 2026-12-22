// DEC-100 P0-1 「캐릭터가 보이게」 + 첫 7일 설계(codex-first-week-experience §1 · §3 · §7 P0c):
// 한 id = 한 얼굴(모든 화면) · 셀렉 선발/해제 · 확정 두 번 막기 · 팀 소개 카드 · 첫 상호작용 유도 ·
// 첫 주 장면 줄은 실제 상태로 · 첫 주 보고의 실제 성장(기준 없으면 기록 없음) · 목표 줄.
import { describe, expect, it } from 'vitest';
import { RULES, TEST_FIXTURE as F } from '../src/core/config';
import { endDay } from '../src/core/day';
import { hasArt } from '../src/art';
import { faceOf, faceSeedOf, faceSpec, withMood } from '../src/core/face';
import { SPEECH_LABEL, TEMPER_LABEL } from '../src/core/labels';
import { SAVE_VERSION, type GameState } from '../src/core/model';
import {
  OPENING_TEXT, askQuestion, buildWeekReport, candidateView, castRoute, closeWeekReport, confirmTeam, finishPrologue, meetMember, newOpeningGame,
  openWeekReport, openingScene, selectView, selectViews, skipTips, teamIntroView, togglePick, weekReportText,
} from '../src/core/opening';
import { PROFILES } from '../src/core/profile';
import { hashStr } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { removeMember } from '../src/core/setup';

const R = RULES;
const O = R.opening;

function atSelect(seed = 5): GameState {
  const st = newOpeningGame(seed, R, F, 'select');
  finishPrologue(st, '한결', 'f', 'nerve', R);
  return st;
}
function started(seed = 5): GameState {
  const st = atSelect(seed);
  for (const c of st.opening!.select!.cands.slice(0, O.debutTeamSize)) togglePick(st, c.member.id, R);
  expect(confirmTeam(st, R, F).error).toBeNull();
  return st;
}
const pass = (st: GameState) => { st.phase = 'night'; endDay(st, R, F); };

describe('한 사람 = 한 얼굴(멤버 id로만)', () => {
  it('셀렉 목록 · 면접 · 팀 소개 카드 · 보충 후보 · LINK/프로필 얼굴이 모두 faceSpec(id)와 같다', () => {
    const st = atSelect(7);
    const id = st.opening!.select!.cands[0]!.member.id;
    const want = faceSpec(id);
    expect(selectViews(st, R).find((v) => v.id === id)!.face).toEqual(want);
    expect(selectView(st, st.opening!.select!.cands[0]!, R).face).toEqual(want);
    // 예전 원인: 셀렉은 판마다 뽑은 시드(c.face), LINK · 프로필은 id 해시 → 같은 사람이 달라 보임
    expect(faceSeedOf(id)).toBe(hashStr(id)); // LINK · 프로필이 쓰던 값 그대로(옛 저장 얼굴 유지)
    expect(want.rows).toEqual(faceOf(hashStr(id)).rows);
    for (const c of st.opening!.select!.cands.slice(0, O.debutTeamSize)) togglePick(st, c.member.id, R);
    confirmTeam(st, R, F);
    const intro = teamIntroView(st, R)!;
    expect(intro.members.find((m) => m.id === id)!.face).toEqual(want);
    // 다른 판 · 다른 시드에서도 같은 id면 같은 얼굴
    for (const seed of [1, 2, 3]) {
      const other = atSelect(seed);
      for (const c of other.opening!.select!.cands) expect(selectView(other, c, R).face).toEqual(faceSpec(c.member.id));
    }
  });

  it('보충 후보 카드도 같은 id 얼굴', () => {
    const st = started(5);
    skipTips(st);
    removeMember(st, st.members[0]!.id);
    const [c] = castRoute(st, 'street', R, F);
    expect(candidateView(st, c!, R).face).toEqual(faceSpec(c!.member.id));
  });

  it('표정(통화)은 입 · 눈물만 바뀌고 색 · 그림 경로는 그대로', () => {
    const id = 'T03';
    for (const mood of ['smile', 'down', 'cry']) {
      const f = faceSpec(id, mood);
      expect(f.colors).toEqual(faceSpec(id).colors);
      expect(f.portrait).toBe(faceSpec(id).portrait);
      expect(f.rows).toEqual(withMood(faceOf(faceSeedOf(id)), mood).rows);
    }
    expect(faceSpec(id, 'flat')).toEqual(faceSpec(id));
  });

  it('표정 그림: 파일이 있는 멤버만 -smile · -down, 없으면 무표정 그림(울먹 = down, happy/sad 별칭)', () => {
    expect(faceSpec('T04', 'smile').portrait).toBe('roster/pixel/portrait/T04-smile.webp');
    expect(faceSpec('T04', 'happy').portrait).toBe('roster/pixel/portrait/T04-smile.webp');
    expect(faceSpec('T04', 'down').portrait).toBe('roster/pixel/portrait/T04-down.webp');
    expect(faceSpec('T04', 'sad').portrait).toBe('roster/pixel/portrait/T04-down.webp');
    expect(faceSpec('T04', 'cry').portrait).toBe('roster/pixel/portrait/T04-down.webp');
    expect(faceSpec('T04', 'flat').portrait).toBe('roster/pixel/portrait/T04.webp');
    expect(faceSpec('T04').portrait).toBe('roster/pixel/portrait/T04.webp');
    expect(faceSpec('T03', 'smile').portrait).toBe('roster/pixel/portrait/T03.webp'); // 표정 그림 없는 멤버
    expect(faceSpec('T03', 'cry').portrait).toBe('roster/pixel/portrait/T03.webp');
  });

  it('그림 목록(virtual:art): public 실제 파일과 같음', () => {
    expect(hasArt('scene/portrait/ceo-office.webp')).toBe(true);
    expect(hasArt('roster/pixel/npc/ceo.webp')).toBe(true);
    expect(hasArt('scene/portrait/practice-room.webp')).toBe(true);
    expect(hasArt('scene/no-such-scene.png')).toBe(false);
  });

  it('그림 경로는 roster-profile portrait(지금은 모두 null → 도트)', () => {
    for (const p of PROFILES) expect(faceSpec(p.id).portrait).toBe(p.portrait);
  });

  it('화면 코드는 얼굴을 id로만 그림(faceOf · 시드를 화면에서 직접 쓰지 않음)', () => {
    const files = import.meta.glob('../src/ui/*.tsx', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(5);
    for (const [f, src] of Object.entries(files)) {
      expect(src, f).not.toMatch(/faceOf\(/);
      expect(src, f).not.toMatch(/hashStr\([^)]*\)\s*\)\s*}\s*size/);
    }
  });
});

describe('데뷔조 셀렉: 선발/해제 · 질문권 · 확정', () => {
  it('목록에서 바로 선발 · 해제(5명까지), 질문권과 받은 답은 그대로', () => {
    const st = atSelect(9);
    const ids = st.opening!.select!.cands.map((c) => c.member.id);
    expect(askQuestion(st, ids[0]!, 'why', R)).toBeNull();
    const left = st.opening!.select!.left;
    for (const id of ids.slice(0, 5)) expect(togglePick(st, id, R)).toBe(true);
    expect(togglePick(st, ids[5]!, R)).toBe(false); // 다 참
    expect(togglePick(st, ids[0]!, R)).toBe(true); // 해제
    expect(st.opening!.select!.picked).not.toContain(ids[0]);
    expect(st.opening!.select!.left).toBe(left);
    expect(selectViews(st, R).find((v) => v.id === ids[0])!.answers).toHaveLength(1);
    expect(togglePick(st, ids[5]!, R)).toBe(true);
    expect(st.opening!.select!.picked).toHaveLength(5);
  });

  it('확정은 한 번만: 두 번째는 단계 오류 · 멤버 · 떠난 사람 · 기록이 그대로', () => {
    const st = started(4);
    const snap = JSON.stringify({ m: st.members.map((m) => m.id), o: st.otherCompany, l: st.log.length, b: st.opening!.baseline });
    expect(confirmTeam(st, R, F).error).toBe('단계');
    expect(JSON.stringify({ m: st.members.map((m) => m.id), o: st.otherCompany, l: st.log.length, b: st.opening!.baseline })).toBe(snap);
    expect(st.members).toHaveLength(O.debutTeamSize);
    expect(st.otherCompany!.filter((x) => x.why === '셀렉 탈락')).toHaveLength(O.select.count - O.debutTeamSize);
  });
});

describe('첫날 팀 소개 카드 · 첫 상호작용 유도', () => {
  it('확정한 날만: 5명 얼굴 · 이름 · 셀렉 때 본 첫인상 · 첫인사 자리 · 한 명 짚기', () => {
    const st = atSelect(6);
    const words = Object.fromEntries(selectViews(st, R).map((v) => [v.id, v.words]));
    for (const c of st.opening!.select!.cands.slice(0, 5)) togglePick(st, c.member.id, R);
    confirmTeam(st, R, F);
    const v = teamIntroView(st, R)!;
    expect(v.members.map((m) => m.id)).toEqual(st.members.map((m) => m.id));
    for (const m of v.members) {
      expect(m.words).toEqual(words[m.id]); // 셀렉 때와 같은 단어(다시 뽑지 않음)
      expect(m.greet.length).toBeGreaterThan(0);
    }
    expect(st.members.map((m) => m.id)).toContain(v.nudge);
    expect(v.nudgeText).not.toMatch(/\{|\}/);
    const labels = [...Object.values(TEMPER_LABEL), ...Object.values(SPEECH_LABEL), '포텐'];
    const text = JSON.stringify({ ...v, members: v.members.map((m) => ({ ...m, face: null })) });
    for (const l of labels) expect(text).not.toContain(l);
    for (const h of ['temper', 'speech', 'potential', 'ceiling', 'skills', 'tilt']) expect(text).not.toContain(h);
  });

  it('프로필을 한 번 열면 유도가 끝남(효과 없음 · 기록만) · 다음 날엔 카드 없음', () => {
    const st = started(8);
    const before = JSON.stringify({ rel: st.rel, members: st.members, money: st.company.balance });
    const v = teamIntroView(st, R)!;
    expect(meetMember(st, v.nudge!)).toBe(true);
    expect(meetMember(st, 'nobody')).toBe(false);
    expect(teamIntroView(st, R)!.nudge).toBeNull();
    expect(st.opening!.met).toEqual([v.nudge]);
    expect(JSON.stringify({ rel: st.rel, members: st.members, money: st.company.balance })).toBe(before);
    pass(st);
    expect(teamIntroView(st, R)).toBeNull();
  });

  it('팀 소개와 인사에 자리글이 남지 않음', () => {
    const tc = (OPENING_TEXT.select as unknown as { teamCard: Record<string, unknown> }).teamCard;
    expect(JSON.stringify(tc)).not.toContain('(자리글)');
    for (const k of ['lead', 'greet', 'nudge', 'nudgeDone']) expect(tc[k]).toBeDefined();
  });
});

describe('첫 주 장면 줄: 날짜가 아니라 실제 상태', () => {
  const S = OPENING_TEXT.scenes as unknown as { unlock: Record<string, string>; reportEve: string };
  it('단톡 줄은 social이 열린 아침에만 · 보고 전날 줄은 보고 전날에만', () => {
    const st = started(3);
    const seen: Record<number, string[]> = {};
    for (let d = 1; d <= O.weekReport.day; d++) {
      pass(st);
      seen[st.day] = openingScene(st, R);
      if (st.day === O.weekReport.day) closeWeekReport(st);
    }
    const social = S.unlock['social']!;
    for (const [d, lines] of Object.entries(seen)) {
      expect(lines.includes(social)).toBe(Number(d) === O.unlocks.social);
      expect(lines.includes(S.reportEve)).toBe(Number(d) === O.weekReport.day - 1);
    }
    expect(seen[O.unlocks.queue]).toContain(S.unlock['queue']);
  });

  it('안내 건너뛰기면 기능 줄은 없고 보고 전날 줄만', () => {
    const st = started(3);
    skipTips(st);
    for (let d = 1; d < O.weekReport.day; d++) {
      pass(st);
      const lines = openingScene(st, R);
      for (const k of Object.keys(S.unlock)) if (S.unlock[k]) expect(lines).not.toContain(S.unlock[k]);
      expect(lines.includes(S.reportEve)).toBe(st.day === O.weekReport.day - 1);
    }
  });
});

describe('첫 주 보고: 실제 성장 · 기록 없음 · 목표', () => {
  function toReport(seed: number, edit?: (st: GameState) => void): GameState {
    const st = started(seed);
    edit?.(st);
    while (st.day < O.weekReport.day) pass(st);
    return st;
  }

  it('확정 때 공개 실력을 적어 두고, 보고는 그 값 → 보고 날 값(바뀐 것만, 많이 오른 것부터)', () => {
    const st = started(21);
    const base = st.opening!.baseline!;
    expect(base.day).toBe(st.day);
    for (const m of st.members) expect(base.skills[m.id]).toEqual(Object.fromEntries(Object.entries(m.skills)));
    const id = st.members[0]!.id;
    st.members[0]!.skills.vocal += 3; // 실제로 오른 값
    st.members[0]!.skills.dance += 1;
    while (st.day < O.weekReport.day) pass(st);
    const rep = openWeekReport(st)!;
    const g = rep.growth!.find((x) => x.member === id)!;
    expect(g.items[0]!.skill).toBe('vocal');
    expect(g.items[0]!.before).toBeCloseTo(base.skills[id]!.vocal, 1);
    expect(g.items[0]!.after).toBeCloseTo(st.members[0]!.skills.vocal, 1);
    const t = weekReportText(st, rep, R);
    expect(t.growth!.find((x) => x.name === st.members[0]!.name)!.items[0]!.by).toBeCloseTo(g.items[0]!.after - g.items[0]!.before, 1);
  });

  it('성장이 0이면 항목이 비어 「변화 없음」(지어낸 성장 없음)', () => {
    const st = toReport(22);
    const rep = openWeekReport(st)!;
    for (const g of rep.growth!) {
      const m = st.members.find((x) => x.id === g.member)!;
      for (const x of g.items) expect(Math.abs(x.after - Math.round(m.skills[x.skill] * 10) / 10)).toBeLessThan(1e-9);
    }
    // 실력이 기준과 같은 멤버는 항목 없음
    const st2 = started(23);
    while (st2.day < O.weekReport.day - 1) pass(st2);
    for (const m of st2.members) Object.assign(m.skills, st2.opening!.baseline!.skills[m.id]);
    pass(st2); // 밤 사이 자연 변동이 있으면 그것만 실제 값으로 보임
    const rep2 = openWeekReport(st2)!;
    for (const g of rep2.growth!) {
      const m = st2.members.find((x) => x.id === g.member)!;
      const b = st2.opening!.baseline!.skills[m.id]!;
      for (const x of g.items) expect(Math.abs(Math.round(m.skills[x.skill] * 10) / 10 - Math.round(b[x.skill] * 10) / 10)).toBeGreaterThanOrEqual(0.05);
    }
  });

  it('기준이 없는 옛 저장: 성장은 null(기록 없음) · 신임 변화는 기준이 있을 때와 똑같음', () => {
    const a = toReport(31);
    const b = toReport(31, (st) => { delete st.opening!.baseline; });
    const ra = openWeekReport(a)!, rb = openWeekReport(b)!;
    expect(rb.growth).toBeNull();
    expect(weekReportText(b, rb, R).growth).toBeNull();
    expect(rb.trustBy).toBe(ra.trustBy);
    expect(rb.mood).toBe(ra.mood);
    expect(b.company.trust).toBe(a.company.trust);
    expect(ra.day).toBe(O.weekReport.day);
    expect(rb.day).toBe(O.weekReport.day);
    // 이미 만든 옛 보고(growth 칸 없음)도 기록 없음
    const old = { ...ra };
    delete old.growth;
    expect(weekReportText(a, old, R).growth).toBeNull();
  });

  it('보고는 정확히 한 번 · 목표 줄은 checkpoint 이름 · 기준 · 남은 날', () => {
    const st = toReport(41);
    expect(buildWeekReport(st, R)).toBeNull();
    const t = weekReportText(st, openWeekReport(st)!, R);
    const cp = st.checkpoint;
    expect(t.goal).toContain(cp.name);
    expect(t.goal).toContain(`${cp.day - st.day}일`);
    expect(t.goal).toContain(String(O.checkpoints[0]!.target));
    expect(t.goal).not.toMatch(/\{|\}/);
    closeWeekReport(st);
    expect(openWeekReport(st)).toBeNull();
    pass(st);
    expect(openWeekReport(st)).toBeNull();
    expect(buildWeekReport(st, R)).toBeNull();
  });

  it('저장 판 번호는 그대로(6) · 기준 · 만난 멤버 · 첫인상이 저장을 거쳐도 남음', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(25);
    const st = started(51);
    meetMember(st, st.members[1]!.id);
    const back = deserialize(serialize(st));
    expect(back.opening!.baseline).toEqual(st.opening!.baseline);
    expect(back.opening!.met).toEqual(st.opening!.met);
    expect(back.opening!.firstLook).toEqual(st.opening!.firstLook);
  });
});
