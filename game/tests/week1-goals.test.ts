import { pinPlan } from './pin-plan';
// DEC-393: 첫 주 월요일도 2주차부터와 같은 목표 카드 → 주간 일정. 안내는 그 차례대로 하나씩.
import { expect, it } from 'vitest';
import { act, answerStops, monday, R, toNight } from './week1';
import { enterMain, F, newStoryGame } from '../src/game';
import { beginTutorialB } from '../src/core/tutorial-b';
import { placed } from '../src/core/weekly-prologue';
import { beatStep, beatsLeft, beatView } from '../src/core/tutscene';
import { soloHalf } from '../src/core/week-lead';
import { dayJobs } from '../src/core/week-grid';
import { Rng } from '../src/core/rng';
import { checkIncidents, INCIDENTS } from '../src/core/incidents';
import { previewWeek } from '../src/core/week-preview';
import { draft } from '../src/core/studio';
import { prepareMissions } from '../src/core/mission-flow';
import { dayOptions, editWeek, goalPlan, prepareThemes, startTheme, goTheme, themesOpen } from '../src/core/week-theme';
import { dailyWeek } from '../src/core/day-flow';
import { dismissLightsCoach, lightsCoach, syncLights } from '../src/core/first-week-lights';
import { deserialize, serialize } from '../src/core/save';
import { byeDue } from '../src/core/friday-bye';
import { weekResult } from '../src/core/week-result';
pinPlan();

const open = (seed?: number) => { const s = monday(seed); prepareMissions(s, R); prepareThemes(s, R, F); syncLights(s, R); return s; };

it('첫 주도 2주차와 같은 네 주제. 모두 달성에 닿고, 둘이 연습과 개인 연습(집중할 멤버)이 있음', () => {
  const all = new Set<string>();
  for (const seed of [12345, 7, 99, 3]) {
    const s = open(seed), w = draft(s, R), ids = w.mission!.cards!.map((c) => c.id);
    ids.forEach((id) => all.add(id));
    expect(ids).toEqual(['group-video', 'field', 'rest', 'song'].filter((id) => ids.includes(id)));
    expect(ids.length).toBeGreaterThanOrEqual(3);
    expect(themesOpen(s, w)).toBe(true);
    for (const c of w.mission!.cards!) {
      const p = goalPlan(s, w, R, F, c), acts = p.days.map((d) => d.act);
      expect(p.ok, c.id).toBe(true);
      expect(acts, c.id).toContain('duo');
      expect([0, 1, 2, 3, 4].some((d) => dayJobs(p.next, d).some((j) => soloHalf(s, j))), c.id).toBe(true);
    }
  }
  expect([...all].sort()).toEqual(['field', 'group-video', 'rest', 'song']); // 외부 일정은 들어온 일이 있을 때만
});

it('첫 주는 체력 100으로 시작하고, 월~금은 2주차 원래 일정과 하루만 다름(DEC-394)', () => {
  const s = open(12345), w = draft(s, R);
  expect(s.members.map((m) => m.state.stamina)).toEqual([100, 100, 100, 100]);
  const acts = (id: string) => goalPlan(s, w, R, F, { id }).days.map((d) => d.act);
  expect(acts('group-video')).toEqual(['practice', 'duo', 'letter', 'dorm', 'live']); // 원래 화요일은 합동 연습
  expect(acts('rest')).toEqual(['practice', 'duo', 'dorm', 'trip', 'free']); // 원래 화요일은 합동 연습
  expect(acts('song')).toEqual(['practice', 'free', 'duo', 'dorm', 'joint']); // 원래 화요일은 연습
});

it('어느 날에나 자유 시간과 숙소 휴식을 고를 수 있고, 넷이 함께 쉬면 더 오름', () => {
  const s = open(12345), w = draft(s, R);
  for (const id of ['group-video', 'rest', 'song']) {
    const p = goalPlan(s, w, R, F, { id });
    for (let b = 0; b < 5; b++) {
      const ids = dayOptions(s, p, p.next, R, F, b).map((o) => o.id);
      expect(ids, id + b).toEqual(expect.arrayContaining(['free', 'dorm']));
      expect(ids.length, id + b).toBeGreaterThanOrEqual(10); // 요일을 누르면 넣을 수 있는 활동이 모두 바로 보임
      expect(ids, id + b).toEqual(expect.arrayContaining(['practice', 'specialty', 'joint', 'live', 'duo', 'letter', 'camera', 'dinner']));
    }
  }
  const after = (id: string) => { const t = structuredClone(s); for (const m of t.members) m.state.stamina = 40; const p = goalPlan(t, draft(t, R), R, F, { id: 'group-video' }); return previewWeek(t, editWeek(t, p.next, R, F, [{ b: 0, id }]), R, F).blocks[0]!.after.members[0]!; };
  const alone = after('free'), team = after('dorm');
  expect(team.stamina).toBeGreaterThan(alone.stamina);
  expect(team.mental).toBeGreaterThan(alone.mental);
});

