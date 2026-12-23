import { vnBust } from '../vn-art';
import { cardArt } from '../team-view';

/** 무대에 세우는 그림: 상반신이 있으면 그것, 없으면 멤버 카드 그림. */
export const bust = (id: string): string => vnBust(id, 'neutral')?.src ?? cardArt(id);
