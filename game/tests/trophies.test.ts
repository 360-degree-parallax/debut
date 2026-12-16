// 27 트로피 전시: 읽어서 만든 목록 · 첫 1위 한 번 · 후보는 트로피 아님 · 옛 저장 복원 · 다시 보기는 상태를 안 바꿈 · 콘서트 트로피는 규칙이 꺼져 있으면 없음.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity, type AwardResult, type CycleRecord, type WeekRank } from '../src/core/activity';
import { LIFE_TEXT } from '../src/core/life';
import { ensureConcert, settleConcert } from '../src/core/concert';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { nominationsOf, replayOf, syncTrophies, trophiesOf } from '../src/core/trophies';

const rank = (cycle: number, week: number, day: number, win: boolean, nominee = true): WeekRank => ({
  cycle, week, day, rank: win ? 1 : 3, teams: 8, top: [], nominee, win, easy: false,
  words: { music: 'mid', album: 'mid', broadcast: 'mid', vote: 'mid' }, seen: false, music: 77,
});
const award = (year: number, name: string, prizes: string[]): AwardResult => ({ year, day: 300 + year, award: name, prize: prizes[0] ?? null, prizes, seen: false });
const rec = (cycle: number, end: number, win: boolean): CycleRecord => ({
  cycle, comeback: end - 20, end, debut: cycle === 1, bestRank: win ? 1 : 3, nominee: true, win, shows: 3, fansigns: 0,
  fans: { core: 1, light: 1 }, gain: { core: 0, light: 0 }, albumSales: 0, revenue: 0, production: 0,
  music: 'mid', opinion: 'flat', producer: '', next: null, closed: true,
});
function game() {
  const s = newGame(9, F.memberIds, R, F);
  s.company.debutDay = 0;
  const a = ensureActivity(s, R, F)!;
  a.ranks.push(rank(1, 2, 40, false), rank(1, 4, 60, true), rank(2, 1, 20, true));
  a.awards.push(award(1, '가요상', [LIFE_TEXT.awards.kinds[0]!, LIFE_TEXT.awards.kinds[1]!]), award(1, '무상', []));
  return s;
}

describe('trophiesOf', () => {
  it('1위마다 트로피 하나(첫 1위는 first_win 하나로 같은 사건을 둘로 세지 않음), 상은 받은 것마다', () => {
    const t = trophiesOf(game(), R);
    const wins = t.filter((x) => x.kind === 'first_win' || x.kind === 'show_win');
    expect(wins).toHaveLength(2);
    expect(t.filter((x) => x.kind === 'first_win')).toHaveLength(1);
    expect(t.find((x) => x.kind === 'first_win')!.day).toBe(20);
    expect(new Set(wins.map((x) => x.ref)).size).toBe(2);
    expect(t.filter((x) => x.kind === 'rookie' && x.award === '가요상')).toHaveLength(1);
    expect(t.filter((x) => x.kind === 'popular')).toHaveLength(1);
    expect(t.some((x) => x.award === '무상')).toBe(false);
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
  });
  it('후보(지명)는 트로피가 아니고 따로 읽힘', () => {
    const s = game();
    expect(trophiesOf(s, R).some((x) => x.ref === 'rank:1:2')).toBe(false);
    expect(nominationsOf(s)).toEqual([{ cycle: 1, week: 2, day: 40, rank: 3 }]);
  });
  it('여러 번 불러도 같고 상태를 바꾸지 않음(보관 칸도 안 만듦)', () => {
    const s = game(); const before = JSON.stringify(s);
    expect(trophiesOf(s, R)).toEqual(trophiesOf(s, R));
    expect(JSON.stringify(s)).toBe(before);
    expect('trophies' in s).toBe(false);
  });
  it('콘서트 트로피는 규칙이 꺼져 있으면(기본) 없음, 켜면 성공한 공연만', () => {
    expect(R.concert.trophy).toBe(false);
    const s = game(); s.group.fandom = 65;
    const p = { tier: 1, kind: 'concert' as const, day: 500, price: 'normal' as const, setlist: [] };
    ensureConcert(s).history.push(settleConcert(s, R, p));
    expect(trophiesOf(s, R).filter((x) => x.kind === 'concert')).toHaveLength(0);
    const on = { ...R, concert: { ...R.concert, trophy: true } };
    expect(trophiesOf(s, on).filter((x) => x.kind === 'concert')).toHaveLength(1);
    s.group.fandom = 40;
    ensureConcert(s).history.push(settleConcert(s, R, { ...p, day: 600 }));
    expect(trophiesOf(s, on).filter((x) => x.kind === 'concert')).toHaveLength(1);
  });
  it('저장 왕복 뒤에도 같은 목록', () => {
    const s = game(); syncTrophies(s, R);
    expect(trophiesOf(deserialize(serialize(s)), R)).toEqual(trophiesOf(s, R));
  });
});

