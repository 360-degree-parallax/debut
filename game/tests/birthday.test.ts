// 생일 「열두 시 정각」(DEC-232): 전날 밤 자정 톡 → 14:00 → 저녁. 수치 합 = 예전 「챙긴다」와 같음.
import { describe, expect, it } from 'vitest';
import BDAY from '../data/birthday.json';
import { birthdayMorning, dateOf } from '../src/core/bonds';
import {
  BIRTHDAY_CAST, bigDay, birthdayDue, cakeCost, finishBirthday, noonDue, openBirthday, partyOf, photoIdOf, pickNoon, sendBirthday,
  sleepBirthday, timingOf,
} from '../src/core/birthday';
import { RULES as R } from '../src/core/config';
import { chooseIncident, forceIncident } from '../src/core/incidents';
import type { GameState } from '../src/core/model';
import { Rng } from '../src/core/rng';
import { deserialize, serialize } from '../src/core/save';
import { act, newTestGame } from '../src/game';
import { GALLERY } from '../src/ui/gallery-defs';

const TEAM = ['T01', 'T02', 'T03', 'T20'];
const MD: Record<string, [number, number]> = { T01: [3, 14], T02: [11, 2], T03: [6, 21], T20: [2, 14] };
function dayOf(id: string, year = 0): number {
  const [m, d] = MD[id]!;
  for (let i = 0; i < R.profile.calendar.yearDays; i++) {
    const x = dateOf(i, R);
    if (x.month === m && x.date === d) return i + year * R.profile.calendar.yearDays;
  }
  throw new Error('그 날짜 없음');
}
/** 생일 전날 밤. */
function eve(id: string, o: { year?: number; ids?: string[]; seed?: number; balance?: number } = {}): GameState {
  const s = newTestGame(o.seed ?? 7, o.ids ?? TEAM);
  s.day = dayOf(id, o.year ?? 0) - 1;
  s.phase = 'night';
  s.minute = 1300;
  s.company.balance = o.balance ?? 900000;
  return s;
}
const morning = (s: GameState) => { s.day += 1; s.phase = 'morning'; return birthdayMorning(s, R); };
const snap = (s: GameState, id: string) => ({
  chemi: s.rel.mgr[id]!.chemi, rapport: s.rel.mgr[id]!.rapport, balance: s.company.balance,
  mind: s.members.map((m) => [m.id, m.state.mental, m.state.motivation]),
  mems: s.memories.filter((m) => m.tag === '생일_챙김').map((m) => [m.owner, m.importance]),
});
/** 자정 톡 → (14:00) → 저녁 끝까지. */
function full(s: GameState, deltaMs = 0) {
  expect(openBirthday(s, R, 'eve')).toBe(true);
  const x = timingOf(deltaMs, R);
  expect(sendBirthday(s, R, x.t, x.sec)).toBe(true);
  morning(s);
  s.phase = 'night';
  if (openBirthday(s, R, 'noon')) pickNoon(s, 0);
  expect(openBirthday(s, R, 'evening')).toBe(true);
  expect(finishBirthday(s, R)).toBe(true);
}
/** 예전 방식: 생일 아침 단톡에서 「챙긴다」. */
function old(id: string, balance = 900000, rapport?: number): GameState {
  const s = eve(id, { balance });
  if (rapport !== undefined) s.rel.mgr[id]!.rapport = rapport;
  s.day += 1;
  const inc = forceIncident(s, 'birthday', [id])!;
  chooseIncident(s, inc.uid, 'party', new Rng(1), R);
  return s;
}

