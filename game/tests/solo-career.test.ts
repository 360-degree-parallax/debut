import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { deserialize, serialize } from '../src/core/save';
import { issueOffers } from '../src/core/personal-settlement';
import type { GameState } from '../src/core/model';
import { chooseSolo, commitSolo, creditPublished, exposureOf, releaseSolo, scheduleConflict, soloCounts, soloOptions, teamStrainOf, type SoloRequest } from '../src/core/solo-career';

const P = R.idol.monthDays;
const game = () => {
  const s = newGame(7, F.memberIds, R, F);
  s.company.debutDay = 0;
  s.calendar = { comebacks: [200], day0Weekday: 0 };
  return s;
};
const who = (s: GameState) => s.members[0]!.id;
const req = (s: GameState, over: Partial<SoloRequest> = {}): SoloRequest => ({ member: who(s), kind: 'shoot', dates: [10], action: 'take', ...over });

describe('11 일정 겹침', () => {
  it('비어 있으면 겹침 없음', () => {
    const s = game();
    expect(scheduleConflict(s, who(s), [10, 11])).toEqual([]);
  });
  it('컴백 준비 · 활동 주', () => {
    const s = game();
    const { prepDays, activeDays } = R.offseason.calendar;
    const out = scheduleConflict(s, who(s), [200 - prepDays - 1, 200 - 1, 200 + activeDays - 1, 200 + activeDays]);
    expect(out).toEqual([{ day: 199, kind: 'comeback_prep' }, { day: 200 + activeDays - 1, kind: 'comeback_live' }]);
  });
  it('이미 잡힌 개인 일(계약 기록)과 새로 잡은 화보', () => {
    const s = game();
    const day = P + 2; // 1월 3일
    s.processed.push(`personal:book:1:${who(s)}`, 'personal:date:1:3');
    expect(scheduleConflict(s, who(s), [day])).toEqual([{ day, kind: 'booked' }]);
    expect(scheduleConflict(s, s.members[1]!.id, [day])).toEqual([]);
    commitSolo(s, req(s, { dates: [30] }), chooseSolo(s, req(s, { dates: [30] })));
    expect(scheduleConflict(s, who(s), [30])).toEqual([{ day: 30, kind: 'booked' }]);
  });
  it('팀 고정 칸(그날 손패의 고정 일정 · 활동 일정)', () => {
    const s = game();
    s.hand = { day: 10, seq: 0, cards: [], rerolls: 0, played: {}, slots: { am: { type: 'fixed', task: 'x', approach: 'a', members: [], time: '', label: '' }, pm: null } };
    expect(scheduleConflict(s, who(s), [10])).toEqual([{ day: 10, kind: 'fixed' }]);
    s.hand.slots.am = { type: 'fixed', task: 'x', approach: 'a', members: ['other'], time: '', label: '' };
    expect(scheduleConflict(s, who(s), [10])).toEqual([]);
    (s as any).activity = { sched: { 12: { pm: { members: [who(s)] } } } };
    expect(scheduleConflict(s, who(s), [12])).toEqual([{ day: 12, kind: 'fixed' }]);
  });
});

const practiceHand = (s: GameState, day: number) => {
  s.hand = { day, seq: 0, cards: [], rerolls: 0, played: {}, slots: { am: { type: 'practice' }, pm: null } };
};
const fixedHand = (s: GameState, day: number) => {
  s.hand = { day, seq: 0, cards: [], rerolls: 0, played: {}, slots: { am: { type: 'fixed', task: 'x', approach: 'a', members: [], time: '', label: '' }, pm: null } };
};

