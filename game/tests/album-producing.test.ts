import { describe, expect, it } from 'vitest';
import { checkProduction, defaultParts, lockReleased, partSkew, productionView, setPartShares, stageShares, startProduction } from '../src/core/album-producing';
import { deserialize, serialize } from '../src/core/save';
import { R, teamGame } from './helpers-a1216';

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('앨범 프로듀싱(08)', () => {
  it('처음 값은 회의 결과에서 만들고 조건을 모두 만족', () => {
    const s = teamGame();
    const p = startProduction(s, 40, R)!;
    expect(sum(p.parts)).toBe(R.producing.partTotal);
    expect(checkProduction(s, p.parts, R)).toEqual([]);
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
    expect(Object.keys(s.producing!['40']!).sort()).toEqual(['comeback', 'cycle', 'locked', 'parts', 'tracks']);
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
    expect(s.producing!['40']!.parts[a]).toBe(50);
    expect(setPartShares(s, 40, { [a]: 10, [b]: 45, [c]: 45 }, R)).toBe('center');
    expect(s.producing!['40']!.parts[a]).toBe(50); // 실패하면 그대로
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
    expect(st[c]!).toBeGreaterThan(s.producing!['40']!.parts[c]! - 1e-9 - 5);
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
  it('저장 왕복', () => {
    const s = teamGame();
    startProduction(s, 40, R);
    expect(deserialize(serialize(s)).producing).toEqual(s.producing);
    expect(Object.hasOwn(JSON.parse(serialize(s)), 'producing')).toBe(true);
  });
});