describe('갈래', () => {
  it('누른 때와 00:00의 차이', () => {
    expect(timingOf(-2400, R)).toEqual({ t: 'early', sec: 2.4 });
    expect(timingOf(120, R)).toEqual({ t: 'exact', sec: 0.1 });
    expect(timingOf(3000, R)).toEqual({ t: 'late', sec: 3 });
  });
  it('세 갈래 모두 수치는 같음', () => {
    const runs = [-3000, 0, 3000].map((d) => { const s = eve('T01'); full(s, d); return snap(s, 'T01'); });
    expect(runs[1]).toEqual(runs[0]);
    expect(runs[2]).toEqual(runs[0]);
  });
});

describe('수치 합 = 예전 챙긴다', () => {
  for (const id of BIRTHDAY_CAST) for (const rapport of [undefined, 85]) {
    it(`${id} 신뢰도 ${rapport ?? '처음'}`, () => {
      const s = eve(id);
      if (rapport !== undefined) s.rel.mgr[id]!.rapport = rapport;
      full(s);
      const want = snap(old(id, 900000, rapport), id), got = snap(s, id);
      expect(got.rapport).toBeCloseTo(want.rapport, 6);
      expect(got.chemi).toBeCloseTo(want.chemi, 6);
      expect(got.balance).toBe(want.balance);
      expect(JSON.parse(JSON.stringify(got.mind))).toEqual(JSON.parse(JSON.stringify(want.mind)));
      expect(got.mems).toEqual(want.mems);
    });
  }
  it('잔고가 모자라면 돈만 안 씀', () => {
    const s = eve('T01', { balance: cakeCost() - 1 });
    full(s);
    expect(s.company.balance).toBe(cakeCost() - 1);
    expect(s.rel.mgr.T01!.chemi).toBeCloseTo(old('T01').rel.mgr.T01!.chemi, 6);
  });
});

