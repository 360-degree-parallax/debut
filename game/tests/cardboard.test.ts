// DEC-120a 카드 판 순수 함수: 면 나누기 · 종류 색 · 그림 경로 · 가장 크게 오르는 값 · 익숙함 점 · 요청 핀. 숨김 값은 안 나옴.
import { describe, expect, it } from 'vitest';
import { RULES as R } from '../src/core/config';
import { AREA_SLUG, BOARD_PER_PAGE, bigGain, boardKind, cardArtPath, cardAsks, clampPage, famDots, pageCount, pageFromScroll, pageOfIndex, pageSlice } from '../src/core/cardboard';
import { HAND_DATA } from '../src/core/hand';
import tasks from '../data/tasks.json';
import type { TaskPreview } from '../src/core/tasks';

const pv = (over: Partial<TaskPreview>): TaskPreview => ({
  task: 'care_talk', approach: 'x', name: '', approachLabel: '', open: true, need: null, check: true, chance: 50, skill: null, energy: 0, minutes: 60,
  grows: [], effects: [], bond: false, risk: false, familiar: null, ...over,
});

describe('면 나누기', () => {
  it('4장씩 한 면, 카드가 없어도 1면', () => {
    expect(BOARD_PER_PAGE).toBe(4);
    expect([0, 1, 4, 5, 8, 9].map((n) => pageCount(n))).toEqual([1, 1, 1, 2, 2, 3]);
    expect(pageSlice([1, 2, 3, 4, 5, 6], 0)).toEqual([1, 2, 3, 4]);
    expect(pageSlice([1, 2, 3, 4, 5, 6], 1)).toEqual([5, 6]);
    expect([0, 3, 4, 7, 8].map((i) => pageOfIndex(i))).toEqual([0, 0, 1, 1, 2]);
  });
  it('면 번호는 범위 안으로, 스크롤 위치에서 가장 가까운 면', () => {
    expect(clampPage(-2, 9)).toBe(0);
    expect(clampPage(7, 9)).toBe(2);
    expect(clampPage(NaN, 9)).toBe(0);
    expect(pageFromScroll(0, 300, 9)).toBe(0);
    expect(pageFromScroll(160, 300, 9)).toBe(1);
    expect(pageFromScroll(1000, 300, 9)).toBe(2);
    expect(pageFromScroll(100, 0, 9)).toBe(0);
  });
});

describe('종류 색', () => {
  it('손패의 모든 카드 종류가 네 갈래 중 하나로 옮겨짐, 기회 카드는 항상 기회', () => {
    const cats = Object.keys(HAND_DATA.kinds);
    for (const c of cats) expect(['training', 'schedule', 'management']).toContain(boardKind('grow', c));
    for (const c of cats) expect(boardKind('chance', c)).toBe('opportunity');
    expect(boardKind('urgent', 'training')).toBe('training');
    expect(boardKind('grow', 'care')).toBe('management');
    expect(boardKind('grow', '모르는 값')).toBe('management');
  });
  it('데이터의 모든 업무가 카드 종류 표에 있음(색이 빠지지 않게)', () => {
    for (const t of tasks.tasks as { id: string }[]) expect(HAND_DATA.kindOf[t.id], t.id).toBeTruthy();
  });
});

describe('카드 그림 경로', () => {
  const has = (set: string[]) => (p: string) => set.includes(p);
  it('업무 그림 → 영역 그림 → 없음', () => {
    expect(cardArtPath('train_solo', '실력', has(['cards/train_solo.png', 'cards/area-skill.png']))).toBe('cards/train_solo.png');
    expect(cardArtPath('train_solo', '실력', has(['cards/area-skill.png']))).toBe('cards/area-skill.png');
    expect(cardArtPath('train_solo', '실력', has([]))).toBeNull();
    expect(cardArtPath('x', '모르는 영역', has(['cards/area-skill.png']))).toBeNull();
    expect(cardArtPath('x', undefined, has([]))).toBeNull();
  });
  it('데이터의 모든 영역이 파일 이름 조각을 가짐', () => {
    for (const t of tasks.tasks as { area: string }[]) expect(AREA_SLUG[t.area], t.area).toBeTruthy();
  });
});

describe('가장 크게 오르는 공개 값', () => {
  const W = { skill: '실력' };
  const N = { popularity: '인기', trust: '신임' };
  it('성장 업무는 실력 범위', () => {
    const g = bigGain(pv({ task: 'train_solo', approach: 'vocal' }), R, W, N);
    expect(g?.label).toBe('실력');
    expect(g?.value).toMatch(/^\+\d/);
    expect(g?.value).not.toContain('%');
  });
  it('성장이 없으면 가장 큰 보이는 지표, 방향만이면 화살표', () => {
    const p = pv({ effects: [
      { key: 'trust', who: 'company', lo: 1, hi: 2, exact: true },
      { key: 'popularity', who: 'group', lo: 3, hi: 6, exact: true },
      { key: 'energy', who: 'me', lo: -3, hi: -3, exact: true },
    ] });
    expect(bigGain(p, R, W, N)).toEqual({ label: '인기', value: '+3~6', dir: false });
    expect(bigGain(pv({ effects: [{ key: 'popularity', who: 'group', lo: -1, hi: 4, exact: false }] }), R, W, N)).toEqual({ label: '인기', value: '↑', dir: true });
  });
  it('기력만 드는 업무 · 미리 보기 없음은 null, 돈은 마지막 차례', () => {
    expect(bigGain(pv({ effects: [{ key: 'energy', who: 'me', lo: -3, hi: -3, exact: true }] }), R, W, N)).toBeNull();
    expect(bigGain(null, R, W, N)).toBeNull();
    expect(bigGain(pv({ effects: [{ key: 'balance', who: 'company', lo: 100000, hi: 300000, exact: true }] }), R, W, { balance: '잔고' })?.value).toBe('+30만');
  });
});

describe('익숙함 점 · 요청 핀', () => {
  it('점 3개 중 레벨만큼 채움', () => {
    expect(famDots(0)).toEqual([false, false, false]);
    expect(famDots(2)).toEqual([true, true, false]);
    expect(famDots(3)).toEqual([true, true, true]);
  });
  const kinds = [{ id: 'vocal', tasks: ['train_solo'], approaches: ['vocal'] }, { id: 'rest', tasks: ['rest_dorm', 'rest_out'] }];
  const ask = (o: Partial<{ who: string; kind: string; need: number; done: number }>) => ({ who: 'ceo', kind: 'rest', need: 2, done: 0, ...o });
  it('업무 · 방식 · 멤버가 맞고 안 채운 요청만 핀', () => {
    expect(cardAsks([ask({})], kinds, 'rest_dorm', null, [])).toHaveLength(1);
    expect(cardAsks([ask({})], kinds, 'train_solo', 'vocal', [])).toHaveLength(0);
    expect(cardAsks([ask({ done: 2 })], kinds, 'rest_dorm', null, [])).toHaveLength(0);
    expect(cardAsks([ask({ kind: 'vocal', who: 'm1' })], kinds, 'train_solo', 'vocal', ['m1'])).toHaveLength(1);
    expect(cardAsks([ask({ kind: 'vocal', who: 'm1' })], kinds, 'train_solo', 'vocal', ['m2'])).toHaveLength(0);
    expect(cardAsks([ask({ kind: 'vocal', who: 'm1' })], kinds, 'train_solo', 'dance', ['m1'])).toHaveLength(0);
    expect(cardAsks([ask({ kind: 'vocal', who: 'm1' })], kinds, 'train_solo', null, ['m1'])).toHaveLength(0);
  });
});
