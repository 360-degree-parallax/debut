import { expect, it } from 'vitest';
import cast from '../data/first-cast.json';
import roster from '../data/roster-seeds.json';
import opening from '../data/opening.json';
import activity from '../data/activity.json';

it('첫 팀과 경쟁 네 팀, 연습생이 24명을 중복 없이 나눠 갖는다', () => {
  const { assignment, rivalPlan } = cast;
  expect(assignment.mode).toBe('direct');
  const names = new Map(roster.members.map(m => [m.id, m.name]));
  expect(assignment.members.map(id => names.get(id))).toEqual(['표승재', '진태건', '남도하', '안준희']);
  const ids = [...assignment.members, ...rivalPlan.groups.flatMap(g => g.members), ...rivalPlan.trainees];
  expect(rivalPlan.groups.map(g => g.members.length)).toEqual([5,4,3,2]);
  expect(rivalPlan.trainees).toEqual(["T11","T12","T15","T16","T19","T22"]);
  expect(ids.sort()).toEqual([...names.keys()].sort());
  expect(new Set(rivalPlan.groups.map(g => g.id)).size).toBe(rivalPlan.groups.length);
  for (const g of rivalPlan.groups) {
    if (g.id === 'nova') expect(g.name).toBe(activity.novaGroup.name);
    else expect(activity.rivals).toContainEqual(expect.objectContaining({ id: g.id, name: g.name }));
  }
  const greetings: Record<string, string[]> = opening.select.teamCard.greet;
  for (const id of ids) expect(greetings[id]?.[0]?.length).toBeGreaterThan(0);
});
