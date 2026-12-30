// 음악방송 날(DEC-204): 판정 한 번 저장 · 네 명 엔딩 · 합동 준비 · 대기실 · 이번 주 순위 · 1위 보상 · 숨김 값.
import { note } from '../src/core/story-mark';
import { describe, expect, it } from 'vitest';
import { act, F, newStoryGame, R } from '../src/game';
import { ensureHand } from '../src/core/hand';
import { activityNight, ensureActivity, fansOf, markSeen, pendingActivity, resolveOrder, type ActivityState } from '../src/core/activity';
import { endDay } from '../src/core/day';
import { Rng } from '../src/core/rng';
import { serialize, deserialize } from '../src/core/save';
import {
  STAGE_TEXT, afterCut, afterStage, answerLocker, chooseEnding, closeShow, duoReady, endingCards, finishShowDay, pendingShow,
  recommended, roundParts, sit, toStage, weekBoard,
} from '../src/core/stage-day';
import type { GameState } from '../src/core/model';
import { applyEvent } from '../src/core/events';

const HIDDEN = /대중 인지|코어팬|포텐|기질|화법|라포|가드|크랙|콤비|배틀|로열|케미|성향|실리|명분|완성도/;
const S = R.activity.stageDay;

function live(seed = 3) {
  const s = newStoryGame(seed);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '한결', 'f', 'nerve');
  act.t4.done(s, true);
  act.t4.nameGroup(s, '테스트');
  act.t4.done(s, false);
  s.day = 7; s.hand = null; s.minute = R.dayStartMinute; s.phase = 'morning'; ensureHand(s, R);
  s.company.debutDay = 6;
  const a = ensureActivity(s, R)!;
  s.calendar = { ...(s.calendar ?? F.calendar), comebacks: [7] };
  a.phase = 'live'; a.cycle = 1; a.comeback = 7; a.started = 7;
  return s;
}
type Task = 'act_live' | 'act_prerec' | 'act_showcase';
/** 그날 무대 하나를 실제 판정 코드로 돌린다. */
function stage(s: GameState, day: number, task: Task = 'act_live', seed = 4, show = 'music_lounge') {
  s.day = day;
  const a = s.activity!;
  a.sched[day] = { pm: { task, show: task === 'act_showcase' ? undefined : show, label: '음방', time: '18:00', approach: 'quick', members: [] } };
  const rng = new Rng(seed);
  resolveOrder(s, { uid: 'live' + day, task, members: [], approach: 'quick' }, 900, rng, R);
  return { rng, t: pendingShow(s)! };
}
const mot = (s: GameState, id: string) => s.members.find((m) => m.id === id)!.state.motivation;
const flat = (s: GameState) => { for (const m of s.members) { m.state.motivation = 50; m.state.stamina = 80; } };
const sum = (o: Record<string, number>) => Object.values(o).reduce((x, y) => x + y, 0);

