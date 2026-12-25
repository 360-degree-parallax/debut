// DEC-218 회의실: 제작 예산이 콘셉트 뒤로 옮겨가도 같은 선택 = 같은 결과 · 「크게」 카드 · 중간 저장 · 옛 중간 저장 · 팬덤 이름.
import { describe, expect, it } from 'vitest';
import { conceptMeetingView, decideConcept, meetingBudget, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { RULES as R } from '../src/core/config';
import type { CeoStyle, GameState } from '../src/core/model';
import { deserialize, serialize } from '../src/core/save';
import { feedFandom } from '../src/core/feed';
import { PART_AXES, centerId, partsOf, type RoleDraft, type TitleId } from '../src/core/team';
import { act, newStoryGame } from '../src/game';
import room from '../data/meeting-room.json';

function draft(st: GameState): RoleDraft {
  const parts = partsOf(st);
  for (const ax of PART_AXES) {
    const sorted = [...st.members].sort((a, b) => b.skills[ax] - a.skills[ax]);
    for (const m of st.members) parts[ax][m.id] = '서브';
    parts[ax][sorted[0]!.id] = '메인';
  }
  return { leader: st.members[0]!.id, center: st.members[1]!.id, parts };
}
function game(seed: number, style: CeoStyle = '명분', balance = 80_000_000, trust = 90): GameState {
  const st = newStoryGame(seed, 'select');
  act.nameCompany(st, '온결엔터');
  act.prologue(st, '한결', 'f', 'nerve');
  for (const c of st.opening!.select!.cands.slice(0, R.opening.debutTeamSize)) act.togglePick(st, c.member.id);
  act.confirmTeam(st);
  act.skipTips(st);
  st.company.debutDay = st.day;
  st.opening!.stage = 'done';
  st.calendar = { comebacks: [st.day + 22], day0Weekday: 0 };
  st.phase = 'night';
  act.endDay(st);
  act.team.roles(st, draft(st));
  st.team!.meeting = null;
  st.opening!.flow = 'fixed4';
  st.company.ceoStyle = style;
  st.company.balance = balance;
  st.company.trust = trust;
  openConceptMeeting(st, R, st.activity!.comeback!);
  expect(pickCenter(st, centerId(st)!, null, R)).toBeNull();
  return st;
}
const result = (st: GameState) => ({
  company: st.company, members: st.members, group: st.group, plan: st.team!.plans.at(-1), album: st.activity!.album, rel: st.rel,
});
const reload = (st: GameState) => deserialize(serialize(st));

describe('예산이 콘셉트 뒤로', () => {
  it('같은 판 · 같은 선택이면 예전 순서(예산 → 콘셉트)와 숫자가 같음', () => {
    for (const seed of [3, 8, 21, 40]) for (const how of ['push', 'members', 'ceo'] as const) for (const level of ['basic', 'normal', 'big'] as const) for (const [bal, trust] of [[80_000_000, 90], [20_000_000, 45]] as const) {
      const a = game(seed, '명분', bal, trust), b = reload(a);
      const card = a.team!.meeting!.cards.find((c) => c !== a.team!.meeting!.ceoPick && c !== a.team!.meeting!.extra)!;
      const target = how === 'push' ? card : null;
      // 새 순서
      expect(decideConcept(a, how, target, R)).toBeNull();
      expect(a.team!.meeting!.step).toBe('budget');
      expect(meetingBudget(a, level, R)).toBeNull();
      if (a.team!.meeting!.step === 'budget') expect(meetingBudget(a, 'basic', R)).toBeNull();
      // 예전 순서: 센터 → 예산 → 콘셉트
      b.team!.meeting!.step = 'budget';
      expect(meetingBudget(b, level, R)).toBeNull();
      if ((b.team!.meeting!.step as string) === 'budget') expect(meetingBudget(b, 'basic', R)).toBeNull();
      expect(decideConcept(b, how, target, R)).toBeNull();
      const title = (['mass', 'skill', 'fan'] as TitleId[])[seed % 3]!;
      expect(pickTitle(a, title, R)).toBeNull();
      expect(pickTitle(b, title, R)).toBeNull();
      expect(result(a)).toEqual(result(b));
    }
  });
  it('「크게」 카드: 결재되면 그 카드로 확정', () => {
    const st = game(12);
    const extra = st.team!.meeting!.extra!;
    expect(decideConcept(st, 'push', extra, R)).toBeNull();
    const mt = st.team!.meeting!;
    expect([mt.step, mt.chosen, mt.extraWanted]).toEqual(['budget', null, true]);
    expect(meetingBudget(st, 'big', R)).toBeNull();
    expect(mt.budget?.level).toBe('big');
    expect(mt.pushed).toBe(extra);
    expect(mt.step).toBe('title');
  });
  it('「크게」 카드: 결재가 안 나면 셋 중에서 다시 고르고, 예산은 다시 묻지 않음', () => {
    const st = game(12);
    const mt = st.team!.meeting!;
    const extra = mt.extra!;
    decideConcept(st, 'push', extra, R);
    expect(meetingBudget(st, 'basic', R)).toBeNull();
    expect([mt.step, mt.chosen, mt.extraNo]).toEqual(['concept', null, true]);
    expect(conceptMeetingView(st)!.extraClosed).toBe(true);
    expect(decideConcept(st, 'push', extra, R)).toBeTruthy();
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(mt.step).toBe('title');
  });
  it('중간 저장: 콘셉트 · 예산 · 「크게」 카드 고른 뒤에 불러와도 이어짐', () => {
    let st = reload(game(30));
    expect(st.team!.meeting!.step).toBe('concept');
    decideConcept(st, 'push', st.team!.meeting!.extra!, R);
    st = reload(st);
    expect(st.team!.meeting!.extraWanted).toBe(true);
    expect(meetingBudget(st, 'big', R)).toBeNull();
    st = reload(st);
    expect(pickTitle(st, 'fan', R)).toBeNull();
    expect(st.team!.meeting!.step).toBe('done');
  });
  it('옛 중간 저장(센터 다음 예산 차례): 콘셉트부터 고르고 예산을 올림', () => {
    const st = game(33);
    const mt = st.team!.meeting!;
    mt.step = 'budget';
    mt.cards = mt.cards.filter((c) => c !== mt.extra);
    expect(decideConcept(st, 'ceo', null, R)).toBeNull();
    expect(mt.cards).toContain(mt.extra);
    expect(mt.step).toBe('budget');
  });
});

describe('팬덤 이름(PULSE)', () => {
  it('자리글 후보는 이름 규칙을 통과하고, 정한 뒤 팬 반응은 글만 늘고 숫자는 그대로', () => {
    for (const c of room.fandom.candidates) expect([...c].length).toBeLessThanOrEqual(R.naming.maxLen);
    const st = game(5);
    const before = JSON.stringify([st.group, st.company, st.members]);
    const n = st.feed?.posts.length ?? 0;
    feedFandom(st, R, room.fandom.replies);
    expect(st.feed!.posts.length).toBe(n + room.fandom.replies.length);
    expect(JSON.stringify([st.group, st.company, st.members])).toBe(before);
  });
});

// DEC-294 회의실 새 모양: 포스터에 세울 사람 표가 콘셉트 · 타이틀 · 데뷔곡을 모두 덮는지
describe('DEC-294 회의실 포스터 표', () => {
  it('콘셉트 · 타이틀 · 데뷔곡마다 색과 사람이 있다', async () => {
    const { CONCEPT_DATA } = await import('../src/core/team');
    const songs = (await import('../data/songs.json')).default.songs;
    const concept = room.art.concept as Record<string, { who: string[]; bg: string }>;
    const poster = room.art.poster as Record<string, { who?: string[]; bg: string }>;
    for (const c of CONCEPT_DATA.concepts) expect(concept[c.id]?.who.length, c.id).toBeGreaterThan(0);
    for (const t of CONCEPT_DATA.titles) expect(poster[t.id]?.who?.length, t.id).toBeGreaterThan(0);
    for (const x of songs) expect(poster[x.id]?.who?.length, x.id).toBeGreaterThan(0);
    for (const k of ['original', 'revised']) expect(poster[k]?.bg).toBeTruthy();
  });
});