describe('흐름', () => {
  it('네 멤버 · 데뷔 전후: 전날 밤 → 당일 14:00 → 저녁, 사진첩에 남음', () => {
    for (const id of BIRTHDAY_CAST) for (const debut of [false, true]) {
      const s = eve(id);
      s.company.debutDay = debut ? 1 : null as unknown as number;
      expect(birthdayDue(s, R)).toBe('eve');
      openBirthday(s, R, 'eve');
      sendBirthday(s, R, 'exact', 0);
      const lines = morning(s);
      expect(lines.join()).toContain('자정에 축하 톡');
      expect(s.incidents.filter((i) => i.id === 'birthday')).toHaveLength(0);
      s.phase = 'night';
      expect(birthdayDue(s, R)).toBe('noon');
      openBirthday(s, R, 'noon');
      expect(pickNoon(s, 1)).toBe(true);
      expect(pickNoon(s, 0)).toBe(false);
      expect(birthdayDue(s, R)).toBe('evening');
      openBirthday(s, R, 'evening');
      finishBirthday(s, R);
      expect(birthdayDue(s, R)).toBeNull();
      const got = Object.keys(s.gallery!).filter((x) => x.startsWith('bday:'));
      expect(got).toEqual([photoIdOf(id, 0, 'eve'), photoIdOf(id, 0, 'noon'), photoIdOf(id, 0, 'evening')]);
      for (const g of got) expect(GALLERY.some((d) => d.id === g)).toBe(true);
    }
  });
  it('먼저 잘게: 다음 날 예전 단톡 사건이 그대로', () => {
    const s = eve('T01');
    openBirthday(s, R, 'eve');
    sleepBirthday(s);
    expect(birthdayDue(s, R)).toBeNull();
    morning(s);
    expect(s.incidents.filter((i) => i.id === 'birthday')).toHaveLength(1);
    s.phase = 'night';
    expect(birthdayDue(s, R)).toBeNull();
  });
  it('큰 일정이 있으면 14:00은 건너뛰고 그 사진은 없음', () => {
    const s = eve('T01');
    openBirthday(s, R, 'eve');
    sendBirthday(s, R, 'exact', 0);
    morning(s);
    s.phase = 'night';
    s.concert = { history: [], plan: { day: s.day } } as unknown as GameState['concert'];
    expect(bigDay(s)).toBe(true);
    expect(noonDue(s)).toBe(false);
    expect(birthdayDue(s, R)).toBe('evening');
    openBirthday(s, R, 'evening');
    finishBirthday(s, R);
    expect(!!s.gallery![photoIdOf('T01', 0, 'noon')]).toBe(false);
  });
  it('빠진 멤버: 생일인 사람이 없으면 안 열고, 다른 사람이 없으면 그대로 열림', () => {
    expect(birthdayDue(eve('T01', { ids: ['T02', 'T03', 'T20'] }), R)).toBeNull();
    const s = eve('T01', { ids: ['T01', 'T02', 'T03'] });
    expect(birthdayDue(s, R)).toBe('eve');
    full(s);
    const gone = eve('T01');
    openBirthday(gone, R, 'eve');
    sendBirthday(gone, R, 'exact', 0);
    morning(gone);
    gone.members = gone.members.filter((m) => m.id !== 'T01');
    gone.phase = 'night';
    expect(birthdayDue(gone, R)).toBeNull();
  });
  it('2년 차에도 다시 열리고 따로 남음', () => {
    const s = eve('T03');
    full(s);
    s.day = dayOf('T03', 1) - 1;
    s.phase = 'night';
    expect(birthdayDue(s, R)).toBe('eve');
    full(s);
    expect(!!s.gallery![photoIdOf('T03', 1, 'evening')]).toBe(true);
    expect(!!s.gallery![photoIdOf('T03', 0, 'evening')]).toBe(true);
  });
  it('장면 중 저장하고 다시 열면 이어지고 효과는 한 번', () => {
    let s = eve('T02');
    openBirthday(s, R, 'eve');
    s = deserialize(serialize(s));
    expect(partyOf(s)!.open).toBe('eve');
    sendBirthday(s, R, 'late', 1);
    const once = snap(s, 'T02');
    s = deserialize(serialize(s));
    expect(sendBirthday(s, R, 'late', 1)).toBe(false);
    expect(snap(s, 'T02')).toEqual(once);
    morning(s);
    s.phase = 'night';
    openBirthday(s, R, 'evening');
    s = deserialize(serialize(s));
    expect(finishBirthday(s, R)).toBe(true);
    const end = snap(s, 'T02');
    s = deserialize(serialize(s));
    expect(finishBirthday(s, R)).toBe(false);
    expect(snap(s, 'T02')).toEqual(end);
  });
  it('옛 저장(party 칸 없음)도 열림', () => {
    const s = eve('T01');
    s.bonds = { known: {}, birthdays: {}, gifts: [] };
    const back = deserialize(serialize(s));
    expect(back.bonds!.party).toBeUndefined();
    expect(birthdayDue(back, R)).toBe('eve');
  });
  it('생일이 아닌 날은 흐름 · 난수가 그대로', () => {
    const run = (check: boolean) => {
      const s = newTestGame(11, TEAM);
      for (let i = 0; i < 6; i++) {
        s.phase = 'night';
        if (check) { expect(birthdayDue(s, R)).toBeNull(); expect(openBirthday(s, R, 'eve')).toBe(false); }
        act.endDay(s);
      }
      return serialize(s).replace(/"(savedAt|lastReal)":\d+/g, '');
    };
    expect(run(true)).toBe(run(false));
  });
  it('글은 두 줄까지, 태건 글에 케이크 취향 없음', () => {
    const all: string[] = [];
    const walk = (x: unknown) => { if (typeof x === 'string') all.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
    walk(BDAY.members);
    for (const t of all) expect(t.split('\n').length).toBeLessThanOrEqual(2);
    expect(JSON.stringify(BDAY.members.T02)).not.toMatch(/케이크 (좋|맛)/);
    for (const id of BIRTHDAY_CAST) expect(JSON.stringify(BDAY.members[id as 'T01'].noon.before)).not.toContain('팬');
  });
});
