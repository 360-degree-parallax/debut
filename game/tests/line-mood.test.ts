// 대사 줄 표정(mood) 필드: 허용 목록 · 검사기 · 줄 → 상반신 연결.
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 도구
import { allowedMoods, badMoods, moodErrors } from '../tools/mood-check.mjs';
import { vnBust } from '../src/ui/vn-art';

describe('줄 mood 검사', () => {
  it('허용 목록에 공통 이름표 · 얼굴 기분 · 도트 표정 이름이 있음', () => {
    const a: Set<string> = allowedMoods();
    for (const k of ['neutral', 'smile', 'focus', 'stern', 'down', 'surprise', 'ok', 'flat', 'cry', 'grin', 'surprised', 'tired']) expect(a.has(k), k).toBe(true);
    expect(a.has('weird')).toBe(false);
  });
  it('지금 데이터는 모두 통과', () => { expect(badMoods()).toEqual([]); });
  it('틀린 값은 걸림 · 맞는 값 · 없는 값은 통과', () => {
    const doc = { scenes: [{ lines: [{ who: 'T01', text: 'a', mood: 'smile' }, { who: 'T01', text: 'b' }, { who: 'ceo', text: 'c', mood: 'angry' }, { who: 'ceo', text: 'd', mood: 3 }] }], concept: { mood: ['햇살'] } };
    const e: string[] = moodErrors(doc, 'x.json');
    expect(e).toHaveLength(2);
    expect(e[0]).toContain('scenes[0].lines[2].mood');
    expect(e[1]).toContain('lines[3]');
  });
  it('줄의 mood가 상반신 표정을 바꿈, 없으면 neutral', () => {
    const has = (p: string) => !p.includes('/pixel/'); // 일러스트 표정 이름으로 확인(픽셀은 표정이 한 장뿐)
    expect(vnBust('T01', 'surprise', has)?.src).toMatch(/surprised\.webp$/);
    expect(vnBust('T01', undefined, has)?.src).toMatch(/neutral\.webp$/);
  });
});
