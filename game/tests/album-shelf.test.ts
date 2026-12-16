import { describe, expect, it } from 'vitest';
import { recordAlbum, shelfByCenter, shelfInOrder, shelfWins } from '../src/core/album-shelf';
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
    expect(recordAlbum(s, rec())).toBe(true);
    expect(recordAlbum(s, rec({ bestRank: 1, win: true, albumSales: 900 }))).toBe(true);
    expect(s.albumShelf).toHaveLength(1);
    expect(s.albumShelf![0]).toMatchObject({ cycle: 1, day: 40, name: '시험 앨범', title: 'mass', center: s.members[0]!.id, sales: 900, bestRank: 1, win: true });
  });
  it('앨범 정보 없는 기록은 올리지 않음', () => {
    const s = teamGame();
    expect(recordAlbum(s, rec({ albumPlan: undefined }))).toBe(false);
    expect(s.albumShelf).toBeUndefined();
  });
  it('프로듀싱 파트 몫을 복사하고 이후 바뀌어도 선반은 그대로', () => {
    const s = teamGame();
    const p = startProduction(s, 40, R)!;
    recordAlbum(s, rec());
    const copy = { ...p.parts };
    p.parts[s.members[0]!.id] = 1;
    expect(s.albumShelf![0]!.parts).toEqual(copy);
  });
  it('개수 제한 없음 · 순서 · 센터별 · 1위 조회', () => {
    const s = teamGame();
    for (let i = 1; i <= 12; i++) recordAlbum(s, rec({ cycle: i, comeback: 40 + i * 100 - (i === 3 ? 250 : 0), win: i % 4 === 0, albumPlan: { name: 'A' + i, theme: 't', visual: 'v', sound: 's' } }));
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
    recordAlbum(s, rec());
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
    const r = s.activity!.records[0]!;
    expect(s.albumShelf![0]).toMatchObject({ cycle: r.cycle, day: c0, title: 'fan', sales: r.albumSales, win: r.win });
    expect(deserialize(serialize(s)).albumShelf).toEqual(s.albumShelf);
  });
});
