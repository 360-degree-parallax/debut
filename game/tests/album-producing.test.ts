import { describe, expect, it } from 'vitest';
import { albumParts, checkProduction, defaultParts, lockReleased, partSkew, positionSnapshot, productionView, resyncFromRoles, setPartShares, stageShares, startProduction } from '../src/core/album-producing';
import { deserialize, serialize } from '../src/core/save';
import { pickCenter } from '../src/core/concept';
import { R, teamGame } from './helpers-a1216';

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('앨범 프로듀싱(08)', () => {
  it('처음 값은 회의 결과에서 만들고 조건을 모두 만족', () => {
    const s = teamGame();
    const p = startProduction(s, 40, R)!;
    for (const tr of p.tracks) {
      expect(sum(tr.parts)).toBe(R.producing.partTotal);
      expect(checkProduction(s, tr.parts, R, tr.center)).toEqual([]);
      expect(tr.center).toBe(s.members[0]!.id);
    }
    expect(p.tracks.filter((t) => t.kind === 'title')).toHaveLength(1);
    expect(p.tracks.filter((t) => t.kind === 'b')).toHaveLength(R.producing.bSideCount);
    expect(startProduction(s, 40, R)).toBe(p); // 두 번 만들지 않음
    const v = productionView(s, 40)!;
    expect(v.center).toBe(s.members[0]!.id);
    expect(v.title).toBe('mass');
    expect(startProduction(s, 99, R)).toBeNull(); // 콘셉트 없는 컴백
  });
  it('저장하는 것은 새 값만(센터 · 타이틀은 저장 안 함)', () => {
    const s = teamGame();
    startProduction(s, 40, R);
    expect(Object.keys(s.producing!['40']!).sort()).toEqual(['comeback', 'cycle', 'locked', 'snapshot', 'tracks']);
  });
  it('경계: 합 · 최소 몫 · 센터 최소 몫', () => {
    const s = teamGame();
    const [a, b, c] = s.members.map((m) => m.id) as [string, string, string];
    const P = R.producing;
    expect(checkProduction(s, { [a]: 34, [b]: 33, [c]: 33 }, R)).toEqual([]);
    expect(checkProduction(s, { [a]: 34, [b]: 33, [c]: 32 }, R)).toEqual(['sum']);
    expect(checkProduction(s, { [a]: P.centerMinShare, [b]: 65, [c]: 10 }, R)).toEqual([]); // 경계값 허용
    expect(checkProduction(s, { [a]: P.centerMinShare - 1, [b]: 66, [c]: 10 }, R)).toEqual(['center']);
    expect(checkProduction(s, { [a]: 45, [b]: 46, [c]: P.minShare - 1 }, R)).toEqual(['min:' + c]);
    expect(checkProduction(s, { [a]: 100 }, R)).toEqual(['members']);
  });
  it('몫 바꾸기와 잠금', () => {
    const s = teamGame();
    const [a, b, c] = s.members.map((m) => m.id) as [string, string, string];
    startProduction(s, 40, R);
    expect(setPartShares(s, 40, { [a]: 50, [b]: 25, [c]: 25 }, R)).toBeNull();
    expect(s.producing!['40']!.tracks.every((x) => x.parts[a] === 50)).toBe(true);
    expect(setPartShares(s, 40, { [a]: 10, [b]: 45, [c]: 45 }, R)).toBe('center');
    expect(s.producing!['40']!.tracks.every((x) => x.parts[a] === 50)).toBe(true); // 실패하면 그대로
    s.day = 39;
    expect(lockReleased(s)).toBe(0);
    s.day = 40;
    expect(lockReleased(s)).toBe(1);
    expect(lockReleased(s)).toBe(0); // 한 번만
    expect(setPartShares(s, 40, { [a]: 34, [b]: 33, [c]: 33 }, R)).toBe('locked');
    expect(setPartShares(s, 41, {}, R)).toBe('none');
  });
  it('쏠림 0~1과 무대 몫', () => {
    expect(partSkew({ a: 25, b: 25, c: 25, d: 25 })).toBe(0);
    expect(partSkew({ a: 100, b: 0, c: 0, d: 0 })).toBe(1);
    const mid = partSkew({ a: 40, b: 20, c: 20, d: 20 });
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    const s = teamGame();
    startProduction(s, 40, R);
    const st = stageShares(s, 40, R);
    expect(sum(st)).toBeCloseTo(100);
    const c = s.members[0]!.id;
    expect(st[c]!).toBeGreaterThan(albumParts(s.producing!['40']!.tracks)[c]! - 1e-9 - 5);
    expect(stageShares(s, 41, R)).toEqual({});
  });
  it('기본 몫이 센터 최소 몫을 채움', () => {
    const s = teamGame();
    for (const m of s.members) s.team!.roles[m.id]!.parts = { vocal: '서브', dance: '서브', rap: '서브' };
    s.team!.roles[s.members[1]!.id]!.parts = { vocal: '메인', dance: '메인', rap: '메인' };
    const p = defaultParts(s, R);
    expect(p[s.members[0]!.id]!).toBeGreaterThanOrEqual(R.producing.centerMinShare);
    expect(sum(p)).toBe(100);
  });
  it('곡마다 파트 몫을 따로 바꿀 수 있고 당시 포지션 사본이 남음', () => {
    const s = teamGame();
    const [a, b, c] = s.members.map((m) => m.id) as [string, string, string];
    const p = startProduction(s, 40, R)!;
    expect(p.snapshot).toEqual({ ...positionSnapshot(s), day: s.day });
    expect(setPartShares(s, 40, { [a]: 60, [b]: 20, [c]: 20 }, R, 'b1')).toBeNull();
    expect(p.tracks.find((x) => x.id === 'b1')!.parts[a]).toBe(60);
    expect(p.tracks.find((x) => x.id === 't1')!.parts[a]).not.toBe(60);
    expect(setPartShares(s, 40, { [a]: 60, [b]: 20, [c]: 20 }, R, 'zz')).toBe('track');
    expect(albumParts(p.tracks)[a]).toBeGreaterThan(0);
    expect(stageShares(s, 40, R, 'b1')[a]!).toBeGreaterThan(stageShares(s, 40, R, 't1')[a]!);
  });
  it('포지션이 바뀌어도 만든 당시 배분은 그대로 · 센터 회의 뒤 resync로 다시 읽음(pickCenter 결과 재사용)', () => {
    const s = teamGame();
    s.team!.meeting = { comeback: 99, step: 'center', day: 0, cards: [], ceoPick: '', wants: {}, thread: '', how: null, pushed: null, chosen: null, title: null, lines: [] } as never;
    s.team!.roles[s.members[2]!.id]!.parts.rap = '메인'; // 축마다 메인 1(pickCenter 검사)
    const p = startProduction(s, 40, R)!;
    const before = structuredClone(p);
    const [a, b] = s.members.map((m) => m.id) as [string, string];
    expect(pickCenter(s, b, null, R)).toBeNull(); // 센터만 바뀜(파트 등급은 그대로)
    expect(s.producing!['40']).toEqual(before); // 프로듀싱 기록은 자동으로 안 바뀜(당시 배분 보존)
    expect(s.producing!['40']!.snapshot.center).toBe(a);
    expect(resyncFromRoles(s, 40, R)).toBeNull();
    expect(s.producing!['40']!.snapshot.center).toBe(b);
    expect(s.producing!['40']!.tracks[0]!.center).toBe(b);
    expect(s.producing!['40']!.tracks[0]!.parts[b]!).toBeGreaterThanOrEqual(R.producing.centerMinShare);
    s.day = 40; lockReleased(s);
    expect(resyncFromRoles(s, 40, R)).toBe('locked');
    expect(resyncFromRoles(s, 55, R)).toBe('none');
  });
  it('저장 왕복', () => {
    const s = teamGame();
    startProduction(s, 40, R);
    expect(deserialize(serialize(s)).producing).toEqual(s.producing);
    expect(Object.hasOwn(JSON.parse(serialize(s)), 'producing')).toBe(true);
  });
});

import { newTestGame } from '../src/game';
import { openConceptMeeting, decideConcept, pickTitle } from '../src/core/concept';
import { ensureActivity } from '../src/core/activity';

it('타이틀을 확정하면 파트와 공개 계획이 생기고 발매일에 잠긴다', () => {
  const s = newTestGame(518);
  s.company.debutDay = 0;
  s.day = 10;
  const day = s.day + 42;
  s.calendar = { comebacks: [day], day0Weekday: 0 };
  const meeting = openConceptMeeting(s, R, day, true)!;
  meeting.step = 'concept';
  expect(decideConcept(s, 'push', meeting.ceoPick, R)).toBeNull();
  expect(pickTitle(s, 'mass', R)).toBeNull();
  const p = s.producing![String(day)]!;
  expect(p.locked).toBe(false);
  expect(s.teasers![String(day)]!.items[0]).toMatchObject({ step: 'concept_photo', published: true, publishedDay: s.day });
  const saved = deserialize(serialize(s));
  saved.day = day;
  ensureActivity(saved, R);
  expect(saved.producing![String(day)]!.locked).toBe(true);
  expect(saved.albumShelf?.[0]?.tracks).toEqual(p.tracks);
});
