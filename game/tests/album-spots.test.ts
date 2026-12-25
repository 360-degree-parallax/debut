// #379 P2 「곡별 첫 소절과 후렴 직전」. 두 자리는 성적 숫자 · 난수를 바꾸지 않고, 없는 구간이 공개됐다고 적히지 않는다.
import { beforeAll, describe, expect, it } from 'vitest';
import { act, newStoryGame } from '../src/game';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { aimOptions, publishedScene, setAim, setTeaserScene, settleLine, teaserOptions, teaserScene, type AimPick } from '../src/core/album-aim';
import { resyncFromRoles, setPartShares } from '../src/core/album-producing';
import { registerRelease } from '../src/core/album-shelf';
import {
  SPOTS_TEXT, defaultSpots, setTrackSpots, shownSpot, spotsWarning, takeSpotsTalk, trackSpots, type Spots,
} from '../src/core/album-spots';
import { modeOn } from '../src/core/calendar';
import { closeMeeting, decideConcept, meetingBudget, openConceptMeeting, pickCenter, pickTitle } from '../src/core/concept';
import { advance, endDay } from '../src/core/day';
import { publishTeasers } from '../src/core/feed';
import { ensureHand, startHandDay } from '../src/core/hand';
import { chooseIncident, incidentDef, openIncidents } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { draft } from '../src/core/studio';
import { blankRole, ensureTeam, PART_AXES, planFor } from '../src/core/team';
import { relinkComeback } from '../src/core/teaser-plan';

const D = 83, C = D + 135;
const JUN = 'T20', TAE = 'T02';

/** 컴백 6주 전 저장. 보컬: 안준희 메인, 진태건 리드, 나머지 서브. */
function baseSave(): string {
  const s = newStoryGame(3);
  act.nameCompany(s, '일신기획');
  act.prologue(s, '매니저', 'f', 'nerve');
  act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  s.firstWeek08 = { personal: [] } as never;
  s.calendar = { comebacks: [C], day0Weekday: 0 };
  s.company.debutDay = D;
  s.checkpoint.done = true;
  s.day = C - 42;
  s.mode = modeOn(s.day, s.calendar, R);
  s.studio = draft(s, R);
  s.company.balance = 3e7;
  const t = ensureTeam(s);
  s.members.forEach((m, i) => {
    t.roles[m.id] = { ...blankRole(), center: i === 0, leader: i === 1 };
    for (const ax of PART_AXES) t.roles[m.id]!.parts[ax] = m.id === JUN ? '메인' : m.id === TAE ? '리드' : '서브';
  });
  t.set = true;
  return serialize(s);
}
let BASE = '';
beforeAll(() => { BASE = baseSave(); });

function planned(aim: AimPick | null = null) {
  const s = deserialize(BASE);
  openConceptMeeting(s, R);
  if (aim) expect(setAim(s, aim, R)).toBe(true);
  pickCenter(s, s.members[0]!.id, null, R);
  decideConcept(s, 'ceo', null, R);
  meetingBudget(s, 'basic', R);
  expect(pickTitle(s, 'mass', R)).toBeNull();
  closeMeeting(s);
  return s;
}
const PAIR: AimPick = { kind: 'pair', who: [JUN, TAE] };
const spots = (s: GameState, t = 't1') => trackSpots(s, C, t)!;
const set = (s: GameState, v: Spots, t = 't1') => setTrackSpots(s, C, t, v);
const item = (s: GameState) => s.teasers![String(C)]!.items.find((x) => x.step === 'teaser')!;
const publish = (s: GameState) => { s.day = item(s).day; publishTeasers(s, R); };
const others = (s: GameState) => s.members.map((m) => m.id).filter((id) => id !== JUN && id !== TAE);

describe('기본값', () => {
  it('보컬 파트 등급 → 몫 → 멤버 순서. 저장하지 않는다', () => {
    const s = planned();
    expect(spots(s)).toEqual({ first: JUN, pre: [TAE] });
    expect(s.producing![String(C)]!.tracks.every((t) => !('spots' in t))).toBe(true);
    const p = s.producing![String(C)]!;
    p.snapshot.ranks.vocal = {};
    const [a, b] = others(s);
    p.tracks[0]!.parts = { [JUN]: 20, [TAE]: 20, [a!]: 30, [b!]: 30 };
    const inOrder = s.members.map((m) => m.id).filter((id) => id === a || id === b);
    expect(spots(s)).toEqual({ first: inOrder[0], pre: [inOrder[1]] });
    p.tracks[0]!.parts[b!] = 31;
    expect(spots(s).first).toBe(b);
  });
  it('회의에서 고른 first · pair는 타이틀곡의 기본값만 바꾼다', () => {
    const x = others(planned())[0]!;
    const first = planned({ kind: 'first', who: [x] });
    expect(spots(first)).toEqual({ first: x, pre: [JUN] });
    expect(spots(first, 'b1')).toEqual({ first: JUN, pre: [TAE] });
    const pair = planned({ kind: 'pair', who: [TAE, JUN] });
    expect(spots(pair)).toEqual({ first: JUN, pre: [TAE, JUN] });
    expect(spots(pair, 'b2')).toEqual({ first: JUN, pre: [TAE] });
  });
});