describe('11 고르는 길(불참 선택지 없음)', () => {
  it('겹침이 없으면 받기 · 거절', () => {
    const s = game();
    expect(soloOptions(s, req(s))).toMatchObject({ conflicts: [], choices: ['take', 'decline'], altShifts: [] });
  });
  it('팀 고정 방송 · 컴백 일정과 겹치면 대체일 협의 · 거절뿐(받기 · 교체 · 유지 없음)', () => {
    const s = game();
    fixedHand(s, 10);
    const o = soloOptions(s, req(s));
    expect(o.choices).toEqual(['negotiate', 'decline']);
    expect(o.altShifts[0]).toBe(1);
    for (const action of ['take', 'swap', 'keep'] as const) expect(chooseSolo(s, req(s, { action }))).toMatchObject({ ok: false, reason: 'not_offered' });
    const live = 200 + 1;
    expect(['negotiate', 'decline']).toEqual(expect.arrayContaining(soloOptions(s, req(s, { dates: [live] })).choices));
    expect(chooseSolo(s, req(s, { dates: [live], action: 'take' })).ok).toBe(false);
  });
  it('대체일이 하나도 없으면 거절만', () => {
    const s = game();
    // 모든 날이 컴백 활동 · 준비로 막힌 달력
    s.calendar = { comebacks: [10, 20, 30, 40], day0Weekday: 0 };
    const { prepDays, activeDays } = R.offseason.calendar;
    const span = prepDays + activeDays;
    s.calendar = { comebacks: Array.from({ length: 6 }, (_, i) => 100 + i * span), day0Weekday: 0 };
    const o = soloOptions(s, req(s, { dates: [100 - 1 + prepDays] }));
    expect(o.conflicts.length).toBeGreaterThan(0);
    expect(o.altShifts).toEqual([]);
    expect(o.choices).toEqual(['decline']);
    expect(chooseSolo(s, req(s, { dates: [100 - 1 + prepDays], action: 'negotiate', shift: 1 })).ok).toBe(false);
  });
  it('자유 연습과만 겹치면 교체 · 유지(그날 일정 불참 선택지 없음)', () => {
    const s = game();
    practiceHand(s, 10);
    expect(soloOptions(s, req(s)).choices).toEqual(['swap', 'keep']);
    expect(chooseSolo(s, req(s, { action: 'take' })).reason).toBe('not_offered');
    const sw = chooseSolo(s, req(s, { action: 'swap' }));
    expect(sw.teamLoss).toEqual({ opinion: 0, motivation: 1, dropped: 1 });
    const keep = chooseSolo(s, req(s, { action: 'keep' }));
    expect(keep.ok).toBe(true);
    expect(keep.client).toBeUndefined();
    expect(keep.teamLoss).toBeUndefined();
  });
  it('고정 방송 + 자유 연습이 같이 있으면 고정 방송 규칙(교체 불가)', () => {
    const s = game();
    fixedHand(s, 10);
    (s as any).activity = { sched: {} };
    s.hand!.slots.pm = { type: 'practice' };
    expect(soloOptions(s, req(s)).choices).not.toContain('swap');
  });
  it('받기: 같은 날 이미 잡힌 일이 있으면 못 받는다', () => {
    const s = game();
    s.soloCareer = { shoots: {}, sched: [{ member: who(s), day: 10, kind: 'shoot' }], mem: {} };
    expect(chooseSolo(s, req(s))).toMatchObject({ ok: false, reason: 'booked' });
  });
  it('거절: 클라이언트 관계 −1(0 아래로 안 내려감)', () => {
    const s = game();
    const q = req(s, { kind: 'drama', action: 'decline' });
    const r = chooseSolo(s, q);
    expect(r.client).toEqual({ task: 'acting', by: -1 });
    s.recog = { best: 0, clients: { acting: 1 }, doors: {} };
    commitSolo(s, q, r);
    expect(s.recog.clients.acting).toBe(0);
    commitSolo(s, q, r);
    expect(s.recog.clients.acting).toBe(0);
    expect(s.soloCareer).toBeUndefined();
  });
  it('대체일 협의: post.maxMoveDays 안일 때만, 옮긴 날이 모두 비어 있어야 함', () => {
    const s = game();
    const max = R.post.maxMoveDays;
    fixedHand(s, 10);
    expect(chooseSolo(s, req(s, { action: 'negotiate', shift: 0 })).reason).toBe('shift_range');
    expect(chooseSolo(s, req(s, { action: 'negotiate', shift: max + 1 })).reason).toBe('shift_range');
    expect(chooseSolo(s, req(s, { action: 'negotiate', shift: max }))).toMatchObject({ ok: true, dates: [10 + max] });
    // 두 날짜 중 하나가 컴백 준비에 걸리는 옮김은 거절
    const edge = 200 - R.offseason.calendar.prepDays - 2;
    const q = req(s, { dates: [edge, edge + 1], action: 'negotiate', shift: 1 });
    expect(chooseSolo(s, q)).toMatchObject({ ok: false });
  });
});

