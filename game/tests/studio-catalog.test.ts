import { expect, it } from 'vitest';
import { buildCatalog } from '../src/core/studio-catalog';
import { eligibleProducts } from '../src/core/costumes';

it('등록곡은 기존 데모를 보존하고 승인과 그림 대조가 끝난 상품만 추가한다', () => {
  const base = buildCatalog([]);
  const demo = base.demos.songs[0]!;
  const product = { id: 'studio-test', kind: 'product' as const, member: 'T01', art: demo.art, price: 3000 };
  const result = buildCatalog([
    {
      kind: 'song',
      id: 'studio-new',
      template: demo.id,
      title: '테스트곡',
      line: '시험',
      art: demo.art,
      artRevised: demo.artRevised,
    },
    { ...product, id: 'pending', approved: true },
    { ...product, id: 'unapproved', artMatched: true },
    { ...product, approved: true, artMatched: true },
  ]);
  expect(result.demos.songs.slice(0, -1)).toEqual(base.demos.songs);
  expect(result.demos.songs.at(-1)).toMatchObject({ title: '테스트곡', id: 'studio-new', audio: null });
  expect(eligibleProducts(result.stock.products).map((x) => x.id)).toEqual([
    ...eligibleProducts(base.stock.products).map((x) => x.id),
    'studio-test',
  ]);
});