describe('정하기', () => {
  it('b1만 바꾸면 t1 · b2 · 지난 앨범 · 몫은 그대로', () => {
    const s = planned();
    s.albumShelf = [{ cycle: -1, day: 10, name: '지난', theme: '', visual: '', sound: '', title: null, spots: { t1: { first: TAE, pre: [JUN] } } }];
    const before = structuredClone(s);
    expect(set(s, { first: TAE, pre: [TAE, JUN] }, 'b1')).toBeNull();
    expect(spots(s, 'b1')).toEqual({ first: TAE, pre: [TAE, JUN] });
    expect([spots(s), spots(s, 'b2')]).toEqual([spots(before), spots(before, 'b2')]);
    expect(s.albumShelf).toEqual(before.albumShelf);
    expect(s.producing![String(C)]!.tracks.map((t) => t.parts)).toEqual(before.producing![String(C)]!.tracks.map((t) => t.parts));
    expect(defaultSpots(s, C, 'b1')).toEqual(spots(before, 'b1'));
  });
  it('역순은 다른 값, 같은 사람 두 번 · 없는 멤버 · 없는 곡 · 발매 뒤는 거절', () => {
    const s = planned();
    expect(set(s, { first: JUN, pre: [TAE, JUN] })).toBeNull();
    expect(spots(s).pre).toEqual([TAE, JUN]);
    const saved = serialize(s);
    expect(set(s, { first: JUN, pre: [TAE, TAE] })).toBe('same');
    expect(set(s, { first: 'T99', pre: [TAE] })).toBe('members');
    expect(set(s, { first: JUN, pre: [] })).toBe('members');
    expect(set(s, { first: JUN, pre: [TAE] }, 'b9')).toBe('track');
    expect(setTrackSpots(s, C + 1, 't1', spots(s))).toBe('none');
    expect(serialize(s)).toBe(saved);
    s.day = C;
    expect(set(s, { first: TAE, pre: [JUN] })).toBe('locked');
  });
  it('회의 목표와 다르면 알려 주되 막지 않는다. 목표는 남는다', () => {
    const s = planned(PAIR);
    expect(spotsWarning(s, C, 't1', spots(s))).toBe('');
    expect(spotsWarning(s, C, 't1', { first: JUN, pre: [TAE, JUN] })).toBe('안준희에서 진태건으로 이어지는 부분은 남지 않아요.');
    expect(spotsWarning(s, C, 'b1', { first: JUN, pre: [TAE] })).toBe('');
    expect(set(s, { first: JUN, pre: [JUN] })).toBeNull();
    expect(planFor(s, C)!.aim).toMatchObject({ kind: 'pair' });
    const f = planned({ kind: 'first', who: [TAE] });
    expect(spotsWarning(f, C, 't1', { first: JUN, pre: [TAE] })).toBe('진태건의 첫 소절은 남지 않아요.');
  });
});

