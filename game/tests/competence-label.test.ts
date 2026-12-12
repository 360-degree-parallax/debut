// DEC-102: 매니저 역량 다섯의 화면 이름. 내부 id · 기술 이름은 그대로.
import { describe, expect, it } from 'vitest';
import { COMPETENCE_LABEL } from '../src/core/labels';
import { COMPETENCES } from '../src/core/manager';

const NEW = ['운영력', '케어력', '프로듀싱', '비즈니스', '통찰력'];
const OLD = ['일정', '돌봄', '육성', '대외', '눈치'];

describe('역량 화면 이름(DEC-102)', () => {
  it('label 표와 COMPETENCES가 새 이름이고 id는 그대로', () => {
    expect(COMPETENCES.map((c) => c.id)).toEqual(['schedule', 'care', 'train', 'external', 'insight']);
    expect(COMPETENCES.map((c) => c.name)).toEqual(NEW);
    expect(Object.values(COMPETENCE_LABEL)).toEqual(NEW);
    for (const c of COMPETENCES) expect(c.name).toBe(COMPETENCE_LABEL[c.id]);
  });
  it('옛 이름은 화면용 이름(역량 · 기술)에 안 나옴', () => {
    const shown = [...COMPETENCES.map((c) => c.name), ...COMPETENCES.flatMap((c) => c.skills.map(([, n]) => n))];
    for (const o of OLD) expect(shown.filter((n) => n.includes(o)), o).toEqual([]);
  });
  it('기술 이름은 그대로', () => {
    expect(COMPETENCES.flatMap((c) => c.skills.map(([, n]) => n))).toEqual(
      ['동선', '조율', '손빠름', '건강', '마음', '중재', '지도', '기획', '발굴', '협상', '언론', '인맥', '관찰', '감지', '사내']);
  });
});
