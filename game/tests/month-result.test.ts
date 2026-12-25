// 월말 평가 결과 화면(07-ideation/eval-result): 얼굴 · 대사의 주인, 4인 그림 갈래, 마지막 차례 막대, 그림 표의 파일.
import { describe, expect, it } from 'vitest';
import ART from '../data/eval-art.json';
import ST from '../data/studio.json';
import { growTeam, resultFace, teamSoFar, turnOrder } from '../src/core/month-eval';
import type { MonthEval } from '../src/core/model';
import { placeArt, resultArt } from '../src/ui/month-result';

const IDS = ['T01', 'T02', 'T03', 'T20'];
/** grown = 이번 달에 오른 만큼(멤버별) */
const month = (grown: Record<string, number>, first: string | null): MonthEval => ({
  members: Object.entries(grown).map(([id, d]) => ({ id, from: { vocal: 40, dance: 40, rap: 40 }, now: { vocal: 40 + d, dance: 40 + d, rap: 40 + d } })),
  fromAvg: 40, prev: null, first, boost: 0, stage: 'result', at: 0,
});
const flat = { T01: 1, T02: 1, T03: 1, T20: 1 };

describe('결과 화면의 한 사람', () => {
  // 통과 · 아슬아슬은 같은 갈래(pass)
  it.each(IDS)('%s: 통과 · 아슬아슬은 처음 나간 멤버, 미달은 가장 많이 큰 멤버', (id) => {
    const other = IDS.find((x) => x !== id)!;
    expect(resultFace(month({ ...flat, [other]: 9 }, id), true)).toEqual({ id, grew: false });
    expect(resultFace(month({ ...flat, [id]: 9 }, other), false)).toEqual({ id, grew: true });
    for (const kind of ['pass', 'fail'] as const) {
      const art = resultArt(kind === 'pass', id, () => true);
      expect(art!.four).toBe(true);
      const solo = resultArt(kind === 'pass', id, (p) => !p.includes('/eval-'));
      expect(solo).toMatchObject({ four: false, src: (ART.solo as never as Record<string, Record<string, { src: string }>>)[id]![kind]!.src });
      expect(ST.exam.find((x) => x.id === id)![kind]).toBeTruthy();
    }
  });

  it('처음 나간 기록이 없으면 통과에도 가장 많이 큰 멤버', () => {
    expect(resultFace(month({ ...flat, T03: 5 }, null), true)).toEqual({ id: 'T03', grew: true });
    expect(resultFace(month({ ...flat, T03: 5 }, 'T99'), true)).toEqual({ id: 'T03', grew: true });
  });

  it('아무도 안 컸으면 순서 첫 멤버, 「가장 많이 컸어요」 없음', () => {
    const none = { T01: 0, T02: -2, T03: 0, T20: -1 };
    expect(resultFace(month(none, 'T03'), false)).toEqual({ id: 'T03', grew: false });
    expect(resultFace(month(none, null), false)).toEqual({ id: 'T01', grew: false });
    expect(resultFace(month(none, null), true)).toEqual({ id: 'T01', grew: false });
  });

  it('세 명 팀 · 표에 없는 멤버', () => {
    expect(resultFace(month({ T02: 1, T03: 4, T20: 2 }, null), false)).toEqual({ id: 'T03', grew: true });
    expect(resultFace(month({ T02: 0, T03: 0, T20: 0 }, null), false)).toEqual({ id: 'T02', grew: false });
    expect(resultArt(true, 'T99', () => false)).toBeNull();
  });
});

describe('4인 그림', () => {
  it('파일 하나만 있으면 그 결과만 4인', () => {
    const has = (p: string) => p !== 'art/story/eval-fail.webp';
    expect(resultArt(true, 'T01', has)).toMatchObject({ four: true, src: 'art/story/eval-pass.webp' });
    expect(resultArt(false, 'T01', has)).toMatchObject({ four: false, src: 'activity-cards/S03.webp' });
  });

  it('좌우는 자르지 않고, 넘칠 때 위는 5%까지만', () => {
    const art = resultArt(true, 'T01', () => true)!;
    for (const [w, h] of [[582, 390], [582, 633], [670, 390]] as const) {
      const at = placeArt(art, w, h);
      expect(at.left).toBe(0);
      expect(at.width).toBeCloseTo(w);
      if (at.height > h) expect(at.top).toBeGreaterThanOrEqual(-0.05 * at.height - 0.001);
    }
  });

  it('1인 그림은 자리를 빈틈없이 채움', () => {
    for (const id of IDS) for (const pass of [true, false]) {
      const art = resultArt(pass, id, (p) => !p.includes('/eval-'))!;
      for (const [w, h] of [[582, 390], [524, 406], [582, 633]] as const) {
        const at = placeArt(art, w, h);
        expect(at.left).toBeLessThanOrEqual(0);
        expect(at.top).toBeLessThanOrEqual(0);
        expect(at.left + at.width).toBeGreaterThanOrEqual(w);
        expect(at.top + at.height).toBeGreaterThanOrEqual(h);
      }
    }
  });
});

describe('마지막 차례의 팀 막대', () => {
  it.each([4, 3])('%i명: 마지막 차례는 앞 멤버까지의 값에서 멈춤', (n) => {
    const m = month(Object.fromEntries(IDS.slice(0, n).map((id) => [id, 5])), 'T03');
    const e = { avg: 45, month: m };
    for (const t of [0, 0.5, 1]) expect(growTeam(e, n - 1, t)).toBe(teamSoFar(e, n - 1));
    expect(growTeam(e, n - 1, 1)).toBeLessThan(e.avg);
    expect(growTeam(e, 0, 1)).toBeCloseTo(teamSoFar(e, 1));
    expect(turnOrder(m)).toHaveLength(n);
  });
});

describe('그림 표', () => {
  it('1인 그림 8장이 실제로 있고 크기가 표와 같음', async () => {
    const fs = 'node:fs', plugin = '../tools/art-plugin.mjs'; // tsconfig에 node 형식이 없어 이름을 변수로
    const { existsSync } = await import(/* @vite-ignore */ fs);
    const { webpWidth } = await import(/* @vite-ignore */ plugin);
    const all = Object.values(ART.solo).flatMap((x) => [x.pass, x.fail]);
    expect(new Set(all.map((x) => x.src)).size).toBe(8);
    for (const a of all) {
      expect(existsSync(`public/${a.src}`), a.src).toBe(true);
      expect(webpWidth(`public/${a.src}`), a.src).toBe(a.w);
    }
  });
});
