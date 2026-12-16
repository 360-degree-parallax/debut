import { describe, expect, it } from 'vitest';
import conceptSrc from '../src/core/concept.ts?raw';
import { recordAlbum, registerRelease, shelfByCenter, shelfByMember, shelfInOrder, shelfWins } from '../src/core/album-shelf';
import { startProduction } from '../src/core/album-producing';
import type { CycleRecord } from '../src/core/activity';
import { deserialize, serialize } from '../src/core/save';
import { R, teamGame } from './helpers-a1216';
import { playUntil, quickGame } from './activity-sim';

const rec = (o: Partial<CycleRecord> = {}): CycleRecord => ({
  cycle: 1, comeback: 40, end: 70, debut: true, bestRank: 3, nominee: true, win: false, shows: 10, fansigns: 0,
  fans: { core: 1, light: 1 }, gain: { core: 1, light: 1 }, albumSales: 500, revenue: 0, production: 0,
  music: 'mid', opinion: 'flat', producer: '', next: null, closed: false,
  albumPlan: { name: '시험 앨범', theme: '여름', visual: 'v1', sound: '댄스 팝' }, ...o,
});

describe('앨범 컬렉션(24)', () => {
  it('기록하고 같은 순환은 덮어씀(성적 갱신)', () => {
    const s = teamGame();
    expect(recordAlbum(s, rec(), R)).toBe(true);
    expect(recordAlbum(s, rec({ bestRank: 1, win: true, albumSales: 900 }), R)).toBe(true);
    expect(s.albumShelf).toHaveLength(1);
    expect(s.albumShelf![0]).toMatchObject({ cycle: 1, day: 40, name: '시험 앨범', title: 'mass', center: s.members[0]!.id, sales: 900, bestRank: 1, win: true });
  });
  it('앨범 정보 없는 기록은 올리지 않음', () => {
    const s = teamGame();
    expect(recordAlbum(s, rec({ albumPlan: undefined }), R)).toBe(false);
    expect(s.albumShelf).toBeUndefined();
  });
  it('프로듀싱 파트 몫을 복사하고 이후 바뀌어도 선반은 그대로', () => {
    const s = teamGame();
    const p = startProduction(s, 40, R)!;
    recordAlbum(s, rec(), R);
    const copy = p.tracks.map((x) => ({ ...x.parts }));
    p.tracks[0]!.parts[s.members[0]!.id] = 1;
    expect(s.albumShelf![0]!.tracks!.map((x) => x.parts)).toEqual(copy);
  });
  it('발매 때 올리고(참여 멤버 · 발매일 · 센터 · 곡별 파트) 결산은 성적만 갱신', () => {
    const s = teamGame();
    expect(registerRelease(s, 1, 40, R)).toBe(true);
    expect(registerRelease(s, 1, 40, R)).toBe(false); // 한 번만
    const e0 = structuredClone(s.albumShelf![0]!);
    expect(e0).toMatchObject({ cycle: 1, day: 40, name: '시험 앨범', title: 'mass', center: s.members[0]!.id, members: s.members.map((m) => m.id) });
    expect(e0.tracks).toHaveLength(1 + R.producing.bSideCount);
    expect(e0.sales).toBeUndefined();
    expect(s.producing).toBeUndefined(); // 기록 훅은 프로듀싱 기록을 만들지 않음
    // 발매 뒤 멤버 · 센터가 바뀌어도 결산이 기록을 바꾸지 않음
    s.members.pop();
    s.team!.roles[s.members[0]!.id]!.center = false;
    s.team!.roles[s.members[1]!.id]!.center = true;
    recordAlbum(s, rec({ bestRank: 2, win: true, albumSales: 800 }), R);
    expect(s.albumShelf).toHaveLength(1);
    expect(s.albumShelf![0]).toEqual({ ...e0, sales: 800, bestRank: 2, win: true });
    expect(shelfByMember(s, e0.members![0]!)).toHaveLength(1);
    // 계획이 없는 컴백은 안 올림
    expect(registerRelease(s, 2, 99, R)).toBe(false);
  });
  it('컬렉션은 activity.records(실제 결산)와 team.plans가 8개로 잘려도 남음', () => {
    const s = quickGame(9);
    const t = (s.team ??= { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] });
    // team.plans의 8개 제한은 concept.ts(pickTitle)에 있음 — 같은 줄이 그대로인지 확인하고 같은 방식으로 자른다
    expect(conceptSrc).toContain('if (t.plans.length > 8) t.plans.splice(0, t.plans.length - 8);');
    const planned = new Set<number>();
    for (let d = s.day + 1; d <= 1700 && (s.activity?.records.length ?? 0) < 8 + 2; d++) {
      const c = s.activity?.comeback;
      if (c != null && !planned.has(c)) {
        planned.add(c);
        t.plans.push({ album: { name: 'A' + c, theme: 't', visual: 'v', sound: 's' }, comeback: c, day: s.day, concept: 'x', title: 'fan', fit: 0.5, repeat: false, wanted: false, how: 'ceo' });
        if (t.plans.length > 8) t.plans.splice(0, t.plans.length - 8);
      }
      playUntil(s, d);
    }
    expect(s.activity!.records).toHaveLength(8); // 실제 결산 기록은 8개에서 멈춤
    expect(t.plans.length).toBeLessThanOrEqual(8);
    expect(planned.size).toBeGreaterThanOrEqual(10);
    expect(s.albumShelf!.length).toBeGreaterThanOrEqual(10);
    expect(s.albumShelf![0]!.name).toBe('A' + [...planned][0]); // 잘려 나간 첫 앨범도 선반에 남음
    expect(new Set(s.albumShelf!.map((e) => e.cycle)).size).toBe(s.albumShelf!.length); // 순환마다 한 번만
  }, 60000);
  it('개수 제한 없음 · 순서 · 센터별 · 1위 조회', () => {
    const s = teamGame();
    for (let i = 1; i <= 12; i++) recordAlbum(s, rec({ cycle: i, comeback: 40 + i * 100 - (i === 3 ? 250 : 0), win: i % 4 === 0, albumPlan: { name: 'A' + i, theme: 't', visual: 'v', sound: 's' } }), R);
    expect(s.albumShelf).toHaveLength(12);
    const o = shelfInOrder(s);
    expect(o.map((e) => e.day)).toEqual([...o.map((e) => e.day)].sort((a, b) => a - b));
    expect(shelfWins(s).map((e) => e.cycle)).toEqual([4, 8, 12]);
    expect(shelfByCenter(s, s.members[0]!.id)).toHaveLength(12);
    expect(shelfByCenter(s, s.members[1]!.id)).toHaveLength(0);
  });
  it('기록 훅은 선반 말고 다른 상태를 바꾸지 않음', () => {
    const s = teamGame();
    startProduction(s, 40, R);
    const before = serialize(s);
    recordAlbum(s, rec(), R);
    const after = JSON.parse(serialize(s));
    delete after.albumShelf;
    expect(JSON.stringify(after)).toBe(before);
  });
  it('발매 훅도 선반 말고 다른 상태를 바꾸지 않음', () => {
    const s = teamGame();
    const before = serialize(s);
    registerRelease(s, 1, 40, R);
    const after = JSON.parse(serialize(s));
    delete after.albumShelf;
    expect(JSON.stringify(after)).toBe(before);
  });
  it('실제 결산에서 한 번만 쌓이고(순환마다) 저장 왕복이 같음', () => {
    const s = quickGame(9);
    const t = (s.team ??= { roles: {}, set: true, roleOpen: false, setDay: 0, meeting: null, plans: [], subTold: [] });
    const c0 = s.activity?.comeback ?? s.calendar?.comebacks[0] ?? 28;
    t.plans.push({ album: { name: '데뷔 앨범', theme: 'a', visual: 'v', sound: 's' }, comeback: c0, day: 0, concept: 'x', title: 'fan', fit: 0.5, repeat: false, wanted: false, how: 'ceo' });
    playUntil(s, c0 + 40);
    expect(s.activity!.records.length).toBeGreaterThanOrEqual(1);
    expect(s.albumShelf).toHaveLength(1);
    expect(s.albumShelf![0]!.members).toEqual(s.members.map((m) => m.id));
    const r = s.activity!.records[0]!;
    expect(s.albumShelf![0]).toMatchObject({ cycle: r.cycle, day: c0, title: 'fan', sales: r.albumSales, win: r.win });
    expect(deserialize(serialize(s)).albumShelf).toEqual(s.albumShelf);
  });
});
