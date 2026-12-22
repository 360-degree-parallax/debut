// 관계 변화 연출 「이어지는 두 불빛」(DEC-195)의 판정.
import { describe, expect, it } from 'vitest';
import { relFxPlan } from '../src/ui/rel-fx';
import { buildRows } from '../src/ui/script-log';

const one = (v: object) => [{ id: 'T03', name: '도하', ...v }];

describe('관계 변화 연출 판정', () => {
  it('좋음: 호감도 · 신뢰도 오름, 경계심 내림', () => {
    expect(relFxPlan(one({ r: 2, from: 0, to: 0 }))).toMatchObject({ dir: 'up', big: false, stage: 0 });
    expect(relFxPlan(one({ g: -2 }))).toMatchObject({ dir: 'up', bits: [{ label: '경계심', text: '-2', good: true }] });
  });
  it('나쁨: 그 반대', () => {
    expect(relFxPlan(one({ c: -1 }))?.dir).toBe('down');
    expect(relFxPlan(one({ g: 2 }))).toMatchObject({ dir: 'down', bits: [{ good: false }] });
  });
  it('섞이면 합이 큰 쪽, 숫자는 모두', () => {
    const p = relFxPlan(one({ c: 2, g: 1 }))!;
    expect(p.dir).toBe('up');
    expect(p.bits.map((b) => [b.text, b.good])).toEqual([['+2', true], ['+1', false]]);
    expect(relFxPlan(one({ r: -3, c: 1 }))?.dir).toBe('down');
  });
  it('섞여서 같으면 연출 없음', () => {
    expect(relFxPlan(one({ c: 1, g: 1, from: 1, to: 1 }))).toBeNull();
  });
  it('단계가 바뀌면 단계 방향이 먼저', () => {
    expect(relFxPlan(one({ r: 2, from: 0, to: 1, was: '새 매니저님', now: '매니저님' }))).toMatchObject({ big: true, dir: 'up', stage: 1, from: 0, was: '새 매니저님', now: '매니저님' });
    expect(relFxPlan(one({ c: 1, g: 1, from: 1, to: 0 }))).toMatchObject({ big: true, dir: 'down', stage: 0 });
  });
  it('두 명 이상 · 바뀐 값 없음 · 결과 없음은 연출 없음', () => {
    expect(relFxPlan([...one({ r: 2 }), { id: 'T02', name: '태건', r: 1 }])).toBeNull();
    expect(relFxPlan(one({}))).toBeNull();
    expect(relFxPlan([])).toBeNull();
    expect(relFxPlan(undefined)).toBeNull();
  });
  it('기록 줄 글은 숫자만(연출 칸은 글에 안 나옴)', () => {
    const rows = buildRows([[{ who: 'manager', text: '네' }, { who: '', text: '', kind: 'result', rel: one({ r: 2, from: 0, to: 1, was: 'a', now: 'b' }) }]], 0, { showResult: true, me: 'manager', meName: '나' });
    expect(rows.at(-1)).toMatchObject({ t: 'result', text: '도하 · 신뢰도 +2' });
  });
});
