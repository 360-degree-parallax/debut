// 1주차를 2주차부터와 같게(DEC-237) · 첫 주 「한 명씩 불이 켜져요」(DEC-214).
import { expect, it } from 'vitest';
import { claimLights, LIGHTS, lightsView, markLitSeen, seedFirstDuo, syncLights, dismissLightsCoach, lightsCoach } from '../src/core/first-week-lights';
import { followers } from '../src/core/feed';
import { draft } from '../src/core/studio';
import { assignBlock, blockView } from '../src/core/week-blocks';
import { confirmWeek, editCost } from '../src/core/week-plan';
import { deserialize, serialize } from '../src/core/save';
import { fixedOf, LINK_THREAD } from '../src/core/fixed4';
import { byeDue, byeScenes, startBye } from '../src/core/friday-bye';
import { dayJobs } from '../src/core/week-grid';
import { currentMission } from '../src/core/mission-flow';
import { talkDay } from '../src/core/daily-rhythm';
import { dailyWeek } from '../src/core/day-flow';
import { weekCard } from '../src/ui/week-run';
import type { GameState } from '../src/core/model';
import { act, answerStops, confirm, enterMain, monday, openMonday, R, toNight, walkBye, weekend } from './week1';

const to = (s: GameState, day: number, phase: 'morning' | 'night') => { s.day = day; s.phase = phase; syncLights(s, R); };
const reload = (s: GameState) => enterMain(deserialize(serialize(s)));
const answer = (s: GameState) => expect(act.chat.reply(s, LINK_THREAD, 'redial')).toBeTruthy();
const post = (s: GameState) => { s.feed!.officialDay = s.day; };
const wed = (s: GameState) => blockView(s, draft(s, R), R, R.duoPractice.firstWeekDay).act;

it('월요일: 추천 목표 하나와 수요일 둘이 연습 추천. 바꾸면 다시 넣지 않고, 「추천 채우기」가 덮지 않음', () => {
  const s = monday();
  openMonday(s);
  const m = s.studio!.mission!;
  expect(m.selected).toBeTruthy();
  expect(m.intro).toBeFalsy(); // 첫날 장면과 겹치는 목표 장면은 없음
  expect(currentMission(s.studio!)!.legacy).toBeUndefined(); // 2주차 네 목표는 남겨 둠
  expect(wed(s)).toBe('duo');
  expect(dayJobs(draft(s, R), 2).every((j) => !!j.duoSync)).toBe(true);
  const changed = assignBlock(s, draft(s, R), R, 2, 'practice');
  expect(changed.error).toBe('');
  s.studio = changed.next;
  expect(seedFirstDuo(s, R)).toBe(false);
  expect(wed(s)).toBe('practice');
  expect(s.lights!.lit).not.toContain('T20');
});

it('월~일을 다 함: 하루씩, 확정 뒤 잠금, 불 넷, 금요일 퇴근길 뒤 단체 사진, 보상 한 번', () => {
  const s = monday();
  openMonday(s);
  confirm(s);
  const locked = assignBlock(s, draft(s, R), R, 3, 'live');
  expect(locked.error || editCost(s, draft(s, R), locked.next, R).error).toBeTruthy();
  expect(dailyWeek(s)).toBe(true);
  act.week.run(s);
  const lit: string[][] = [];
  toNight(s, 4, (x) => {
    expect(weekCard(x)).toBeUndefined(); // 옛 「이번 주 평일 결과」 없음
    if (x.day === 1) {
      const t = x.chat!.threads.find((c) => c.id === LINK_THREAD)!;
      expect([t.room, t.at % 1440, t.status]).toEqual(['T01', 21 * 60 + 47, 'wait']);
      answer(x);
      if (x.chat!.call?.status === 'live') (x.chat as { call?: unknown }).call = undefined;
    }
    if (x.day === 3) post(x);
    syncLights(x, R);
    lit.push([...x.lights!.lit]);
  });
  expect([...s.lights!.lit].sort()).toEqual(['T01', 'T02', 'T03', 'T20']);
  expect(lit[2]).toContain('T20'); // 수요일이 지나면 준희
  expect(lightsView(s, R)).toBeNull(); // 사진은 퇴근길 마지막에
  expect(byeDue(s)).toBe(true);
  expect(startBye(s, R)).toBe(true);
  expect(byeScenes(s.fridayBye!).map((x) => x.kind)).toEqual(['bye', 'bye', 'bye', 'bye', 'lights', 'memo', 'photo']);
  walkBye(s);
  const before = followers(s, R);
  expect(claimLights(s, R)).toBe(R.opening.lights.fans);
  expect(followers(s, R) - before).toBe(R.opening.lights.fans);
  expect(s.gallery?.[LIGHTS.galleryId]).toBeTruthy();
  const r = reload(s);
  expect(claimLights(r, R)).toBe(0);
  weekend(r);
  expect([r.day, r.phase]).toEqual([7, 'morning']);
  expect(lightsView(r, R)).toBeNull();
});

