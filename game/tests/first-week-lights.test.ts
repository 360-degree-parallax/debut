// 첫 주 배우기 「한 명씩 불이 켜져요」(DEC-214).
import { expect, it } from 'vitest';
import { act, enterMain, F, newStoryGame, R } from '../src/game';
import { beginTutorialB } from '../src/core/tutorial-b';
import { claimLights, LIGHTS, lightsMorning, lightsView, markDayShown, markLitSeen, syncLights, dismissLightsCoach, lightsCoach } from '../src/core/first-week-lights';
import { followers } from '../src/core/feed';
import { draft } from '../src/core/studio';
import { assignBlock } from '../src/core/week-blocks';
import { confirmWeek } from '../src/core/week-plan';
import { deserialize, serialize } from '../src/core/save';
import { fixedOf, LINK_THREAD } from '../src/core/fixed4';

/** 첫날 소개를 마치고 월요일 편성 앞에 선 새 판 */
function monday(seed = 12345) {
  const s = newStoryGame(seed);
  act.tut.nameManager(s, '한결'); act.tut.gender(s, 'm'); act.tut.choose(s, 'd1.pro-b', 'nerve'); act.tut.finishPrologue(s);
  beginTutorialB(s, F); act.t4.next(s);
  for (const id of ['d1.door', 'd1.call', 'd1.call-b', 'd1.meet']) act.tut.done(s, id);
  act.t4.nameGroup(s, '여름');
  act.tut.done(s, 'd1.name'); act.tut.done(s, 'd1.named');
  act.tut.choose(s, 'd1.first-practice', 'yes'); act.tut.done(s, 'd1.first-practice'); act.tut.done(s, 'd1.night');
  return enterMain(s);
}
type S = ReturnType<typeof monday>;
const to = (s: S, day: number, phase: 'morning' | 'night') => { s.day = day; s.phase = phase; syncLights(s, R); };
function plan(s: S) {
  let w = draft(s, R);
  for (const [b, a] of [[0, 'live'], [1, 'practice'], [2, 'practice']] as const) { const r = assignBlock(s, w, R, b, a); expect(r.error).toBe(''); w = r.next; }
  s.studio = w;
  expect(confirmWeek(s, draft(s, R), R)).toBe(true);
}
const answer = (s: S) => expect(act.chat.reply(s, LINK_THREAD, 'redial')).toBeTruthy();
const duo = (s: S) => { (s as { duoSync?: object }).duoSync = { 'T01|T20': { n: 1, day: 2 } }; };
const post = (s: S) => { s.feed!.officialDay = s.day; };

it('월~금을 순서대로: 하루 한 번 뜨고, 해내면 불이 켜지고, 금요일 밤에 사진', () => {
  const s = monday();
  const steps = [plan, null, duo, post];
  for (let day = 0; day < 4; day++) {
    to(s, day, 'morning');
    expect(lightsView(s, R)).toMatchObject({ kind: 'day', current: { day } });
    markDayShown(s);
    expect(lightsView(s, R)).toBeNull();
    const who = LIGHTS.days[day]!.member;
    if (day === 1) {
      expect(s.chat?.threads.some((t) => t.id === LINK_THREAD)).toBeFalsy(); // 아침에는 안 옴
      to(s, 1, 'night');
      const t = s.chat!.threads.find((x) => x.id === LINK_THREAD)!;
      expect([t.room, t.at % 1440]).toEqual(['T01', 21 * 60 + 47]);
      syncLights(s, R);
      expect(s.chat!.threads.filter((x) => x.id === LINK_THREAD)).toHaveLength(1);
      expect(s.lights!.lit).not.toContain(who);
      answer(s);
      if (s.chat!.call?.status === 'live') { expect(lightsView(s, R)).toBeNull(); (s.chat as { call?: unknown }).call = undefined; } // 통화 중에는 안 덮음
    } else steps[day]!(s);
    syncLights(s, R);
    expect(lightsView(s, R)).toMatchObject({ kind: 'lit', fresh: [who] });
    markLitSeen(s);
  }
  to(s, 4, 'morning');
  expect(lightsView(s, R)).toMatchObject({ kind: 'day', current: undefined });
  markDayShown(s);
  to(s, 4, 'night');
  expect(lightsView(s, R)).toMatchObject({ kind: 'final', fans: R.opening.lights.fans });
});

it('화요일 연락을 넘기면 첫 주 안에 답할 때 켜지고, 옛 경로에서 받은 방이 있으면 다시 보내지 않음', () => {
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

it('하루를 건너뛰어도 막지 않고, 새로고침해도 그대로, 보상은 켜진 수만큼 한 번만', () => {
  let s = monday();
  to(s, 2, 'morning'); duo(s); syncLights(s, R); markLitSeen(s); markDayShown(s);
  s = enterMain(deserialize(serialize(s)));
  expect(s.lights).toMatchObject({ lit: ['T20'], shown: [2] });
  to(s, 5, 'morning');
  const before = followers(s, R);
  expect(lightsView(s, R)).toMatchObject({ kind: 'final', fans: R.opening.lights.fans / 4 });
  expect(claimLights(s, R)).toBe(R.opening.lights.fans / 4);
  expect(followers(s, R) - before).toBe(R.opening.lights.fans / 4);
  expect(s.gallery?.[LIGHTS.galleryId]).toBeTruthy();
  s = enterMain(deserialize(serialize(s)));
  expect(claimLights(s, R)).toBe(0);
  expect(lightsView(s, R)).toBeNull();
});

it('안내를 끈 판(지금의 모든 새 판)에도 보이고, 옛 흐름과 2주차 판에는 안 뜸', () => {
  const s = monday();
  expect(s.opening!.skipTips).toBe(true);
  expect(lightsView(s, R)).not.toBeNull();
  s.day = 7;
  expect(syncLights(s, R)).toBe(false);
  expect(lightsView(s, R)).toBeNull();
});

it('밝히기: 월 · 화 · 목만, 해내면 없고, 한 번 닫으면 그날은 다시 안 뜸', () => {
  const s = monday();
  expect(lightsCoach(s)).toMatchObject({ day: 0, target: '.wkd-go[data-state="pick"]' });
  dismissLightsCoach(s);
  expect(lightsCoach(s)).toBeNull();
  to(s, 1, 'night');
  expect(lightsCoach(s)?.target).toContain('.lkx-answer-row');
  answer(s);
  expect(lightsCoach(s)).toBeNull();
  to(s, 2, 'morning');
  expect(lightsCoach(s)).toBeNull();
  to(s, 3, 'morning');
  expect(lightsCoach(s)?.target).toBe('[data-pulse-write]');
});

it('「○요일로」는 첫 주의 안 본 아침에서 한 번 멈추고, 지난 요일에 한 둘이 연습으로는 수요일이 안 켜짐', () => {
  const s = monday();
  to(s, 0, 'night');
  expect(lightsMorning(s)).toBe(true);
  s.day = 1; markDayShown(s); s.day = 0;
  expect(lightsMorning(s)).toBe(false);
  s.day = 4;
  expect(lightsMorning(s)).toBe(false); // 주말로는 그대로
  (s as { duoSync?: object }).duoSync = { 'T01|T20': { n: 1, day: 0 } };
  to(s, 2, 'morning');
  expect(s.lights?.lit ?? []).not.toContain('T20');
});
