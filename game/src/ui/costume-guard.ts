// 유료 코스튬 노출 막이(UX 인계 02-shell P0): 원화(전신)와 게임 도트가 같은 의상 세트로 대조되고(artMatched) 승인된(approved) 상품만 진열한다.
// 승재 · 도하는 원화의 조끼와 도트의 집업이 달라 아직 해당 없음. 상품 데이터(data/costume-products.json)가 비어 있는 동안은 팀 연습복만 보인다.
import data from '../../data/costume-products.json';

export interface CostumeProduct { id: string; member: string; artMatched?: boolean; approved?: boolean }

export const shownCostumes = (list: readonly CostumeProduct[] = data.products): CostumeProduct[] =>
  list.filter((p) => p.approved === true && p.artMatched === true);

export const shownCostumesOf = (member: string, list?: readonly CostumeProduct[]) =>
  shownCostumes(list).filter((p) => p.member === member);
