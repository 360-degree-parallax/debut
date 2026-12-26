// DEC-373 TEAM 멤버 한 화면: 처음 보일 사람 · 실력 일곱과 +n · 바로 가기 · 뒤로 가기 · 지나온 길의 첫 연습 · 등급 상승 칸.
import { describe, expect, it } from 'vitest';
import { R, act, newStoryGame } from '../src/game';
import { SKILLS, type GameState, type SkillId } from '../src/core/model';
import { mostGrown, skillGains, startMember, TEAM } from '../src/ui/team-view';
import { deeper, stackFor } from '../src/ui/Me';
import { wallTiles, weekLeftovers } from '../src/ui/road-wall-items';
import src from '../src/ui/TeamMembers.tsx?raw';
import wall from '../src/ui/RoadWall.tsx?raw';

const at = (score: number) => score / R.studio.pointScale;
/** 점수(표시 점수)를 정해 둔 판. gain만큼 이번 달에 자란 것으로. */
function game(scores: Record<string, number[]> = {}, gains: Record<string, number[]> = {}): GameState {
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

describe('TEAM 멤버 화면(DEC-373)', () => {
  it('실력 일곱과 이번 달 오른 만큼', () => {
    const s = game({ T03: [1240, 2310, 880, 1700, 1500, 2600, 2100] }, { T03: [0, 164, 96, 0, 0, 48, 0] });
    const all = skillGains(s, 'T03');
    expect(all.map((x) => x.id)).toEqual([...SKILLS]);
    expect(all.map((x) => x.gain)).toEqual([0, 164, 96, 0, 0, 48, 0]);
    expect(mostGrown(all)).toMatchObject({ id: 'dance', gain: 164 });
  });
  it('처음 보일 사람 = 마지막에 본 사람, 없으면 이번 달 가장 많이 자란 사람', () => {
    const s = game({}, { T02: [0, 50, 0, 0, 0, 0, 0], T20: [0, 90, 0, 0, 0, 0, 0] });
    expect(startMember(s, null)).toBe('T20');
    expect(startMember(s, 'T01')).toBe('T01');
    s.members = [];
    expect(startMember(s, null)).toBeNull();
  });
  it('바로 가기는 첫 화면 한 겹, 다른 갈래에서 불러도 같은 화면이 두 번 쌓이지 않음', () => {
    expect(stackFor({ n: 1, to: 'member', id: 'T03' })).toEqual([{ page: 'members', k: 'root', id: 'T03' }]);
    expect(stackFor({ n: 1, to: 'members' })).toEqual([{ page: 'members', k: 'root' }]);
    expect(deeper([{ page: 'rel', k: 'root' }], 'big', 'T02', 'members')).toEqual([{ page: 'members', k: 'root', id: 'T02' }]);
    // 비교에서 상세를 보면 뒤로 = 비교
    const compare = [{ page: 'members', k: 'root' }, { page: 'members', k: 'compare' }] as const;
    expect(deeper([...compare], 'big', 'T02', 'members')).toEqual([...compare, { page: 'members', k: 'big', id: 'T02' }]);
  });
  it('화면은 숨김 값을 읽지 않고, 목표 · 비교 · 수첩 · 의상 길만 남음(실력은 단추가 아님)', () => {
    expect(src).not.toMatch(/\.(temperament|voice|potential|combi|crack|loyalty|trust)\b/);
    for (const hook of ['data-team-goal', 'data-team-compare', 'data-team-profile', 'data-team-wear']) expect(src).toContain(hook);
    expect(src).not.toMatch(/data-team-takes|SkillSheet|TeamGrowth|<button[^>]*data-skill/);
    expect(TEAM.members.monthGoals).toBe('월간 목표');
  });
});

describe('지나온 길의 첫 연습 · 등급이 오른 장면(DEC-373)', () => {
  const stamp = (day: number) => ({ day, minute: 600, event: 'd' + day, task: 'train_solo' });
  const withTakes = () => {
    const s = game();
    s.firstTakes = {
      T01: { practice: stamp(1), promotions: [{ ...stamp(3), skill: 'vocal', before: at(900), after: at(1100) }], later: [{ ...stamp(8), skill: 'dance', before: at(900), after: at(1100) }] },
      T02: { practice: stamp(2), promotions: [] },
    };
    return s;
  };
  it('첫 연습은 한 칸, 등급 상승은 멤버마다 한 칸(뒤의 것은 그 안에)', () => {
    const tiles = wallTiles(withTakes());
    expect(tiles.filter((t) => t.kind === 'practice')).toHaveLength(1);
    const rises = tiles.flatMap((t) => (t.kind === 'rise' ? [t] : []));
    expect(rises).toHaveLength(1);
    expect(rises[0]).toMatchObject({ member: 'T01', day: 3 });
    expect(rises[0]!.list.map((p) => p.skill)).toEqual(['vocal', 'dance']);
  });
  it('같은 것이 글 줄로 겹치지 않고, 만들고 보아도 상태가 그대로', () => {
    const s = withTakes();
    const before = JSON.stringify(s);
    wallTiles(s);
    expect(weekLeftovers(s).mark.map((r) => r.x.label).filter((l) => /첫 (연습|등급 상승)/.test(l))).toEqual([]);
    expect(JSON.stringify(s)).toBe(before);
    expect(wall).toContain('<TakeReplay'); // 다시 보기는 기존 화면(상태를 바꾸는 run 없이)
  });
});