describe('무대 판정은 한 번', () => {
  it('판정은 지금 식 그대로 한 번 저장하고 화면 조작 · 새로고침 · 연타로 다시 굴리거나 다시 적용하지 않음', () => {
    const s = live();
    const { t } = stage(s, 11);
    expect(t.step).not.toBe('done');
    expect(pendingActivity(s)?.kind).toBe('show');
    expect(s.activity!.stages).toHaveLength(1);
    const back = deserialize(serialize(s));
    expect(back.activity!.today).toEqual(s.activity!.today);
    expect(back.activity!.stages).toEqual(s.activity!.stages);
    if (back.activity!.today!.step === 'seat') sit(back, null);
    afterStage(back, R); afterStage(back, R);
    flat(back);
    expect(chooseEnding(back, R, 'T01')).toBe(true);
    const once = serialize(back);
    expect(chooseEnding(back, R, 'T01')).toBe(false);
    expect(chooseEnding(back, R, 'T02')).toBe(false);
    expect(serialize(back)).toBe(once);
    expect(back.activity!.stages).toHaveLength(1);
    expect(back.activity!.shows).toBe(1);
  });
  for (const id of ['T01', 'T02', 'T03', 'T20']) it(`${id}을(를) 엔딩에 잡으면 그 멤버에게 적용, 대중 인지 합은 그대로`, () => {
    const s = live();
    stage(s, 11);
    flat(s);
    const before = sum(s.activity!.pub);
    sit(s, null); afterStage(s, R);
    expect(chooseEnding(s, R, id)).toBe(true);
    expect(mot(s, id)).toBe(50 + S.firstPickMotivation);
    for (const m of s.members) if (m.id !== id) expect(mot(s, m.id)).toBe(50);
    expect(sum(s.activity!.pub)).toBeCloseTo(before, 6);
    expect(s.activity!.endings).toEqual([{ day: 11, cycle: 1, show: 'music_lounge', id }]);
  });
  it('같은 활동에서 다시 잡으면 처음 보너스만 빠지고 벌은 없음', () => {
    const s = live();
    stage(s, 11); flat(s); sit(s, null); afterStage(s, R); chooseEnding(s, R, 'T03');
    stage(s, 12); flat(s); afterStage(s, R); chooseEnding(s, R, 'T03');
    expect(mot(s, 'T03')).toBe(50 + S.pickMotivation);
  });
  it('실패한 무대도 고를 수 있고 무대 결과 값은 그대로', () => {
    const s = live();
    let seed = 1;
    for (; seed < 200; seed++) { const probe = live(); if (['fail', 'botch'].includes(stage(probe, 11, 'act_live', seed).t.grade)) break; }
    const { t } = stage(s, 11, 'act_live', seed);
    expect(['fail', 'botch']).toContain(t.grade);
    const row = { ...s.activity!.stages[0]! }, pop = s.group.popularity;
    sit(s, null); afterStage(s, R);
    expect(chooseEnding(s, R, 'T01')).toBe(true);
    expect(s.activity!.stages[0]).toEqual(row);
    expect(s.group.popularity).toBe(pop);
  });
  it('사녹 · 생방은 엔딩을 고르고 쇼케이스는 고르지 않음', () => {
    for (const task of ['act_live', 'act_prerec'] as const) {
      const s = live();
      const { t } = stage(s, 11, task);
      expect(t.kind).toBe(task === 'act_live' ? 'live' : 'prerec');
      sit(s, null); afterStage(s, R);
      expect(t.step).toBe('pick');
    }
    const s = live();
    const { t } = stage(s, 7, 'act_showcase');
    expect(t.kind).toBe('showcase');
    afterStage(s, R);
    expect(t.step).toBe('cut');
    expect(chooseEnding(s, R, 'T01')).toBe(false);
    afterCut(s, R);
    expect(pendingShow(s)).toBeNull();
  });
  it('대기실 자리 순서는 그림 속 왼쪽부터 태건 · 승재 · 도하 · 준희', () => {
    expect(STAGE_TEXT.seats.map((x) => x[0])).toEqual(['T02', 'T01', 'T03', 'T20']);
    const at = STAGE_TEXT.seats.map((x) => Number(x[1]));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
  it('앞선 이유가 없으면 그 멤버가 이번 달 가장 많이 는 실력, 그것도 없을 때만 예비 문장', () => {
    const s = live();
    stage(s, 11); sit(s, null); afterStage(s, R);
    for (const m of s.members) { m.state.stamina = 10; s.activity!.core[m.id] = 0; }
    (s.activity!.endings ??= []).push(...s.members.map((m) => ({ day: 9, cycle: 1, show: 'music_cube', id: m.id })));
    const plain = endingCards(s, R).filter((c) => STAGE_TEXT.reasons.plain.includes(c.reason));
    expect(plain.length).toBeGreaterThan(0);
    const grown = endingCards(s, R, () => '보컬').filter((c) => c.reason === '이번 달 보컬이\n제일 많이 늘었어요');
    expect(grown.map((c) => c.id)).toEqual(plain.map((c) => c.id));
    expect(endingCards(s, R, () => null).filter((c) => STAGE_TEXT.reasons.plain.includes(c.reason))).toHaveLength(plain.length);
  });
  it('무대로 인기가 바뀌면 컷이 비교할 「전」 값이 남음', () => {
    const s = live();
    const before = s.group.popularity;
    s.day = 11;
    s.activity!.sched[11] = { pm: { task: 'act_live', show: 'music_lounge', label: '음방', time: '18:00', approach: 'quick', members: [] } };
    const res = resolveOrder(s, { uid: 'pop', task: 'act_live', members: [], approach: 'quick' }, 900, new Rng(4), R, 'great');
    applyEvent(s, res.event, R);
    expect(pendingShow(s)!.popularity).toBe(before);
  });
  it('카드 이유는 네 명이 서로 다르고 오르는 값 · 숨김 값이 없음', () => {
    const s = live();
    stage(s, 11); sit(s, null); afterStage(s, R);
    const cards = endingCards(s, R);
    expect(cards.map((c) => c.id)).toEqual(s.members.map((m) => m.id));
    expect(new Set(cards.map((c) => c.reason)).size).toBe(4);
    expect(JSON.stringify(cards)).not.toMatch(HIDDEN);
    expect(cards.map((c) => c.reason + c.name).join('')).not.toMatch(/\d/);
  });
  it('결과만 보기 · 화면을 안 보고 날을 넘겨도 추천 엔딩이 한 번 적용됨', () => {
    const s = live();
    stage(s, 11); sit(s, null);
    const id = recommended(s, R)!;
    afterStage(s, R, true);
    expect(s.activity!.today!.pick).toMatchObject({ id, auto: true });
    const n = live();
    stage(n, 11);
    endDay(n, R, F);
    expect(n.activity!.endings).toHaveLength(1);
    expect(n.activity!.today!.step).toBe('done');
    finishShowDay(n, R);
    expect(n.activity!.endings).toHaveLength(1);
  });
  for (const gone of ['T02', 'T20']) it(`${gone}이(가) 없는 팀도 무대 · 엔딩이 돌아감`, () => {
    const s = live();
    s.members = s.members.filter((m) => m.id !== gone);
    stage(s, 11); sit(s, null); afterStage(s, R);
    expect(endingCards(s, R).map((c) => c.id)).toEqual(s.members.map((m) => m.id));
    expect(chooseEnding(s, R, recommended(s, R)!)).toBe(true);
  });
});

/** 합동 리허설에 성공해 둔 상태(DEC-182). */
function prepared(low: boolean, seed = 4) {
  const s = live();
  s.endingRecords = [{ kind: 'duo', day: 11, show: 'music_lounge', cycle: 1, prepared: 8, ok: true }];
  s.members.find((m) => m.id === 'T20')!.state.stamina = low ? R.studio.lowStamina - 1 : 90;
  for (const m of s.members) if (m.id !== 'T20') m.state.stamina = 90;
  let k = seed;
  for (; k < 200; k++) {
    const probe = structuredClone(s);
    if (['success', 'great'].includes(stage(probe, 11, 'act_live', k).t.grade)) break;
  }
  const out = stage(s, 11, 'act_live', k);
  return { s, t: out.t };
}
describe('합동 준비 · 대기실(DEC-182)', () => {
  it('준비가 있으면 두 사람 카드가 한 장 더, 고르면 두 사람 컷 기록', () => {
    const { s, t } = prepared(false);
    expect(t.locker).toBeUndefined();
    afterStage(s, R);
    const cards = endingCards(s, R);
    expect(cards).toHaveLength(5);
    expect(cards[4]).toMatchObject({ id: 'duo', members: ['T20', 'T02'] });
    expect(recommended(s, R)).toBe('duo');
    chooseEnding(s, R, 'duo');
    expect(s.endingRecords![0]!.aired).toBe('duo');
  });
  it('준비가 없으면 네 장', () => {
    const s = live();
    stage(s, 11); sit(s, null); afterStage(s, R);
    expect(endingCards(s, R)).toHaveLength(4);
  });
  it('당일 체력이 낮으면 대기실에서 한 번 묻고, 혼자 마치기면 이번 방송의 두 사람 카드만 빠짐', () => {
    const { s, t } = prepared(true);
    expect(t.locker).toEqual({ reason: 'duo', members: ['T20', 'T02'] });
    expect(t.step).toBe('seat');
    sit(s, 'T01');
    expect(t.step).toBe('seat');
    sit(s, 'T20');
    answerLocker(s, 'solo');
    const back = deserialize(serialize(s));
    expect(pendingShow(back)!.locker!.answer).toBe('solo');
    toStage(back); afterStage(back, R);
    expect(duoReady(back, pendingShow(back)!)).toBe(false);
    expect(endingCards(back, R)).toHaveLength(4);
    expect(back.endingRecords![0]).toMatchObject({ ok: true, kind: 'duo' });
    expect(chooseEnding(back, R, 'T20')).toBe(true);
    expect(back.endingRecords![0]!.aired).toBe('single');
  });
  it('둘이면 그대로, 아무도 안 고르고 무대로 가도 불이익 없음', () => {
    const a = prepared(true);
    sit(a.s, 'T02'); answerLocker(a.s, 'duo'); toStage(a.s); afterStage(a.s, R);
    expect(endingCards(a.s, R)).toHaveLength(5);
    const b = prepared(true);
    expect(a.s.story?.seen['STAGE/seat#duo=both']).toBe(a.s.day);
    const expected = structuredClone(b.s);
    note(expected, R, 'STAGE/seat', 'none', 'seat'); note(expected, R, 'STAGE/seat');
    const before = serialize({ ...expected, activity: { ...expected.activity!, today: undefined } as ActivityState });
    sit(b.s, null); sit(b.s, null);
    expect(b.s.story?.seen['STAGE/seat#seat=none']).toBe(b.s.day);
    expect(serialize({ ...b.s, activity: { ...b.s.activity!, today: undefined } as ActivityState })).toBe(before);
    afterStage(b.s, R);
    expect(endingCards(b.s, R)).toHaveLength(5);
  });
  it('글이 없는 상황(첫 방송 · 낮은 체력 · 관계 변화)은 대기실을 열지 않음', () => {
    expect(Object.values(STAGE_TEXT.locker.first).every((x) => x === null)).toBe(true);
    const s = live();
    for (const m of s.members) m.state.stamina = 5;
    expect(stage(s, 11).t.locker).toBeUndefined();
  });
});

describe('이번 주 순위 카드 · 순위 발표', () => {
  it('엔딩 컷 뒤에는 한 주 두 번까지만 저절로', () => {
    const s = live();
    const seen: string[] = [];
    for (const day of [8, 9, 10]) {
      stage(s, day, 'act_live', day); sit(s, null); afterStage(s, R, true); afterCut(s, R);
      seen.push(s.activity!.today!.step);
      closeShow(s);
    }
    expect(seen).toEqual(['board', 'board', 'done']);
  });
  it('카드: 지난 무대의 점수 · 엔딩, 남은 무대, 1위 · 우리 · 가까운 팀 셋, 우리 팀만 네 항목', () => {
    const s = live();
    s.activity!.sched[12] = { pm: { task: 'act_live', show: 'sunday_live', label: '음방', time: '18:00', approach: 'quick', members: [] } };
    stage(s, 11); sit(s, null); afterStage(s, R, true);
    const b = weekBoard(s, R)!;
    expect(b.week).toBe(1);
    expect(b.shows.map((x) => x.done)).toEqual([true, false]);
    expect(b.shows[0]!.pick).not.toBeNull();
    expect(b.teams).toHaveLength(3);
    for (const t of b.teams) expect(!!t.parts).toBe(t.us);
    const us = b.teams.find((t) => t.us)!;
    expect(us.parts!.reduce((x, y) => x + y, 0)).toBe(us.score);
    expect(JSON.stringify(b)).not.toMatch(HIDDEN);
  });
  it('카드의 방송 점수 합 = 우리 막대의 「방송」(같은 셈)', () => {
    for (const grade of [4, 5, 7, 9]) {
      const s = live(grade);
      for (const day of [8, 9, 11]) { stage(s, day, 'act_live', grade + day); sit(s, null); afterStage(s, R, true); afterCut(s, R); closeShow(s); }
      const b = weekBoard(s, R)!;
      expect(b.shows.filter((x) => x.done)).toHaveLength(3);
      expect(b.shows.reduce((x, y) => x + y.score, 0)).toBe(b.teams.find((t) => t.us)!.parts![2]);
    }
  });
  it('정수 항목의 합은 총점', () => {
    for (const parts of [[0.4, 0.4, 0.4, 0.4], [10.6, 3.2, 1.2, 0], [1000.5, 1.5, 2.5, 3.5]])
      expect(roundParts(parts).reduce((x, y) => x + y, 0)).toBe(Math.round(parts.reduce((x, y) => x + y, 0)));
  });

  /** 그 주 마지막 밤(off 6)에 순위를 낸다. 점수는 우리 값으로 조절. */
  function rankAt(strength: number, week = 0, s = live()) {
    const a = s.activity!;
    for (const m of s.members) { a.pub[m.id] = strength; a.core[m.id] = strength; }
    a.album = strength;
    s.day = a.comeback! + week * 7 + 6;
    activityNight(s, R, F);
    return { s, r: a.ranks.at(-1)! };
  }
  it('1위 · 하위 · 중간 순위와 저장한 항목', () => {
    const top = rankAt(100).r, bottom = rankAt(0).r;
    expect(top.rank).toBe(1);
    expect(top.win).toBe(true);
    expect(bottom.rank).toBeGreaterThan(3);
    expect(bottom.win).toBe(false);
    let second: ReturnType<typeof rankAt>['r'] | null = null;
    for (let v = 1; v < 100 && !second; v++) { const r = rankAt(v).r; if (r.rank === 2) second = r; }
    expect(second!.rank).toBe(2);
    for (const r of [top, bottom, second!]) {
      expect(r.parts!.reduce((x, y) => x + y, 0)).toBe(r.total);
      expect(r.podium).toHaveLength(3);
      expect(JSON.stringify(r)).not.toMatch(HIDDEN);
    }
  });
  it('쉬운 후보 방송은 4위에서도 후보', () => {
    let found = false;
    for (let v = 1; v < 100 && !found; v++) {
      const s = live(1); // PR #411 시작 값: 시드 3은 점수가 5위에서 3위로 건너뛰어 4위가 없음
      s.activity!.stages = [{ day: 9, pts: 1, grade: 'success', show: 'chart_now' }];
      const r = rankAt(v, 0, s).r;
      if (r.rank === R.activity.ranking.easyNomineeRank) { expect(r.easy && r.nominee).toBe(true); found = true; }
    }
    expect(found).toBe(true);
  });
  it('첫 1위 보상은 크게, 두 번째는 작게(가안)', () => {
    const s = live();
    flat(s);
    const pop = s.group.popularity;
    rankAt(100, 0, s);
    expect(s.activity!.ranks.at(-1)!.first).toBe(true);
    expect(mot(s, 'T01')).toBe(50 + S.win.firstMotivation);
    expect(s.group.popularity).toBe(pop + S.win.firstPopularity);
    flat(s);
    rankAt(100, 1, s);
    expect(s.activity!.ranks.at(-1)!.first).toBe(false);
    expect(mot(s, 'T01')).toBe(50 + S.win.motivation);
    expect(s.group.popularity).toBe(pop + S.win.firstPopularity + S.win.popularity);
    expect(fansOf(s.activity!, s, R).core).toBeGreaterThan(0);
  });
  it('활동 마지막 주: 순위 다음에 결산으로 이어지고 무대 화면은 남지 않음', () => {
    const s = live();
    const last = 7 + 27;
    stage(s, last); // off 27 = 활동 마지막 날
    endDay(s, R, F);
    expect(s.activity!.records.length).toBeGreaterThan(0);
    expect(pendingShow(s)).toBeNull();
    const kinds: string[] = [];
    for (let p = pendingActivity(s); p && kinds.length < 4; p = pendingActivity(s)) { kinds.push(p.kind); if (p.kind !== 'show') markSeen(s, p.kind); }
    expect(kinds).toEqual(['rank', 'settle']);
  });
});