it('오후 연습을 보기 전에 새로 고쳐도 오후 연습 자리부터 이어지고, 저녁 이야기는 그 뒤', () => {
  let s = open(12345);
  startTheme(s, R, F, 'group-video', true); goTheme(s, R); act.week.run(s);
  s = enterMain(deserialize(serialize(s)));
  expect(beatStep(s)).toBe(0);
  act.tut.done(s, 'w1.first'); expect(beatStep(s)).toBe(1);
  act.tut.done(s, 'd1.first-practice');
  s = enterMain(deserialize(serialize(s)));
  expect(beatStep(s)).toBe(3); // 이름은 이미 지은 판
  expect(beatsLeft(s)).toBe(true); expect(beatView(s, R, 'end')?.id).toBe('d1.night');
  act.tut.done(s, 'd1.night'); expect(beatsLeft(s)).toBe(false);
});

it('첫 주 기본 목표는 어느 새 게임에서나 합동 영상', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const m = draft(open(seed), R).mission!;
    expect(m.cards![0]!.id, String(seed)).toBe('group-video');
    expect([undefined, null, '', 'group-video'], String(seed)).toContain(m.selected);
  }
});

it('팀 이름은 월요일 오전 연습 뒤 오후에 짓는다: 이름이 없어도 일정을 짜고, 지으면 다음 장면으로', () => {
  let s = newStoryGame(12345);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginTutorialB(s, F); act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  enterMain(s);
  expect(s.naming?.group).toBeFalsy();
  prepareMissions(s, R); prepareThemes(s, R, F);
  expect(themesOpen(s, draft(s, R))).toBe(true);
  expect(startTheme(s, R, F, 'group-video', true)).toBe('');
  expect(goTheme(s, R)).toBe(true);
  act.week.run(s);
  s = enterMain(deserialize(serialize(s)));
  expect(placed(s, 'noon')).toEqual(['d1.first-practice', 'd1.name', 'd1.named']);
  act.tut.done(s, 'd1.first-practice');
  expect(beatView(s, R, 'noon')?.id).toBe('d1.name');
  expect(act.tut.done(s, 'd1.name')).toBe(false); // 이름 없이는 못 넘어감
  expect(act.t4.nameGroup(s, '온새미')).toBeNull();
  expect(beatView(s, R, 'noon')?.id).toBe('d1.named');
  expect(beatView(s, R, 'noon')?.lines[0]?.text).toContain('온새미');
  expect(s.inbox.find((m) => m.id === 'opening:lineup')?.text).toContain('온새미');
});

it('안내는 목표 → 요일 → 바꾸기 → 확정 차례. 본 말은 다시 안 나오고, 확정하면 끝', () => {
  let s = open();
  const seen: string[] = [];
  for (let c = lightsCoach(s); c?.id; c = lightsCoach(s)) { seen.push(c.id); dismissLightsCoach(s, c.id); s = deserialize(serialize(s)); }
  expect(seen).toEqual(['goal', 'day', 'swap', 'go']);
  const t = open();
  expect(startTheme(t, R, F, 'rest', true)).toBe('');
  expect(goTheme(t, R)).toBe(true);
  expect(lightsCoach(t)).toBeNull();
});

it.each(['group-video', 'rest', 'song'].flatMap((id) => [12345, 7, 99].map((seed) => [id, seed] as const)))('%s · %i: 확정하고 금요일 밤까지, 넷의 불이 켜질 수 있음', (id, seed) => {
  const s = open(seed);
  expect(startTheme(s, R, F, id, true)).toBe('');
  expect(goTheme(s, R)).toBe(true);
  expect(dailyWeek(s)).toBe(true);
  const low: number[] = [];
  act.week.run(s);
  toNight(s, 4, (x) => low.push(Math.round(Math.min(...x.members.map((m) => m.state.stamina)))));
  expect(Math.min(...low)).toBeGreaterThanOrEqual(R.studio.lowStamina);
  expect(s.lights!.lit).toContain('T20');
  answerStops(s);
  if (id === 'group-video') expect(weekResult(s)).toMatchObject({ id, state: 'done', line: '금요일 · 넷이 끝까지 나온 영상' });
  expect(byeDue(s)).toBe(true);
});

it('「대표 메일: 급한 촬영」은 9주차 월요일부터 열림(DEC-394)', () => {
  const def = INCIDENTS.find((i) => i.id === 'ceo_order')!;
  expect(def.t?.from).toBe(56);
  const base = open(1);
  const days = (from: number) => { let n = 0; for (let seed = 1; seed <= 200; seed++) { const s = structuredClone(base); s.day = from; if (checkIncidents(s, new Rng(seed), 9, R).some((i) => i.id === 'ceo_order')) n++; } return n; };
  expect(days(55)).toBe(0);
  expect(days(56)).toBeGreaterThan(0);
});
