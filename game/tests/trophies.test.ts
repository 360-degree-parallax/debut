// 27 트로피 전시: 기록에서 읽어 만든 목록(저장 칸 없음) · 첫 1위 한 번 · 다시 보기는 seen을 안 바꿈.
import { describe, expect, it } from 'vitest';
import { RULES as R, TEST_FIXTURE as F } from '../src/core/config';
import { ensureActivity, type AwardResult, type WeekRank } from '../src/core/activity';
import { LIFE_TEXT } from '../src/core/life';
import { ensureConcert, settleConcert } from '../src/core/concert';
import { deserialize, serialize } from '../src/core/save';
import { newGame } from '../src/core/setup';
import { replayOf, trophiesOf } from '../src/core/trophies';

const rank = (cycle: number, week: number, day: number, win: boolean): WeekRank => ({
  cycle, week, day, rank: win ? 1 : 3, teams: 8, top: [], nominee: true, win, easy: false,
  words: { music: 'mid', album: 'mid', broadcast: 'mid', vote: 'mid' }, seen: false, music: 77,
});
const award = (year: number, name: string, prizes: string[]): AwardResult => ({ year, day: 300 + year, award: name, prize: prizes[0] ?? null, prizes, seen: false });
function game() {
  const s = newGame(9, F.memberIds, R, F);
  s.company.debutDay = 0;
  const a = ensureActivity(s, R, F)!;
  a.ranks.push(rank(1, 2, 40, false), rank(1, 4, 60, true), rank(2, 1, 20, true));
  a.awards.push(award(1, '가요상', [LIFE_TEXT.awards.kinds[0]!, LIFE_TEXT.awards.kinds[1]!]), award(1, '무상', []));
  return s;
}

describe('trophiesOf', () => {
  it('1위마다 show_win, 가장 이른 1위에만 first_win 한 번, 상은 받은 것마다', () => {
    const s = game();
    const t = trophiesOf(s, R);
    expect(t.filter((x) => x.kind === 'first_win')).toHaveLength(1);
    const first = t.find((x) => x.kind === 'first_win')!;
    expect(first.day).toBe(20); // cycle 2 week 1 (day 20)이 가장 이름
    expect(t.filter((x) => x.kind === 'show_win')).toHaveLength(2);
    expect(t.filter((x) => x.kind === 'rookie' && x.award === '가요상')).toHaveLength(1);
    expect(t.filter((x) => x.kind === 'popular')).toHaveLength(1);
    expect(t.some((x) => x.award === '무상')).toBe(false);
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
  });
  it('여러 번 불러도 같고 상태를 바꾸지 않음(저장 칸도 안 만듦)', () => {
    const s = game(); const before = JSON.stringify(s);
    expect(trophiesOf(s, R)).toEqual(trophiesOf(s, R));
    expect(JSON.stringify(s)).toBe(before);
    expect('trophies' in s).toBe(false);
  });
  it('콘서트 성공만 트로피, 안 팔림은 없음', () => {
    const s = game(); s.group.fandom = 65;
    const p = { tier: 1, kind: 'concert' as const, day: 500, price: 'normal' as const, setlist: [] };
    ensureConcert(s).history.push(settleConcert(s, R, p));
    expect(trophiesOf(s, R).filter((x) => x.kind === 'concert')).toHaveLength(1);
    s.group.fandom = 40;
    ensureConcert(s).history.push(settleConcert(s, R, { ...p, day: 600 }));
    expect(trophiesOf(s, R).filter((x) => x.kind === 'concert')).toHaveLength(1);
  });
  it('저장 왕복 뒤에도 같은 목록', () => {
    const s = game();
    expect(trophiesOf(deserialize(serialize(s)), R)).toEqual(trophiesOf(s, R));
  });
});

describe('replayOf', () => {
  it('원래 순위 · 시상 자료를 복사본으로 돌려주고 seen · 숨김 값은 건드리지 않음', () => {
    const s = game(); const before = JSON.stringify(s);
    const w = replayOf(s, R, 'first_win')!;
    expect(w.kind).toBe('rank');
    if (w.kind === 'rank') { expect(w.rank.cycle).toBe(2); expect(w.rank.seen).toBe(false); expect('music' in w.rank).toBe(false); w.rank.seen = true; }
    const t = trophiesOf(s, R).find((x) => x.kind === 'popular')!;
    const a = replayOf(s, R, t.id)!;
    expect(a.kind === 'award' && a.award.award).toBe('가요상');
    expect(JSON.stringify(s)).toBe(before);
    expect(s.activity!.ranks.every((r) => r.seen === false)).toBe(true);
  });
  it('없는 트로피는 null', () => {
    expect(replayOf(game(), R, 'nope')).toBeNull();
  });
});