it.each([1, 7, 99])('아무것도 안 해도(판 %i) 막지 않고 2주차 월요일까지. 불은 편성(월) 것만', (seed) => {
  const s = monday(seed);
  openMonday(s);
  const changed = assignBlock(s, draft(s, R), R, 2, 'practice');
  s.studio = changed.next;
  let w = draft(s, R);
  for (let b = 0; b < 5; b++) { const x = assignBlock(s, w, R, b, 'practice'); if (!x.error) w = x.next; }
  s.studio = w;
  expect(confirmWeek(s, draft(s, R), R, { daily: true })).toBe(true);
  act.week.run(s);
  toNight(s, 4);
  expect(s.lights!.lit).toEqual(['T02']); // 편성은 누구나 하므로 태건은 늘 켜짐 → 사진도 늘 있음
  walkBye(s);
  expect(claimLights(s, R)).toBe(R.opening.lights.fans / 4);
  weekend(s);
  expect([s.day, s.phase]).toEqual([7, 'morning']);
  expect(lightsView(s, R)).toBeNull(); // 2주차에는 안 덮음
});

it('화요일 연락을 넘겨도 첫 주 안에 답하면 켜지고, 다시 보내지 않음', () => {
  const s = monday();
  to(s, 1, 'night');
  to(s, 3, 'morning');
  expect(s.lights!.lit).not.toContain('T01');
  answer(s); syncLights(s, R);
  expect(s.lights!.lit).toContain('T01');
  fixedOf(s)!.link = 'later';
  to(s, 3, 'night');
  expect(s.chat!.threads.filter((x) => x.id === LINK_THREAD)).toHaveLength(1);
});

it('둘이 연습은 어느 요일에 해도 켜짐 · 아침 화면은 없고 켜지는 장면만', () => {
  const s = monday();
  to(s, 0, 'morning');
  expect(lightsView(s, R)).toBeNull();
  (s as { duoSync?: object }).duoSync = { 'T01|T20': { n: 1, day: 0 } };
  syncLights(s, R);
  expect(lightsView(s, R)).toMatchObject({ kind: 'lit', fresh: ['T20'] });
  markLitSeen(s);
  expect(lightsView(s, R)).toBeNull();
});

it('사진을 놓친 판(옛 저장 · 주말에 켬)은 그 뒤 처음 열 때 한 번', () => {
  let s = monday();
  to(s, 1, 'night'); answer(s); syncLights(s, R); markLitSeen(s);
  (s.chat as { call?: unknown }).call = undefined;
  s = reload(s);
  to(s, 5, 'morning');
  expect(lightsView(s, R)).toMatchObject({ kind: 'final', fans: R.opening.lights.fans / 4 });
  expect(claimLights(s, R)).toBe(R.opening.lights.fans / 4);
  expect(lightsView(s, R)).toBeNull();
});

it('밝히기: 월 · 화 · 목만, 해내면 없고, 한 번 닫으면 그날은 다시 안 뜸. 하루 화면에서 가는 길도 밝힘', () => {
  const s = monday();
  expect(lightsCoach(s)).toMatchObject({ day: 0, id: 'goal', target: '.gw-tile' }); // 월요일은 차례대로(week1-goals.test.ts)
  dismissLightsCoach(s);
  expect(lightsCoach(s)).toBeNull();
  to(s, 1, 'night');
  expect(lightsCoach(s)?.target).toContain('.lkx-answer-row');
  expect(lightsCoach(s)?.way2.map((x) => x.way)).toEqual([true, true, true, true]);
  answer(s);
  expect(lightsCoach(s)).toBeNull();
  to(s, 2, 'morning');
  expect(lightsCoach(s)).toBeNull();
  to(s, 3, 'night');
  expect(lightsCoach(s)?.target).toBe('[data-pulse-write]');
  expect(lightsCoach(s)?.way2[0]!.target).toContain('data-tab="pulse"');
});

// 옛 판의 첫 주: 잠금 없이 확정해 평일을 이어 돌리던 저장
it.each([0, 2, 4])('옛 저장(월요일 확정 뒤 %i일째)이 막힘 없이 2주차까지', (upto) => {
  let s = monday();
  let w = draft(s, R);
  for (const [b, a] of [[0, 'live'], [1, 'practice'], [2, 'practice']] as const) w = assignBlock(s, w, R, b, a).next;
  s.studio = w;
  expect(confirmWeek(s, draft(s, R), R)).toBe(true);
  expect(s.studio!.plan!.daily).toBeFalsy();
  for (let i = 0; i < 12 && s.day < upto; i++) { answerStops(s); act.week.run(s, (d) => d <= upto); }
  s = reload(s);
  expect(dailyWeek(s)).toBe(true);
  expect(weekCard(s)).toBeUndefined();
  if (s.phase === 'morning') { answerStops(s); act.week.run(s); }
  toNight(s, 4);
  walkBye(s);
  weekend(s);
  expect([s.day, s.phase]).toEqual([7, 'morning']);
});

it('활동에서 이어지는 톡 · 짧은 장면: 월(첫 출근 밤) · 화(승재 첫 연락)는 대본만, 수요일부터', () => {
  const s = monday();
  expect([0, 1, 2, 4, 6, 7].map((day) => talkDay({ ...s, day }))).toEqual([false, false, true, true, true, true]);
});
