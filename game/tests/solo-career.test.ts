import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { newGame } from '../src/core/setup';
import { deserialize, serialize } from '../src/core/save';
import { issueOffers } from '../src/core/personal-settlement';
import type { GameState } from '../src/core/model';
import { chooseSolo, commitSolo, exposureOf, scheduleConflict, soloCounts, teamStrainOf, type SoloRequest } from '../src/core/solo-career';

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

describe('11 받기 · 거절 · 미루기', () => {
  it('받기: 겹침이 없으면 손해 0, 팀 일정이 빠지면 종류별 손해 합', () => {
    const s = game();
    expect(chooseSolo(s, req(s))).toMatchObject({ ok: true, teamLoss: { opinion: 0, motivation: 0, dropped: 0 } });
    const prep = 200 - 3;
    const r = chooseSolo(s, req(s, { dates: [prep, 200] }));
    expect(r.teamLoss).toEqual({ opinion: 3, motivation: 7, dropped: 2 });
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
  it('미루기: post.maxMoveDays 안일 때만, 옮긴 날이 비어 있어야 함', () => {
    const s = game();
    const max = R.post.maxMoveDays;
    expect(chooseSolo(s, req(s, { action: 'reschedule', shift: 0 })).reason).toBe('shift_range');
    expect(chooseSolo(s, req(s, { action: 'reschedule', shift: max + 1 })).reason).toBe('shift_range');
    expect(chooseSolo(s, req(s, { action: 'reschedule', shift: max }))).toMatchObject({ ok: true, dates: [10 + max] });
    const edge = 200 - R.offseason.calendar.prepDays - 1;
    expect(chooseSolo(s, req(s, { dates: [edge], action: 'reschedule', shift: 1 }))).toMatchObject({ ok: false, reason: 'still_conflict' });
  });
});

describe('11 장기 영향', () => {
  it('받으면 노출이 쌓이고 날이 지나면 반으로 줄어든다', () => {
    const s = game(); s.day = 20;
    const q = req(s);
    commitSolo(s, q, chooseSolo(s, q));
    expect(exposureOf(s, who(s))).toBe(3);
    expect(exposureOf(s, who(s), 50)).toBeCloseTo(1.5);
    expect(soloCounts(s, who(s)).shoots).toBe(1);
    expect(teamStrainOf(s, who(s))).toBe(0);
  });
  it('팀 일정을 비운 일은 팀 부담이 쌓이고 더 빨리 줄어든다', () => {
    const s = game(); s.day = 0;
    const q = req(s, { dates: [199] });
    commitSolo(s, q, chooseSolo(s, q));
    expect(teamStrainOf(s, who(s))).toBe(1);
    expect(teamStrainOf(s, who(s), 14)).toBeCloseTo(0.5);
  });
  it('미루기는 노출을 더하지 않고 날짜만 옮긴다', () => {
    const s = game();
    const q = req(s, { action: 'reschedule', shift: 2 });
    expect(commitSolo(s, q, chooseSolo(s, q))).toBe(true);
    expect(s.soloCareer!.mem).toEqual({});
    expect(s.soloCareer!.sched).toEqual([{ member: who(s), day: 12, kind: 'shoot' }]);
    expect(commitSolo(s, q, { ok: false, conflicts: [] })).toBe(false);
  });
  it('광고 · 드라마 횟수는 계약 기록에서 읽는다(새 칸 없음)', () => {
    const s = game();
    s.processed.push(`personal:book:1:${who(s)}`, `personal:book:2:${who(s)}`, `personal:book:3:${s.members[1]!.id}`);
    expect(soloCounts(s, who(s))).toEqual({ ads: 1, shoots: 0, dramas: 1 });
  });
  it('저장 왕복', () => {
    const s = game(); s.day = 5;
    const q = req(s); commitSolo(s, q, chooseSolo(s, q));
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
