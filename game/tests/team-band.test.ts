// DEC-248 TEAM 멤버 첫 화면: 가장 자란 실력 · 다음 등급까지 남은 양 · 처음 고를 멤버 · 3명 팀.
import { describe, expect, it } from 'vitest';
import { R, act, newStoryGame } from '../src/game';
import { SKILLS, type GameState, type SkillId } from '../src/core/model';
import { bestSkill, mostGrown, nearestSkill, skillGains, startMember, TEAM } from '../src/ui/team-view';
import src from '../src/ui/TeamMembers.tsx?raw';

const at = (score: number) => score / R.studio.pointScale;
/** 점수(표시 점수)를 정해 둔 판. gain만큼 이번 달에 자란 것으로. */
function game(scores: Record<string, number[]>, gains: Record<string, number[]> = {}): GameState {
  const s = newStoryGame(1);
  act.nameCompany(s, '일신기획'); act.prologue(s, '매니저', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '루멘'); act.t4.done(s, false);
  s.day = 10;
  const base: Record<string, Record<SkillId, number>> = {};
  for (const m of s.members) {
    const v = scores[m.id] ?? [100, 200, 300, 400, 500, 600, 700];
    SKILLS.forEach((k, i) => { m.skills[k] = at(v[i]!); });
    base[m.id] = Object.fromEntries(SKILLS.map((k, i) => [k, at(v[i]! - (gains[m.id]?.[i] ?? 0))])) as Record<SkillId, number>;
  }
  s.opening!.baseline = { ...s.opening!.baseline!, day: 0, skills: base };
  return s;
}

describe('TEAM 멤버 첫 화면(DEC-248)', () => {
  it('이번 달 가장 많이 자란 실력과 다음 등급에 가장 가까운 실력', () => {
    const s = game({ T03: [1240, 2310, 880, 1700, 1500, 2600, 2100] }, { T03: [0, 164, 96, 0, 0, 48, 0] });
    const all = skillGains(s, 'T03');
    expect(mostGrown(all)).toMatchObject({ id: 'dance', gain: 164 });
    expect(nearestSkill(all)).toMatchObject({ id: 'rap', next: 'E', gap: 120 });
  });
  it('자란 것이 없으면 +0 대신 가장 높은 실력과 등급을 씀', () => {
    const s = game({ T03: [1240, 2310, 880, 1700, 1500, 2600, 2100] });
    const all = skillGains(s, 'T03');
    expect(mostGrown(all)).toBeNull();
    expect(bestSkill(all)).toMatchObject({ id: 'allure', grade: 'D', score: 2600 });
  });
  it('모두 최고 등급이면 남은 양이 없음', () => {
    const top = R.notebook.skillGrade.SSS;
    const all = skillGains(game({ T03: Array(7).fill(top) }), 'T03');
    expect(nearestSkill(all)).toBeNull();
    expect(bestSkill(all)!.grade).toBe('SSS');
  });
  it('처음 고르는 사람 = 마지막에 본 사람, 없으면 이번 달 가장 많이 자란 사람. 3명 팀도 같음', () => {
    const s = game({}, { T02: [0, 50, 0, 0, 0, 0, 0], T20: [0, 90, 0, 0, 0, 0, 0] });
    expect(startMember(s, null)).toBe('T20');
    expect(startMember(s, 'T01')).toBe('T01');
    s.members = s.members.filter((m) => m.id !== 'T20');
    expect(s.members).toHaveLength(3);
    expect(startMember(s, 'T20')).toBe('T02');
    s.members = [];
    expect(startMember(s, null)).toBeNull();
  });
  it('화면은 숨김 값을 읽지 않고, 옛 길(월간 목표 · 비교 · 프로필 · 성장 기록 · 의상)이 남아 있음', () => {
    expect(src).not.toMatch(/\.(temperament|voice|potential|combi|crack|loyalty|trust)\b/);
    for (const hook of ['data-team-goal', 'data-team-compare', 'data-team-profile', 'data-team-takes', 'data-team-wear']) expect(src).toContain(hook);
    expect(TEAM.members.monthGoals).toBe('월간 목표');
  });
});
