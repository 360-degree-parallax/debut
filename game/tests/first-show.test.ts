import { expect, it } from 'vitest';
import { activityNight, ensureActivity, weekRanking } from '../src/core/activity';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureNaming } from '../src/core/naming';
import { serialize, deserialize } from '../src/core/save';
import { momentSnapOf, momentsForChange } from '../src/ui/moment-watch';
import { newStoryGame } from '../src/game';
import { quickGame } from './activity-sim';

it('데뷔일과 그룹명 중 나중 조건이 채워질 때만 데뷔 연출', () => {
  for (const nameFirst of [false, true]) {
    const s = quickGame(4);
    const naming = ensureNaming(s);
    naming.group = nameFirst;
    s.company.debutDay = nameFirst ? null : s.day;
    const before = momentSnapOf(s);
    expect(before.base.debuted).toBe(false);
    s.company.debutDay = s.day;
    naming.group = true;
    const after = momentSnapOf(s);
    expect(momentsForChange(before, after).fx).toMatchObject([{ card: 'debut' }]);
    expect(momentsForChange(after, momentSnapOf(s)).fx).toEqual([]);
    expect(momentsForChange(null, momentSnapOf(deserialize(serialize(s)))).fx).toEqual([]);
  }
});

it('성공한 데뷔 평가를 확인한 뒤에만 첫 무대 연출을 재생한다', () => {
  const s = newStoryGame(4);
  ensureNaming(s).group = true;
  s.company.debutDay = null;
  const before = momentSnapOf(s);
  s.company.debutDay = s.day;
  s.opening!.evals = [{ day: s.day, step: 2, name: '데뷔 평가', debut: true, pass: true, seen: false, avg: 90, target: 80, extension: null }];
  const pending = momentSnapOf(s);
  expect(pending.base.debuted).toBe(false);
  expect(momentsForChange(before, pending).fx).toEqual([]);
  s.opening!.evals![0]!.seen = true;
  const after = momentSnapOf(s);
  expect(momentsForChange(pending, after).fx).toMatchObject([{ card: 'debut' }]);
  expect(momentsForChange(after, momentSnapOf(s)).fx).toEqual([]);
  expect(momentsForChange(null, momentSnapOf(deserialize(serialize(s)))).fx).toEqual([]);
});

it('첫 승리 당시 후보와 가산 점수를 저장하고 이후 승리에 덮어쓰지 않는다', () => {
  const s = quickGame(7);
  s.day = F.calendar.comebacks[0]! + 6;
  const a = ensureActivity(s, R, F)!;
  for (const m of s.members) a.pub[m.id] = a.core[m.id] = 500;
  const before = momentSnapOf(s);
  const { list, parts, rookie } = weekRanking(s, a, 0, R);
  activityNight(s, R, F);
  const win = a.firstChart!;
  expect(win).toMatchObject({
    name: s.group.name,
    rank: 1,
    day: s.day,
    total: list[0]!.score,
    rivals: list.slice(1, 3).map(({ name, score }) => ({ name, score })),
    parts: [parts.music, parts.album, parts.broadcast, parts.vote].map((v) => v * rookie),
  });
  expect(win.parts.reduce((x, y) => x + y)).toBeCloseTo(win.total, 10);
  const after = momentSnapOf(s);
  // DEC-333: 첫 1위는 순위 화면(StageDay)이 처음 알림. 그 앞에 결과를 말하는 연출 · 축하 진동 없음
  expect(momentsForChange(before, after).fx.some((e) => e.kind === 'card')).toBe(false);
  expect(momentsForChange(before, after).haptic).not.toBe('celebrate');
  const saved = deserialize(serialize(s));
  saved.day += 7;
  saved.group.name = '새 이름';
  activityNight(saved, R, F);
  expect(saved.activity!.stats.wins).toBe(2);
  expect(saved.activity!.firstChart).toEqual(win);
  expect(momentsForChange(after, momentSnapOf(saved)).fx.some((e) => e.kind === 'card')).toBe(false);
});