describe('영상 티저 · 결산 · 기록은 실제로 정한 것만 말한다', () => {
  it('둘을 골랐다가 혼자로 정하면 둘 장면은 담지 않는다', () => {
    for (const explicit of [false, true]) {
      const s = planned(PAIR);
      if (explicit) expect(setTeaserScene(s, C, { kind: 'pair' })).toBe(true);
      expect(set(s, { first: JUN, pre: [JUN] })).toBeNull();
      expect(teaserScene(s, C)).toBeNull();
      expect(teaserOptions(s, C).map((o) => o.kind)).toEqual(['first', 'four']);
      publish(s);
      expect(publishedScene(s, C)).toBeNull();
      expect(s.feed!.posts.filter((p) => p.text.includes('영상 티저')).map((p) => p.text).join()).not.toContain('진태건');
      expect(settleLine(s, C, 1)).toBe('안준희에서 진태건으로 이어지는 부분은 이번 영상 티저에 담지 않았어요.');
    }
  });
  it.each([false, true])('다른 두 사람으로 정하면 그 두 사람이 나간다(티저를 직접 골랐나 %s)', (explicit) => {
    const s = planned(PAIR);
    const [a, b] = others(s) as [string, string];
    const nm = (id: string) => s.members.find((m) => m.id === id)!.name;
    if (explicit) setTeaserScene(s, C, { kind: 'pair' });
    expect(set(s, { first: JUN, pre: [a, b] })).toBeNull();
    publish(s);
    expect(publishedScene(s, C)).toMatchObject({ kind: 'pair', who: [a, b] });
    expect(settleLine(s, C, 1)).toContain('영상 티저에는 ' + nm(a) + '에서 ' + nm(b));
    registerRelease(s, 7, C, R);
    expect(s.albumShelf!.at(-1)!.spots!.t1).toEqual({ first: JUN, pre: [a, b] });
  });
  it('티저의 first · pair는 타이틀에 정한 두 자리에서 가져오고, 사람을 지정하면 타이틀도 그 사람이 된다', () => {
    const s = planned();
    set(s, { first: TAE, pre: [TAE, JUN] });
    expect(teaserOptions(s, C).map((o) => [o.kind, o.who.length])).toEqual([['first', 0], ['pair', 0], ['four', 0]]);
    expect(setTeaserScene(s, C, { kind: 'first' })).toBe(true);
    expect(teaserScene(s, C)!.who).toEqual([TAE]);
    expect(setTeaserScene(s, C, { kind: 'pair' })).toBe(true);
    expect(teaserScene(s, C)!.who).toEqual([TAE, JUN]);
    expect(setTeaserScene(s, C, { kind: 'first', who: [JUN] })).toBe(true);
    expect(spots(s)).toEqual({ first: JUN, pre: [TAE, JUN] });
  });
  it('나간 자리는 못 바꾸고, 몫을 고쳐도 나간 그대로', () => {
    const s = planned();
    setTeaserScene(s, C, { kind: 'first' });
    publish(s);
    expect(shownSpot(s, C, 't1')).toBe('first');
    expect(shownSpot(s, C, 'b1')).toBeNull();
    expect(set(s, { first: TAE, pre: [TAE] })).toBe('shown');
    expect(set(s, { first: JUN, pre: [TAE, JUN] })).toBeNull();
    const [a] = others(s);
    s.producing![String(C)]!.snapshot.ranks.vocal = { [a!]: '메인' };
    delete s.producing![String(C)]!.tracks[0]!.spots;
    expect(spots(s).first).toBe(JUN);
    expect(setPartShares(s, C, spotsShares(s), R, 't1')).toBeNull();
    expect(spots(s).first).toBe(JUN);
  });
  it('직전 첫 소절: 공개 장면 → 직전 앨범 타이틀 → 데뷔곡', () => {
    const s = deserialize(BASE);
    openConceptMeeting(s, R);
    const free = () => aimOptions(s, R).find((o) => o.kind === 'first')!.who;
    s.song = { record: { firstVerse: 'T01' } } as never;
    expect(free()).not.toContain('T01');
    const album = { cycle: 1, day: 10, name: 'a', theme: '', visual: '', sound: '', title: null, spots: { t1: { first: TAE, pre: [JUN] } } };
    s.albumShelf = [album];
    expect(free()).not.toContain(TAE);
    expect(free()).toContain('T01');
    s.albumShelf = [{ ...album, shown: { kind: 'first', who: [JUN], names: ['안준희'] } }];
    expect(free()).not.toContain(JUN);
    expect(free()).toContain(TAE);
  });
});
/** 지금 몫에서 둘을 5씩 옮긴 것 */
function spotsShares(s: GameState) {
  const parts = { ...s.producing![String(C)]!.tracks[0]!.parts };
  const [a] = others(s);
  parts[a!]! += 1; parts[JUN]! -= 1;
  return parts;
}

describe('짧은 대화는 그 조합에서 한 번만', () => {
  it('안준희 → 진태건, 안준희 혼자, 그 밖', () => {
    const s = planned();
    set(s, { first: TAE, pre: [JUN] });
    expect(takeSpotsTalk(s, C)).toEqual([]);
    set(s, { first: JUN, pre: [TAE, JUN] });
    expect(takeSpotsTalk(s, C)).toEqual([]);
    const solo = deserialize(serialize(s));
    set(s, { first: JUN, pre: [JUN, TAE] });
    const talk = takeSpotsTalk(s, C);
    expect(talk.map((l) => l.who)).toEqual(['', '안준희', '매니저', '안준희', '진태건', '매니저', '진태건']);
    expect(takeSpotsTalk(deserialize(serialize(s)), C)).toEqual([]);
    set(solo, { first: JUN, pre: [JUN] });
    expect(takeSpotsTalk(solo, C)).toEqual([{ who: '안준희', say: SPOTS_TEXT.solo[0]!.say }]);
  });
});

