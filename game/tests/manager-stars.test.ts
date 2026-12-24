// 매니저 별자리(DEC-246): 별 상태 · 별 글이 실제 데이터와 맞는지 · 켜기 전후 게임 상태가 같은지.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newStoryGame, R } from '../src/game';
import { serialize } from '../src/core/save';
import { TASKS, ACT_TASKS } from '../src/core/tasks';
import { chance } from '../src/core/judge';
import { COMPETENCES } from '../src/core/manager';
import { ALL_STARS, SKIES, inUse, light, nearestStar, litLevels, readyStars, riseStars, starFx, stateOf, xpSources } from '../src/ui/manager-stars';
import { levelsOf, riseSince, startLevels } from '../src/ui/manager-unlock';

const box = new Map<string, string>();
beforeEach(() => {
  box.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });
});

describe('별 상태', () => {
  it('꺼짐 · 다음 · 켤 수 있음 · 켜짐', () => {
    expect(stateOf({ skill: 'mind', n: 1 }, 1, 1)).toBe('on');
    expect(stateOf({ skill: 'mind', n: 2 }, 2, 1)).toBe('ready');
    expect(stateOf({ skill: 'mind', n: 2 }, 1, 1)).toBe('next');
    expect(stateOf({ skill: 'mind', n: 3 }, 1, 1)).toBe('far');
  });
  it('쓰는 일이 있는 능력만 보임: 별자리 5 · 능력 11 · 별 33(DEC-254)', () => {
    expect(SKIES.map((c) => c.skills.length)).toEqual([2, 3, 2, 3, 1]);
    expect(ALL_STARS).toHaveLength(33);
  });
  it('처음 시작 단계의 별은 켜져 있고, 오른 단계는 켤 수 있음', () => {
    const s = newStoryGame(1);
    expect(litLevels(s)).toEqual(startLevels());
    expect(readyStars(s)).toEqual([]);
    s.manager.xp.health = R.skillLevels[1]!;
    expect(readyStars(s)).toEqual([{ skill: 'health', n: 1 }, { skill: 'health', n: 2 }]);
    light(s, [{ skill: 'health', n: 2 }]);
    expect(readyStars(s)).toEqual([]);
    expect(litLevels(s).health).toBe(2);
  });
  it('가장 가까운 별은 효과가 있고 경험이 쌓이는 별', () => {
    const x = nearestStar(newStoryGame(1))!;
    expect(starFx(x).kind).not.toBe('none');
    expect(['speed', 'scout']).not.toContain(x.skill);
  });
  it('더 앞선 날의 기록(새 게임 · 다른 저장)은 버리고, 지금 단계를 넘지 않음', () => {
    const late = newStoryGame(1);
    late.day = 40;
    late.manager.xp.health = R.skillLevels[2]!;
    light(late, [{ skill: 'health', n: 3 }]);
    const fresh = newStoryGame(2);
    fresh.manager.xp.health = R.skillLevels[0]!;
    expect(litLevels(fresh).health).toBe(0);
    fresh.day = 41;
    expect(litLevels(fresh).health).toBe(1);
  });
});

describe('별 글은 실제 데이터에서', () => {
  it('열리는 답은 tasks.json의 조건 그대로이고 빠진 것이 없음', () => {
    for (const x of ALL_STARS) for (const a of starFx(x).answers) {
      const t = TASKS.find((t) => t.name === a.task)!;
      expect(t.approaches.find((p) => p.label === a.label)!.need![x.skill]).toBe(x.n);
      if (a.old) expect(t.approaches.find((p) => p.label === a.old)!.need).toBeUndefined();
    }
    const all = TASKS.flatMap((t) => t.approaches.flatMap((a) => Object.entries(a.need ?? {}).map(([k, n]) => `${k}:${n}:${a.label}`)));
    const shown = ALL_STARS.flatMap((x) => starFx(x).answers.map((a) => `${x.skill}:${x.n}:${a.label}`));
    expect(shown.sort()).toEqual(all.sort());
  });
  it('「더 잘 풀림」 업무는 그 능력으로 판정하고 단계가 오르면 실제로 유리해짐', () => {
    for (const x of ALL_STARS) for (const name of starFx(x).tasks) {
      const t = [...TASKS, ...ACT_TASKS].find((t) => t.name === name && t.skill === x.skill)!;
      expect(t.nocheck).toBeFalsy();
      const s = newStoryGame(1);
      s.manager.xp[x.skill] = 0;
      const before = chance(s, { skill: x.skill }, R);
      s.manager.xp[x.skill] = R.skillLevels[0]!;
      expect(chance(s, { skill: x.skill }, R)).toBeGreaterThan(before);
    }
  });
  it('숨긴 능력은 손빠름 · 발굴 · 관찰 · 감지이고, 보이는 별은 모두 실제 효과가 있음', () => {
    const all = COMPETENCES.flatMap((c) => c.skills.map(([id]) => id as string));
    expect(all.filter((k) => !inUse(k)).sort()).toEqual(['observe', 'scout', 'sense', 'speed']);
    expect(ALL_STARS.filter((x) => starFx(x).kind === 'none')).toEqual([]);
  });
  it('보이는 능력은 모두 경험이 쌓이는 곳이 있음', () => {
    expect(SKIES.flatMap((c) => c.skills).filter((k) => { const x = xpSources(k); return !x.tasks.length && !x.weekend.length && !x.talk && !x.study; })).toEqual([]);
  });
});

describe('켜기는 표시일 뿐', () => {
  it('켜기 전후로 게임 상태가 똑같음', () => {
    const s = newStoryGame(3);
    s.manager.xp.health = R.skillLevels[1]!;
    s.manager.xp.mind = R.skillLevels[2]!;
    const before = serialize(s), levels = levelsOf(s);
    light(s, readyStars(s));
    expect(serialize(s)).toBe(before);
    expect(levelsOf(s)).toEqual(levels);
  });
  it('주간 결과 뒤에는 새 답을 연 별만, 이미 켠 별은 뺌', () => {
    const s = newStoryGame(4);
    const seen = levelsOf(s);
    s.manager.xp.health = R.skillLevels[1]!; // 건강 2: 검진 항목까지
    s.manager.xp.speed = R.skillLevels[0]!; // 쓰는 일이 없어 숨긴 능력
    const rise = riseSince(seen, levelsOf(s));
    expect(riseStars(s, rise)).toEqual([{ skill: 'health', n: 2 }]);
    light(s, [{ skill: 'health', n: 2 }]);
    expect(riseStars(s, rise)).toEqual([]);
    expect(readyStars(s)).toEqual([]); // 숨긴 능력은 켤 별로도 세지 않음
  });
});