describe('옛 저장 복원', () => {
  it('보관 칸 · prizes · 순위표가 없어도 활동 기록 win과 prize 하나에서 복원, 첫 1위는 한 번', () => {
    const s = newGame(9, F.memberIds, R, F);
    const a = ensureActivity(s, R, F)!;
    a.records.push(rec(1, 90, true), rec(2, 190, false), rec(3, 290, true));
    const old = award(1, '가요상', []); delete old.prizes; old.prize = LIFE_TEXT.awards.kinds[2]!;
    a.awards.push(old);
    expect('trophies' in s).toBe(false);
    const t = trophiesOf(s, R);
    expect(t.filter((x) => x.kind === 'first_win').map((x) => x.cycle)).toEqual([1]);
    expect(t.filter((x) => x.kind === 'show_win').map((x) => x.cycle)).toEqual([3]);
    expect(t.filter((x) => x.kind === 'main')).toHaveLength(1);
  });
  it('같은 활동의 순위표와 활동 기록이 함께 있어도 1위를 두 번 세지 않음', () => {
    const s = game(); const a = s.activity!;
    a.records.push(rec(1, 90, true), rec(2, 150, true));
    expect(trophiesOf(s, R).filter((x) => x.kind === 'first_win' || x.kind === 'show_win')).toHaveLength(2);
  });
});

describe('보관', () => {
  it('순위표가 비워져도 첫 1위가 그대로 남고, 여러 번 불러도 같음', () => {
    const s = game(); const a = s.activity!;
    expect(syncTrophies(s, R)).toBeGreaterThan(0);
    expect(syncTrophies(s, R)).toBe(0);
    const before = trophiesOf(s, R);
    a.ranks = []; // 다음 활동으로 넘어가며 비워짐
    a.ranks.push(rank(3, 1, 400, true));
    const after = trophiesOf(s, R);
    expect(after.filter((x) => x.kind === 'first_win')).toHaveLength(1);
    expect(after.find((x) => x.kind === 'first_win')).toEqual(before.find((x) => x.kind === 'first_win'));
    expect(after.filter((x) => x.kind === 'show_win')).toHaveLength(2);
    expect(replayOf(s, R, 'first_win')!.kind).toBe('rank');
  });
});

describe('replayOf', () => {
  it('원래 순위 · 시상 자료를 복사본으로 돌려주고 seen · 숨김 값은 건드리지 않음 — 상태 전체 그대로', () => {
    const s = game(); syncTrophies(s, R); const before = structuredClone(s);
    const w = replayOf(s, R, 'first_win')!;
    expect(w.kind).toBe('rank');
    if (w.kind === 'rank') { expect(w.rank.cycle).toBe(2); expect(w.rank.seen).toBe(false); expect('music' in w.rank).toBe(false); w.rank.seen = true; }
    for (const t of trophiesOf(s, R)) replayOf(s, R, t.id);
    const t = trophiesOf(s, R).find((x) => x.kind === 'popular')!;
    const a = replayOf(s, R, t.id)!;
    expect(a.kind === 'award' && a.award.award).toBe('가요상');
    expect(s).toEqual(before);
    expect(s.activity!.ranks.every((r) => r.seen === false)).toBe(true);
  });
  it('없는 트로피는 null', () => {
    expect(replayOf(game(), R, 'nope')).toBeNull();
  });
});