describe('11 장기 영향(실제 공개된 활동만)', () => {
  it('받기만 하면 이력 · 노출이 안 쌓인다(잡아 둔 것일 뿐)', () => {
    const s = game(); s.day = 20;
    const q = req(s);
    expect(commitSolo(s, q, chooseSolo(s, q))).toBe(true);
    expect(s.soloCareer!.sched).toHaveLength(1);
    expect(exposureOf(s, who(s))).toBe(0);
    expect(soloCounts(s, who(s)).shoots).toBe(0);
    expect(commitSolo(s, q, { ok: true, conflicts: [] })).toBe(true); // 같은 일정을 또 적어도 한 줄
    expect(s.soloCareer!.sched).toHaveLength(1);
  });
  it('공개되면 한 번만 노출이 쌓이고 날이 지나면 반으로 줄어든다', () => {
    const s = game(); s.day = 20;
    const q = req(s);
    commitSolo(s, q, chooseSolo(s, q));
    expect(releaseSolo(s, who(s), 'shoot', 10)).toBe(true);
    expect(releaseSolo(s, who(s), 'shoot', 10)).toBe(false);
    expect(releaseSolo(s, who(s), 'shoot', 11)).toBe(false);
    expect(exposureOf(s, who(s))).toBe(3);
    expect(exposureOf(s, who(s), 50)).toBeCloseTo(1.5);
    expect(soloCounts(s, who(s)).shoots).toBe(1);
    expect(teamStrainOf(s, who(s))).toBe(0);
  });
  it('자유 연습을 바꿔 받은 일은 공개될 때 팀 부담이 쌓이고 더 빨리 줄어든다', () => {
    const s = game(); s.day = 0;
    practiceHand(s, 10);
    const q = req(s, { action: 'swap' });
    commitSolo(s, q, chooseSolo(s, q));
    expect(teamStrainOf(s, who(s))).toBe(0);
    releaseSolo(s, who(s), 'shoot', 10);
    expect(teamStrainOf(s, who(s))).toBe(1);
    expect(teamStrainOf(s, who(s), 14)).toBeCloseTo(0.5);
  });
  it('유지 · 거절은 일정도 이력도 안 남긴다', () => {
    const s = game();
    practiceHand(s, 10);
    const q = req(s, { action: 'keep' });
    s.recog = { best: 0, clients: { shoot: 4 }, doors: {} };
    const before = structuredClone(s);
    expect(commitSolo(s, q, chooseSolo(s, q))).toBe(true);
    expect(s).toEqual(before);
  });
  it('대체일 협의는 날짜만 옮겨 잡고 이력은 공개 때', () => {
    const s = game();
    fixedHand(s, 10);
    const q = req(s, { action: 'negotiate', shift: 2 });
    expect(commitSolo(s, q, chooseSolo(s, q))).toBe(true);
    expect(s.soloCareer!.mem).toEqual({});
    expect(s.soloCareer!.sched).toMatchObject([{ member: who(s), day: 12, kind: 'shoot' }]);
    expect(commitSolo(s, q, { ok: false, conflicts: [] })).toBe(false);
  });
  it('광고 · 드라마 횟수는 공개 기록에서만 읽는다(잡은 계약 book은 안 셈)', () => {
    const s = game();
    s.processed.push(`personal:book:1:${who(s)}`, `personal:book:2:${who(s)}`);
    expect(soloCounts(s, who(s))).toEqual({ ads: 0, shoots: 0, dramas: 0 });
    s.processed.push(`published:personal:release:30:advert:${who(s)}:solid`, `published:personal:release:40:acting:${who(s)}:hit`, `published:personal:release:30:advert:${s.members[1]!.id}:solid`);
    expect(soloCounts(s, who(s))).toEqual({ ads: 1, shoots: 0, dramas: 1 });
  });
  it('공개된 광고 · 드라마는 노출에 한 번씩만 올라간다', () => {
    const s = game(); s.day = 40;
    s.processed.push(`published:personal:release:30:advert:${who(s)}:solid`, `published:personal:release:30:editing:${who(s)}:solid`);
    expect(creditPublished(s)).toBe(1);
    expect(creditPublished(s)).toBe(0);
    expect(exposureOf(s, who(s))).toBe(2);
  });
  it('저장 왕복', () => {
    const s = game(); s.day = 5;
    const q = req(s); commitSolo(s, q, chooseSolo(s, q)); releaseSolo(s, who(s), 'shoot', 10);
    const t = serialize(s);
    expect(serialize(deserialize(t))).toBe(t);
    expect(deserialize(t).soloCareer).toEqual(s.soloCareer);
  });
  it('기존 제안 발행은 그대로(화보는 제안 목록에 안 섞임)', () => {
    const s = game();
    issueOffers(s, 1);
    expect(s.processed.some((k) => k.includes('shoot'))).toBe(false);
    expect(s.soloCareer).toBeUndefined();
  });
});
