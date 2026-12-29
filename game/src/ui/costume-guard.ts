import { stock as data } from '../core/studio-catalog';
// 유료 코스튬 노출 막이(UX 인계 02-shell P0): 상반신 그림이 상품의 의상 세트와 대조되고(artMatched) 승인된(approved) 상품만 진열한다.
// 상품 데이터(data/costume-products.json)가 비어 있는 동안은 팀 연습복만 보인다.

export interface CostumeProduct { id: string; member: string; artMatched?: boolean; approved?: boolean }

export const shownCostumes = (list: readonly CostumeProduct[] = data.products): CostumeProduct[] =>
  list.filter((p) => p.approved === true && p.artMatched === true);

export const shownCostumesOf = (member: string, list?: readonly CostumeProduct[]) =>
  shownCostumes(list).filter((p) => p.member === member);
