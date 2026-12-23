// 컬렉션 「넷의 색이 섞인 판」(DEC-229): 앨범 0 · 1 · 여러 · 개인 작업물 · 옛 기록 · 1위 · 움직임 한 번 · 다시 열기.
import { describe, expect, it } from 'vitest';
import { act, enterMain, newStoryGame, R } from '../src/game';
import { serialize, deserialize } from '../src/core/save';
import { recordAlbum, type AlbumEntry } from '../src/core/album-shelf';
import { ensureActivity } from '../src/core/activity';
import { albumDays, albumKey, albumShares, daysToNextRelease, markBorn, markRise, pickDays, shopMoment, tierOf, tierOfSales, type ShopDay } from '../src/core/record-shop';

const game = () => {
  const s = newStoryGame(123);
  act.prologue(s, '영원', 'f', 'nerve'); act.t4.done(s, true); act.t4.nameGroup(s, '테스트'); act.t4.done(s, false);
  enterMain(s);
  s.day = 100;
  s.albumShelf = [];
  return s;
};
const entry = (n: number, more: Partial<AlbumEntry> = {}): AlbumEntry => ({ cycle: n, day: n * 20, name: '노래' + n, theme: '청춘', visual: '흑백', sound: '신스', title: null, ...more });
const B = R.recordShop.border;

describe('판 색', () => {
  it('파트 몫대로, 옛 기록(파트 없음)은 같은 비율, 개인 작업물은 한 사람', () => {
    const s = game();
    expect(albumShares(s, entry(1, { parts: { T01: 40, T02: 30, T03: 20, T20: 10 }, members: ['T01', 'T02', 'T03', 'T20'] })).map(([, v]) => v)).toEqual([40, 30, 20, 10]);
    expect(albumShares(s, entry(1)).map(([, v]) => v)).toEqual(s.members.map(() => 100 / s.members.length));
    expect(albumShares(s, entry(1, { kind: 'member', credit: 'T03', members: ['T03'] }))).toEqual([['T03', 100]]);
  });
});

describe('결산 때 날 옮겨 적기', () => {
  it('그 활동의 방송 · 팬 사인회 날을 적어 두어 다음 활동에서도 남음', () => {
    const s = game();
    s.company.debutDay = 0;
    const a = ensureActivity(s, R)!;
    a.cycle = 1; a.fansigns = 1;
    a.stages = [{ day: 42, pts: 1, grade: 'A', show: 'chart_now' }] as never;
    a.sched[45] = { pm: { task: 'act_fansign' } } as never;
    s.albumShelf = [entry(1, { day: 40 })];
    recordAlbum(s, { cycle: 1, comeback: 40, albumSales: 900, win: false, bestRank: 5, shows: 1, fansigns: 1, albumPlan: { name: '노래1', theme: '청춘', visual: '흑백', sound: '신스' } } as never, R);
    s.activity = undefined;
    expect(albumDays(s, R, s.albumShelf[0]!).map((d) => [d.day, d.kind])).toEqual([[40, 'release'], [42, 'show'], [45, 'fansign']]);
  });
});

describe('테두리', () => {
  it('판매로 은 · 금 · 백금, 한 번 오른 것은 안 내려감', () => {
    expect([B.silver - 1, B.silver, B.gold, B.platinum, undefined].map((n) => tierOfSales(R, n))).toEqual([0, 1, 2, 3, 0]);
    const s = game();
    s.albumShelf = [entry(1, { sales: B.gold })];
    markRise(s, R);
    s.albumShelf[0]!.sales = 0;
    expect(tierOf(s, R, s.albumShelf[0]!)).toBe(2);
    markRise(s, R);
    expect(s.recordShop!.tier[albumKey(s.albumShelf[0]!)]).toBe(2);
  });
});

describe('한 번만 보이는 순간', () => {
  it('앨범 0장이면 없음. 새 판 → (결산 뒤) 테두리 → 없음, 저장 뒤 다시 열어도 없음', () => {
    const s = game();
    expect(shopMoment(s, R)).toBeNull();
    s.albumShelf = [entry(1)];
    expect(shopMoment(s, R)).toMatchObject({ kind: 'born' });
    markBorn(s);
    expect(shopMoment(s, R)).toBeNull();
    s.albumShelf[0]!.sales = B.silver;
    expect(shopMoment(s, R)).toMatchObject({ kind: 'rise', from: 0, to: 1 });
    markRise(s, R);
    expect(shopMoment(s, R)).toBeNull();
    const back = deserialize(serialize(s));
    expect(back.recordShop).toEqual(s.recordShop);
    expect(shopMoment(back, R)).toBeNull();
  });
  it('여러 장이면 가장 새 판 하나만 보이고 나머지도 본 것으로', () => {
    const s = game();
    s.albumShelf = [entry(1), entry(2), entry(3)];
    expect(shopMoment(s, R)).toEqual({ kind: 'born', key: albumKey(s.albumShelf[2]!) });
    markBorn(s);
    expect(shopMoment(s, R)).toBeNull();
  });
});

describe('그 활동의 날', () => {
  it('옛 기록은 발매 날만. 1위가 있으면 그 앨범에만 붙음', () => {
    const s = game();
    s.albumShelf = [entry(1), entry(2)];
    expect(albumDays(s, R, s.albumShelf[0]!)).toEqual([{ day: 20, kind: 'release' }]);
    const rank = { cycle: 2, week: 1, day: 47, rank: 1, teams: 20, top: [], nominee: true, win: true, easy: false, words: { album: 'mid' as const, broadcast: 'mid' as const, music: 'mid' as const, vote: 'mid' as const }, seen: true };
    s.trophies = { kept: [{ trophy: { id: 'first_win', kind: 'first_win', day: 47, cycle: 2, ref: 'rank:2:1' }, replay: { kind: 'rank', rank } }] };
    expect(albumDays(s, R, s.albumShelf[0]!)).toHaveLength(1);
    expect(albumDays(s, R, s.albumShelf[1]!)).toMatchObject([{ kind: 'release' }, { day: 47, kind: 'win', trophy: 'first_win', first: true }]);
  });
  it('많으면 일곱 개까지, 발매 · 1위는 남김', () => {
    const many: ShopDay[] = [{ day: 1, kind: 'release' }, ...Array.from({ length: 12 }, (_, i) => ({ day: 2 + i, kind: 'show' as const })), { day: 30, kind: 'win' }];
    const got = pickDays(many);
    expect(got).toHaveLength(7);
    expect(got[0]!.kind).toBe('release');
    expect(got.at(-1)!.kind).toBe('win');
  });
  it('다음 앨범은 발매일이 정해졌을 때만', () => {
    const s = game();
    s.calendar = { ...s.calendar!, comebacks: [50] };
    expect(daysToNextRelease(s)).toBeNull();
    s.calendar = { ...s.calendar!, comebacks: [50, 138] };
    expect(daysToNextRelease(s)).toBe(38);
  });
});