describe('회차 · 멤버 · 저장', () => {
  it('컴백 날이 옮겨지면 따라가고, 저장하고 다시 열어도 같다', () => {
    const s = planned();
    set(s, { first: TAE, pre: [TAE, JUN] }, 'b2');
    expect(deserialize(serialize(s)).producing).toEqual(s.producing);
    expect(relinkComeback(s, C, C + 7, R)).toBeNull();
    expect(trackSpots(s, C + 7, 'b2')).toEqual({ first: TAE, pre: [TAE, JUN] });
    expect(trackSpots(s, C, 'b2')).toBeNull();
  });
  it('역할 동기화는 손으로 정한 자리를 남기고, 떠난 사람만 기본값으로', () => {
    const s = planned();
    const [a, b] = others(s) as [string, string];
    set(s, { first: a, pre: [a, b] });
    expect(resyncFromRoles(s, C, R)).toBeNull();
    expect(spots(s)).toEqual({ first: a, pre: [a, b] });
    s.members = s.members.filter((m) => m.id !== a);
    expect(spots(s)).toEqual({ first: JUN, pre: [b] });
  });
  it('티저에 담기로 한 사람이 떠나면 담지 않는다', () => {
    const s = planned();
    const [a] = others(s) as [string];
    set(s, { first: a, pre: [TAE] });
    setTeaserScene(s, C, { kind: 'first' });
    s.members = s.members.filter((m) => m.id !== a);
    expect(teaserScene(s, C)).toBeNull();
    publish(s);
    expect(publishedScene(s, C)).toBeNull();
  });
  it('두 자리 없이 티저 사람만 고른 옛 저장은 그 사람이 그대로 나간다', () => {
    const s = planned();
    const [a] = others(s) as [string];
    item(s).scene = { kind: 'first', who: [a], names: ['x'] };
    expect(spots(s).first).toBe(a);
    publish(s);
    expect(publishedScene(s, C)!.who).toEqual([a]);
  });
  it('곡 기록이 없는 옛 저장은 예전과 같다', () => {
    const s = planned(PAIR);
    delete s.producing;
    expect(trackSpots(s, C, 't1')).toBeNull();
    expect(teaserScene(s, C)).toMatchObject({ kind: 'pair', who: [JUN, TAE] });
    expect(teaserOptions(s, C)[0]!.who).toHaveLength(4);
    publish(s);
    registerRelease(s, 1, C, R);
    expect(s.albumShelf![0]!.spots).toBeUndefined();
  });
});

describe('결산까지: 두 자리만 다른 두 판', () => {
  function answer(s: GameState) {
    for (const i of openIncidents(s)) chooseIncident(s, i.uid, incidentDef(i.id)!.options[0]!.id, new Rng(5), R);
  }
  function playTo(s: GameState, day: number) {
    for (let n = 0; s.day < day && n < 120; n++) {
      ensureHand(s, R);
      startHandDay(s, R);
      for (let g = 0; g < 60 && s.phase === 'running'; g++) { advance(s, 60, R); answer(s); }
      s.phase = 'night';
      answer(s);
      endDay(s, R, F);
    }
    expect(s.day).toBe(day);
  }
  it('숫자 · 난수 · 멤버 상태는 같고 기록과 글만 다르다', () => {
    const a = planned(PAIR), b = planned(PAIR);
    expect(set(b, { first: TAE, pre: [TAE] })).toBeNull();
    expect(set(b, { first: TAE, pre: [JUN, TAE] }, 'b1')).toBeNull();
    playTo(a, C + 30);
    playTo(b, C + 30);
    const rec = (s: GameState) => s.activity!.records.find((r) => r.comeback === C)!;
    const { aimLine: lineA, ...na } = rec(a), { aimLine: lineB, ...nb } = rec(b);
    expect(nb).toEqual(na);
    expect(lineA).toContain('영상 티저로 나갔어요');
    expect(lineB).toContain('담지 않았어요');
    expect([b.rng, b.company.balance, b.company.trust]).toEqual([a.rng, a.company.balance, a.company.trust]);
    expect(b.members).toEqual(a.members);
    const strip = (s: GameState) => {
      const text = JSON.stringify(JSON.parse(serialize(s), (k, v) => (['spots', 'scene', 'shown', 'aimLine'].includes(k) ? undefined : v)));
      return JSON.parse(text.split(' · 안준희에서 진태건으로 이어지는 부분').join(''));
    };
    expect(strip(b)).toEqual(strip(a));
    const entry = (s: GameState) => s.albumShelf!.find((e) => e.day === C)!;
    expect(entry(a).spots!.t1).toEqual({ first: JUN, pre: [JUN, TAE] });
    expect(entry(b).spots).toMatchObject({ t1: { first: TAE, pre: [TAE] }, b1: { first: TAE, pre: [JUN, TAE] }, b2: entry(a).spots!.b2 });
  }, 120000);
});
