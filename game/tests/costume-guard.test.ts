import live from '../config/studio-live.json';
import { describe, expect, it } from 'vitest';
import { shownCostumes, shownCostumesOf } from '../src/ui/costume-guard';
import data from '../data/costume-products.json';

describe('코스튬 노출 막이', () => {
  it('기본 상품은 비어 있고 추가 승인 목록과 진열이 정확히 같다', () => {
    expect(data.products).toEqual([]);
    expect(shownCostumes(data.products)).toEqual([]);
    const approved = (Object.values(live) as {kind:string; approved:boolean; artMatched:boolean}[]).filter(r=>r.kind==='product');
    for(const r of approved) expect(r).toMatchObject({approved:true,artMatched:true});
    expect(shownCostumes()).toEqual(approved);
  });
  it('상반신 그림이 대조되고 승인된 상품만 나온다', () => {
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
