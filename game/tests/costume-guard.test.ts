import { describe, expect, it } from 'vitest';
import { shownCostumes, shownCostumesOf } from '../src/ui/costume-guard';
import data from '../data/costume-products.json';

describe('코스튬 노출 막이', () => {
  it('상품 데이터가 비어 있는 동안 새 유료 상품은 하나도 안 나온다', () => {
    expect(data.products).toEqual([]);
    expect(shownCostumes()).toEqual([]);
  });
  it('원화와 도트가 대조되고 승인된 상품만 나온다', () => {
    const list = [
      { id: 'a', member: 'T01', approved: true, artMatched: true },
      { id: 'b', member: 'T01', approved: true, artMatched: false },
      { id: 'c', member: 'T02', approved: false, artMatched: true },
      { id: 'd', member: 'T02' },
    ];
    expect(shownCostumes(list).map((p) => p.id)).toEqual(['a']);
    expect(shownCostumesOf('T02', list)).toEqual([]);
  });
});
